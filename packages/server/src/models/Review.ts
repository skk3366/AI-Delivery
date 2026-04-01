import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Review extends Model {}
Review.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    orderId: { type: DataTypes.INTEGER, allowNull: false },
    userId: { type: DataTypes.INTEGER, allowNull: false },
    merchantId: { type: DataTypes.INTEGER, allowNull: false },
    rating: { type: DataTypes.INTEGER, allowNull: false },
    content: { type: DataTypes.TEXT, defaultValue: '' },
    images: { type: DataTypes.JSON, defaultValue: [] },
  },
  {
    sequelize,
    modelName: 'Review',
    tableName: 'reviews',
    indexes: [
      { fields: ['orderId'], unique: true },
      { fields: ['userId'] },
      { fields: ['merchantId'] },
    ],
  }
);
