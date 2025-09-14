import { Table, Column, Model, DataType, HasMany, BeforeCreate } from 'sequelize-typescript';
import { IsEmail, IsNotEmpty, MinLength } from 'class-validator';
import * as bcrypt from 'bcryptjs';
import { Organizer } from './Organizer';

@Table({
  tableName: 'super_admins',
  timestamps: true
})
export class SuperAdmin extends Model {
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

  @MinLength(6)
  @Column({
    type: DataType.STRING,
    allowNull: false
  })
  passwordHash!: string;

  @Column({
    type: DataType.ENUM('SUPER_ADMIN'),
    defaultValue: 'SUPER_ADMIN'
  })
  role!: string;

  @Column({
    type: DataType.DATE,
    allowNull: true
  })
  lastLogin?: Date;

  @Column({
    type: DataType.ENUM('ACTIVE', 'INACTIVE'),
    defaultValue: 'ACTIVE'
  })
  status!: string;

  @HasMany(() => Organizer)
  organizers!: Organizer[];

  @BeforeCreate
  static async hashPassword(instance: SuperAdmin) {
    if (instance.passwordHash) {
      instance.passwordHash = await bcrypt.hash(instance.passwordHash, 10);
    }
  }

  async authenticate(password: string): Promise<boolean> {
    return bcrypt.compare(password, this.passwordHash);
  }
}