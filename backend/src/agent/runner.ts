import Anthropic from '@anthropic-ai/sdk';
import { RUN_LIMITS, type RunStatus, type StepStatus } from '../constants/agent';
import { Run, RunStep, User, Workspace } from '../models';
import { prepareToolCall, runPrepared } from '../services/tool.service';
import { findTool } from '../tools/registry';
import type { ToolContext } from '../tools/types';
import { HttpError } from '../utils/HttpError';
import { planTurn } from './budget';
import { type AgentRequest, type AgentResponse, getLlmClient } from './llm';
import { toUsd, usageOf } from './pricing';
import { splitReason, systemPrompt, toModelTool } from './prompt';

type ToolUseBlock = Anthropic.Beta.Messages.BetaToolUseBlock;
type ToolResultBlock = Anthropic.Beta.Messages.BetaToolResultBlockParam;

/** Runs this server process is driving right now. */
const active = new Map<string, { controller: AbortController; done: Promise<void> }>();

const usd = (micros: number) => `$${toUsd(micros).toFixed(micros < 10_000 ? 4 : 2)}`;

/** The tool result the model gets for a finished tool step. */
export function toolResultOf(step: RunStep): ToolResultBlock {
  if (step.status === 'ok') {
    return {
      type: 'tool_result',
      tool_use_id: step.toolUseId!,
      content: JSON.stringify(step.output ?? {}),
    };
  }

  return {
    type: 'tool_result',
    tool_use_id: step.toolUseId!,
    is_error: true,
    content: JSON.stringify({ error: step.errorCode, message: step.errorMessage }),
  };
}

interface Finish {
  finalText?: string | null;
  errorCode?: string;
  errorMessage?: string;
}

class RunDriver {
  private position = 0;

  constructor(
    private readonly runId: string,
    private readonly signal: AbortSignal,
  ) {}

  async drive() {
    this.position =
      ((await RunStep.max('position', { where: { runId: this.runId } })) as number) ?? 0;

    try {
      await this.loop();
    } catch (error) {
      if (this.signal.aborted) {
        return;
      }

      const { code, message } = describeFailure(error);

      if (code === 'INTERNAL_ERROR') {
        console.error(`Run ${this.runId} failed:`, error);
      }

      await this.finish('failed', { errorCode: code, errorMessage: message }, message);
    }
  }

  private async loop() {
    for (;;) {
      const run = await Run.findByPk(this.runId);

      if (!run || run.status !== 'running') {
        return;
      }

      const [workspace, user] = await Promise.all([
        Workspace.findByPk(run.workspaceId),
        run.createdById
          ? User.findOne({
              where: { id: run.createdById, workspaceId: run.workspaceId, isActive: true },
            })
          : null,
      ]);

      if (!workspace || !user) {
        const message = 'The person who started this run no longer has an active account.';

        return this.finish(
          'failed',
          { errorCode: 'ACCOUNT_INACTIVE', errorMessage: message },
          message,
        );
      }

      if (run.modelTurns >= RUN_LIMITS.maxModelTurns) {
        const message = `Stopped after ${RUN_LIMITS.maxModelTurns} model calls, the most one run may make.`;

        return this.finish('failed', { errorCode: 'TURN_LIMIT', errorMessage: message }, message);
      }

      const request = {
        model: run.model,
        system: systemPrompt(workspace),
        tools: run.toolNames.flatMap((name) => {
          const tool = findTool(name);

          return tool ? [toModelTool(tool)] : [];
        }),
        messages: run.conversation,
        thinking: { type: 'adaptive', display: 'summarized' },
        output_config: { effort: 'medium' },
        // Caches the growing conversation, so each later call in the run pays less for it.
        cache_control: { type: 'ephemeral' },
        // If the model declines for a policy reason, the API retries on its default fallback.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
      } satisfies Omit<AgentRequest, 'max_tokens'>;

      const plan = planTurn(request, {
        limitMicros: run.spendLimitMicros,
        spentMicros: run.spentMicros,
      });

      if (!plan.ok) {
        const message =
          run.modelTurns === 0
            ? `The ${usd(run.spendLimitMicros)} limit can’t pay for even one model call (about ${usd(plan.estimatedInputMicros)} of input plus room for a reply). Raise the limit and try again.`
            : `Stopped before model call ${run.modelTurns + 1}: ${usd(plan.remainingMicros)} of the ${usd(run.spendLimitMicros)} limit is left, and the next call could cost more than that.`;

        return this.finish(
          'budget_exceeded',
          { errorCode: 'SPEND_LIMIT_REACHED', errorMessage: message },
          message,
        );
      }

      const startedAt = Date.now();
      const response = await getLlmClient().createMessage(
        { ...request, max_tokens: plan.maxTokens },
        { signal: this.signal },
      );
      const turn = run.modelTurns + 1;

      await this.recordModelCall(run, turn, response, Date.now() - startedAt);

      if ((await this.currentStatus()) !== 'running') {
        return;
      }

      const outcome = await this.handleResponse(run, turn, response, plan.maxTokens);

      if (outcome === 'stop') {
        return;
      }
    }
  }

