import { DataTypes } from 'sequelize';
import type { Migration } from '../config/umzug';

export const up: Migration = async ({ context: qi }) => {
  await qi.addColumn('workspaces', 'run_spend_cap_micros', {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 500_000,
  });
};

export const down: Migration = async ({ context: qi }) => {
  await qi.removeColumn('workspaces', 'run_spend_cap_micros');
};
