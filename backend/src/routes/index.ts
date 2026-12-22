import { Router } from 'express';
import { sequelize } from '../models';
import { approvalsRouter } from './approvals.routes';
import { authRouter } from './auth.routes';
import { crmRouter } from './crm.routes';
import { runsRouter } from './runs.routes';
import { toolsRouter } from './tools.routes';
import { workspaceRouter } from './workspace.routes';

export const router = Router();

router.get('/health', async (_req, res) => {
  try {
    await sequelize.query('SELECT 1');
    res.json({ status: 'ok', db: 'ok' });
  } catch {
    res.status(503).json({ status: 'degraded', db: 'unreachable' });
  }
});

router.use('/auth', authRouter);
router.use('/workspace', workspaceRouter);
router.use('/tools', toolsRouter);
router.use('/runs', runsRouter);
router.use('/approvals', approvalsRouter);
router.use('/crm', crmRouter);
