import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, message: string, code = 'REQUEST_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function requireBearerToken(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    next(new HttpError(401, 'Authentication required. Provide a valid Bearer token.', 'UNAUTHORIZED'));
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token || token.length < 20) {
    next(new HttpError(401, 'Invalid authentication token format.', 'INVALID_TOKEN'));
    return;
  }
  (req as Request & { authToken?: string }).authToken = token;
  next();
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: err.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  if (err instanceof Error && err.message.includes('CORS')) {
    res.status(403).json({
      error: 'Request origin is not permitted.',
      code: 'CORS_FORBIDDEN',
    });
    return;
  }

  console.error('Unhandled API Error:', err instanceof Error ? err.message : err);
  res.status(500).json({
    error: 'An unexpected server error occurred.',
    code: 'INTERNAL_SERVER_ERROR',
  });
}
