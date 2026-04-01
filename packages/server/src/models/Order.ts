import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Order extends Model {}
Order.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    orderNo: { type: DataTypes.STRING(32), allowNull: false },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    merchantId: { type: DataTypes.INTEGER, allowNull: false },
    status: {
      type: DataTypes.STRING(20),
      defaultValue: 'pending_payment',
    },
    totalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    deliveryFee: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
    address: { type: DataTypes.JSON, defaultValue: {} },
    remark: { type: DataTypes.STRING(255), defaultValue: '' },
    paidAt: { type: DataTypes.DATE, allowNull: true },
    completedAt: { type: DataTypes.DATE, allowNull: true },
  },
  {
    sequelize,
    modelName: 'Order',
    tableName: 'orders',
    indexes: [
      { fields: ['orderNo'], unique: true },
      { fields: ['userId'] },
      { fields: ['merchantId'] },
      { fields: ['status'] },
      { fields: ['userId', 'status'] },
      { fields: ['merchantId', 'status'] },
    ],
  }
);
