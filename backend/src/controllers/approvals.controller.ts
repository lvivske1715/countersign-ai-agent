import type { Request, Response } from 'express';
import { z } from 'zod';
import { DECISION_NOTE_MAX_LENGTH, DECISIONS } from '../constants/agent';
import * as approvalService from '../services/approval.service';
import { HttpError } from '../utils/HttpError';
import { getRequestContext } from '../utils/requestContext';

export const listApprovalsQuerySchema = z.object({
  view: z.enum(approvalService.APPROVAL_VIEWS).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const decideSchema = z.object({
  decision: z.enum(DECISIONS),
  note: z.string().trim().max(DECISION_NOTE_MAX_LENGTH).optional(),
});

function stepId(req: Request) {
  const parsed = z.uuid().safeParse(req.params.stepId);

  if (!parsed.success) {
    throw new HttpError(404, 'Approval not found', 'APPROVAL_NOT_FOUND');
  }

  return parsed.data;
}

export async function list(req: Request, res: Response) {
  const { user, workspace } = getRequestContext(req);

  res.json(
    await approvalService.listApprovals(user, workspace, listApprovalsQuerySchema.parse(req.query)),
  );
}

export async function decide(req: Request, res: Response) {
  const { user, workspace } = getRequestContext(req);

  res.json(
    await approvalService.decide(
      user,
      workspace,
      stepId(req),
      req.body as z.infer<typeof decideSchema>,
    ),
  );
}
