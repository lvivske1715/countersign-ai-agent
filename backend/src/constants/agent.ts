/** Every run uses this model unless AGENT_MODEL overrides it. */
export const DEFAULT_AGENT_MODEL = 'claude-opus-5-5';

export const RUN_STATUSES = [
  'running',
  'awaiting_approval',
  'completed',
  'failed',
  'cancelled',
  'budget_exceeded',
] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];

/** Statuses a run can still leave: the ones a cancel applies to. */
export const ACTIVE_RUN_STATUSES = ['running', 'awaiting_approval'] as const satisfies RunStatus[];

/** `model`: one call to Claude. `tool`: one tool call it asked for. `notice`: why the run stopped. */
export const STEP_KINDS = ['model', 'tool', 'notice'] as const;
export type StepKind = (typeof STEP_KINDS)[number];

/**
 * `pending`: a write tool waiting for a person. `denied`: the server's permission check refused
 * the call. `skipped`: never ran because the run ended first.
 */
export const STEP_STATUSES = ['ok', 'error', 'denied', 'pending', 'skipped'] as const;
export type StepStatus = (typeof STEP_STATUSES)[number];

/** Money is stored in micro-dollars (1 USD = 1,000,000) so sums stay exact integers. */
export const MICROS_PER_USD = 1_000_000;

export const RUN_LIMITS = {
  /** A workspace's per-run cap when an admin hasn't set one. */
  defaultCapUsd: 0.5,
  minLimitUsd: 0.1,
  maxCapUsd: 10,
  /** Model calls per run: a backstop for loops, far above what a normal task needs. */
  maxModelTurns: 12,
  /** Output ceiling of one model call; lowered further when the remaining budget can't pay it. */
  maxOutputTokens: 8_000,
  /** Below this many affordable output tokens a call isn't worth making: the run stops. */
  minOutputTokens: 1_024,
  /** Runs one workspace may have going at the same time. */
  maxConcurrentRuns: 3,
  promptMaxLength: 2_000,
} as const;

/** USD per million tokens. Cache writes are the 5-minute TTL rate (1.25x input). */
export interface ModelPrice {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
}

export const MODEL_PRICES: Record<string, ModelPrice> = {
  'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  'claude-opus-5': { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
  'claude-opus-4-8': { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
  'claude-sonnet-5-5': { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  'claude-sonnet-5': { input: 2, output: 10, cacheRead: 0.2, cacheWrite: 2.5 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
};

/**
 * A model missing from the table (say, a fallback the API picked) is charged at the highest
 * rates in it, so an unknown price can only make the run stop early, never overspend.
 */
export const UNKNOWN_MODEL_PRICE: ModelPrice = {
  input: Math.max(...Object.values(MODEL_PRICES).map((p) => p.input)),
  output: Math.max(...Object.values(MODEL_PRICES).map((p) => p.output)),
  cacheRead: Math.max(...Object.values(MODEL_PRICES).map((p) => p.cacheRead)),
  cacheWrite: Math.max(...Object.values(MODEL_PRICES).map((p) => p.cacheWrite)),
};
