import { databaseUrl, sequelize } from '../config/database';
import { migrator, seeder } from '../config/umzug';
import '../models';

async function main() {
  const [target, action] = process.argv.slice(2);
  const runner = target === 'seed' ? seeder : target === 'migrate' ? migrator : null;

  if (!runner || !['up', 'down'].includes(action ?? '')) {
    console.error('Usage: tsx src/scripts/db.ts <migrate|seed> <up|down>');
    process.exit(1);
  }

  console.log(`Using database host: ${new URL(databaseUrl).host}`);

  if (action === 'up') {
    await runner.up();
  } else {
    await runner.down();
  }

  await sequelize.close();
}

main().catch(async (err) => {
  console.error(err);
  await sequelize.close();
  process.exit(1);
});
