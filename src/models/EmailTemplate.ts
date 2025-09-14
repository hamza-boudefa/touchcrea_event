import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { IsNotEmpty } from 'class-validator';
import { UserType } from './UserType';

@Table({
  tableName: 'email_templates',
  timestamps: true
})
export class EmailTemplate extends Model {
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
    type: DataType.JSON,
    allowNull: true
  })
  colors?: any;

  @Column({
    type: DataType.TEXT,
    allowNull: true
  })
  logo?: string;

  @Column({
    type: DataType.ENUM('WELCOME', 'REMINDER', 'CONFIRMATION', 'BADGE'),
    defaultValue: 'WELCOME'
  })
  type!: string;

  @BelongsTo(() => UserType)
  userType!: UserType;
}