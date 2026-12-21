import { Router } from 'express';
import * as workspace from '../controllers/workspace.controller';
import { requireAuth, requirePermission } from '../middlewares/auth';
import { validateBody } from '../middlewares/validate';

export const workspaceRouter = Router();

workspaceRouter.use(requireAuth);
workspaceRouter.get('/members', requirePermission('workspace:read'), workspace.members);
workspaceRouter.get('/roles', requirePermission('workspace:read'), workspace.roles);
workspaceRouter.put(
  '/spend-cap',
  requirePermission('budget:manage'),
  validateBody(workspace.spendCapSchema),
  workspace.updateSpendCap,
);
