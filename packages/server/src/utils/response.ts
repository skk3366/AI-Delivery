import { Response } from 'express';

export function success(res: Response, data: any = null, message = 'success') {
  res.json({ code: 200, message, data });
}

export function fail(res: Response, message: string, code = 400) {
  res.status(code).json({ success: false, code, message });
}
