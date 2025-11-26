import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import logger from '../utils/logger';
import config from '../config';

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void => {
  let statusCode = 500;
  let message = 'Internal server error';
  let code = 'INTERNAL_ERROR';
  let isOperational = false;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    code = err.code || 'APP_ERROR';
    isOperational = err.isOperational;
  }

  // Log error
  logger.error('Error occurred:', {
    message: err.message,
    stack: err.stack,
    statusCode,
    code,
    path: req.path,
    method: req.method,
    ip: req.ip,
    userId: (req as { user?: { id: string } }).user?.id,
  });

  // Don't leak error details in production
  const response: {
    success: boolean;
    error: {
      code: string;
      message: string;
      details?: unknown;
    };
  } = {
    success: false,
    error: {
      code,
      message,
    },
  };

  // Include stack trace in development
  if (config.server.env === 'development') {
    response.error.details = {
      stack: err.stack,
      isOperational,
    };
  }

  res.status(statusCode).json(response);

  // Crash the process if it's not an operational error
  if (!isOperational) {
    logger.error('Non-operational error detected. Shutting down gracefully...');
    process.exit(1);
  }
};

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
    },
  });
};

