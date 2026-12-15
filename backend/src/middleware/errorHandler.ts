import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export class AppError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    res.status(400).json({
      error: firstIssue ? `${firstIssue.path.join('.')}: ${firstIssue.message}` : 'Dữ liệu đầu vào không hợp lệ',
      details: err.issues,
    });
    return;
  }

  if (err && typeof err === 'object' && 'message' in err) {
    const pgErr = err as { code?: string; message: string };
    // PostgreSQL unique violation or custom PL/pgSQL RAISE EXCEPTION
    if (pgErr.code === '23505') {
      res.status(409).json({ error: 'Dữ liệu đã tồn tại trong hệ thống' });
      return;
    }
    if (pgErr.code === '23503') {
      res.status(400).json({ error: 'Tham chiếu dữ liệu không hợp lệ' });
      return;
    }
    if (pgErr.code === '22P02') {
      res.status(400).json({ error: 'Định dạng dữ liệu hoặc mã định danh không hợp lệ' });
      return;
    }
    if (pgErr.code === 'P0001' || pgErr.code === '23514') {
      res.status(400).json({ error: pgErr.message });
      return;
    }
    res.status(500).json({ error: pgErr.message || 'Lỗi hệ thống nội bộ' });
    return;
  }

  res.status(500).json({ error: 'Lỗi hệ thống nội bộ' });
}
