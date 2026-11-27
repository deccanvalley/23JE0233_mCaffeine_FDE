
import bcrypt from "bcryptjs";
import pool from "../src/config/database.js";

const users = [
  {
    username: "creator1",
    password: process.env.DEMO_CREATOR1_PASSWORD,
    roles: ["creator"]
  },
  {
    username: "creator2",
    password: process.env.DEMO_CREATOR2_PASSWORD,
    roles: ["creator"]
  },
  {
    username: "approver1",
    password: process.env.DEMO_APPROVER1_PASSWORD,
    roles: ["approver"]
  },
  {
    username: "lead1",
    password: process.env.DEMO_LEAD1_PASSWORD,
    roles: ["creator", "approver"]
  }
];

async function seedUsers() {
  let client;

  try {
    for (const user of users) {
      if (!user.password) {
        throw new Error(
          `Password missing for ${user.username}`
        );
      }
    }

    client = await pool.connect();

    await client.query("BEGIN");

    for (const user of users) {

      const passwordHash = await bcrypt.hash(
        user.password,
        12
      );

      const result = await client.query(
        `INSERT INTO users
            (username, password_hash, roles)
         VALUES ($1, $2, $3)
         ON CONFLICT (username) DO NOTHING
         RETURNING username`,
        [
          user.username,
          passwordHash,
          user.roles
        ]
      );

      console.log(
        result.rowCount
          ? `Created: ${user.username}`
          : `Already exists: ${user.username}`
      );
    }

    await client.query("COMMIT");

    console.log("User seeding completed.");

  } catch (error) {
    if (client) {
      await client.query("ROLLBACK");
    }

    console.error("Seed failed:", error.message);
    process.exitCode = 1;

  } finally {
    client?.release();
    await pool.end();
  }
}

seedUsers();
