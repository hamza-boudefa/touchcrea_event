import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany, HasOne, BeforeCreate } from 'sequelize-typescript';
import { Event } from './Event';
import { UserType } from './UserType';
import { ParticipantFieldValue } from './ParticipantFieldValue';
import { CheckIn } from './CheckIn';
import { Badge } from './Badge';
import { v4 as uuidv4 } from 'uuid';

@Table({
  tableName: 'participants',
  timestamps: true
})
export class Participant extends Model {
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

  @ForeignKey(() => UserType)
  @Column({
    type: DataType.INTEGER,
    allowNull: false
  })
  userTypeId!: number;

  @Column({
    type: DataType.STRING,
    allowNull: false,
    unique: true
  })
  qrCodeData!: string;

  @Column({
    type: DataType.ENUM('REGISTERED', 'CHECKED_IN', 'NO_SHOW'),
    defaultValue: 'REGISTERED'
  })
  status!: string;

  @BelongsTo(() => Event)
  event!: Event;

  @BelongsTo(() => UserType)
  userType!: UserType;

  @HasMany(() => ParticipantFieldValue)
  fieldValues!: ParticipantFieldValue[];

  @HasMany(() => CheckIn)
  checkIns!: CheckIn[];

  @HasOne(() => Badge)
  badge!: Badge;

  @BeforeCreate
  static generateQRCode(instance: Participant) {
    instance.qrCodeData = uuidv4();
  }
}