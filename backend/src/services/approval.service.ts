import { type IncludeOptions, Op, type Transaction, type WhereOptions } from 'sequelize';
import { launchRun, toolResultOf } from '../agent/runner';
import type { Decision } from '../constants/agent';
import { Run, RunStep, sequelize, User, type Workspace } from '../models';
import type { ToolContext } from '../tools/types';
import { HttpError } from '../utils/HttpError';
import { toPublicRun, toPublicStep } from './run.service';
import { authorizeTool, executeTool, toolAccessFor, toolFailure } from './tool.service';

export const APPROVAL_VIEWS = ['pending', 'decided'] as const;
export type ApprovalView = (typeof APPROVAL_VIEWS)[number];

const withDecider: IncludeOptions = { association: 'decidedBy', attributes: ['id', 'name'] };

const withRun = (workspace: Workspace, where: WhereOptions<Run> = {}): IncludeOptions => ({
  association: 'run',
  required: true,
  where: { workspaceId: workspace.id, ...where },
  include: [{ association: 'createdBy', attributes: ['id', 'name'] }],
});

const viewWhere = (view: ApprovalView): WhereOptions<RunStep> =>
  view === 'pending'
    ? { kind: 'tool', status: 'pending' }
    : { kind: 'tool', decidedAt: { [Op.ne]: null } };

export async function listApprovals(
  user: User,
  workspace: Workspace,
  { view = 'pending', limit = 50 }: { view?: ApprovalView; limit?: number },
) {
  const runWhere: WhereOptions<Run> = view === 'pending' ? { status: 'awaiting_approval' } : {};

  const [steps, pending, approved, rejected, access] = await Promise.all([
    RunStep.findAll({
      where: viewWhere(view),
      include: [withRun(workspace, runWhere), withDecider],
      order: view === 'pending' ? [['createdAt', 'ASC']] : [['decidedAt', 'DESC']],
      limit,
    }),
    RunStep.count({
      where: viewWhere('pending'),
      include: [withRun(workspace, { status: 'awaiting_approval' })],
    }),
    RunStep.count({
      where: { ...viewWhere('decided'), status: { [Op.ne]: 'rejected' } },
      include: [withRun(workspace)],
    }),
    RunStep.count({
      where: { ...viewWhere('decided'), status: 'rejected' },
      include: [withRun(workspace)],
    }),
    toolAccessFor(user, workspace),
  ]);

  return {
    items: steps.map((step) => ({
      step: toPublicStep(step, access),
      run: toPublicRun(step.run!),
    })),
    counts: { pending, approved, rejected },
  };
}

export interface DecideInput {
  decision: Decision;
  note?: string;
}

async function findStep(workspace: Workspace, stepId: string, transaction?: Transaction) {
  const step = await RunStep.findOne({
    where: { id: stepId, kind: 'tool' },
    include: [withRun(workspace)],
    transaction,
  });

  if (!step) {
    throw new HttpError(404, 'Approval not found', 'APPROVAL_NOT_FOUND');
  }

  return step;
}

async function executeApproved(
  workspace: Workspace,
  run: Run,
  step: RunStep,
  transaction: Transaction,
) {
  const startedAt = Date.now();
  const creator = run.createdById ? await User.findByPk(run.createdById, { transaction }) : null;

  if (!creator) {
    return {
      status: 'denied' as const,
      errorCode: 'ACCOUNT_INACTIVE',
      errorMessage: 'The person who started this run no longer has an account.',
    };
  }

  const ctx: ToolContext = { user: creator, workspace, transaction };

  try {
    const result = await executeTool(ctx, step.toolName!, step.input, { approved: true });

    return {
      status: 'ok' as const,
      summary: result.summary,
      output: result.output,
      durationMs: Date.now() - startedAt,
    };
  } catch (error) {
    const failure = toolFailure(error);

    if (failure.errorCode === 'TOOL_FAILED') {
      console.error(`Approved tool ${step.toolName} failed in run ${run.id}:`, error);
    }

    return { ...failure, durationMs: Date.now() - startedAt };
  }
}

export async function decide(user: User, workspace: Workspace, stepId: string, input: DecideInput) {
  const { runId } = await findStep(workspace, stepId);
  const note = input.note?.trim() || null;

  const resumed = await sequelize.transaction(async (transaction) => {
    const run = await Run.findByPk(runId, { transaction, lock: transaction.LOCK.UPDATE });
    const step = await findStep(workspace, stepId, transaction);

    if (step.decidedAt) {
      throw new HttpError(409, 'Someone already decided on this action', 'ALREADY_DECIDED');
    }

    if (!run || run.status !== 'awaiting_approval' || step.status !== 'pending') {
      throw new HttpError(409, 'This run is no longer waiting for approval', 'RUN_NOT_PAUSED');
    }

    const decision = { decidedById: user.id, decidedAt: new Date(), decisionNote: note };

    if (input.decision === 'approve') {
      await authorizeTool({ user, workspace, transaction }, step.toolName!);
      await step.update(
        { ...decision, ...(await executeApproved(workspace, run, step, transaction)) },
        {
          transaction,
        },
      );
    } else {
      await step.update(
        {
          ...decision,
          status: 'rejected',
          errorCode: 'REJECTED',
          errorMessage: note
            ? `${user.name} rejected this action: “${note}”`
            : `${user.name} rejected this action.`,
        },
        { transaction },
      );
    }

    const stillPending = await RunStep.count({
      where: { runId: run.id, status: 'pending' },
      transaction,
    });

    if (stillPending) {
      return false;
    }

    const turnSteps = await RunStep.findAll({
      where: { runId: run.id, kind: 'tool', turn: step.turn },
      order: [['position', 'ASC']],
      transaction,
    });

    await run.update(
      {
        status: 'running',
        conversation: [...run.conversation, { role: 'user', content: turnSteps.map(toolResultOf) }],
      },
      { transaction },
    );

    return true;
  });

  if (resumed) {
    launchRun(runId);
  }

  const step = await RunStep.findByPk(stepId, { include: [withDecider] });
  const run = await Run.findByPk(runId, {
    include: [{ association: 'createdBy', attributes: ['id', 'name'] }],
  });

  return {
    step: toPublicStep(step!, await toolAccessFor(user, workspace)),
    run: toPublicRun(run!),
    resumed,
  };
}
