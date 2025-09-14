import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Participant } from './Participant';
import { Event } from './Event';

@Table({
  tableName: 'check_ins',
  timestamps: true
})
export class CheckIn extends Model {
  @Column({
    type: DataType.INTEGER,
    primaryKey: true,
    autoIncrement: true
  })
  id!: number;

  @ForeignKey(() => Participant)
  @Column({
    type: DataType.INTEGER,
    allowNull: false
  })
  participantId!: number;

  @ForeignKey(() => Event)
  @Column({
    type: DataType.INTEGER,
    allowNull: false
  })
  eventId!: number;

  @Column({
    type: DataType.DATE,
    allowNull: false,
    defaultValue: DataType.NOW
  })
  checkInTime!: Date;

  @Column({
    type: DataType.ENUM('KIOSK', 'MANUAL', 'QR_SCAN'),
    allowNull: false
  })
  method!: string;

  @Column({
    type: DataType.STRING,
    allowNull: true
  })
  location?: string;

  @BelongsTo(() => Participant)
  participant!: Participant;

  @BelongsTo(() => Event)
  event!: Event;
}