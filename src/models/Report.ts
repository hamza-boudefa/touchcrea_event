import { Table, Column, Model, DataType, ForeignKey, BelongsTo } from 'sequelize-typescript';
import { Event } from './Event';

@Table({
  tableName: 'reports',
  timestamps: true
})
export class Report extends Model {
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
    type: DataType.INTEGER,
    defaultValue: 0
  })
  totalRegistrations!: number;

  @Column({
    type: DataType.INTEGER,
    defaultValue: 0
  })
  totalCheckIns!: number;

  @Column({
    type: DataType.INTEGER,
    defaultValue: 0
  })
  noShows!: number;

  @Column({
    type: DataType.JSON,
    allowNull: true
  })
  demographicData?: any;

  @Column({
    type: DataType.JSON,
    allowNull: true
  })
  checkInTrends?: any;

  @BelongsTo(() => Event)
  event!: Event;
}