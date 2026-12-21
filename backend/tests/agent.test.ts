import Anthropic from '@anthropic-ai/sdk';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { planTurn } from '../src/agent/budget';
import { getLlmClient, setLlmClient } from '../src/agent/llm';
import { usageOf } from '../src/agent/pricing';
import { failInterruptedRuns, waitForRun } from '../src/agent/runner';
import type { UserRole } from '../src/constants/roles';
import { Run, RunStep, sequelize, Task, ToolPolicy, User } from '../src/models';
import { createContact, createUser, createWorkspace, resetDatabase, signIn } from './helpers';
import { answer, calls, lastToolResults, message, ScriptedLlm, toolUse } from './scriptedLlm';

const llm = new ScriptedLlm();
const realLlm = getLlmClient();

beforeAll(() => setLlmClient(llm));
afterAll(async () => {
  setLlmClient(realLlm);
  await sequelize.close();
});
beforeEach(async () => {
  llm.configured = true;
  await resetDatabase();
});

interface StepBody {
  kind: string;
  status: string;
  toolName: string | null;
  reason: string | null;
  summary: string | null;
  input: Record<string, unknown> | null;
  output: Record<string, unknown> | null;
  error: { code: string; message: string } | null;
  text: string | null;
  costUsd: number;
}

async function setup(role: UserRole = 'operator') {
  const workspace = await createWorkspace('Lumen Test');
  const user = await createUser(workspace, role);

  return { workspace, user, agent: await signIn(user) };
}

/** Starts a run over HTTP and waits until the server stops driving it. */
async function runTask(
  agent: Awaited<ReturnType<typeof signIn>>,
  body: Record<string, unknown> = {},
) {
  const res = await agent
    .post('/api/runs')
    .send({ prompt: 'Find Jane and handle her request', ...body })
    .expect(201);

  await waitForRun(res.body.run.id);

  const detail = await agent.get(`/api/runs/${res.body.run.id}`).expect(200);

  return detail.body as { run: Record<string, unknown> & { id: string }; steps: StepBody[] };
}

