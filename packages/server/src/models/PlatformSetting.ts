import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class PlatformSetting extends Model {}
PlatformSetting.init(
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    key: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    value: { type: DataTypes.JSON, defaultValue: {} },
  },
  {
    sequelize,
    modelName: 'PlatformSetting',
    tableName: 'platform_settings',
  }
);
