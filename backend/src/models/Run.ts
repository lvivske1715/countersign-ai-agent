import type Anthropic from '@anthropic-ai/sdk';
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
import { RUN_STATUSES, type RunStatus } from '../constants/agent';
import type { RunStep } from './RunStep';
import type { User } from './User';
import type { Workspace } from './Workspace';

export class Run extends Model<InferAttributes<Run>, InferCreationAttributes<Run>> {
  declare id: CreationOptional<string>;
  declare workspaceId: ForeignKey<Workspace['id']>;
  declare createdById: ForeignKey<User['id']> | null;
  declare prompt: string;
  declare status: CreationOptional<RunStatus>;
  declare model: string;
  declare spendLimitMicros: number;
  declare spentMicros: CreationOptional<number>;
  declare inputTokens: CreationOptional<number>;
  declare outputTokens: CreationOptional<number>;
  declare cacheReadTokens: CreationOptional<number>;
  declare cacheWriteTokens: CreationOptional<number>;
  declare modelTurns: CreationOptional<number>;
  declare toolCalls: CreationOptional<number>;
  /** The tools the model was given when the run started. */
  declare toolNames: CreationOptional<string[]>;
  declare finalText: CreationOptional<string | null>;
  declare errorCode: CreationOptional<string | null>;
  declare errorMessage: CreationOptional<string | null>;
  /** The messages sent to the model so far: what a paused run resumes from. Never sent to clients. */
  declare conversation: CreationOptional<Anthropic.Beta.Messages.BetaMessageParam[]>;
  declare finishedAt: CreationOptional<Date | null>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare createdBy?: NonAttribute<User | null>;
  declare steps?: NonAttribute<RunStep[]>;

  static initModel(sequelize: Sequelize) {
    // A factory, not a shared object: Sequelize writes into each attribute definition it's given.
    const counter = () => ({ type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 });

    Run.init(
      {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        workspaceId: { type: DataTypes.UUID, allowNull: false },
        createdById: { type: DataTypes.UUID, allowNull: true },
        prompt: { type: DataTypes.TEXT, allowNull: false },
        status: {
          type: DataTypes.ENUM(...RUN_STATUSES),
          allowNull: false,
          defaultValue: 'running',
        },
        model: { type: DataTypes.STRING, allowNull: false },
        spendLimitMicros: { type: DataTypes.INTEGER, allowNull: false },
        spentMicros: counter(),
        inputTokens: counter(),
        outputTokens: counter(),
        cacheReadTokens: counter(),
        cacheWriteTokens: counter(),
        modelTurns: counter(),
        toolCalls: counter(),
        toolNames: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: false, defaultValue: [] },
        finalText: { type: DataTypes.TEXT, allowNull: true },
        errorCode: { type: DataTypes.STRING, allowNull: true },
        errorMessage: { type: DataTypes.TEXT, allowNull: true },
        conversation: { type: DataTypes.JSONB, allowNull: false, defaultValue: [] },
        finishedAt: { type: DataTypes.DATE, allowNull: true },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'runs', underscored: true },
    );
  }
}
