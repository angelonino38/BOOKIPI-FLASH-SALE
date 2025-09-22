import dotenv from "dotenv";

dotenv.config();

export const config = {
  server: {
    port: parseInt(process.env.PORT || "3001", 10),
    nodeEnv: process.env.NODE_ENV || "development",
  },
  database: {
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "5432", 10),
    name: process.env.DB_NAME || "flashsale",
    user: process.env.DB_USER || "flashsale",
    password: process.env.DB_PASSWORD || "flashsale123",
    ssl: process.env.DB_SSL === "true",
  },
  redis: {
    host: process.env.REDIS_HOST || "localhost",
    port: parseInt(process.env.REDIS_PORT || "6379", 10),
    password: process.env.REDIS_PASSWORD || "flashsale123",
    db: parseInt(process.env.REDIS_DB || "0", 10),
  },
  flashSale: {
    startTime: new Date(
      process.env.FLASH_SALE_START_TIME || "2025-09-22T01:30:02Z"
    ),
    endTime: new Date(
      process.env.FLASH_SALE_END_TIME || "2025-09-22T03:30:02Z"
    ),
    maxItemsPerUser: parseInt(
      process.env.FLASH_SALE_MAX_ITEMS_PER_USER || "1",
      10
    ),
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "60000", 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "100", 10),
  },
  logging: {
    level: process.env.LOG_LEVEL || "info",
    file: process.env.LOG_FILE || "logs/app.log",
  },
  security: {
    jwtSecret: process.env.JWT_SECRET || "your-super-secret-jwt-key-here",
    sessionSecret:
      process.env.SESSION_SECRET || "your-super-secret-session-key-here",
  },
};
