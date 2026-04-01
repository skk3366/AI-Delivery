import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Merchant extends Model {}
Merchant.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    category: { type: DataTypes.STRING(50), allowNull: false },
    description: { type: DataTypes.TEXT, defaultValue: '' },
    image: { type: DataTypes.STRING(255), defaultValue: '' },
    address: { type: DataTypes.STRING(255), defaultValue: '' },
    phone: { type: DataTypes.STRING(11), defaultValue: '' },
    openTime: { type: DataTypes.STRING(10), allowNull: false, defaultValue: '08:00' },
    closeTime: { type: DataTypes.STRING(10), allowNull: false, defaultValue: '22:00' },
    deliveryRange: { type: DataTypes.INTEGER, defaultValue: 5 },
    minOrder: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
    deliveryFee: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
    rating: { type: DataTypes.DECIMAL(2, 1), defaultValue: 5.0 },
    status: { type: DataTypes.STRING(10), defaultValue: 'open' },
    password: { type: DataTypes.STRING(255), allowNull: false },
  },
  {
    sequelize,
    modelName: 'Merchant',
    tableName: 'merchants',
    indexes: [
      { fields: ['category'] },
      { fields: ['status'] },
      { fields: ['rating'] },
    ],
  }
);
