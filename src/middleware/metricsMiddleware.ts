import { Request, Response, NextFunction } from 'express';
import { metrics } from '../utils/metrics';

/**
 * Middleware to collect HTTP request metrics
 */
export const metricsMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const startTime = Date.now();

  // Increment request counter
  metrics.incrementCounter('http_requests_total', {
    method: req.method,
    route: req.route?.path || req.path,
  });

  // Track response
  res.on('finish', () => {
    const duration = Date.now() - startTime;

    // Record latency
    metrics.recordHistogram('http_request_duration_ms', duration, {
      method: req.method,
      route: req.route?.path || req.path,
      status: res.statusCode.toString(),
    });

    // Track errors
    if (res.statusCode >= 400) {
      metrics.incrementCounter('http_requests_errors_total', {
        method: req.method,
        route: req.route?.path || req.path,
        status: res.statusCode.toString(),
      });
    }
  });

  next();
};

