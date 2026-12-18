import type { NextFunction, Request, Response } from 'express';
import { hasPermission, type Permission } from '../constants/roles';
import { User, Workspace } from '../models';
import { verifySessionToken } from '../services/token.service';
import { HttpError } from '../utils/HttpError';

export const SESSION_COOKIE = 'countersign_session';

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[SESSION_COOKIE] as string | undefined;
  const session = token ? verifySessionToken(token) : null;

  if (!session) {
    throw new HttpError(401, 'Not authenticated', 'UNAUTHENTICATED');
  }

  const user = await User.findByPk(session.sub, {
    include: [{ model: Workspace, as: 'workspace' }],
  });

  if (!user || !user.isActive || !user.workspace || user.workspaceId !== session.ws) {
    throw new HttpError(401, 'Not authenticated', 'UNAUTHENTICATED');
  }

  req.user = user;
  req.workspace = user.workspace;
  next();
}

/** Checks the caller's current role (reloaded from the database) against the permission matrix. */
export function requirePermission(permission: Permission) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !hasPermission(req.user.role, permission)) {
      throw new HttpError(403, 'You do not have permission to do this', 'FORBIDDEN', {
        permission,
      });
    }

    next();
  };
}
