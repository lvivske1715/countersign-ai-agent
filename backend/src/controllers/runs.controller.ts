import type { Request, Response } from 'express';
import { z } from 'zod';
import { RUN_LIMITS, RUN_STATUSES } from '../constants/agent';
import * as runService from '../services/run.service';
import { HttpError } from '../utils/HttpError';
import { getRequestContext } from '../utils/requestContext';

export const startRunSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(3, 'Describe the task in a few words')
    .max(RUN_LIMITS.promptMaxLength),
  spendLimitUsd: z.number().min(RUN_LIMITS.minLimitUsd).max(RUN_LIMITS.maxCapUsd).optional(),
});

export const listRunsQuerySchema = z.object({
  status: z.enum(RUN_STATUSES).optional(),
  mine: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

function runId(req: Request) {
  const parsed = z.uuid().safeParse(req.params.id);

  if (!parsed.success) {
    throw new HttpError(404, 'Run not found', 'RUN_NOT_FOUND');
  }

  return parsed.data;
}

export function config(req: Request, res: Response) {
  const { workspace } = getRequestContext(req);

  res.json(runService.getAgentConfig(workspace));
}

export async function list(req: Request, res: Response) {
  const { user, workspace } = getRequestContext(req);

  res.json(await runService.listRuns(user, workspace, listRunsQuerySchema.parse(req.query)));
}

export async function start(req: Request, res: Response) {
  const { user, workspace } = getRequestContext(req);
  const run = await runService.startRun(
    user,
    workspace,
    req.body as z.infer<typeof startRunSchema>,
  );

  res.status(201).json({ run });
}

export async function show(req: Request, res: Response) {
  const { user, workspace } = getRequestContext(req);

  res.json(await runService.getRun(user, workspace, runId(req)));
}

export async function cancel(req: Request, res: Response) {
  const { user, workspace } = getRequestContext(req);

  res.json(await runService.cancelRun(user, workspace, runId(req)));
}
