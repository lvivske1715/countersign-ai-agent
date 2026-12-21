import { DataTypes, Sequelize } from 'sequelize';
import type { Migration } from '../config/umzug';
import { RUN_STATUSES, STEP_KINDS, STEP_STATUSES } from '../constants/agent';

const id = {
  type: DataTypes.UUID,
  primaryKey: true,
  defaultValue: Sequelize.literal('gen_random_uuid()'),
};
const timestamps = {
  created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('now') },
  updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.fn('now') },
};
const counter = { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 };

export const up: Migration = async ({ context: qi }) => {
  await qi.createTable('runs', {
    id,
    workspace_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'workspaces', key: 'id' },
      onDelete: 'CASCADE',
    },
    created_by_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: { model: 'users', key: 'id' },
      onDelete: 'SET NULL',
    },
    prompt: { type: DataTypes.TEXT, allowNull: false },
    status: { type: DataTypes.ENUM(...RUN_STATUSES), allowNull: false, defaultValue: 'running' },
    model: { type: DataTypes.STRING, allowNull: false },
    spend_limit_micros: { type: DataTypes.INTEGER, allowNull: false },
    spent_micros: counter,
    input_tokens: counter,
    output_tokens: counter,
    cache_read_tokens: counter,
    cache_write_tokens: counter,
    model_turns: counter,
    tool_calls: counter,
    tool_names: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: false, defaultValue: [] },
    final_text: { type: DataTypes.TEXT, allowNull: true },
    error_code: { type: DataTypes.STRING, allowNull: true },
    error_message: { type: DataTypes.TEXT, allowNull: true },
    conversation: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
    finished_at: { type: DataTypes.DATE, allowNull: true },
    ...timestamps,
  });

  await qi.addIndex('runs', ['workspace_id', 'created_at']);
  await qi.addIndex('runs', ['status']);

  await qi.createTable('run_steps', {
    id,
    run_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'runs', key: 'id' },
      onDelete: 'CASCADE',
    },
    position: { type: DataTypes.INTEGER, allowNull: false },
    turn: { type: DataTypes.INTEGER, allowNull: false },
    kind: { type: DataTypes.ENUM(...STEP_KINDS), allowNull: false },
    status: { type: DataTypes.ENUM(...STEP_STATUSES), allowNull: false },
    tool_name: { type: DataTypes.STRING, allowNull: true },
    tool_use_id: { type: DataTypes.STRING, allowNull: true },
    tool_kind: { type: DataTypes.STRING, allowNull: true },
    reason: { type: DataTypes.TEXT, allowNull: true },
    summary: { type: DataTypes.TEXT, allowNull: true },
    input: { type: DataTypes.JSONB, allowNull: true },
    output: { type: DataTypes.JSONB, allowNull: true },
    error_code: { type: DataTypes.STRING, allowNull: true },
    error_message: { type: DataTypes.TEXT, allowNull: true },
    text: { type: DataTypes.TEXT, allowNull: true },
    thinking: { type: DataTypes.TEXT, allowNull: true },
    stop_reason: { type: DataTypes.STRING, allowNull: true },
    model: { type: DataTypes.STRING, allowNull: true },
    input_tokens: counter,
    output_tokens: counter,
    cache_read_tokens: counter,
    cache_write_tokens: counter,
    cost_micros: counter,
    duration_ms: counter,
    ...timestamps,
  });

  await qi.addIndex('run_steps', ['run_id', 'position'], { unique: true });
};

export const down: Migration = async ({ context: qi }) => {
  await qi.dropTable('run_steps');
  await qi.dropTable('runs');
  await qi.sequelize.query('DROP TYPE IF EXISTS "enum_run_steps_kind"');
  await qi.sequelize.query('DROP TYPE IF EXISTS "enum_run_steps_status"');
  await qi.sequelize.query('DROP TYPE IF EXISTS "enum_runs_status"');
};
