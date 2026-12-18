import {
  type CreationOptional,
  DataTypes,
  type ForeignKey,
  type InferAttributes,
  type InferCreationAttributes,
  Model,
  type Sequelize,
} from 'sequelize';
import type { Workspace } from './Workspace';

export class BookingResource extends Model<
  InferAttributes<BookingResource>,
  InferCreationAttributes<BookingResource>
> {
  declare id: CreationOptional<string>;
  declare workspaceId: ForeignKey<Workspace['id']>;
  declare name: string;
  declare description: CreationOptional<string>;
  declare weekdays: number[];
  declare opensAt: number;
  declare closesAt: number;
  declare slotMinutes: number;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  static initModel(sequelize: Sequelize) {
    BookingResource.init(
      {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        workspaceId: { type: DataTypes.UUID, allowNull: false },
        name: { type: DataTypes.STRING, allowNull: false },
        description: { type: DataTypes.STRING, allowNull: false, defaultValue: '' },
        weekdays: { type: DataTypes.ARRAY(DataTypes.INTEGER), allowNull: false },
        opensAt: { type: DataTypes.INTEGER, allowNull: false },
        closesAt: { type: DataTypes.INTEGER, allowNull: false },
        slotMinutes: { type: DataTypes.INTEGER, allowNull: false },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'booking_resources', underscored: true },
    );
  }
}
