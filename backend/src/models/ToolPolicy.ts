import {
  type CreationOptional,
  DataTypes,
  type ForeignKey,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';
import type { UserRole } from '../constants/roles';
import type { User } from './User';
import type { Workspace } from './Workspace';

export class ToolPolicy extends Model<
  InferAttributes<ToolPolicy>,
  InferCreationAttributes<ToolPolicy>
> {
  declare id: CreationOptional<string>;
  declare workspaceId: ForeignKey<Workspace['id']>;
  declare updatedById: ForeignKey<User['id']> | null;
  declare toolName: string;
  declare enabled: boolean;
  declare allowedRoles: UserRole[];
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize) {
    ToolPolicy.init(
      {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        workspaceId: { type: DataTypes.UUID, allowNull: false },
        updatedById: { type: DataTypes.UUID, allowNull: true },
        toolName: { type: DataTypes.STRING, allowNull: false },
        enabled: { type: DataTypes.BOOLEAN, allowNull: false },
        allowedRoles: { type: DataTypes.ARRAY(DataTypes.STRING), allowNull: false },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'tool_policies', underscored: true },
    );
  }
}
