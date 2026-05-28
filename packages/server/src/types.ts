import { Request } from 'express';
import { Model } from 'sequelize';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyModel = Model<any, any>;

export interface AuthRequest extends Request {
  user?: AnyModel;
  merchant?: AnyModel;
  admin?: AnyModel;
}
