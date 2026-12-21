import type { Request, Response } from 'express';
import { z } from 'zod';
import { RUN_LIMITS } from '../constants/agent';
import * as runService from '../services/run.service';
import * as workspaceService from '../services/workspace.service';
import { getRequestContext } from '../utils/requestContext';

export async function members(req: Request, res: Response) {
  const { workspace } = getRequestContext(req);

  res.json({ members: await workspaceService.listMembers(workspace.id) });
}

export function roles(_req: Request, res: Response) {
  res.json(workspaceService.getRoleMatrix());
}

export const spendCapSchema = z.object({
  runSpendCapUsd: z.number().min(RUN_LIMITS.minLimitUsd).max(RUN_LIMITS.maxCapUsd),
});

export async function updateSpendCap(req: Request, res: Response) {
  const { workspace } = getRequestContext(req);
  const { runSpendCapUsd } = req.body as z.infer<typeof spendCapSchema>;

  await runService.updateSpendCap(workspace, runSpendCapUsd);
  res.json({ workspace: workspaceService.toPublicWorkspace(workspace) });
}
