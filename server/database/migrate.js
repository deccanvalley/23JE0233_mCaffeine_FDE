
import fs from "node:fs/promises";
import pool from "../src/config/database.js";

async function migrate() {
  let client;

  try {
    const schema = await fs.readFile(
      new URL("./schema.sql", import.meta.url),
      "utf-8"
    );

    client = await pool.connect();

    await client.query("BEGIN");

    await client.query(schema);

    await client.query("COMMIT");

    console.log("Database schema created successfully.");

  } catch (error) {
    if (client) {
      await client.query("ROLLBACK");
    }

    console.error("Migration failed:", error.message);

    process.exitCode = 1;

  } finally {
    client?.release();
    await pool.end();
  }
}

migrate();
