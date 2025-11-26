import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';
import { getRedisClient } from '../db/redis';
import { logger } from '../utils/logger';

export interface RateLimitOptions {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  message?: string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
  keyGenerator?: (req: Request) => string;
}

/**
 * Rate limiter middleware using Redis
 * 
 * Implements sliding window rate limiting to prevent abuse
 * and protect external API endpoints from excessive usage.
 */
export const rateLimiter = (options: RateLimitOptions) => {
  const {
    windowMs,
    maxRequests,
    message = 'Too many requests, please try again later',
    keyGenerator = (req) => {
      // Default: use IP address + route
      return `rate_limit:${req.ip}:${req.path}`;
    },
  } = options;

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const key = keyGenerator(req);
      const redis = getRedisClient();

      // Get current request count
      const current = await redis.get(key);
      const count = current ? parseInt(current, 10) : 0;

      if (count >= maxRequests) {
        // Get TTL to inform client when they can retry
        const ttl = await redis.ttl(key);
        
        logger.warn(`Rate limit exceeded for key: ${key}, count: ${count}`);

        res.setHeader('X-RateLimit-Limit', maxRequests.toString());
        res.setHeader('X-RateLimit-Remaining', '0');
        res.setHeader('X-RateLimit-Reset', new Date(Date.now() + ttl * 1000).toISOString());
        res.setHeader('Retry-After', ttl.toString());

        throw new AppError(message, 429);
      }

      // Increment counter
      if (count === 0) {
        // First request in window, set key with expiration
        await redis.setEx(key, Math.ceil(windowMs / 1000), '1');
      } else {
        // Increment existing counter
        await redis.incr(key);
      }

      // Set rate limit headers
      const remaining = Math.max(0, maxRequests - count - 1);
      res.setHeader('X-RateLimit-Limit', maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', remaining.toString());

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * Pre-configured rate limiters for different use cases
 */
export const rateLimiters = {
  /**
   * Strict rate limiter for trip creation (prevent abuse)
   */
  tripCreation: rateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5, // 5 trips per 15 minutes
    message: 'Too many trip creation requests. Please wait before creating another trip.',
    keyGenerator: (req) => {
      // Use user ID if authenticated, otherwise IP
      const userId = (req as any).userId || req.ip;
      return `rate_limit:trip_create:${userId}`;
    },
  }),

  /**
   * Rate limiter for external API calls
   */
  externalAPI: rateLimiter({
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 30, // 30 requests per minute
    message: 'Too many API requests. Please slow down.',
  }),

  /**
   * General API rate limiter
   */
  general: rateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 100, // 100 requests per 15 minutes
    message: 'Rate limit exceeded. Please try again later.',
  }),

  /**
   * Authentication endpoints rate limiter (prevent brute force)
   */
  auth: rateLimiter({
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5, // 5 attempts per 15 minutes
    message: 'Too many authentication attempts. Please try again later.',
    keyGenerator: (req) => {
      // Use email from body if available, otherwise IP
      const email = req.body?.email || req.ip;
      return `rate_limit:auth:${email}`;
    },
  }),
};

