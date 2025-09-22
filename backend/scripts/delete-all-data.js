// delete-all-data.js
// This script deletes all data from all tables in the flash sale database.
// USE WITH CAUTION: This is destructive and cannot be undone.

const { Pool } = require("pg");
require("dotenv").config({ path: "./.env" });

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === "true",
});

async function deleteAllData() {
  try {
    // Disable referential integrity temporarily
    await pool.query("BEGIN");
    await pool.query("SET session_replication_role = replica;");

    // List your tables here in the correct order (child tables first)
    const tables = ["purchases", "flash_sales", "products", "users"];

    for (const table of tables) {
      await pool.query(`DELETE FROM ${table};`);
      console.log(`Deleted all data from ${table}`);
    }

    // Restore referential integrity
    await pool.query("SET session_replication_role = DEFAULT;");
    await pool.query("COMMIT");
    console.log("All data deleted successfully.");
  } catch (err) {
    await pool.query("ROLLBACK");
    console.error("Error deleting data:", err);
  } finally {
    await pool.end();
  }
}

deleteAllData();
