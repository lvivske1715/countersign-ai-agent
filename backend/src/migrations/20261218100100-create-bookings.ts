import { DataTypes, Sequelize } from 'sequelize';
import type { Migration } from '../config/umzug';

const timestamps = {
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('now') },
  updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('now') },
};

export const up: Migration = async ({ context: qi }) => {
  await qi.createTable('booking_resources', {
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
    name: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
    weekdays: { type: DataTypes.ARRAY(DataTypes.INTEGER), allowNull: false },
    opens_at: { type: DataTypes.INTEGER, allowNull: false },
    closes_at: { type: DataTypes.INTEGER, allowNull: false },
    slot_minutes: { type: DataTypes.INTEGER, allowNull: false },
    ...timestamps,
  });
  await qi.addIndex('booking_resources', ['workspace_id']);

  await qi.createTable('bookings', {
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
    resource_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'booking_resources', key: 'id' },
      onDelete: 'CASCADE',
    },
    contact_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'contacts', key: 'id' },
      onDelete: 'CASCADE',
    },
    created_by_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: 'users', key: 'id' },
      onDelete: 'SET NULL',
    },
    starts_at: { type: DataTypes.DATE, allowNull: false },
    ends_at: { type: DataTypes.DATE, allowNull: false },
    note: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
    status: {
      type: DataTypes.ENUM('confirmed', 'cancelled'),
      allowNull: false,
      defaultValue: 'confirmed',
    },
    source: { type: DataTypes.ENUM('manual', 'agent'), allowNull: false, defaultValue: 'manual' },
    ...timestamps,
  });
  await qi.addIndex('bookings', ['workspace_id', 'starts_at']);
  // The database, not the application, guarantees a slot can only be taken once.
  await qi.addIndex('bookings', ['resource_id', 'starts_at'], {
    unique: true,
    name: 'bookings_resource_slot_unique',
    where: { status: 'confirmed' },
  });
};

export const down: Migration = async ({ context: qi }) => {
  await qi.dropTable('bookings');
  await qi.dropTable('booking_resources');
  await qi.sequelize.query(`
    DROP TYPE IF EXISTS "enum_bookings_status";
    DROP TYPE IF EXISTS "enum_bookings_source";
  `);
};
