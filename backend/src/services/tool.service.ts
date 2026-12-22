import type { Transaction } from 'sequelize';
import { ZodError } from 'zod';
import type { StepStatus } from '../constants/agent';
import { hasPermission, type UserRole } from '../constants/roles';
import { TOOL_ROLES, type ToolAccessDenial, type ToolRole } from '../constants/tools';
import { sequelize, ToolPolicy, User, type Workspace } from '../models';
import { findTool, TOOLS, toolInputSchema } from '../tools/registry';
import type { ToolContext, ToolDefinition } from '../tools/types';
import { HttpError } from '../utils/HttpError';

export interface EffectivePolicy {
  enabled: boolean;
  allowedRoles: ToolRole[];
  /** True when an admin changed this tool's access from the defaults. */
  customized: boolean;
  updatedAt: Date | null;
}

export type ToolAccess =
  { allowed: true } | { allowed: false; reason: ToolAccessDenial; message: string };

const ROLE_NAMES: Record<ToolRole, string> = { admin: 'admins', operator: 'operators' };

function effectivePolicy(tool: ToolDefinition, row?: ToolPolicy): EffectivePolicy {
  if (!row) {
    return {
      enabled: true,
      allowedRoles: [...tool.defaultRoles],
      customized: false,
      updatedAt: null,
    };
  }

  return {
    enabled: row.enabled,
    allowedRoles: TOOL_ROLES.filter((role) => row.allowedRoles.includes(role)),
    customized: true,
    updatedAt: row.updatedAt,
  };
}

async function loadPolicies(workspaceId: string, transaction?: Transaction) {
  const rows = await ToolPolicy.findAll({ where: { workspaceId }, transaction });

  return new Map(rows.map((row) => [row.toolName, row]));
}

async function loadPolicy(workspaceId: string, tool: ToolDefinition, transaction?: Transaction) {
  const row = await ToolPolicy.findOne({
    where: { workspaceId, toolName: tool.name },
    transaction,
  });

  return effectivePolicy(tool, row ?? undefined);
}

/** The per-tool permission rule: run permission, then the tool's switch, then its allowed roles. */
export function evaluateAccess(role: UserRole, policy: EffectivePolicy): ToolAccess {
  if (!hasPermission(role, 'runs:create')) {
    return {
      allowed: false,
      reason: 'NO_RUN_PERMISSION',
      message: 'Your role can’t start agent runs, so it can’t use tools.',
    };
  }

  if (!policy.enabled) {
    return {
      allowed: false,
      reason: 'TOOL_DISABLED',
      message: 'An admin has switched this tool off.',
    };
  }

  if (!(policy.allowedRoles as readonly UserRole[]).includes(role)) {
    const who = policy.allowedRoles.map((r) => ROLE_NAMES[r]).join(' and ');

    return {
      allowed: false,
      reason: 'ROLE_NOT_ALLOWED',
      message: who ? `Only ${who} may use this tool.` : 'No role may use this tool.',
    };
  }

  return { allowed: true };
}

export function getToolOrThrow(name: string) {
  const tool = findTool(name);

  if (!tool) {
    throw new HttpError(404, `There is no tool called “${name}”`, 'TOOL_NOT_FOUND', { tool: name });
  }

  return tool;
}

export interface ToolView {
  name: string;
  title: string;
  description: string;
  category: ToolDefinition['category'];
  kind: ToolDefinition['kind'];
  requiresApproval: boolean;
  defaultRoles: ToolRole[];
  inputSchema: Record<string, unknown>;
  example: unknown;
  policy: EffectivePolicy;
  access: ToolAccess;
}

async function safeExample(tool: ToolDefinition, ctx: ToolContext) {
  try {
    return await tool.example(ctx);
  } catch {
    return {};
  }
}

async function toToolView(tool: ToolDefinition, ctx: ToolContext, policy: EffectivePolicy) {
  return {
    name: tool.name,
    title: tool.title,
    description: tool.description,
    category: tool.category,
    kind: tool.kind,
    requiresApproval: tool.kind === 'write',
    defaultRoles: [...tool.defaultRoles],
    inputSchema: toolInputSchema(tool),
    example: await safeExample(tool, ctx),
    policy,
    access: evaluateAccess(ctx.user.role, policy),
  } satisfies ToolView;
}

export async function toolAccessFor(user: User, workspace: Workspace) {
  const rows = await loadPolicies(workspace.id);

  return new Map(
    TOOLS.map((tool) => [
      tool.name,
      evaluateAccess(user.role, effectivePolicy(tool, rows.get(tool.name))),
    ]),
  );
}

export async function listTools(user: User, workspace: Workspace) {
  const rows = await loadPolicies(workspace.id);
  const ctx = { user, workspace };

  return Promise.all(
    TOOLS.map((tool) => toToolView(tool, ctx, effectivePolicy(tool, rows.get(tool.name)))),
  );
}

export interface UpdatePolicyInput {
  enabled: boolean;
  allowedRoles: ToolRole[];
}

