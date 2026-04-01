import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Dish extends Model {}
Dish.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    merchantId: { type: DataTypes.INTEGER, allowNull: false },
    categoryId: { type: DataTypes.INTEGER, allowNull: false },
    name: { type: DataTypes.STRING(100), allowNull: false },
    description: { type: DataTypes.TEXT, defaultValue: '' },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    image: { type: DataTypes.STRING(255), defaultValue: '' },
    stock: { type: DataTypes.INTEGER, defaultValue: -1 },
    status: { type: DataTypes.STRING(10), defaultValue: 'on' },
    sortOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
  },
  {
    sequelize,
    modelName: 'Dish',
    tableName: 'dishes',
    indexes: [
      { fields: ['merchantId'] },
      { fields: ['categoryId'] },
      { fields: ['merchantId', 'status'] },
    ],
  }
);
