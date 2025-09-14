import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { IsNotEmpty } from 'class-validator';
import { Event } from './Event';

@Table({
  tableName: 'reminders',
  timestamps: true
})
export class Reminder extends Model {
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
    type: DataType.DATE,
    allowNull: false
  })
  scheduledAt!: Date;

  @IsNotEmpty()
  @Column({
    type: DataType.STRING,
    allowNull: false
  })
  subject!: string;

  @IsNotEmpty()
  @Column({
    type: DataType.TEXT,
    allowNull: false
  })
  body!: string;

  @Column({
    type: DataType.ENUM('SCHEDULED', 'SENDING', 'SENT', 'FAILED'),
    defaultValue: 'SCHEDULED'
  })
  status!: string;

  @Column({
    type: DataType.DATE,
    allowNull: true
  })
  sentAt?: Date;

  @Column({
    type: DataType.INTEGER,
    defaultValue: 0
  })
  sentCount!: number;

  @Column({
    type: DataType.INTEGER,
    defaultValue: 0
  })
  failedCount!: number;

  @Column({
    type: DataType.TEXT,
    allowNull: true
  })
  failedReason?: string;

  @Column({
    type: DataType.STRING,
    allowNull: true
  })
  processedBy?: string;

  @BelongsTo(() => Event)
  event!: Event;
}