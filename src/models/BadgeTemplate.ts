import { Table, Column, Model, DataType, ForeignKey, BelongsTo, HasMany } from 'sequelize-typescript';
import { UserType } from './UserType';
import { Badge } from './Badge';

@Table({
  tableName: 'badge_templates',
  timestamps: true
})
export class BadgeTemplate extends Model {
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

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 400
  })
  width!: number;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 600
  })
  height!: number;

  @Column({
    type: DataType.TEXT,
    allowNull: false
  })
  layout!: string;

  @Column({
    type: DataType.JSON,
    allowNull: true
  })
  variables?: any;

  @Column({
    type: DataType.TEXT,
    allowNull: true
  })
  previewImage?: string;

  @Column({
    type: DataType.JSON,
    allowNull: true
  })
  styles?: any;

  @BelongsTo(() => UserType)
  userType!: UserType;

  @HasMany(() => Badge)
  badges!: Badge[];
}