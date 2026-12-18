import { Router } from 'express';
import * as tools from '../controllers/tools.controller';
import { requireAuth, requirePermission } from '../middlewares/auth';
import { validateBody } from '../middlewares/validate';

export const toolsRouter = Router();

toolsRouter.use(requireAuth);
toolsRouter.get('/', requirePermission('workspace:read'), tools.list);
toolsRouter.put(
  '/:name/policy',
  requirePermission('tools:manage'),
  validateBody(tools.updatePolicySchema),
  tools.updatePolicy,
);
toolsRouter.post(
  '/:name/test',
  requirePermission('runs:create'),
  validateBody(tools.testToolSchema),
  tools.test,
);
