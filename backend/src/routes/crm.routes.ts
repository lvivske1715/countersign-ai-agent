import { Router } from 'express';
import * as crm from '../controllers/crm.controller';
import { requireAuth, requirePermission } from '../middlewares/auth';

export const crmRouter = Router();

crmRouter.use(requireAuth, requirePermission('workspace:read'));
crmRouter.get('/contacts', crm.contacts);
crmRouter.get('/tasks', crm.tasks);
crmRouter.get('/bookings', crm.bookings);
crmRouter.get('/bookings/openings', crm.openings);
crmRouter.get('/emails', crm.emails);
