import { Router } from 'express';
import * as runs from '../controllers/runs.controller';
import { requireAuth, requirePermission } from '../middlewares/auth';
import { validateBody } from '../middlewares/validate';

export const runsRouter = Router();

runsRouter.use(requireAuth);
runsRouter.get('/config', requirePermission('runs:read'), runs.config);
runsRouter.get('/', requirePermission('runs:read'), runs.list);
runsRouter.post(
  '/',
  requirePermission('runs:create'),
  validateBody(runs.startRunSchema),
  runs.start,
);
runsRouter.get('/:id', requirePermission('runs:read'), runs.show);
runsRouter.post('/:id/cancel', requirePermission('runs:cancel'), runs.cancel);
