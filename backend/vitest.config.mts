import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';

config({ quiet: true });

const testEnv = {
  NODE_ENV: 'test',
  DATABASE_URL:
    process.env.TEST_DATABASE_URL ??
    'postgres://countersign:countersign@localhost:5546/countersign_test',
  JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long',
};

Object.assign(process.env, testEnv);

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/globalSetup.ts'],
    fileParallelism: false,
    testTimeout: 15_000,
    hookTimeout: 30_000,
    env: testEnv,
  },
});
