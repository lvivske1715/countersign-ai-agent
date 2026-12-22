import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { getLlmClient, setLlmClient } from '../src/agent/llm';
import { waitForRun } from '../src/agent/runner';
import type { UserRole } from '../src/constants/roles';
import { Booking, Run, RunStep, sequelize, Task, ToolPolicy, type Workspace } from '../src/models';
import { findOpenings } from '../src/services/booking.service';
import {
  createContact,
  createResource,
  createUser,
  createWorkspace,
  resetDatabase,
  signIn,
} from './helpers';
import { answer, calls, lastToolResults, ScriptedLlm, toolUse } from './scriptedLlm';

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

type Agent = Awaited<ReturnType<typeof signIn>>;

interface PublicStep {
  id: string;
  status: string;
  toolName: string | null;
  error: { code: string; message: string } | null;
  output: Record<string, unknown> | null;
  decision: { decision: string; by: { name: string } | null; note: string | null } | null;
  approval: { allowed: boolean; message: string | null } | null;
}

async function member(workspace: Workspace, role: UserRole) {
  const user = await createUser(workspace, role);

  return { user, agent: await signIn(user) };
}

async function pausedRun(agent: Agent, prompt = 'Handle Jane’s request') {
  const res = await agent.post('/api/runs').send({ prompt }).expect(201);

  await waitForRun(res.body.run.id);

  const detail = await agent.get(`/api/runs/${res.body.run.id}`).expect(200);
  const steps = detail.body.steps as PublicStep[];

  return {
    runId: res.body.run.id as string,
    status: detail.body.run.status as string,
    pending: steps.filter((s) => s.status === 'pending'),
  };
}

const decide = (agent: Agent, stepId: string, body: object) =>
  agent.post(`/api/approvals/${stepId}/decision`).send(body);

async function settled(agent: Agent, runId: string) {
  await waitForRun(runId);

  const res = await agent.get(`/api/runs/${runId}`).expect(200);

  return res.body as { run: Record<string, unknown>; steps: PublicStep[] };
}

