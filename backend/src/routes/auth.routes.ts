import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { isTest } from '../config/env';
import * as auth from '../controllers/auth.controller';
import { requireAuth } from '../middlewares/auth';
import { validateBody } from '../middlewares/validate';

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skip: () => isTest,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Too many sign-in attempts. Try again in a few minutes.',
    code: 'RATE_LIMITED',
  },
});

export const authRouter = Router();

authRouter.post('/login', loginLimiter, validateBody(auth.loginSchema), auth.login);
authRouter.get('/me', requireAuth, auth.me);
authRouter.post('/logout', auth.logout);
