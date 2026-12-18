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
import { RECORD_SOURCES, type RecordSource } from '../constants/crm';
import type { Contact } from './Contact';
import type { User } from './User';
import type { Workspace } from './Workspace';

export class Email extends Model<InferAttributes<Email>, InferCreationAttributes<Email>> {
  declare id: CreationOptional<string>;
  declare workspaceId: ForeignKey<Workspace['id']>;
  declare contactId: ForeignKey<Contact['id']> | null;
  declare createdById: ForeignKey<User['id']> | null;
  declare toName: string;
  declare toEmail: string;
  declare subject: string;
  declare body: string;
  declare sentAt: Date;
  declare source: CreationOptional<RecordSource>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare contact?: NonAttribute<Contact | null>;

  static initModel(sequelize: Sequelize) {
    Email.init(
      {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        workspaceId: { type: DataTypes.UUID, allowNull: false },
        createdById: { type: DataTypes.UUID, allowNull: true },
        toName: { type: DataTypes.STRING, allowNull: false },
        toEmail: { type: DataTypes.STRING, allowNull: false },
        subject: { type: DataTypes.STRING, allowNull: false },
        body: { type: DataTypes.TEXT, allowNull: false },
        sentAt: { type: DataTypes.DATE, allowNull: false },
        source: {
          type: DataTypes.ENUM(...RECORD_SOURCES),
          allowNull: false,
          defaultValue: 'manual',
        },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'emails', underscored: true },
    );
  }
}
