export type ApiErrorBody = {
  message?: string;
  code?: string;
  details?: Record<string, unknown>;
  issues?: { path: string; message: string }[];
};
