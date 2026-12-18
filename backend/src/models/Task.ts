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
import {
  RECORD_SOURCES,
  type RecordSource,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskStatus,
} from '../constants/crm';
import type { Contact } from './Contact';
import type { User } from './User';
import type { Workspace } from './Workspace';

export class Task extends Model<InferAttributes<Task>, InferCreationAttributes<Task>> {
  declare id: CreationOptional<string>;
  declare workspaceId: ForeignKey<Workspace['id']>;
  declare contactId: ForeignKey<Contact['id']> | null;
  declare createdById: ForeignKey<User['id']> | null;
  declare title: string;
  declare notes: CreationOptional<string>;
  declare dueDate: CreationOptional<string | null>;
  declare priority: CreationOptional<TaskPriority>;
  declare status: CreationOptional<TaskStatus>;
  declare source: CreationOptional<RecordSource>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare contact?: NonAttribute<Contact | null>;

  static initModel(sequelize: Sequelize) {
    Task.init(
      {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        workspaceId: { type: DataTypes.UUID, allowNull: false },
        createdById: { type: DataTypes.UUID, allowNull: true },
        title: { type: DataTypes.STRING, allowNull: false },
        notes: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
        dueDate: { type: DataTypes.DATEONLY, allowNull: true },
        priority: {
          type: DataTypes.ENUM(...TASK_PRIORITIES),
          allowNull: false,
          defaultValue: 'normal',
        },
        status: { type: DataTypes.ENUM(...TASK_STATUSES), allowNull: false, defaultValue: 'open' },
        source: {
          type: DataTypes.ENUM(...RECORD_SOURCES),
          allowNull: false,
          defaultValue: 'manual',
        },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'tasks', underscored: true },
    );
  }
}
