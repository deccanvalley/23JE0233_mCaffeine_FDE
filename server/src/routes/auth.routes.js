
import express from "express";
import rateLimit from "express-rate-limit";

import {
  login,
  logout,
  getCurrentUser
} from "../controllers/auth.controller.js";

import {
  requireAuth,
  requireRole
} from "../middleware/auth.middleware.js";

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,

  message: {
    message: "Too many login attempts. Try again later."
  }
});


// Authentication routes

router.post(
  "/login",
  loginLimiter,
  login
);

router.post(
  "/logout",
  logout
);

router.get(
  "/me",
  requireAuth,
  getCurrentUser
);


// Temporary permission testing routes

router.get(
  "/test/creator",
  requireAuth,
  requireRole("creator"),
  (req, res) => {
    res.json({
      message: "Creator access granted",
      user: req.user
    });
  }
);

router.get(
  "/test/approver",
  requireAuth,
  requireRole("approver"),
  (req, res) => {
    res.json({
      message: "Approver access granted",
      user: req.user
    });
  }
);

export default router;
