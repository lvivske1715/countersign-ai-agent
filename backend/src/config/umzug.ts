import path from 'node:path';
import { SequelizeStorage, Umzug } from 'umzug';
import { sequelize } from './database';

const srcRoot = path.resolve(__dirname, '..');

const toName = (filepath: string) => path.basename(filepath).replace(/\.js$/, '.ts');

export const migrator = new Umzug({
  migrations: {
    glob: ['migrations/*.{ts,js}', { cwd: srcRoot, ignore: ['**/*.d.ts'] }],
    resolve: ({ path: filepath, context }) => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const migration = require(filepath!);

      return {
        name: toName(filepath!),
        up: async () => migration.up({ context }),
        down: async () => migration.down({ context }),
      };
    },
  },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize, tableName: 'SequelizeMeta' }),
  logger: console,
});

export const seeder = new Umzug({
  migrations: {
    glob: ['seeders/*.{ts,js}', { cwd: srcRoot, ignore: ['**/*.d.ts'] }],
    resolve: ({ path: filepath, context }) => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const seed = require(filepath!);

      return {
        name: toName(filepath!),
        up: async () => seed.up({ context }),
        down: async () => seed.down({ context }),
      };
    },
  },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize, tableName: 'SequelizeData' }),
  logger: console,
});

export type Migration = typeof migrator._types.migration;
export type Seeder = typeof seeder._types.migration;