describe('the agent loop', () => {
  it('runs read tools, sends the results back, and records every step with its reason', async () => {
    const { workspace, agent } = await setup();
    const jane = await createContact(workspace, 'Jane Client');

    llm.script(
      calls(toolUse('search_contacts', { reason: 'Need Jane’s contact id first.', query: 'Jane' })),
      answer('Found Jane Client.'),
    );

    const { run, steps } = await runTask(agent);

    expect(run).toMatchObject({
      status: 'completed',
      finalText: 'Found Jane Client.',
      modelTurns: 2,
      toolCalls: 1,
    });
    expect(steps.map((s) => `${s.kind}:${s.status}`)).toEqual(['model:ok', 'tool:ok', 'model:ok']);
    expect(steps[1]).toMatchObject({
      toolName: 'search_contacts',
      reason: 'Need Jane’s contact id first.',
      summary: 'Search contacts for “Jane”',
      input: { query: 'Jane' },
    });

    // The reason is for the log only; the tool's result went back to the model.
    const [result] = lastToolResults(llm.requests[1]!);

    expect(result!.is_error).toBeFalsy();
    expect(JSON.parse(result!.content as string).contacts[0].id).toBe(jane.id);

    // 1,000 input + 200 output tokens at $4 / $20 per million, twice.
    expect(steps[0]!.costUsd).toBeCloseTo(0.008, 6);
    expect(run.spentUsd).toBeCloseTo(0.016, 6);
    expect(run).not.toHaveProperty('conversation');
  });

  it('gives the model only the tools the caller may use, each with a required reason', async () => {
    const { agent } = await setup('operator');

    llm.script(answer('Nothing to do.'));
    const { run } = await runTask(agent);

    const tools = llm.requests[0]!.tools as Anthropic.Beta.Messages.BetaTool[];

    // Operators can't send email by default, so the model never sees that tool.
    expect(tools.map((t) => t.name)).not.toContain('send_email');
    expect(run.toolNames).toEqual(tools.map((t) => t.name));
    expect(tools[0]!.input_schema.required).toContain('reason');
    expect(llm.requests[0]).toMatchObject({
      model: 'claude-opus-5-5',
      thinking: { type: 'adaptive' },
      fallbacks: 'default',
    });
  });

  it('pauses at a write tool without changing data, after running the reads of the same turn', async () => {
    const { workspace, agent } = await setup();
    const jane = await createContact(workspace);

    llm.script(
      calls(
        toolUse('search_contacts', { reason: 'Confirm who Jane is.', query: 'Jane' }),
        toolUse('create_task', {
          reason: 'Jane asked for a callback.',
          title: 'Call Jane back',
          contactId: jane.id,
        }),
      ),
    );

    const { run, steps } = await runTask(agent);

    expect(run.status).toBe('awaiting_approval');
    expect(run.finishedAt).toBeNull();
    expect(steps.map((s) => `${s.toolName ?? s.kind}:${s.status}`)).toEqual([
      'model:ok',
      'search_contacts:ok',
      'create_task:pending',
    ]);
    expect(steps[2]!.summary).toContain('Call Jane back');
    expect(await Task.count()).toBe(0);
    expect(llm.requests).toHaveLength(1);
  });

  it('checks permissions on every call: a tool switched off mid-run is refused', async () => {
    const { workspace, agent } = await setup();

    llm.script(async () => {
      // An admin switches the tool off after the run started, while the model is thinking.
      await ToolPolicy.create({
        workspaceId: workspace.id,
        toolName: 'search_contacts',
        enabled: false,
        allowedRoles: ['admin', 'operator'],
      });

      return message(
        [toolUse('search_contacts', { reason: 'Look Jane up.', query: 'Jane' })],
        'tool_use',
      );
    }, answer('I wasn’t allowed to search contacts.'));

    const { run, steps } = await runTask(agent);

    expect(steps[1]).toMatchObject({
      status: 'denied',
      error: { code: 'TOOL_FORBIDDEN', message: 'An admin has switched this tool off.' },
    });
    expect(lastToolResults(llm.requests[1]!)[0]).toMatchObject({ is_error: true });
    expect(run.status).toBe('completed');
  });

  it('re-reads the caller’s role: a demotion mid-run stops their tool calls', async () => {
    const { user, agent } = await setup();

    llm.script(async () => {
      await User.update({ role: 'viewer' }, { where: { id: user.id } });

      return message([toolUse('list_tasks', { reason: 'See what is open.' })], 'tool_use');
    }, answer('Stopped.'));

    const { steps } = await runTask(agent);

    expect(steps[1]).toMatchObject({ status: 'denied', error: { code: 'TOOL_FORBIDDEN' } });
  });

  it('refuses a tool the run wasn’t given, even if the model names it', async () => {
    const { agent } = await setup('operator');

    llm.script(
      calls(
        toolUse('send_email', { reason: 'Email her.', contactId: 'x', subject: 'Hi', body: 'Hi' }),
      ),
      answer('Couldn’t email.'),
    );

    const { steps } = await runTask(agent);

    expect(steps[1]).toMatchObject({
      toolName: 'send_email',
      status: 'denied',
      error: { code: 'TOOL_NOT_OFFERED' },
    });
  });

  it('returns validation errors to the model so it can correct the call', async () => {
    const { agent } = await setup();

    llm.script(
      calls(toolUse('find_open_slots', { reason: 'Check availability.', days: 99 })),
      calls(toolUse('find_open_slots', { reason: 'Check availability.', days: 3 })),
      answer('Here are the openings.'),
    );

    const { run, steps } = await runTask(agent);

    expect(steps[1]).toMatchObject({ status: 'error', error: { code: 'TOOL_INPUT_INVALID' } });
    expect(lastToolResults(llm.requests[1]!)[0]!.content).toContain('TOOL_INPUT_INVALID');
    expect(steps[3]).toMatchObject({ toolName: 'find_open_slots', status: 'ok' });
    expect(run.status).toBe('completed');
  });

  it('marks a refusal as failed without running anything', async () => {
    const { agent } = await setup();

    llm.script(() => message([], 'refusal'));
    const { run } = await runTask(agent);

    expect(run).toMatchObject({ status: 'failed', error: { code: 'MODEL_REFUSED' } });
  });

  it('records API errors on the run', async () => {
    const { agent } = await setup();

    llm.script(() => {
      throw new Anthropic.RateLimitError(429, undefined, 'rate limited', new Headers());
    });
    const { run, steps } = await runTask(agent);

    expect(run).toMatchObject({ status: 'failed', error: { code: 'MODEL_RATE_LIMITED' } });
    expect(steps.at(-1)).toMatchObject({ kind: 'notice', status: 'error' });
  });

  it('stops a model that keeps calling tools at the turn limit', async () => {
    const { agent } = await setup();
    const loop = calls(toolUse('list_tasks', { reason: 'Again.' }));

    llm.script(...Array.from({ length: 20 }, () => loop));
    const { run } = await runTask(agent);

    expect(run).toMatchObject({ status: 'failed', modelTurns: 12, error: { code: 'TURN_LIMIT' } });
  });
});

