const { createClient } = require("redis");
require("dotenv").config();

async function clearRedisCache() {
  const client = createClient({
    url: `redis://:${process.env.REDIS_PASSWORD || ""}@${
      process.env.REDIS_HOST || "localhost"
    }:${process.env.REDIS_PORT || 6379}/${process.env.REDIS_DB || 0}`,
  });

  try {
    await client.connect();
    console.log("✅ Connected to Redis");

    // Clear stock cache for the flash sale
    const saleId = "550e8400-e29b-41d4-a716-446655440001";
    const stockKey = `stock:${saleId}`;

    await client.del(stockKey);

    console.log("✅ Redis stock cache cleared");
    console.log(`🗑️ Removed stock cache for sale: ${saleId}`);

    // Clear any purchase tracking caches
    const purchasePattern = `purchase:${saleId}:*`;
    const purchaseKeys = await client.keys(purchasePattern);

    if (purchaseKeys.length > 0) {
      await client.del(purchaseKeys);
      console.log(
        `🗑️ Cleared ${purchaseKeys.length} purchase tracking entries`
      );
    }

    // Clear any locks
    const lockPattern = `lock:sale:${saleId}`;
    const lockKeys = await client.keys(lockPattern);

    if (lockKeys.length > 0) {
      await client.del(lockKeys);
      console.log(`🗑️ Cleared ${lockKeys.length} lock entries`);
    }
  } catch (error) {
    console.error("❌ Error clearing Redis cache:", error);
  } finally {
    await client.disconnect();
    console.log("✅ Disconnected from Redis");
  }
}

clearRedisCache();

