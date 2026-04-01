import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class User extends Model {}
User.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    phone: { type: DataTypes.STRING(11), allowNull: false },
    nickname: { type: DataTypes.STRING(50), defaultValue: '用户' },
    avatar: { type: DataTypes.STRING(255), defaultValue: '' },
    addresses: { type: DataTypes.JSON, defaultValue: [] },
  },
  {
    sequelize,
    modelName: 'User',
    tableName: 'users',
    indexes: [
      { fields: ['phone'], unique: true },
    ],
  }
);
