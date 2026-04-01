import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class OrderItem extends Model {}
OrderItem.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    orderId: { type: DataTypes.INTEGER, allowNull: false },
    dishId: { type: DataTypes.INTEGER, allowNull: false },
    dishName: { type: DataTypes.STRING(100), allowNull: false },
    price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    quantity: { type: DataTypes.INTEGER, allowNull: false },
  },
  {
    sequelize,
    modelName: 'OrderItem',
    tableName: 'order_items',
    indexes: [
      { fields: ['orderId'] },
      { fields: ['dishId'] },
    ],
  }
);
