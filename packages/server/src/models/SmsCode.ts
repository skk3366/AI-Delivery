import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class SmsCode extends Model {}
SmsCode.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    phone: { type: DataTypes.STRING(11), allowNull: false },
    code: { type: DataTypes.STRING(6), allowNull: false },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
  },
  {
    sequelize,
    modelName: 'SmsCode',
    tableName: 'sms_codes',
    indexes: [
      { fields: ['phone'] },
      { fields: ['expiresAt'] },
    ],
  }
);
