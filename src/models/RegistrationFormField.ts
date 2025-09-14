import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany } from 'sequelize-typescript';
import { IsNotEmpty } from 'class-validator';
import { RegistrationForm } from './RegistrationForm';
import { ParticipantFieldValue } from './ParticipantFieldValue';

@Table({
  tableName: 'registration_form_fields',
  timestamps: true
})
export class RegistrationFormField extends Model {
  @Column({
    type: DataType.INTEGER,
    primaryKey: true,
    autoIncrement: true
  })
  id!: number;

  @ForeignKey(() => RegistrationForm)
  @Column({
    type: DataType.INTEGER,
    allowNull: false
  })
  formId!: number;

  @IsNotEmpty()
  @Column({
    type: DataType.STRING,
    allowNull: false
  })
  label!: string;

  @Column({
    type: DataType.ENUM('TEXT', 'EMAIL', 'NUMBER', 'SELECT', 'CHECKBOX', 'DATE'),
    allowNull: false
  })
  type!: string;

  @Column({
    type: DataType.BOOLEAN,
    defaultValue: false
  })
  required!: boolean;

  @Column({
    type: DataType.JSON,
    allowNull: true
  })
  options?: any;

  @Column({
    type: DataType.INTEGER,
    defaultValue: 0
  })
  sortOrder!: number;

  @BelongsTo(() => RegistrationForm)
  form!: RegistrationForm;

  @HasMany(() => ParticipantFieldValue)
  participantValues!: ParticipantFieldValue[];
}