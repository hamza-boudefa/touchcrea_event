import { Table, Column, Model, DataType, HasMany, ForeignKey, BelongsTo, BeforeCreate } from 'sequelize-typescript';
import { IsEmail, IsNotEmpty } from 'class-validator';
import * as bcrypt from 'bcryptjs';
import { SuperAdmin } from './SuperAdmin';
import { Event } from './Event';

@Table({
  tableName: 'organizers',
  timestamps: true
})
export class Organizer extends Model {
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

  @IsEmail()
  @Column({
    type: DataType.STRING,
    allowNull: false,
    unique: true
  })
  email!: string;

  @Column({
    type: DataType.STRING,
    allowNull: true
  })
  passwordHash?: string;

  @Column({
    type: DataType.ENUM('LOCAL', 'GOOGLE', 'OUTLOOK'),
    defaultValue: 'LOCAL'
  })
  authProvider!: string;

  @Column({
    type: DataType.STRING,
    allowNull: true
  })
  providerId?: string;

  @Column({
    type: DataType.ENUM('ORGANIZER'),
    defaultValue: 'ORGANIZER'
  })
  role!: string;

  @Column({
    type: DataType.ENUM('PENDING', 'APPROVED', 'BANNED'),
    defaultValue: 'PENDING'
  })
  status!: string;

  @ForeignKey(() => SuperAdmin)
  @Column({
    type: DataType.INTEGER,
    allowNull: true
  })
  approvedBy?: number;

  @Column({
    type: DataType.DATE,
    allowNull: true
  })
  approvedAt?: Date;

  @BelongsTo(() => SuperAdmin)
  approver?: SuperAdmin;

  @HasMany(() => Event)
  events!: Event[];

  @BeforeCreate
  static async hashPassword(instance: Organizer) {
    if (instance.passwordHash) {
      instance.passwordHash = await bcrypt.hash(instance.passwordHash, 10);
    }
  }

  async authenticate(password: string): Promise<boolean> {
    if (!this.passwordHash) return false;
    return bcrypt.compare(password, this.passwordHash);
  }
}