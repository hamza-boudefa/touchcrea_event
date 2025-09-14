import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany } from 'sequelize-typescript';
import { Event } from './Event';
import { Participant } from './Participant';

@Table({
  tableName: 'kiosk_sessions',
  timestamps: true
})
export class KioskSession extends Model {
  @Column({
    type: DataType.INTEGER,
    primaryKey: true,
    autoIncrement: true
  })
  id!: number;

  @ForeignKey(() => Event)
  @Column({
    type: DataType.INTEGER,
    allowNull: false
  })
  eventId!: number;

  @Column({
    type: DataType.STRING,
    allowNull: false
  })
  location!: string;

  @Column({
    type: DataType.ENUM('ACTIVE', 'INACTIVE'),
    defaultValue: 'ACTIVE'
  })
  status!: string;

  @Column({
    type: DataType.DATE,
    allowNull: true
  })
  lastActivity?: Date;

  @BelongsTo(() => Event)
  event!: Event;

  // Note: Participants are linked through registration and check-in processes
}