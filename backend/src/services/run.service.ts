import { type IncludeOptions, Op, type WhereOptions } from 'sequelize';
import { getLlmClient } from '../agent/llm';
import { priceOf, toMicros, toUsd } from '../agent/pricing';
import { taskMessage } from '../agent/prompt';
import { abortRun, launchRun } from '../agent/runner';
import { env } from '../config/env';
import { ACTIVE_RUN_STATUSES, RUN_LIMITS, RUN_STATUSES, type RunStatus } from '../constants/agent';
import { Run, RunStep, sequelize, type User, type Workspace } from '../models';
import { HttpError } from '../utils/HttpError';
import { listTools, type ToolAccess, toolAccessFor } from './tool.service';

export interface PublicRun {
  id: string;
  prompt: string;
  status: RunStatus;
  model: string;
  spendLimitUsd: number;
  spentUsd: number;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  modelTurns: number;
  toolCalls: number;
  toolNames: string[];
  toolsUsed: string[];
  finalText: string | null;
  error: { code: string; message: string } | null;
  createdBy: { id: string; name: string } | null;
  createdAt: Date;
  finishedAt: Date | null;
}

export function toPublicRun(run: Run, toolsUsed: string[] = []): PublicRun {
  return {
    id: run.id,
    prompt: run.prompt,
    status: run.status,
    model: run.model,
    spendLimitUsd: toUsd(run.spendLimitMicros),
    spentUsd: toUsd(run.spentMicros),
    inputTokens: run.inputTokens,
    outputTokens: run.outputTokens,
    cacheReadTokens: run.cacheReadTokens,
    cacheWriteTokens: run.cacheWriteTokens,
    modelTurns: run.modelTurns,
    toolCalls: run.toolCalls,
    toolNames: run.toolNames,
    toolsUsed,
    finalText: run.finalText,
    error: run.errorCode ? { code: run.errorCode, message: run.errorMessage ?? '' } : null,
    createdBy: run.createdBy ? { id: run.createdBy.id, name: run.createdBy.name } : null,
    createdAt: run.createdAt,
    finishedAt: run.finishedAt,
  };
}

export interface StepDecision {
  decision: 'approved' | 'rejected';
  by: { id: string; name: string } | null;
  at: Date;
  note: string | null;
}

function decisionOf(step: RunStep): StepDecision | null {
  if (!step.decidedAt) {
    return null;
  }

  return {
    decision: step.status === 'rejected' ? 'rejected' : 'approved',
    by: step.decidedBy ? { id: step.decidedBy.id, name: step.decidedBy.name } : null,
    at: step.decidedAt,
    note: step.decisionNote,
  };
}

export function toPublicStep(step: RunStep, access?: Map<string, ToolAccess>) {
  const toolAccess = step.toolName ? access?.get(step.toolName) : undefined;

  return {
    id: step.id,
    position: step.position,
    turn: step.turn,
    kind: step.kind,
    status: step.status,
    toolName: step.toolName,
    toolKind: step.toolKind,
    reason: step.reason,
    summary: step.summary,
    input: step.input ?? null,
    output: step.output ?? null,
    error: step.errorCode ? { code: step.errorCode, message: step.errorMessage ?? '' } : null,
    text: step.text,
    thinking: step.thinking,
    stopReason: step.stopReason,
    model: step.model,
    inputTokens: step.inputTokens,
    outputTokens: step.outputTokens,
    cacheReadTokens: step.cacheReadTokens,
    cacheWriteTokens: step.cacheWriteTokens,
    costUsd: toUsd(step.costMicros),
    durationMs: step.durationMs,
    decision: decisionOf(step),
    approval:
      step.status === 'pending' && toolAccess
        ? toolAccess.allowed
          ? { allowed: true, message: null }
          : { allowed: false, message: toolAccess.message }
        : null,
    createdAt: step.createdAt,
  };
}

/** Distinct tools each run called, in the order of their first call. */
async function toolsUsedBy(runIds: string[]) {
  if (!runIds.length) {
    return new Map<string, string[]>();
  }

  const rows = (await RunStep.findAll({
    where: { runId: runIds, kind: 'tool' },
    attributes: ['runId', 'toolName'],
    order: [['position', 'ASC']],
    raw: true,
  })) as unknown as { runId: string; toolName: string }[];
  const used = new Map<string, string[]>();

  for (const { runId, toolName } of rows) {
    const names = used.get(runId) ?? [];

    if (!names.includes(toolName)) {
      used.set(runId, [...names, toolName]);
    }
  }

  return used;
}

const withCreator: IncludeOptions = { association: 'createdBy', attributes: ['id', 'name'] };

/** Settings the console needs before it can start a run. */
export function getAgentConfig(workspace: Workspace) {
  const model = env.AGENT_MODEL;

  return {
    configured: getLlmClient().configured,
    model,
    price: priceOf(model),
    spendCapUsd: toUsd(workspace.runSpendCapMicros),
    minLimitUsd: RUN_LIMITS.minLimitUsd,
    maxCapUsd: RUN_LIMITS.maxCapUsd,
    maxModelTurns: RUN_LIMITS.maxModelTurns,
    maxOutputTokens: RUN_LIMITS.maxOutputTokens,
    promptMaxLength: RUN_LIMITS.promptMaxLength,
  };
}

export interface StartRunInput {
  prompt: string;
  spendLimitUsd?: number;
}

