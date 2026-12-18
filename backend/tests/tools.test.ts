import type { Agent } from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import type { UserRole } from '../src/constants/roles';
import { sequelize, Task, ToolPolicy, type User, type Workspace } from '../src/models';
import { authorizeTool, executeTool } from '../src/services/tool.service';
import { TOOLS } from '../src/tools/registry';
import { HttpError } from '../src/utils/HttpError';
import { createContact, createUser, createWorkspace, resetDatabase, signIn } from './helpers';

beforeEach(resetDatabase);
afterAll(() => sequelize.close());

interface ToolBody {
  name: string;
  kind: 'read' | 'write';
  requiresApproval: boolean;
  policy: { enabled: boolean; allowedRoles: string[]; customized: boolean };
  access: { allowed: boolean; reason?: string };
}

async function setup(role: UserRole = 'operator') {
  const workspace = await createWorkspace();
  const user = await createUser(workspace, role);

  return { workspace, user, agent: await signIn(user) };
}

const errorCode = (promise: Promise<unknown>) =>
  promise.then(
    () => 'resolved',
    (error: unknown) => (error instanceof HttpError ? error.code : String(error)),
  );

const accessByTool = async (agent: Agent) => {
  const res = await agent.get('/api/tools').expect(200);

  return Object.fromEntries(
    (res.body.tools as ToolBody[]).map((tool) => [tool.name, tool.access]),
  ) as Record<string, ToolBody['access']>;
};

describe('tool catalog', () => {
  it('lists every tool with its kind, and marks exactly the write tools as needing approval', async () => {
    const { agent } = await setup('admin');
    const res = await agent.get('/api/tools').expect(200);
    const tools = res.body.tools as ToolBody[];

    expect(tools.map((t) => t.name)).toEqual(TOOLS.map((t) => t.name));
    expect(tools.filter((t) => t.requiresApproval).map((t) => t.name)).toEqual([
      'create_task',
      'book_slot',
      'send_email',
    ]);
    expect(tools.every((t) => t.requiresApproval === (t.kind === 'write'))).toBe(true);
  });

  it('reports what each role may use', async () => {
    const admin = await accessByTool((await setup('admin')).agent);
    const operator = await accessByTool((await setup('operator')).agent);
    const viewer = await accessByTool((await setup('viewer')).agent);

    expect(Object.values(admin).every((a) => a.allowed)).toBe(true);
    expect(operator.send_email).toMatchObject({ allowed: false, reason: 'ROLE_NOT_ALLOWED' });
    expect(operator.book_slot).toMatchObject({ allowed: true });
    expect(Object.values(viewer).every((a) => a.reason === 'NO_RUN_PERMISSION')).toBe(true);
  });
});

describe('per-tool permission check on the server', () => {
  it('refuses a tool the role is not granted, even with valid input', async () => {
    const { workspace, agent } = await setup('operator');
    const contact = await createContact(workspace);
    const input = { contactId: contact.id, subject: 'Hello', body: 'A message long enough.' };

    const res = await agent.post('/api/tools/send_email/test').send({ input }).expect(403);

    expect(res.body).toMatchObject({
      code: 'TOOL_FORBIDDEN',
      details: { tool: 'send_email', reason: 'ROLE_NOT_ALLOWED' },
    });
  });

  it('refuses viewers at the route and again inside the tool check', async () => {
    const { workspace, user, agent } = await setup('viewer');

    const res = await agent
      .post('/api/tools/search_contacts/test')
      .send({ input: { query: 'a' } })
      .expect(403);

    expect(res.body.code).toBe('FORBIDDEN');

    await expect(errorCode(authorizeTool({ user, workspace }, 'search_contacts'))).resolves.toBe(
      'TOOL_FORBIDDEN',
    );
  });

  it('applies a role change to the next call without a new session', async () => {
    const { workspace, user } = await setup('operator');
    const staleUser = user; // what a long-running agent run would still be holding

    await expect(
      authorizeTool({ user: staleUser, workspace }, 'create_task'),
    ).resolves.toBeTruthy();

    await user.update({ role: 'viewer' });

    await expect(
      errorCode(authorizeTool({ user: staleUser, workspace }, 'create_task')),
    ).resolves.toBe('TOOL_FORBIDDEN');
  });

  it('refuses deactivated accounts', async () => {
    const { workspace, user } = await setup('admin');

    await user.update({ isActive: false });

    await expect(authorizeTool({ user, workspace }, 'list_tasks')).rejects.toMatchObject({
      details: { reason: 'ACCOUNT_INACTIVE' },
    });
  });

  it('returns 404 for a tool that does not exist', async () => {
    const { agent } = await setup('admin');

    const res = await agent.post('/api/tools/delete_everything/test').send({}).expect(404);

    expect(res.body.code).toBe('TOOL_NOT_FOUND');
  });
});

