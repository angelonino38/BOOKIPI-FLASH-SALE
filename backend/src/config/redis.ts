import { createClient, RedisClientType } from "redis";
import { config } from "./config";

class RedisService {
  private client: RedisClientType;

  constructor() {
    this.client = createClient({
      socket: {
        host: config.redis.host,
        port: config.redis.port,
      },
      password: config.redis.password,
      database: config.redis.db,
    });

    this.client.on("error", (err) => {
      console.error("Redis Client Error:", err);
    });

    this.client.on("connect", () => {
      console.log("✅ Redis client connected");
    });

    this.client.on("ready", () => {
      console.log("✅ Redis client ready");
    });

    this.client.on("end", () => {
      console.log("❌ Redis client disconnected");
    });
  }

  async connect(): Promise<void> {
    try {
      await this.client.connect();
    } catch (error) {
      console.error("Failed to connect to Redis:", error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    await this.client.disconnect();
  }

  getClient(): RedisClientType {
    return this.client;
  }

  // Distributed lock implementation
  async acquireLock(key: string, ttl: number = 10000): Promise<boolean> {
    const lockKey = `lock:${key}`;
    const lockValue = Date.now().toString();

    try {
      const result = await this.client.setNX(lockKey, lockValue);
      if (result) {
        await this.client.expire(lockKey, Math.ceil(ttl / 1000));
        return true;
      }
      return false;
    } catch (error) {
      console.error("Error acquiring lock:", error);
      return false;
    }
  }

  async releaseLock(key: string): Promise<boolean> {
    const lockKey = `lock:${key}`;
    try {
      await this.client.del(lockKey);
      return true;
    } catch (error) {
      console.error("Error releasing lock:", error);
      return false;
    }
  }

  // Atomic operations
  async decrementWithLimit(key: string, limit: number = 0): Promise<number> {
    const luaScript = `
      local current = redis.call('GET', KEYS[1])
      if current == false then
        return -1
      end
      local val = tonumber(current)
      if val <= tonumber(ARGV[1]) then
        return -2
      end
      return redis.call('DECR', KEYS[1])
    `;

    try {
      const result = await this.client.eval(luaScript, {
        keys: [key],
        arguments: [limit.toString()],
      });
      return result as number;
    } catch (error) {
      console.error("Error in atomic decrement:", error);
      return -1;
    }
  }

  // Check if user has purchased
  async hasUserPurchased(userId: string, saleId: string): Promise<boolean> {
    const key = `purchase:${saleId}:${userId}`;
    const result = await this.client.get(key);
    return result !== null;
  }

  // Mark user as purchased
  async markUserPurchased(
    userId: string,
    saleId: string,
    ttl: number = 3600
  ): Promise<void> {
    const key = `purchase:${saleId}:${userId}`;
    await this.client.setEx(key, Math.ceil(ttl / 1000), "1");
  }
}

export const redisService = new RedisService();
