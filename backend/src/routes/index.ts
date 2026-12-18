import { Router } from 'express';
import { sequelize } from '../models';
import { authRouter } from './auth.routes';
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