  private async recordModelCall(
    run: Run,
    turn: number,
    response: AgentResponse,
    durationMs: number,
  ) {
    const usage = usageOf(response);
    const text = textOf(response);
    const thinking = response.content
      .flatMap((block) => (block.type === 'thinking' && block.thinking ? [block.thinking] : []))
      .join('\n\n');

    await RunStep.create({
      runId: run.id,
      position: ++this.position,
      turn,
      kind: 'model',
      status: response.stop_reason === 'refusal' ? 'error' : 'ok',
      text: text || null,
      thinking: thinking || null,
      stopReason: response.stop_reason,
      model: response.model,
      ...usage,
      durationMs,
    });

    // Counters are added in SQL, so a cancel landing at the same moment can't be overwritten.
    await Run.increment(
      {
        spentMicros: usage.costMicros,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        cacheReadTokens: usage.cacheReadTokens,
        cacheWriteTokens: usage.cacheWriteTokens,
        modelTurns: 1,
      },
      { where: { id: run.id } },
    );
    await Run.update(
      { conversation: [...run.conversation, { role: 'assistant', content: response.content }] },
      { where: { id: run.id } },
    );
  }

  private async handleResponse(
    run: Run,
    turn: number,
    response: AgentResponse,
    maxTokens: number,
  ): Promise<'continue' | 'stop'> {
    switch (response.stop_reason) {
      case 'refusal': {
        const message = 'The model declined this task.';

        await this.finish('failed', { errorCode: 'MODEL_REFUSED', errorMessage: message }, message);

        return 'stop';
      }

      case 'max_tokens': {
        // A reply cut off mid-way may hold a half-written tool call: never run it.
        const cappedByBudget = maxTokens < RUN_LIMITS.maxOutputTokens;
        const message = cappedByBudget
          ? 'The reply was cut short because the spending limit left no room to finish it.'
          : 'The reply was longer than one model call allows.';

        await this.finish(
          cappedByBudget ? 'budget_exceeded' : 'failed',
          {
            errorCode: cappedByBudget ? 'SPEND_LIMIT_REACHED' : 'OUTPUT_LIMIT',
            errorMessage: message,
          },
          message,
        );

        return 'stop';
      }

      case 'pause_turn':
        return 'continue';

      case 'tool_use': {
        const calls = response.content.filter(
          (block): block is ToolUseBlock => block.type === 'tool_use',
        );

        if (calls.length) {
          return this.handleToolCalls(run, turn, calls);
        }

        break;
      }

      default:
        break;
    }

    await this.finish('completed', { finalText: textOf(response) || null });

    return 'stop';
  }

  private async handleToolCalls(run: Run, turn: number, calls: ToolUseBlock[]) {
    const [workspace, user] = await Promise.all([
      Workspace.findByPk(run.workspaceId, { rejectOnEmpty: true }),
      User.findByPk(run.createdById!, { rejectOnEmpty: true }),
    ]);
    const ctx: ToolContext = { user, workspace };
    const steps: RunStep[] = [];

    // One at a time, in the order the model asked: later calls may depend on earlier ones.
    for (const call of calls) {
      steps.push(await this.runToolCall(run, turn, ctx, call));
    }

    await Run.increment({ toolCalls: calls.length }, { where: { id: run.id } });

    if (steps.some((step) => step.status === 'pending')) {
      // Every result of this turn goes back to the model together, once the pending ones are decided.
      await Run.update(
        { status: 'awaiting_approval' },
        { where: { id: run.id, status: 'running' } },
      );

      return 'stop';
    }

    const fresh = await Run.findByPk(run.id, { rejectOnEmpty: true });

    await Run.update(
      { conversation: [...fresh.conversation, { role: 'user', content: steps.map(toolResultOf) }] },
      { where: { id: run.id } },
    );

    return 'continue';
  }