describe('tool policies', () => {
  async function adminAndOperator() {
    const workspace = await createWorkspace();
    const admin = await createUser(workspace, 'admin');
    const operator = await createUser(workspace, 'operator');

    return { workspace, admin: await signIn(admin), operator: await signIn(operator) };
  }

  it('only lets admins change them', async () => {
    const { operator } = await adminAndOperator();

    const res = await operator
      .put('/api/tools/send_email/policy')
      .send({ enabled: true, allowedRoles: ['admin', 'operator'] })
      .expect(403);

    expect(res.body).toMatchObject({ code: 'FORBIDDEN', details: { permission: 'tools:manage' } });
  });

  it('switching a tool off blocks it for everyone, admins included', async () => {
    const { admin, operator } = await adminAndOperator();

    await admin
      .put('/api/tools/search_contacts/policy')
      .send({ enabled: false, allowedRoles: ['admin', 'operator'] })
      .expect(200);

    for (const agent of [admin, operator]) {
      const res = await agent
        .post('/api/tools/search_contacts/test')
        .send({ input: { query: 'x' } })
        .expect(403);

      expect(res.body.details.reason).toBe('TOOL_DISABLED');
    }
  });

  it('granting a tool to operators takes effect on their next call', async () => {
    const { workspace, admin, operator } = await adminAndOperator();
    const contact = await createContact(workspace);
    const input = { contactId: contact.id, subject: 'Hello', body: 'A message long enough.' };

    await operator.post('/api/tools/send_email/test').send({ input }).expect(403);

    const res = await admin
      .put('/api/tools/send_email/policy')
      .send({ enabled: true, allowedRoles: ['operator', 'admin', 'operator'] })
      .expect(200);

    expect(res.body.tool.policy).toMatchObject({
      allowedRoles: ['admin', 'operator'],
      customized: true,
    });

    await operator.post('/api/tools/send_email/test').send({ input }).expect(200);
  });

  it('drops the override when access is set back to the defaults', async () => {
    const { admin } = await adminAndOperator();
    const put = (body: object) => admin.put('/api/tools/book_slot/policy').send(body).expect(200);

    await put({ enabled: true, allowedRoles: ['admin'] });
    const res = await put({ enabled: true, allowedRoles: ['operator', 'admin'] });

    expect(res.body.tool.policy).toMatchObject({ customized: false, updatedAt: null });
    expect(await ToolPolicy.count()).toBe(0);
  });

  it('rejects roles that can never call tools', async () => {
    const { admin } = await adminAndOperator();

    const res = await admin
      .put('/api/tools/list_tasks/policy')
      .send({ enabled: true, allowedRoles: ['viewer'] })
      .expect(400);

    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('belongs to one workspace only', async () => {
    const { admin } = await adminAndOperator();
    const other = await setup('admin');

    await admin
      .put('/api/tools/list_tasks/policy')
      .send({ enabled: false, allowedRoles: [] })
      .expect(200);

    expect((await accessByTool(other.agent)).list_tasks).toMatchObject({ allowed: true });
  });
});

describe('running tools', () => {
  let workspace: Workspace;
  let user: User;
  let agent: Agent;

  beforeEach(async () => {
    ({ workspace, user, agent } = await setup('admin'));
  });

  it('runs read tools from the tester and returns their output', async () => {
    await createContact(workspace, 'Olivia Bennett');
    await createContact(workspace, 'Tom Hargreaves');

    const res = await agent
      .post('/api/tools/search_contacts/test')
      .send({ input: { query: 'benn' } })
      .expect(200);

    expect(res.body).toMatchObject({
      status: 'executed',
      summary: 'Search contacts for “benn”',
      output: { contacts: [{ name: 'Olivia Bennett' }] },
    });
  });

  it('stops write tools at approval in the tester, without changing data', async () => {
    const contact = await createContact(workspace, 'Olivia Bennett');

    const res = await agent
      .post('/api/tools/create_task/test')
      .send({ input: { title: 'Call back', contactId: contact.id, dueDate: '2027-01-05' } })
      .expect(200);

    expect(res.body).toMatchObject({
      status: 'approval_required',
      summary: 'Create task “Call back” for Olivia Bennett, due 2027-01-05',
    });
    expect(await Task.count()).toBe(0);
  });

  it('never runs a write tool without approval, from any caller', async () => {
    await expect(
      errorCode(executeTool({ user, workspace }, 'create_task', { title: 'Sneaky task' })),
    ).resolves.toBe('APPROVAL_REQUIRED');
    expect(await Task.count()).toBe(0);

    const { output } = await executeTool(
      { user, workspace },
      'create_task',
      { title: 'Approved task' },
      { approved: true },
    );

    expect(output).toMatchObject({ task: { title: 'Approved task', source: 'agent' } });
    expect(await Task.count({ where: { workspaceId: workspace.id, createdById: user.id } })).toBe(
      1,
    );
  });

  it('validates input against the tool schema', async () => {
    const res = await agent
      .post('/api/tools/create_task/test')
      .send({ input: { title: 'x', priority: 'urgent' } })
      .expect(400);

    expect(res.body.code).toBe('TOOL_INPUT_INVALID');
    expect(res.body.details.issues.map((i: { path: string }) => i.path)).toEqual([
      'title',
      'priority',
    ]);
  });

  it('cannot reach another workspace’s records', async () => {
    const foreign = await createContact(await createWorkspace('Other'), 'Not Yours');

    const res = await agent
      .post('/api/tools/send_email/test')
      .send({ input: { contactId: foreign.id, subject: 'Hello', body: 'A message long enough.' } })
      .expect(404);

    expect(res.body.code).toBe('CONTACT_NOT_FOUND');

    await expect(
      errorCode(
        executeTool(
          { user, workspace },
          'create_task',
          { title: 'Steal', contactId: foreign.id },
          { approved: true },
        ),
      ),
    ).resolves.toBe('CONTACT_NOT_FOUND');
    expect(await Task.count()).toBe(0);
  });
});
