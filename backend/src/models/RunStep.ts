import {
  type CreationOptional,
  DataTypes,
  type ForeignKey,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type NonAttribute,
  type Sequelize,
} from 'sequelize';
import { STEP_KINDS, STEP_STATUSES, type StepKind, type StepStatus } from '../constants/agent';
import type { Run } from './Run';
import type { User } from './User';

/** One line of a run's log: a model call, a tool call, or the reason the run stopped. */
export class RunStep extends Model<InferAttributes<RunStep>, InferCreationAttributes<RunStep>> {
  declare id: CreationOptional<string>;
  declare runId: ForeignKey<Run['id']>;
  declare position: number;
  /** Which model call this step belongs to (1-based). */
  declare turn: number;
  declare kind: StepKind;
  declare status: StepStatus;
  declare toolName: CreationOptional<string | null>;
  declare toolUseId: CreationOptional<string | null>;
  declare toolKind: CreationOptional<string | null>;
  /** The model's own one-line reason for a tool call. */
  declare reason: CreationOptional<string | null>;
  /** The tool's plain-English description of the call. */
  declare summary: CreationOptional<string | null>;
  declare input: CreationOptional<object | null>;
  declare output: CreationOptional<object | null>;
  declare errorCode: CreationOptional<string | null>;
  declare errorMessage: CreationOptional<string | null>;
  /** Model steps: what Claude wrote. Notice steps: the explanation. */
  declare text: CreationOptional<string | null>;
  /** Model steps: the summary of Claude's reasoning the API returns. */
  declare thinking: CreationOptional<string | null>;
  declare stopReason: CreationOptional<string | null>;
  declare model: CreationOptional<string | null>;
  declare inputTokens: CreationOptional<number>;
  declare outputTokens: CreationOptional<number>;
  declare cacheReadTokens: CreationOptional<number>;
  declare cacheWriteTokens: CreationOptional<number>;
  declare costMicros: CreationOptional<number>;
  declare durationMs: CreationOptional<number>;
  declare decidedById: ForeignKey<User['id']> | null;
  declare decidedAt: CreationOptional<Date | null>;
  declare decisionNote: CreationOptional<string | null>;
  declare decidedBy?: NonAttribute<User | null>;
  declare run?: NonAttribute<Run>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize) {
    // Factories, not shared objects: Sequelize writes into each attribute definition it's given.
    const counter = () => ({ type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 });
    const text = () => ({ type: DataTypes.TEXT, allowNull: true });
    const string = () => ({ type: DataTypes.STRING, allowNull: true });
    const json = () => ({ type: DataTypes.JSONB, allowNull: true });

    RunStep.init(
      {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        runId: { type: DataTypes.UUID, allowNull: false },
        position: { type: DataTypes.INTEGER, allowNull: false },
        turn: { type: DataTypes.INTEGER, allowNull: false },
        kind: { type: DataTypes.ENUM(...STEP_KINDS), allowNull: false },
        status: { type: DataTypes.ENUM(...STEP_STATUSES), allowNull: false },
        toolName: string(),
        toolUseId: string(),
        toolKind: string(),
        reason: text(),
        summary: text(),
        input: json(),
        output: json(),
        errorCode: string(),
        errorMessage: text(),
        text: text(),
        thinking: text(),
        stopReason: string(),
        model: string(),
        inputTokens: counter(),
        outputTokens: counter(),
        cacheReadTokens: counter(),
        cacheWriteTokens: counter(),
        costMicros: counter(),
        durationMs: counter(),
        decidedById: { type: DataTypes.UUID, allowNull: true },
        decidedAt: { type: DataTypes.DATE, allowNull: true },
        decisionNote: text(),
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'run_steps', underscored: true },
    );
  }
}
