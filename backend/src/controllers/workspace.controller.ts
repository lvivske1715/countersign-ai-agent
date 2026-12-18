import type { Request, Response } from 'express';
import * as workspaceService from '../services/workspace.service';
import { getRequestContext } from '../utils/requestContext';

export async function members(req: Request, res: Response) {
  const { workspace } = getRequestContext(req);

  res.json({ members: await workspaceService.listMembers(workspace.id) });
}

export function roles(_req: Request, res: Response) {
  res.json(workspaceService.getRoleMatrix());
}
