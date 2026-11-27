
import express from "express";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pool from "./config/database.js";

dotenv.config();

const app = express();

app.use(express.json());

const __dirname = path.dirname(
  fileURLToPath(import.meta.url)
);


app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    return res.status(200).json({
      status: "OK",
      database: "connected"
    });

  } catch (error) {

    console.error({
      timestamp: new Date().toISOString(),
      message: "Health check failed",
      error: error.message
    });

    return res.status(503).json({
      status: "unavailable",
      database: "disconnected"
    });
  }
});


// Temporary endpoint to test connectivity
app.get("/api/ping", (req, res) => {
  res.json({
    success: true,
    message: "Express backend is connected"
  });
});

// Unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({
    message: "API endpoint not found"
  });
});

// Serve React in production
if (process.env.NODE_ENV === "production") {
  const clientPath = path.resolve(
    __dirname,
    "../../client/dist"
  );

  app.use(express.static(clientPath));

  app.get("/{*splat}", (req, res) => {
    res.sendFile(path.join(clientPath, "index.html"));
  });
}

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
