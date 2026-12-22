import { DataTypes } from 'sequelize';
import type { Migration } from '../config/umzug';

export const up: Migration = async ({ context: qi }) => {
  await qi.sequelize.query(
    `ALTER TYPE "enum_run_steps_status" ADD VALUE IF NOT EXISTS 'rejected' AFTER 'pending'`,
  );

  await qi.addColumn('run_steps', 'decided_by_id', {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
    onDelete: 'SET NULL',
  });
  await qi.addColumn('run_steps', 'decided_at', { type: DataTypes.DATE, allowNull: true });
  await qi.addColumn('run_steps', 'decision_note', { type: DataTypes.TEXT, allowNull: true });

  await qi.addIndex('run_steps', ['status']);
  await qi.addIndex('run_steps', ['decided_at']);
};

export const down: Migration = async ({ context: qi }) => {
  await qi.removeIndex('run_steps', ['decided_at']);
  await qi.removeIndex('run_steps', ['status']);
  await qi.removeColumn('run_steps', 'decision_note');
  await qi.removeColumn('run_steps', 'decided_at');
  await qi.removeColumn('run_steps', 'decided_by_id');

  // Postgres can't drop an enum value, so the type is rebuilt.
  await qi.sequelize.query(`UPDATE run_steps SET status = 'error' WHERE status = 'rejected'`);
  await qi.sequelize.query(
    `ALTER TYPE "enum_run_steps_status" RENAME TO "enum_run_steps_status_old"`,
  );
  await qi.sequelize.query(
    `CREATE TYPE "enum_run_steps_status" AS ENUM ('ok', 'error', 'denied', 'pending', 'skipped')`,
  );
  await qi.sequelize.query(
    `ALTER TABLE run_steps ALTER COLUMN status TYPE "enum_run_steps_status" USING status::text::"enum_run_steps_status"`,
  );
  await qi.sequelize.query(`DROP TYPE "enum_run_steps_status_old"`);
};
