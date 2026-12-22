import type { CookieOptions, Request, Response } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { SESSION_COOKIE } from '../middlewares/auth';
import type { User, Workspace } from '../models';
import { loginWithPassword } from '../services/auth.service';
import { SESSION_TTL_MS } from '../services/token.service';
import { permissionsOf, toPublicUser } from '../services/user.service';
import { toPublicWorkspace } from '../services/workspace.service';
import { getRequestContext } from '../utils/requestContext';

export const loginSchema = z.object({
  email: z.email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password').max(200),
});

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: 'lax',
  path: '/',
};

function toSession(user: User, workspace: Workspace) {
  return {
    user: toPublicUser(user),
    workspace: toPublicWorkspace(workspace),
    permissions: permissionsOf(user),
  };
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body as z.infer<typeof loginSchema>;
  const { user, token } = await loginWithPassword(email, password);

  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SESSION_TTL_MS });
  res.json(toSession(user, user.workspace!));
}

export function me(req: Request, res: Response) {
  const { user, workspace } = getRequestContext(req);

  res.json(toSession(user, workspace));
}

export function logout(_req: Request, res: Response) {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
  res.status(204).end();
}
