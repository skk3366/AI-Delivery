import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Admin extends Model {}
Admin.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    username: { type: DataTypes.STRING(50), allowNull: false },
    password: { type: DataTypes.STRING(255), allowNull: false },
    nickname: { type: DataTypes.STRING(50), defaultValue: '管理员' },
    role: { type: DataTypes.STRING(20), defaultValue: 'admin' },
    lastLoginAt: { type: DataTypes.DATE, allowNull: true },
    status: { type: DataTypes.STRING(10), defaultValue: 'active' },
  },
  {
    sequelize,
    modelName: 'Admin',
    tableName: 'admins',
    indexes: [
      { fields: ['username'], unique: true },
      { fields: ['status'] },
    ],
  }
);
