import { DataTypes, Sequelize } from 'sequelize';
import type { Migration } from '../config/umzug';

export const up: Migration = async ({ context: qi }) => {
  await qi.createTable('tool_policies', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: Sequelize.literal('gen_random_uuid()'),
    },
    workspace_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'workspaces', key: 'id' },
      onDelete: 'CASCADE',
    },
    updated_by_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: 'users', key: 'id' },
      onDelete: 'SET NULL',
    },
    tool_name: { type: DataTypes.STRING, allowNull: false },
    enabled: { type: DataTypes.BOOLEAN, allowNull: false },
    allowed_roles: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('now') },
    updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('now') },
  });

  await qi.addIndex('tool_policies', ['workspace_id', 'tool_name'], { unique: true });
};

export const down: Migration = async ({ context: qi }) => {
  await qi.dropTable('tool_policies');
};
