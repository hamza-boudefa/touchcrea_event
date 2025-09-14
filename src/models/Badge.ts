import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Participant } from './Participant';
import { BadgeTemplate } from './BadgeTemplate';

@Table({
  tableName: 'badges',
  timestamps: true
})
export class Badge extends Model {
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

  @ForeignKey(() => BadgeTemplate)
  @Column({
    type: DataType.INTEGER,
    allowNull: false
  })
  badgeTemplateId!: number;

  @Column({
    type: DataType.ENUM('PDF', 'PNG', 'JPG'),
    defaultValue: 'PDF'
  })
  format!: string;

  @Column({
    type: DataType.DATE,
    allowNull: false,
    defaultValue: DataType.NOW
  })
  generatedAt!: Date;

  @Column({
    type: DataType.STRING,
    allowNull: false
  })
  qrCodeData!: string;

  @Column({
    type: DataType.TEXT,
    allowNull: true
  })
  filePath?: string;

  @Column({
    type: DataType.ENUM('GENERATED', 'PRINTED', 'EMAILED'),
    defaultValue: 'GENERATED'
  })
  status!: string;

  @BelongsTo(() => Participant)
  participant!: Participant;

  @BelongsTo(() => BadgeTemplate)
  badgeTemplate!: BadgeTemplate;
}