export async function updatePolicy(
  user: User,
  workspace: Workspace,
  name: string,
  input: UpdatePolicyInput,
) {
  const tool = getToolOrThrow(name);
  const allowedRoles = TOOL_ROLES.filter((role) => input.allowedRoles.includes(role));

  const where = { workspaceId: workspace.id, toolName: tool.name };
  const matchesDefaults =
    input.enabled &&
    allowedRoles.length === tool.defaultRoles.length &&
    tool.defaultRoles.every((role) => allowedRoles.includes(role));

  // Back to the defaults means no override at all, so later changes to the defaults apply here.
  if (matchesDefaults) {
    await ToolPolicy.destroy({ where });

    return toToolView(tool, { user, workspace }, effectivePolicy(tool));
  }

  const [row] = await ToolPolicy.findOrBuild({ where });

  row.set({ enabled: input.enabled, allowedRoles, updatedById: user.id });
  await row.save();

  return toToolView(tool, { user, workspace }, effectivePolicy(tool, row));
}

/** The caller's role as stored right now, or null if they left the workspace or were deactivated. */
async function currentRole(ctx: ToolContext) {
  const user = await User.findOne({
    attributes: ['role'],
    where: { id: ctx.user.id, workspaceId: ctx.workspace.id, isActive: true },
    transaction: ctx.transaction,
  });

  return user?.role ?? null;
}

/**
 * Throws unless `ctx.user` may call `name` in `ctx.workspace` right now. Role and policy are both
 * read from the database here rather than trusted from the caller, so this holds for any caller:
 * an HTTP request, or an agent run that started before an admin changed something.
 */
export async function authorizeTool(ctx: ToolContext, name: string) {
  const tool = getToolOrThrow(name);
  const [role, policy] = await Promise.all([
    currentRole(ctx),
    loadPolicy(ctx.workspace.id, tool, ctx.transaction),
  ]);
  const access: ToolAccess = role
    ? evaluateAccess(role, policy)
    : {
        allowed: false,
        reason: 'ACCOUNT_INACTIVE',
        message: 'This account is no longer active in the workspace.',
      };

  if (!access.allowed) {
    throw new HttpError(403, access.message, 'TOOL_FORBIDDEN', {
      tool: tool.name,
      reason: access.reason,
    });
  }

  return tool;
}

function parseInput(tool: ToolDefinition, rawInput: unknown) {
  try {
    return tool.input.parse(rawInput ?? {});
  } catch (error) {
    if (error instanceof ZodError) {
      throw new HttpError(
        400,
        `The input doesn’t match ${tool.name}: ${error.issues
          .map((i) => (i.path.length ? `${i.path.join('.')}: ${i.message}` : i.message))
          .join('; ')}`,
        'TOOL_INPUT_INVALID',
        {
          tool: tool.name,
          issues: error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
        },
      );
    }

    throw error;
  }
}

export interface PreparedCall {
  tool: ToolDefinition;
  input: unknown;
  summary: string;
}

/** Authorizes and validates a call, and describes it, without running it. */
export async function prepareToolCall(
  ctx: ToolContext,
  name: string,
  rawInput: unknown,
): Promise<PreparedCall> {
  const tool = await authorizeTool(ctx, name);
  const input = parseInput(tool, rawInput);

  return { tool, input, summary: await tool.describe(ctx, input) };
}

interface ExecuteOptions {
  /**
   * Set only by the approvals flow, after a person with `approvals:decide` said yes. Without it,
   * a write tool refuses to run: there is no code path that changes data unapproved.
   */
  approved?: boolean;
}

export async function runPrepared(ctx: ToolContext, { tool, input }: PreparedCall) {
  return sequelize.transaction({ transaction: ctx.transaction ?? null }, (transaction) =>
    tool.run({ ...ctx, transaction }, input),
  );
}

export function toolFailure(error: unknown): {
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

export async function executeTool(
  ctx: ToolContext,
  name: string,
  rawInput: unknown,
  { approved = false }: ExecuteOptions = {},
) {
  const prepared = await prepareToolCall(ctx, name, rawInput);

  if (prepared.tool.kind === 'write' && !approved) {
    throw new HttpError(
      409,
      'This tool changes data and needs a person to approve the call',
      'APPROVAL_REQUIRED',
      { tool: prepared.tool.name, summary: prepared.summary },
    );
  }

  return { ...prepared, output: await runPrepared(ctx, prepared) };
}

export type ToolTestResult =
  | { status: 'executed'; tool: string; summary: string; input: unknown; output: unknown }
  | { status: 'approval_required'; tool: string; summary: string; input: unknown };

/**
 * The tool tester: the same checks the agent's calls go through. Read tools run; write tools stop
 * at the point where a real run would wait for approval, so testing never changes data.
 */
export async function testTool(ctx: ToolContext, name: string, rawInput: unknown) {
  const prepared = await prepareToolCall(ctx, name, rawInput);

  if (prepared.tool.kind === 'write') {
    return {
      status: 'approval_required',
      tool: prepared.tool.name,
      summary: prepared.summary,
      input: prepared.input,
    } satisfies ToolTestResult;
  }

  const output = await runPrepared(ctx, prepared);

  return {
    status: 'executed',
    tool: prepared.tool.name,
    summary: prepared.summary,
    input: prepared.input,
    output,
  } satisfies ToolTestResult;
}
