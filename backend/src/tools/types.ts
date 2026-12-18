import type { Transaction } from 'sequelize';
import type { z } from 'zod';
import type { ToolCategory, ToolKind, ToolRole } from '../constants/tools';
import type { User, Workspace } from '../models';

export interface ToolContext {
  /** The person the call acts for. Their current role is checked before every call. */
  user: User;
  workspace: Workspace;
  transaction?: Transaction;
}

export interface ToolDefinition<Schema extends z.ZodType = z.ZodType> {
  /** Stable snake_case id: what the model calls and what policies refer to. */
  name: string;
  title: string;
  /** Written for the model: when to use the tool and what it returns. */
  description: string;
  category: ToolCategory;
  /** `write` tools change data and never run without a human approval. */
  kind: ToolKind;
  defaultRoles: readonly ToolRole[];
  input: Schema;
  /** A realistic input built from this workspace's data, for the tool tester. */
  example(ctx: ToolContext): Promise<z.input<Schema>>;
  /** One plain-English line about what this call will do, shown in logs and approvals. */
  describe(ctx: ToolContext, input: z.output<Schema>): Promise<string>;
  run(ctx: ToolContext, input: z.output<Schema>): Promise<Record<string, unknown>>;
}

export function defineTool<Schema extends z.ZodType>(tool: ToolDefinition<Schema>) {
  return tool;
}
