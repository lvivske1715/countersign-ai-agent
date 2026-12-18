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
  BOOKING_STATUSES,
  type BookingStatus,
  RECORD_SOURCES,
  type RecordSource,
} from '../constants/crm';
import type { BookingResource } from './BookingResource';
import type { Contact } from './Contact';
import type { User } from './User';
import type { Workspace } from './Workspace';

export class Booking extends Model<InferAttributes<Booking>, InferCreationAttributes<Booking>> {
  declare id: CreationOptional<string>;
  declare workspaceId: ForeignKey<Workspace['id']>;
  declare resourceId: ForeignKey<BookingResource['id']>;
  declare contactId: ForeignKey<Contact['id']>;
  declare createdById: ForeignKey<User['id']> | null;
  declare startsAt: Date;
  declare endsAt: Date;
  declare note: CreationOptional<string>;
  declare status: CreationOptional<BookingStatus>;
  declare source: CreationOptional<RecordSource>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare resource?: NonAttribute<BookingResource>;
  declare contact?: NonAttribute<Contact>;

  static initModel(sequelize: Sequelize) {
    Booking.init(
      {
        id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
        workspaceId: { type: DataTypes.UUID, allowNull: false },
        createdById: { type: DataTypes.UUID, allowNull: true },
        startsAt: { type: DataTypes.DATE, allowNull: false },
        endsAt: { type: DataTypes.DATE, allowNull: false },
        note: { type: DataTypes.TEXT, allowNull: false, defaultValue: '' },
        status: {
          type: DataTypes.ENUM(...BOOKING_STATUSES),
          allowNull: false,
          defaultValue: 'confirmed',
        },
        source: {
          type: DataTypes.ENUM(...RECORD_SOURCES),
          allowNull: false,
          defaultValue: 'manual',
        },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      { sequelize, tableName: 'bookings', underscored: true },
    );
  }
}
