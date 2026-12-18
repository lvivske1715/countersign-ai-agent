import type { Request } from 'express';
import type { User, Workspace } from '../models';

export function getRequestContext(req: Request): { user: User; workspace: Workspace } {
  if (!req.user || !req.workspace) {
    throw new Error('getRequestContext() used on a route without requireAuth');
  }

  return { user: req.user, workspace: req.workspace };
}