export async function startRun(user: User, workspace: Workspace, input: StartRunInput) {
  if (!getLlmClient().configured) {
    throw new HttpError(
      503,
      'The agent isn’t set up on this server: ANTHROPIC_API_KEY is missing.',
      'AGENT_NOT_CONFIGURED',
    );
  }

  const capMicros = workspace.runSpendCapMicros;
  const limitMicros = input.spendLimitUsd === undefined ? capMicros : toMicros(input.spendLimitUsd);

  if (limitMicros > capMicros) {
    throw new HttpError(
      400,
      `This workspace allows at most $${toUsd(capMicros).toFixed(2)} per run`,
      'SPEND_LIMIT_TOO_HIGH',
      { capUsd: toUsd(capMicros) },
    );
  }

  const toolNames = (await listTools(user, workspace))
    .filter((tool) => tool.access.allowed)
    .map((tool) => tool.name);

  if (!toolNames.length) {
    throw new HttpError(
      409,
      'Your role can’t use any tools, so a run would have nothing to do',
      'NO_TOOLS',
    );
  }

  const run = await sequelize.transaction(async (transaction) => {
    // Serializes run starts per workspace, so the concurrency check below can't be raced.
    await sequelize.query('SELECT pg_advisory_xact_lock(hashtext(:key))', {
      replacements: { key: `runs:${workspace.id}` },
      transaction,
    });

    const running = await Run.count({
      where: { workspaceId: workspace.id, status: 'running' },
      transaction,
    });

    if (running >= RUN_LIMITS.maxConcurrentRuns) {
      throw new HttpError(
        429,
        `${running} runs are already in progress in this workspace. Wait for one to finish.`,
        'TOO_MANY_RUNS',
      );
    }

    return Run.create(
      {
        workspaceId: workspace.id,
        createdById: user.id,
        prompt: input.prompt,
        model: env.AGENT_MODEL,
        spendLimitMicros: limitMicros,
        toolNames,
        conversation: [
          {
            role: 'user',
            content: taskMessage(workspace, { prompt: input.prompt, requestedBy: user.name }),
          },
        ],
      },
      { transaction },
    );
  });

  launchRun(run.id);
  run.createdBy = user;

  return toPublicRun(run);
}

export interface ListRunsQuery {
  status?: RunStatus;
  mine?: boolean;
  limit?: number;
}

export async function listRuns(user: User, workspace: Workspace, query: ListRunsQuery) {
  const where: WhereOptions<Run> = { workspaceId: workspace.id };

  if (query.status) {
    Object.assign(where, { status: query.status });
  }

  if (query.mine) {
    Object.assign(where, { createdById: user.id });
  }

  const [runs, totals] = await Promise.all([
    Run.findAll({
      where,
      include: [withCreator],
      order: [['createdAt', 'DESC']],
      limit: query.limit ?? 50,
    }),
    Run.findAll({
      where: { workspaceId: workspace.id },
      attributes: [
        'status',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
        [sequelize.fn('SUM', sequelize.col('spent_micros')), 'spent'],
      ],
      group: ['status'],
      raw: true,
    }) as unknown as Promise<{ status: RunStatus; count: string; spent: string | null }[]>,
  ]);

  const byStatus = Object.fromEntries(RUN_STATUSES.map((status) => [status, 0])) as Record<
    RunStatus,
    number
  >;
  let spentMicros = 0;

  for (const row of totals) {
    byStatus[row.status] = Number(row.count);
    spentMicros += Number(row.spent ?? 0);
  }

  const used = await toolsUsedBy(runs.map((run) => run.id));

  return {
    runs: runs.map((run) => toPublicRun(run, used.get(run.id))),
    stats: {
      total: Object.values(byStatus).reduce((a, b) => a + b, 0),
      byStatus,
      spentUsd: toUsd(spentMicros),
    },
  };
}

async function findRun(workspace: Workspace, id: string) {
  const run = await Run.findOne({
    where: { id, workspaceId: workspace.id },
    include: [withCreator],
  });

  if (!run) {
    throw new HttpError(404, 'Run not found', 'RUN_NOT_FOUND');
  }

  return run;
}

export async function getRun(user: User, workspace: Workspace, id: string) {
  const run = await findRun(workspace, id);
  const [steps, access] = await Promise.all([
    RunStep.findAll({
      where: { runId: run.id },
      include: [{ association: 'decidedBy', attributes: ['id', 'name'] }],
      order: [['position', 'ASC']],
    }),
    toolAccessFor(user, workspace),
  ]);

  const used = [...new Set(steps.flatMap((step) => (step.toolName ? [step.toolName] : [])))];

  return {
    run: toPublicRun(run, used),
    steps: steps.map((step) => toPublicStep(step, access)),
  };
}

export async function cancelRun(user: User, workspace: Workspace, id: string) {
  const run = await findRun(workspace, id);

  const [updated] = await Run.update(
    {
      status: 'cancelled',
      finishedAt: new Date(),
      errorCode: 'CANCELLED',
      errorMessage: `Cancelled by ${user.name}.`,
    },
    { where: { id: run.id, status: { [Op.in]: [...ACTIVE_RUN_STATUSES] } } },
  );

  if (!updated) {
    throw new HttpError(409, 'This run has already finished', 'RUN_FINISHED');
  }

  await RunStep.update({ status: 'skipped' }, { where: { runId: run.id, status: 'pending' } });
  abortRun(run.id);

  return getRun(user, workspace, id);
}

export async function updateSpendCap(workspace: Workspace, capUsd: number) {
  workspace.runSpendCapMicros = toMicros(capUsd);
  await workspace.save();

  return workspace;
}
