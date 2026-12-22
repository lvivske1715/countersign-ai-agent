export type RunStatus =
  'running' | 'awaiting_approval' | 'completed' | 'failed' | 'cancelled' | 'budget_exceeded';

export type StepKind = 'model' | 'tool' | 'notice';
export type StepStatus = 'ok' | 'error' | 'denied' | 'pending' | 'rejected' | 'skipped';

export interface ApiErrorInfo {
  code: string;
  message: string;
}

export interface Run {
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
  /** Tools the model was given. */
  toolNames: string[];
  /** Distinct tools it actually called. */
  toolsUsed: string[];
  finalText: string | null;
  error: ApiErrorInfo | null;
  createdBy: { id: string; name: string } | null;
  createdAt: string;
  finishedAt: string | null;
}

export interface RunStep {
  id: string;
  position: number;
  turn: number;
  kind: StepKind;
  status: StepStatus;
  toolName: string | null;
  toolKind: 'read' | 'write' | null;
  /** The model's own one-line reason for a tool call. */
  reason: string | null;
  /** The tool's plain-English description of the call. */
  summary: string | null;
  input: unknown;
  output: unknown;
  error: ApiErrorInfo | null;
  text: string | null;
  thinking: string | null;
  stopReason: string | null;
  model: string | null;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  costUsd: number;
  durationMs: number;
  decision: StepDecision | null;
  approval: { allowed: boolean; message: string | null } | null;
  createdAt: string;
}

export interface StepDecision {
  decision: 'approved' | 'rejected';
  by: { id: string; name: string } | null;
  at: string;
  note: string | null;
}

export interface RunStats {
  total: number;
  byStatus: Record<RunStatus, number>;
  spentUsd: number;
}

export interface RunsResponse {
  runs: Run[];
  stats: RunStats;
}

export interface RunsParams {
  status?: RunStatus;
  mine?: boolean;
  limit?: number;
}

export interface RunDetail {
  run: Run;
  steps: RunStep[];
}

export interface AgentConfig {
  configured: boolean;
  model: string;
  price: { input: number; output: number; cacheRead: number; cacheWrite: number };
  spendCapUsd: number;
  minLimitUsd: number;
  maxCapUsd: number;
  maxModelTurns: number;
  maxOutputTokens: number;
  promptMaxLength: number;
}

export interface StartRunInput {
  prompt: string;
  spendLimitUsd?: number;
}
