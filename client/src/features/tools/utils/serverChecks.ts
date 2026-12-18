import { ApiError, type ToolKind, type ToolTestResult } from '@/api';

export type CheckStatus = 'idle' | 'pass' | 'fail' | 'pause' | 'skip';

export interface ServerCheck {
  key: string;
  label: string;
  status: CheckStatus;
}

const BASE_CHECKS = [
  { key: 'session', label: 'Signed in, account active in this workspace' },
  { key: 'run', label: 'Role may start agent runs' },
  { key: 'enabled', label: 'Tool is switched on for this workspace' },
  { key: 'role', label: 'Role is allowed to use this tool' },
  { key: 'input', label: 'Input matches the schema, records belong to this workspace' },
];

function finalCheck(kind: ToolKind) {
  return kind === 'write'
    ? { key: 'approval', label: 'Waits for a person to approve the call' }
    : { key: 'approval', label: 'Read-only, so it runs without approval' };
}

/** Which check a server error stopped at, by the order the server runs them in. */
function failedIndex(error: ApiError) {
  const reason = error.details?.reason;

  if (error.code === 'UNAUTHENTICATED' || reason === 'ACCOUNT_INACTIVE') {
    return 0;
  }

  if (error.code === 'FORBIDDEN' || reason === 'NO_RUN_PERMISSION') {
    return 1;
  }

  if (reason === 'TOOL_DISABLED') {
    return 2;
  }

  if (reason === 'ROLE_NOT_ALLOWED') {
    return 3;
  }

  return 4;
}

export function serverChecks(
  kind: ToolKind,
  outcome: { result?: ToolTestResult; error?: unknown },
): ServerCheck[] {
  const checks = [...BASE_CHECKS, finalCheck(kind)];
  let statuses: CheckStatus[] = checks.map(() => 'idle');

  if (outcome.result) {
    statuses = checks.map((_, i) =>
      i < 5 ? 'pass' : outcome.result!.status === 'executed' ? 'pass' : 'pause',
    );
  } else if (outcome.error instanceof ApiError) {
    const failed = failedIndex(outcome.error);

    statuses = checks.map((_, i) => (i < failed ? 'pass' : i === failed ? 'fail' : 'skip'));
  }

  return checks.map((check, i) => ({ ...check, status: statuses[i]! }));
}