describe('the spending limit', () => {
  it('caps each call’s output at what the remaining budget can pay for', async () => {
    const { agent } = await setup();

    llm.script(answer('Done.'));
    await runTask(agent, { spendLimitUsd: 0.1 });

    const maxTokens = llm.requests[0]!.max_tokens;

    // $0.10 minus the input estimate leaves room for fewer than the usual 8,000 tokens at $20/M.
    expect(maxTokens).toBeLessThan(5_000);
    expect(maxTokens).toBeGreaterThan(1_024);
  });

  it('stops before the call that could cross the limit', async () => {
    const { agent } = await setup();

    llm.script(
      // An expensive first turn: $0.084 of a $0.10 limit (1,000 in at $4/M, 4,000 out at $20/M).
      () =>
        message([toolUse('list_tasks', { reason: 'Check tasks.' })], 'tool_use', {
          output_tokens: 4_000,
        }),
      answer('Should never be asked.'),
    );

    const { run, steps } = await runTask(agent, { spendLimitUsd: 0.1 });

    expect(run).toMatchObject({
      status: 'budget_exceeded',
      modelTurns: 1,
      error: { code: 'SPEND_LIMIT_REACHED' },
    });
    expect(run.spentUsd as number).toBeLessThanOrEqual(0.1);
    expect(llm.requests).toHaveLength(1);
    expect(steps.at(-1)).toMatchObject({ kind: 'notice' });
    expect(steps.at(-1)!.text).toContain('Stopped before model call 2');
  });

  it('treats a reply cut short by the budget cap as a budget stop, and never runs its tools', async () => {
    const { agent } = await setup();

    llm.script(() => message([toolUse('list_tasks', { reason: 'Partial' })], 'max_tokens'));
    const { run, steps } = await runTask(agent, { spendLimitUsd: 0.1 });

    expect(run.status).toBe('budget_exceeded');
    expect(steps.filter((s) => s.kind === 'tool')).toHaveLength(0);
  });

  it('refuses to start when even one call doesn’t fit', () => {
    const request = {
      model: 'claude-opus-5-5',
      system: 'x'.repeat(30_000),
      messages: [],
      tools: [],
    };

    expect(planTurn(request, { limitMicros: 100_000, spentMicros: 60_000 }).ok).toBe(false);
    expect(planTurn(request, { limitMicros: 500_000, spentMicros: 0 })).toMatchObject({
      ok: true,
      maxTokens: 8_000,
    });
  });

  it('prices each model a fallback used at its own rate, and unknown models at the highest', () => {
    const response = message([], 'end_turn', {
      input_tokens: 2_000,
      output_tokens: 200,
      iterations: [
        { type: 'message', model: 'claude-opus-5-5', input_tokens: 1_000, output_tokens: 100 },
        {
          type: 'fallback_message',
          model: 'claude-sonnet-5-5',
          input_tokens: 1_000,
          output_tokens: 100,
        },
      ],
    } as never);

    // Opus 5.5: 1,000 × 4 + 100 × 20 = 6,000. Sonnet 5.5: 1,000 × 2 + 100 × 10 = 3,000.
    expect(usageOf(response).costMicros).toBe(9_000);

    const unknown = message([], 'end_turn', { input_tokens: 1_000, output_tokens: 0 });

    unknown.model = 'claude-some-future-model' as never;
    expect(usageOf(unknown).costMicros).toBe(5_000);
  });

  it('enforces the workspace cap, which only admins can change', async () => {
    const { workspace, agent } = await setup('admin');
    const operator = await signIn(await createUser(workspace, 'operator'));

    await operator
      .post('/api/runs')
      .send({ prompt: 'Do something', spendLimitUsd: 0.75 })
      .expect(400)
      .expect((res) => expect(res.body.code).toBe('SPEND_LIMIT_TOO_HIGH'));

    await operator.put('/api/workspace/spend-cap').send({ runSpendCapUsd: 1 }).expect(403);
    await agent
      .put('/api/workspace/spend-cap')
      .send({ runSpendCapUsd: 1 })
      .expect(200)
      .expect((res) => expect(res.body.workspace.runSpendCapUsd).toBe(1));
    await agent.put('/api/workspace/spend-cap').send({ runSpendCapUsd: 50 }).expect(400);

    llm.script(answer('Done.'));
    const { run } = await runTask(operator, { spendLimitUsd: 0.75 });

    expect(run.spendLimitUsd).toBe(0.75);
  });
});