describe('approving an action', () => {
  it('runs the approved call as the run’s creator, sends the result back and finishes the run', async () => {
    const workspace = await createWorkspace();
    const starter = await member(workspace, 'operator');
    const reviewer = await member(workspace, 'operator');
    const jane = await createContact(workspace);

    llm.script(
      calls(toolUse('create_task', { reason: 'Callback', title: 'Call Jane', contactId: jane.id })),
      answer('Created the callback task.'),
    );

    const { runId, status, pending } = await pausedRun(starter.agent);

    expect(status).toBe('awaiting_approval');
    expect(pending[0]!.approval).toEqual({ allowed: true, message: null });
    expect(await Task.count()).toBe(0);

    const res = await decide(reviewer.agent, pending[0]!.id, { decision: 'approve' }).expect(200);

    expect(res.body).toMatchObject({ resumed: true, step: { status: 'ok' } });

    const { run, steps } = await settled(starter.agent, runId);
    const task = await Task.findOne();

    expect(task).toMatchObject({ title: 'Call Jane', createdById: starter.user.id });
    expect(run).toMatchObject({ status: 'completed', finalText: 'Created the callback task.' });
    expect(steps.find((s) => s.toolName === 'create_task')).toMatchObject({
      status: 'ok',
      decision: { decision: 'approved', by: { name: reviewer.user.name }, note: null },
      approval: null,
    });

    const [result] = lastToolResults(llm.requests[1]!);

    expect(result).toMatchObject({ tool_use_id: expect.any(String) });
    expect(result!.is_error).toBeUndefined();
    expect(JSON.parse(result!.content as string)).toMatchObject({ task: { title: 'Call Jane' } });
  });

  it('waits for every action of the turn, then sends all results in order, with the rejection note', async () => {
    const workspace = await createWorkspace();
    const { agent } = await member(workspace, 'operator');
    const jane = await createContact(workspace);

    llm.script(
      calls(
        toolUse('create_task', { reason: 'Callback', title: 'Call Jane', contactId: jane.id }),
        toolUse('create_task', { reason: 'Follow up', title: 'Send quote', contactId: jane.id }),
      ),
      answer('One task created; the quote was rejected.'),
    );

    const { runId, pending } = await pausedRun(agent);

    expect(pending).toHaveLength(2);

    const first = await decide(agent, pending[0]!.id, { decision: 'approve' }).expect(200);

    expect(first.body).toMatchObject({ resumed: false, run: { status: 'awaiting_approval' } });
    expect(llm.requests).toHaveLength(1);

    const second = await decide(agent, pending[1]!.id, {
      decision: 'reject',
      note: '  Not this week  ',
    }).expect(200);

    expect(second.body).toMatchObject({
      resumed: true,
      step: {
        status: 'rejected',
        error: { code: 'REJECTED', message: 'User operator rejected this action: “Not this week”' },
        decision: { decision: 'rejected', note: 'Not this week' },
      },
    });

    const { run } = await settled(agent, runId);
    const results = lastToolResults(llm.requests[1]!);

    expect(run.status).toBe('completed');
    expect(results.map((r) => r.is_error ?? false)).toEqual([false, true]);
    expect(results[1]!.content).toContain('Not this week');
    expect(await Task.count()).toBe(1);
  });

  it('records a call that fails when it runs, rolls back its writes and lets the model react', async () => {
    const workspace = await createWorkspace();
    const { agent } = await member(workspace, 'operator');
    const jane = await createContact(workspace);
    const resource = await createResource(workspace);
    const { openings } = await findOpenings(workspace, { days: 2, limit: 1 });
    const input = {
      reason: 'Jane wants a slot',
      resourceId: resource.id,
      startsAt: openings[0]!.startsAt,
      contactId: jane.id,
    };

    llm.script(calls(toolUse('book_slot', input)));
    const a = await pausedRun(agent);

    llm.script(
      calls(toolUse('book_slot', input)),
      answer('Booked.'),
      answer('The slot was already taken.'),
    );
    const b = await pausedRun(agent);

    await decide(agent, a.pending[0]!.id, { decision: 'approve' }).expect(200);
    await settled(agent, a.runId);
    const res = await decide(agent, b.pending[0]!.id, { decision: 'approve' }).expect(200);

    expect(res.body.step).toMatchObject({
      status: 'error',
      error: { code: 'SLOT_TAKEN' },
      decision: { decision: 'approved' },
    });
    expect(await Booking.count()).toBe(1);

    const { run } = await settled(agent, b.runId);

    expect(run).toMatchObject({ status: 'completed', finalText: 'The slot was already taken.' });
    expect(lastToolResults(llm.requests[2]!)[0]).toMatchObject({ is_error: true });
  });

  it('runs a call only once when two people approve it at the same moment', async () => {
    const workspace = await createWorkspace();
    const one = await member(workspace, 'operator');
    const two = await member(workspace, 'admin');
    const jane = await createContact(workspace);

    llm.script(
      calls(toolUse('create_task', { reason: 'Callback', title: 'Call', contactId: jane.id })),
      answer('Done.'),
    );
    const { runId, pending } = await pausedRun(one.agent);

    const responses = await Promise.all([
      decide(one.agent, pending[0]!.id, { decision: 'approve' }),
      decide(two.agent, pending[0]!.id, { decision: 'approve' }),
    ]);

    expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(responses.find((r) => r.status === 409)!.body.code).toBe('ALREADY_DECIDED');
    await settled(one.agent, runId);
    expect(await Task.count()).toBe(1);
    expect(llm.requests).toHaveLength(2);
  });
});

