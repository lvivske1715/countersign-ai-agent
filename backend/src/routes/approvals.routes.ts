import { Router } from 'express';
import * as approvals from '../controllers/approvals.controller';
import { requireAuth, requirePermission } from '../middlewares/auth';
import { validateBody } from '../middlewares/validate';

export const approvalsRouter = Router();

approvalsRouter.use(requireAuth);
approvalsRouter.get('/', requirePermission('runs:read'), approvals.list);
approvalsRouter.post(
  '/:stepId/decision',
  requirePermission('approvals:decide'),
  validateBody(approvals.decideSchema),
  approvals.decide,
);
