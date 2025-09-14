import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany } from 'sequelize-typescript';
import { IsNotEmpty } from 'class-validator';
import { UserType } from './UserType';
import { Event } from './Event';
import { RegistrationFormField } from './RegistrationFormField';

@Table({
  tableName: 'registration_forms',
  timestamps: true
})
export class RegistrationForm extends Model {
  @Column({
    type: DataType.INTEGER,
    primaryKey: true,
    autoIncrement: true
  })
  id!: number;

  @ForeignKey(() => UserType)
  @Column({
    type: DataType.INTEGER,
    allowNull: false
  })
  userTypeId!: number;

  @ForeignKey(() => Event)
  @Column({
    type: DataType.INTEGER,
    allowNull: false
  })
  eventId!: number;

  @IsNotEmpty()
  @Column({
    type: DataType.STRING,
    allowNull: false
  })
  name!: string;

  @BelongsTo(() => UserType)
  userType!: UserType;

  @BelongsTo(() => Event)
  event!: Event;

  @HasMany(() => RegistrationFormField)
  fields!: RegistrationFormField[];
}