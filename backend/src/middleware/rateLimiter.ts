import { Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { redisService } from "../config/redis";
import { config } from "../config/config";

// Memory-based rate limiter for general API endpoints
export const generalRateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: {
    success: false,
    error: "Too many requests, please try again later",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Redis-based rate limiter for purchase attempts
export const purchaseRateLimiter = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.body.userId;
    const client = redisService.getClient();

    if (!userId) {
      next();
      return;
    }

    const key = `rate_limit:purchase:${userId}`;
    const windowMs = 60000; // 1 minute
    const maxRequests = 5; // Max 5 purchase attempts per minute per user

    // Get current count
    const current = await client.get(key);
    const count = current ? parseInt(current) : 0;

    if (count >= maxRequests) {
      const response = {
        success: false,
        error: "Too many purchase attempts, please try again later",
      };
      res.status(429).json(response);
      return;
    }

    // Increment counter
    const pipeline = client.multi();
    pipeline.incr(key);
    pipeline.expire(key, Math.ceil(windowMs / 1000));
    await pipeline.exec();

    next();
  } catch (error) {
    console.error("Rate limiter error:", error);
    // If Redis fails, allow the request to proceed
    next();
  }
};

// IP-based rate limiter for status checks
export const statusRateLimiter = rateLimit({
  windowMs: 60000, // 1 minute
  max: 60, // 60 requests per minute per IP
  message: {
    success: false,
    error: "Too many status check requests, please try again later",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Stricter rate limiter for user creation
export const userCreationRateLimiter = rateLimit({
  windowMs: 300000, // 5 minutes
  max: 3, // 3 user creations per 5 minutes per IP
  message: {
    success: false,
    error: "Too many user creation attempts, please try again later",
  },
  standardHeaders: true,
  legacyHeaders: false,
});




