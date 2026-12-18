import { DataTypes, Sequelize } from 'sequelize';
import type { Migration } from '../config/umzug';

const id = {
  type: DataTypes.UUID,
  primaryKey: true,
  defaultValue: Sequelize.literal('gen_random_uuid()'),
};
const workspaceId = {
  type: DataTypes.UUID,
  allowNull: false,
  references: { model: 'workspaces', key: 'id' },
  onDelete: 'CASCADE',
};
const optionalRef = (model: string) => ({
  type: DataTypes.UUID,
  allowNull: true,
  references: { model, key: 'id' },
  onDelete: 'SET NULL',
});
const source = {
  type: DataTypes.ENUM('manual', 'agent'),
  allowNull: false,
  defaultValue: 'manual',
};
const timestamps = {
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('now') },
  updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('now') },
};

export const up: Migration = async ({ context: qi }) => {
  await qi.createTable('contacts', {
    id,
    workspace_id: workspaceId,
    name: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false },
    phone: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
    company: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
    notes: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
    ...timestamps,
  });
  await qi.addIndex('contacts', ['workspace_id', 'name']);

  await qi.createTable('tasks', {
    id,
    workspace_id: workspaceId,
    contact_id: optionalRef('contacts'),
    created_by_id: optionalRef('users'),
    title: { type: DataTypes.STRING, allowNull: false },
    notes: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
    due_date: { type: DataTypes.DATEONLY, allowNull: true },
    priority: {
      type: DataTypes.ENUM('low', 'normal', 'high'),
      allowNull: false,
      defaultValue: 'normal',
    },
    status: { type: DataTypes.ENUM('open', 'done'), allowNull: false, defaultValue: 'open' },
    source,
    ...timestamps,
  });
  await qi.addIndex('tasks', ['workspace_id', 'status', 'due_date']);

  await qi.createTable('emails', {
    id,
    workspace_id: workspaceId,
    contact_id: optionalRef('contacts'),
    created_by_id: optionalRef('users'),
    to_name: { type: DataTypes.STRING, allowNull: false },
    to_email: { type: DataTypes.STRING, allowNull: false },
    subject: { type: DataTypes.STRING, allowNull: false },
    body: { type: DataTypes.TEXT, allowNull: false },
    sent_at: { type: DataTypes.DATE, allowNull: false },
    source,
    ...timestamps,
  });
  await qi.addIndex('emails', ['workspace_id', 'sent_at']);
};

export const down: Migration = async ({ context: qi }) => {
  await qi.dropTable('emails');
  await qi.dropTable('tasks');
  await qi.dropTable('contacts');
  await qi.sequelize.query(`
    DROP TYPE IF EXISTS "enum_emails_source";
    DROP TYPE IF EXISTS "enum_tasks_source";
    DROP TYPE IF EXISTS "enum_tasks_status";
    DROP TYPE IF EXISTS "enum_tasks_priority";
  `);
};
