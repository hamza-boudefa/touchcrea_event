import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany, HasOne } from 'sequelize-typescript';
import { IsNotEmpty } from 'class-validator';
import { Event } from './Event';
import { RegistrationForm } from './RegistrationForm';
import { BadgeTemplate } from './BadgeTemplate';
import { EmailTemplate } from './EmailTemplate';
import { Participant } from './Participant';

@Table({
  tableName: 'user_types',
  timestamps: true
})
export class UserType extends Model {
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
  name!: string;

  @Column({
    type: DataType.TEXT,
    allowNull: true
  })
  description?: string;

  @ForeignKey(() => Event)
  @Column({
    type: DataType.INTEGER,
    allowNull: false
  })
  eventId!: number;

  @BelongsTo(() => Event)
  event!: Event;

  @HasOne(() => RegistrationForm)
  registrationForm!: RegistrationForm;

  @HasMany(() => BadgeTemplate)
  badgeTemplates!: BadgeTemplate[];

  @HasMany(() => EmailTemplate)
  emailTemplates!: EmailTemplate[];

  @HasMany(() => Participant)
  participants!: Participant[];
}