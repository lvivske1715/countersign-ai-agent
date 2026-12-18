import type { UserRole } from './auth';

export type ToolKind = 'read' | 'write';
export type ToolCategory = 'crm' | 'calendar' | 'email';
export type ToolRole = Extract<UserRole, 'admin' | 'operator'>;
export type ToolAccessDenial =
  'ACCOUNT_INACTIVE' | 'NO_RUN_PERMISSION' | 'TOOL_DISABLED' | 'ROLE_NOT_ALLOWED';

export type ToolAccess =
  { allowed: true } | { allowed: false; reason: ToolAccessDenial; message: string };

export interface ToolPolicy {
  enabled: boolean;
  allowedRoles: ToolRole[];
  customized: boolean;
  updatedAt: string | null;
}

export interface JsonSchemaProperty {
  type?: string;
  format?: string;
  description?: string;
  enum?: string[];
  default?: unknown;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
}

export interface ToolInputSchema {
  type: 'object';
  properties: Record<string, JsonSchemaProperty>;
  required?: string[];
}

export interface Tool {
  name: string;
  title: string;
  description: string;
  category: ToolCategory;
  kind: ToolKind;
  requiresApproval: boolean;
  defaultRoles: ToolRole[];
  inputSchema: ToolInputSchema;
  example: Record<string, unknown>;
  policy: ToolPolicy;
  access: ToolAccess;
}

export interface ToolsResponse {
  tools: Tool[];
}

export interface UpdateToolPolicyInput {
  name: string;
  enabled: boolean;
  allowedRoles: ToolRole[];
}

export type ToolTestResult =
  | { status: 'executed'; tool: string; summary: string; input: unknown; output: unknown }
  | { status: 'approval_required'; tool: string; summary: string; input: unknown };