describe('runs API', () => {
  it('lets a viewer read runs but not start or cancel them', async () => {
    const { workspace, agent: operator } = await setup();
    const viewer = await signIn(await createUser(workspace, 'viewer'));

    llm.script(answer('Done.'));
    const { run } = await runTask(operator);

    await viewer.post('/api/runs').send({ prompt: 'Do something' }).expect(403);
    await viewer.post(`/api/runs/${run.id}/cancel`).expect(403);
    await viewer.get(`/api/runs/${run.id}`).expect(200);

    const list = await viewer.get('/api/runs').expect(200);

    expect(list.body.runs).toHaveLength(1);
    expect(list.body.stats).toMatchObject({ total: 1, byStatus: { completed: 1 } });
  });

  it('keeps runs inside their workspace', async () => {
    const { agent } = await setup();
    const other = await setup();

    llm.script(answer('Done.'));
    const { run } = await runTask(agent);

    await other.agent.get(`/api/runs/${run.id}`).expect(404);
    await other.agent.post(`/api/runs/${run.id}/cancel`).expect(404);
    await agent.get('/api/runs/not-a-uuid').expect(404);
    expect((await other.agent.get('/api/runs').expect(200)).body.runs).toHaveLength(0);
  });

  it('cancels a run mid-call and stops its in-flight request', async () => {
    const { agent } = await setup();
    let aborted = false;

    llm.script(
      (_req, signal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => {
            aborted = true;
            reject(new Anthropic.APIUserAbortError());
          });
        }),
    );

    const res = await agent.post('/api/runs').send({ prompt: 'Something slow' }).expect(201);
    const cancelled = await agent.post(`/api/runs/${res.body.run.id}/cancel`).expect(200);

    await waitForRun(res.body.run.id);

    expect(aborted).toBe(true);
    expect(cancelled.body.run).toMatchObject({ status: 'cancelled', error: { code: 'CANCELLED' } });
    expect((await Run.findByPk(res.body.run.id))!.status).toBe('cancelled');
    await agent.post(`/api/runs/${res.body.run.id}/cancel`).expect(409);
  });

  it('cancelling a paused run skips its pending action', async () => {
    const { workspace, agent } = await setup();
    const jane = await createContact(workspace);

    llm.script(
      calls(toolUse('create_task', { reason: 'Callback', title: 'Call', contactId: jane.id })),
    );
    const { run } = await runTask(agent);

    const res = await agent.post(`/api/runs/${run.id}/cancel`).expect(200);

    expect(res.body.steps.at(-1)).toMatchObject({ toolName: 'create_task', status: 'skipped' });
  });

  it('limits how many runs a workspace can have going at once', async () => {
    const { workspace, user, agent } = await setup();

    await Run.bulkCreate(
      Array.from({ length: 3 }, () => ({
        workspaceId: workspace.id,
        createdById: user.id,
        prompt: 'busy',
        model: 'claude-opus-5-5',
        spendLimitMicros: 100_000,
      })),
    );

    await agent
      .post('/api/runs')
      .send({ prompt: 'One more' })
      .expect(429)
      .expect((res) => expect(res.body.code).toBe('TOO_MANY_RUNS'));
  });

  it('says when the server has no API key, and validates the prompt', async () => {
    const { agent } = await setup();

    await agent.post('/api/runs').send({ prompt: 'x' }).expect(400);

    llm.configured = false;
    await agent
      .post('/api/runs')
      .send({ prompt: 'Do something' })
      .expect(503)
      .expect((res) => expect(res.body.code).toBe('AGENT_NOT_CONFIGURED'));

    const config = await agent.get('/api/runs/config').expect(200);

    expect(config.body).toMatchObject({
      configured: false,
      model: 'claude-opus-5-5',
      spendCapUsd: 0.5,
    });
  });

  it('fails runs a restart interrupted, and leaves paused runs alone', async () => {
    const { workspace, user } = await setup();
    const base = {
      workspaceId: workspace.id,
      createdById: user.id,
      prompt: 'x',
      model: 'claude-opus-5-5',
      spendLimitMicros: 100_000,
    };
    const [running, paused] = await Run.bulkCreate([
      { ...base, status: 'running' },
      { ...base, status: 'awaiting_approval' },
    ]);

    expect(await failInterruptedRuns()).toBe(1);
    expect((await running!.reload()).errorCode).toBe('INTERRUPTED');
    expect((await paused!.reload()).status).toBe('awaiting_approval');
    expect(await RunStep.count()).toBe(0);
  });
});
