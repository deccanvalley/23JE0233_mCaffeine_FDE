
import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

import path from "node:path";
import { fileURLToPath } from "node:url";

import pool from "./config/database.js";
import authRoutes from "./routes/auth.routes.js";
import { verifyOrigin } from "./middleware/csrf.middleware.js";

dotenv.config();

const app = express();

const __dirname = path.dirname(
  fileURLToPath(import.meta.url)
);


// Behind Render's reverse proxy
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}


// Middleware
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());


// CSRF protection for API requests
app.use("/api", verifyOrigin);


// Authentication routes
app.use("/api/auth", authRoutes);


// Existing test endpoint
app.get("/api/ping", (req, res) => {
  res.json({
    success: true,
    message: "Express backend is connected"
  });
});


// Database health check
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      status: "OK",
      database: "connected"
    });

  } catch (error) {
    console.error(
      new Date().toISOString(),
      error.message
    );

    res.status(503).json({
      status: "unavailable",
      database: "disconnected"
    });
  }
});


// Unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({
    message: "API endpoint not found"
  });
});


// React production build
if (process.env.NODE_ENV === "production") {

  const clientPath = path.resolve(
    __dirname,
    "../../client/dist"
  );

  app.use(express.static(clientPath));

  app.get("/{*splat}", (req, res) => {
    res.sendFile(
      path.join(clientPath, "index.html")
    );
  });
}


// Global error handler
app.use((error, req, res, next) => {

  console.error({
    timestamp: new Date().toISOString(),
    method: req.method,
    route: req.path,
    message: error.message
  });

  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid request body"
    });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      message: "Request is too large"
    });
  }

  return res.status(500).json({
    message: "Something went wrong. Please try again."
  });
});


const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
