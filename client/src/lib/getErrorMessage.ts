import { ApiError } from '@/api/apiClient';

const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'That email and password don’t match an account.',
  ACCOUNT_INACTIVE: 'This account has been deactivated. Contact your workspace admin.',
  RATE_LIMITED: 'Too many attempts. Wait a few minutes and try again.',
  UNAUTHENTICATED: 'Your session has expired. Sign in again.',
  FORBIDDEN: 'Your role doesn’t allow this action.',
};

const UNKNOWN = 'Something went wrong. Please try again.';

export function getErrorMessage(error: unknown, fallback = UNKNOWN) {
  if (error instanceof ApiError) {
    return (error.code && MESSAGES[error.code]) || error.message || fallback;
  }

  if (error instanceof TypeError) {
    return 'Can’t reach the server. Check your connection and try again.';
  }

  if (error instanceof Error) {
    return error.message || fallback;
  }

  return fallback;
}
