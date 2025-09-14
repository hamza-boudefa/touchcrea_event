import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany } from 'sequelize-typescript';
import { IsNotEmpty } from 'class-validator';
import { Organizer } from './Organizer';
import { UserType } from './UserType';
import { Participant } from './Participant';
import { KioskSession } from './KioskSession';
import { Report } from './Report';
import { Reminder } from './Reminder';

@Table({
  tableName: 'events',
  timestamps: true
})
export class Event extends Model {
  @Column({
    type: DataType.INTEGER,
    primaryKey: true,
    autoIncrement: true
  })
  id!: number;

  @IsNotEmpty()
  @Column({
    type: DataType.STRING,
    allowNull: false
  })
  title!: string;

  @Column({
    type: DataType.DATE,
    allowNull: false
  })
  date!: Date;

  @IsNotEmpty()
  @Column({
    type: DataType.STRING,
    allowNull: false
  })
  location!: string;

  @Column({
    type: DataType.TEXT,
    allowNull: true
  })
  logo?: string;

  @Column({
    type: DataType.JSON,
    allowNull: true
  })
  colors?: any;

  @ForeignKey(() => Organizer)
  @Column({
    type: DataType.INTEGER,
    allowNull: false
  })
  organizerId!: number;

  @BelongsTo(() => Organizer)
  organizer!: Organizer;

  @HasMany(() => UserType)
  userTypes!: UserType[];

  @HasMany(() => Participant)
  participants!: Participant[];

  @HasMany(() => KioskSession)
  kioskSessions!: KioskSession[];

  @HasMany(() => Report, { foreignKey: 'eventId' })
  reports!: Report[];

  @HasMany(() => Reminder)
  reminders!: Reminder[];
}