describe('who may decide', () => {
  it('viewers can see the queue but not decide', async () => {
    const workspace = await createWorkspace();
    const starter = await member(workspace, 'operator');
    const viewer = await member(workspace, 'viewer');
    const jane = await createContact(workspace);

    llm.script(
      calls(toolUse('create_task', { reason: 'Callback', title: 'Call', contactId: jane.id })),
    );
    const { pending } = await pausedRun(starter.agent);

    const list = await viewer.agent.get('/api/approvals').expect(200);

    expect(list.body.counts).toEqual({ pending: 1, approved: 0, rejected: 0 });
    expect(list.body.items[0].step.approval).toMatchObject({ allowed: false });

    const res = await decide(viewer.agent, pending[0]!.id, { decision: 'approve' }).expect(403);

    expect(res.body.code).toBe('FORBIDDEN');
    expect((await RunStep.findByPk(pending[0]!.id))!.status).toBe('pending');
  });

  it('the approver must be allowed to use the tool as well', async () => {
    const workspace = await createWorkspace();
    const admin = await member(workspace, 'admin');
    const operator = await member(workspace, 'operator');
    const jane = await createContact(workspace);

    llm.script(
      calls(
        toolUse('send_email', {
          reason: 'Confirm the visit',
          contactId: jane.id,
          subject: 'Your visit',
          body: 'See you on Tuesday at ten.',
        }),
      ),
      answer('Email sent.'),
    );
    const { runId, pending } = await pausedRun(admin.agent);

    const detail = await operator.agent.get(`/api/runs/${runId}`).expect(200);
    const step = (detail.body.steps as PublicStep[]).find((s) => s.status === 'pending')!;

    expect(step.approval).toEqual({ allowed: false, message: 'Only admins may use this tool.' });

    const res = await decide(operator.agent, pending[0]!.id, { decision: 'approve' }).expect(403);

    expect(res.body).toMatchObject({ code: 'TOOL_FORBIDDEN' });
    expect((await RunStep.findByPk(pending[0]!.id))!.status).toBe('pending');

    await decide(operator.agent, pending[0]!.id, { decision: 'reject' }).expect(200);
    expect((await settled(admin.agent, runId)).run.status).toBe('completed');
  });

  it('re-checks the starter’s access when the call runs: a tool switched off meanwhile is denied', async () => {
    const workspace = await createWorkspace();
    const starter = await member(workspace, 'operator');
    const admin = await member(workspace, 'admin');
    const jane = await createContact(workspace);

    llm.script(
      calls(toolUse('create_task', { reason: 'Callback', title: 'Call', contactId: jane.id })),
      answer('I could not create the task.'),
    );
    const { runId, pending } = await pausedRun(starter.agent);

    await ToolPolicy.create({
      workspaceId: workspace.id,
      toolName: 'create_task',
      enabled: true,
      allowedRoles: ['admin'],
    });

    const res = await decide(admin.agent, pending[0]!.id, { decision: 'approve' }).expect(200);

    expect(res.body.step).toMatchObject({ status: 'denied', error: { code: 'TOOL_FORBIDDEN' } });
    expect(await Task.count()).toBe(0);
    expect((await settled(starter.agent, runId)).run.status).toBe('completed');
  });

  it('keeps workspaces apart', async () => {
    const workspace = await createWorkspace('One');
    const other = await createWorkspace('Two');
    const starter = await member(workspace, 'operator');
    const outsider = await member(other, 'admin');
    const jane = await createContact(workspace);

    llm.script(
      calls(toolUse('create_task', { reason: 'Callback', title: 'Call', contactId: jane.id })),
    );
    const { pending } = await pausedRun(starter.agent);

    await decide(outsider.agent, pending[0]!.id, { decision: 'approve' }).expect(404);
    await decide(outsider.agent, 'not-a-uuid', { decision: 'approve' }).expect(404);

    const list = await outsider.agent.get('/api/approvals').expect(200);

    expect(list.body).toMatchObject({ items: [], counts: { pending: 0 } });
  });
});

describe('the approvals queue', () => {
  it('lists pending actions oldest first, and decided ones with who decided', async () => {
    const workspace = await createWorkspace();
    const { agent, user } = await member(workspace, 'operator');
    const jane = await createContact(workspace);

    llm.script(
      calls(toolUse('create_task', { reason: 'First', title: 'First', contactId: jane.id })),
    );
    const first = await pausedRun(agent, 'First task');

    llm.script(
      calls(toolUse('create_task', { reason: 'Second', title: 'Second', contactId: jane.id })),
    );
    const second = await pausedRun(agent, 'Second task');

    const pending = await agent.get('/api/approvals').expect(200);

    expect(pending.body.items.map((i: { run: { prompt: string } }) => i.run.prompt)).toEqual([
      'First task',
      'Second task',
    ]);
    expect(pending.body.items[0].run).not.toHaveProperty('conversation');

    llm.script(answer('Done.'));
    await decide(agent, first.pending[0]!.id, { decision: 'approve', note: 'Fine' }).expect(200);
    await settled(agent, first.runId);
    await agent.post(`/api/runs/${second.runId}/cancel`).expect(200);

    const after = await agent.get('/api/approvals').expect(200);

    expect(after.body).toMatchObject({ items: [], counts: { pending: 0, approved: 1 } });

    const decided = await agent.get('/api/approvals?view=decided').expect(200);

    expect(decided.body.items).toHaveLength(1);
    expect(decided.body.items[0].step).toMatchObject({
      decision: { decision: 'approved', by: { name: user.name }, note: 'Fine' },
    });
  });

  it('refuses decisions on runs that stopped waiting, and validates the body', async () => {
    const workspace = await createWorkspace();
    const { agent } = await member(workspace, 'operator');
    const jane = await createContact(workspace);

    llm.script(
      calls(toolUse('create_task', { reason: 'Callback', title: 'Call', contactId: jane.id })),
    );
    const { runId, pending } = await pausedRun(agent);

    await decide(agent, pending[0]!.id, { decision: 'maybe' }).expect(400);
    await decide(agent, pending[0]!.id, { decision: 'reject', note: 'x'.repeat(501) }).expect(400);

    await agent.post(`/api/runs/${runId}/cancel`).expect(200);

    const res = await decide(agent, pending[0]!.id, { decision: 'approve' }).expect(409);

    expect(res.body.code).toBe('RUN_NOT_PAUSED');
    expect((await Run.findByPk(runId))!.status).toBe('cancelled');
  });
});
