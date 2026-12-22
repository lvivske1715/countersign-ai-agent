import 'dotenv/config';
import { z } from 'zod';
import { DEFAULT_AGENT_MODEL } from '../constants/agent';

const blankAsUnset = (value: unknown) => (value === '' ? undefined : value);

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  SESSION_TTL_DAYS: z.coerce.number().int().positive().default(7),
  CLIENT_URL: z.url().default('http://localhost:3000'),
  COOKIE_SECURE: z.preprocess(blankAsUnset, z.enum(['true', 'false']).optional()),
  DEMO_PASSWORD: z.string().min(8).default('demo-password'),
  // Read by the Anthropic SDK itself; checked here only to tell the app whether runs can start.
  ANTHROPIC_API_KEY: z.preprocess(blankAsUnset, z.string().optional()),
  ANTHROPIC_AUTH_TOKEN: z.preprocess(blankAsUnset, z.string().optional()),
  AGENT_MODEL: z.string().min(1).default(DEFAULT_AGENT_MODEL),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:');

  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }

  process.exit(1);
}

export const env = {
  ...parsed.data,
  COOKIE_SECURE: parsed.data.COOKIE_SECURE
    ? parsed.data.COOKIE_SECURE === 'true'
    : parsed.data.NODE_ENV === 'production',
};
export const isProd = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';
