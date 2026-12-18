import { execFileSync } from 'node:child_process';
import path from 'node:path';

export function setup() {
  const root = path.resolve(__dirname, '..');

  execFileSync(path.join(root, 'node_modules/.bin/tsx'), ['src/scripts/db.ts', 'migrate', 'up'], {
    cwd: root,
    env: process.env,
    stdio: 'pipe',
  });
}
