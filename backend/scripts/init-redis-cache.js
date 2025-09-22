const { createClient } = require("redis");
require("dotenv").config();

async function initRedisCache() {
  const client = createClient({
    url: `redis://:${process.env.REDIS_PASSWORD || ""}@${
      process.env.REDIS_HOST || "localhost"
    }:${process.env.REDIS_PORT || 6379}/${process.env.REDIS_DB || 0}`,
  });

  try {
    await client.connect();
    console.log("✅ Connected to Redis");

    // Initialize stock cache for the flash sale
    const saleId = "550e8400-e29b-41d4-a716-446655440001";
    const stockKey = `stock:${saleId}`;

    // Set initial stock to 100 (you can adjust this value)
    await client.set(stockKey, "100");

    console.log("✅ Redis stock cache initialized");
    console.log(`📦 Stock set to 100 for sale: ${saleId}`);

    // Verify the cache
    const cachedStock = await client.get(stockKey);
    console.log(`🔍 Cached stock value: ${cachedStock}`);
  } catch (error) {
    console.error("❌ Error initializing Redis cache:", error);
  } finally {
    await client.disconnect();
    console.log("✅ Disconnected from Redis");
  }
}

initRedisCache();
