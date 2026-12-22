import type { Run, RunStep } from './runs';

export type ApprovalView = 'pending' | 'decided';
export type Decision = 'approve' | 'reject';

export interface ApprovalItem {
  step: RunStep;
  run: Run;
}

export interface ApprovalsResponse {
  items: ApprovalItem[];
  counts: { pending: number; approved: number; rejected: number };
}

export interface DecideInput {
  stepId: string;
  runId: string;
  decision: Decision;
  note?: string;
}

export interface DecideResponse {
  step: RunStep;
  run: Run;
  resumed: boolean;
}
