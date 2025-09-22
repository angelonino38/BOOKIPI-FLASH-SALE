const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || "flashsale",
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "password",
});

async function deactivateFlashSale() {
  const client = await pool.connect();

  try {
    // Update the flash sale to ended status
    const result = await client.query(
      `
      UPDATE flash_sales 
      SET 
        status = 'ended',
        updated_at = CURRENT_TIMESTAMP
      WHERE id = '550e8400-e29b-41d4-a716-446655440001'
      RETURNING *
    `
    );

    if (result.rows.length > 0) {
      console.log("✅ Flash sale deactivated successfully!");
      console.log("🛍️ Status:", result.rows[0].status);
      console.log("📅 Updated at:", result.rows[0].updated_at);
    } else {
      console.log("❌ No flash sale found to deactivate");
    }
  } catch (error) {
    console.error("❌ Error deactivating flash sale:", error);
  } finally {
    client.release();
    await pool.end();
  }
}

deactivateFlashSale();
