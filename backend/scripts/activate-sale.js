const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || "flashsale",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "password",
});

async function activateFlashSale() {
  const client = await pool.connect();

  try {
    // Update the flash sale to start now and end in 2 hours
    const now = new Date();
    const endTime = new Date(now.getTime() + 2 * 60 * 60 * 1000); // 2 hours from now

    const result = await client.query(
      `
      UPDATE flash_sales 
      SET 
        start_time = $1,
        end_time = $2,
        status = 'active',
        updated_at = CURRENT_TIMESTAMP
      WHERE id = '550e8400-e29b-41d4-a716-446655440001'
      RETURNING *
    `,
      [now, endTime]
    );

    if (result.rows.length > 0) {
      console.log("✅ Flash sale activated successfully!");
      console.log("📅 Sale started at:", now.toISOString());
      console.log("⏰ Sale ends at:", endTime.toISOString());
      console.log("🛍️ Status:", result.rows[0].status);
    } else {
      console.log("❌ No flash sale found to activate");
    }
  } catch (error) {
    console.error("❌ Error activating flash sale:", error);
  } finally {
    client.release();
    await pool.end();
  }
}

activateFlashSale();
