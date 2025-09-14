import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Participant } from './Participant';
import { RegistrationFormField } from './RegistrationFormField';

@Table({
  tableName: 'participant_field_values',
  timestamps: true
})
export class ParticipantFieldValue extends Model {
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

  @ForeignKey(() => RegistrationFormField)
  @Column({
    type: DataType.INTEGER,
    allowNull: false
  })
  formFieldId!: number;

  @Column({
    type: DataType.TEXT,
    allowNull: true
  })
  value?: string;

  @BelongsTo(() => Participant)
  participant!: Participant;

  @BelongsTo(() => RegistrationFormField)
  formField!: RegistrationFormField;
}