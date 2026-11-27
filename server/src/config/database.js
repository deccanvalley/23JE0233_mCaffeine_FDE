
import pg from "pg";
import dotenv from "dotenv";
import fs from "node:fs";

dotenv.config();

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing");
}

const connectionUrl = new URL(process.env.DATABASE_URL);

// Prevent URL parameters from overriding SSL options
for (const param of [
  "sslmode", "sslcert", "sslkey", "sslrootcert", "ssl"
]) {
  connectionUrl.searchParams.delete(param);
}

const pool = new Pool({
  connectionString: connectionUrl.toString(),

  ssl: {
    rejectUnauthorized: true,
    ca: fs.readFileSync(
      new URL("../../certs/supabase-ca.crt", import.meta.url),
      "utf8"
    )
  },

  max: 5,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000
});

pool.on("error", (error) => {
  console.error(
    new Date().toISOString(),
    "Database error:",
    error.message
  );
});

export default pool;
