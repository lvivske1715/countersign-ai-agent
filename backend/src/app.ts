import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env, isProd } from './config/env';
import { failInterruptedRuns } from './agent/runner';
import { errorHandler, notFound } from './middlewares/errorHandler';
import { sequelize } from './models';
import { router } from './routes';

export const app = express();

if (isProd) {
  app.set('trust proxy', 1);
}

app.use(helmet({ referrerPolicy: { policy: 'strict-origin-when-cross-origin' } }));
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.use('/api', router);

app.use(notFound);
app.use(errorHandler);

async function start() {
  await sequelize.authenticate();
  console.log('Database connected');

  const interrupted = await failInterruptedRuns();

  if (interrupted) {
    console.log(`Marked ${interrupted} interrupted run(s) as failed`);
  }

  app.listen(env.PORT, () => {
    console.log(`🚀 API running on port ${env.PORT}`);
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
