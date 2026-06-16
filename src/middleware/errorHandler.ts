import type { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError.js';
import { HttpStatusCode } from '../utils/httpStatusCodes.js';

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ status: 'error', message: err.message });
    return;
  }
  console.error('Unexpected error:', err);
  res.status(HttpStatusCode.INTERNAL_SERVER_ERROR).json({
    status: 'error',
    message: 'Internal server error',
  });
};

export const notFound = (_req: Request, res: Response): void => {
  res.status(HttpStatusCode.NOT_FOUND).json({ status: 'error', message: 'Route not found' });
};