  private async runToolCall(run: Run, turn: number, ctx: ToolContext, call: ToolUseBlock) {
    const { reason, input } = splitReason(call.input);
    const base = {
      runId: run.id,
      position: ++this.position,
      turn,
      kind: 'tool' as const,
      toolName: call.name,
      toolUseId: call.id,
      toolKind: findTool(call.name)?.kind ?? null,
      reason,
      input: (input ?? null) as object | null,
    };
    const startedAt = Date.now();

    if (!run.toolNames.includes(call.name)) {
      return RunStep.create({
        ...base,
        status: 'denied',
        errorCode: 'TOOL_NOT_OFFERED',
        errorMessage: `“${call.name}” wasn’t one of the tools this run was given.`,
      });
    }

    try {
      // Re-checks the caller's role and the tool's policy on every call, then validates the input.
      const prepared = await prepareToolCall(ctx, call.name, input);
      const prepare = {
        toolKind: prepared.tool.kind,
        summary: prepared.summary,
        input: prepared.input as object,
      };

      if (prepared.tool.kind === 'write') {
        return RunStep.create({ ...base, ...prepare, status: 'pending' });
      }

      const output = await runPrepared(ctx, prepared);

      return RunStep.create({
        ...base,
        ...prepare,
        status: 'ok',
        output,
        durationMs: Date.now() - startedAt,
      });
    } catch (error) {
      const failure = toolFailure(error);

      if (failure.status === 'error' && failure.errorCode === 'TOOL_FAILED') {
        console.error(`Tool ${call.name} failed in run ${run.id}:`, error);
      }

      return RunStep.create({ ...base, ...failure, durationMs: Date.now() - startedAt });
    }
  }

  private async currentStatus() {
    const run = await Run.findByPk(this.runId, { attributes: ['status'] });

    return run?.status;
  }

  private async finish(status: RunStatus, fields: Finish, notice?: string) {
    const [updated] = await Run.update(
      { status, finishedAt: new Date(), ...fields },
      { where: { id: this.runId, status: 'running' } },
    );

    if (updated && notice) {
      const run = await Run.findByPk(this.runId, { attributes: ['modelTurns'] });

      await RunStep.create({
        runId: this.runId,
        position: ++this.position,
        turn: run?.modelTurns ?? 0,
        kind: 'notice',
        status: 'error',
        errorCode: fields.errorCode ?? null,
        text: notice,
      });
    }
  }
}

function textOf(response: AgentResponse) {
  return response.content
    .flatMap((block) => (block.type === 'text' ? [block.text] : []))
    .join('\n\n')
    .trim();
}

function toolFailure(error: unknown): {
  status: StepStatus;
  errorCode: string;
  errorMessage: string;
} {
  if (error instanceof HttpError) {
    return {
      status: error.status === 403 || error.code === 'TOOL_NOT_FOUND' ? 'denied' : 'error',
      errorCode: error.code ?? 'TOOL_ERROR',
      errorMessage: error.message,
    };
  }

  return {
    status: 'error',
    errorCode: 'TOOL_FAILED',
    errorMessage: 'The tool failed unexpectedly.',
  };
}

/** Turns an exception from the loop into the code and message stored on the run. */
function describeFailure(error: unknown) {
  if (
    error instanceof Anthropic.AuthenticationError ||
    error instanceof Anthropic.PermissionDeniedError
  ) {
    return { code: 'MODEL_AUTH', message: 'The Anthropic API rejected the server’s credentials.' };
  }

  if (error instanceof Anthropic.RateLimitError) {
    return {
      code: 'MODEL_RATE_LIMITED',
      message: 'The Anthropic API is rate-limiting this account. Try again shortly.',
    };
  }

  if (error instanceof Anthropic.APIConnectionError) {
    return { code: 'MODEL_UNREACHABLE', message: 'The server couldn’t reach the Anthropic API.' };
  }

  if (error instanceof Anthropic.APIError) {
    return {
      code: 'MODEL_ERROR',
      message: `The Anthropic API returned an error (${error.status ?? 'no status'}).`,
    };
  }

  return {
    code: 'INTERNAL_ERROR',
    message: 'The run stopped because of an unexpected server error.',
  };
}

/** Starts driving a run in the background. The HTTP request that created it doesn't wait. */
export function launchRun(runId: string) {
  const controller = new AbortController();
  const done = new RunDriver(runId, controller.signal)
    .drive()
    .catch((error: unknown) => console.error(`Run ${runId} crashed:`, error))
    .finally(() => active.delete(runId));

  active.set(runId, { controller, done });
}

/** Stops the in-flight model call of a cancelled run, if this process is driving it. */
export function abortRun(runId: string) {
  active.get(runId)?.controller.abort();
}

/** Resolves when this process stops driving the run (for tests and graceful shutdown). */
export function waitForRun(runId: string) {
  return active.get(runId)?.done ?? Promise.resolve();
}

/**
 * Runs left `running` by a process that died can't continue: nothing is driving them. Paused runs
 * keep their state and are untouched.
 */
export async function failInterruptedRuns() {
  const [count] = await Run.update(
    {
      status: 'failed',
      finishedAt: new Date(),
      errorCode: 'INTERRUPTED',
      errorMessage: 'The server restarted while this run was in progress.',
    },
    { where: { status: 'running' } },
  );

  return count;
}
