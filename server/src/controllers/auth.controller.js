
import bcrypt from "bcryptjs";
import { z } from "zod";

import pool from "../config/database.js";

import {
  generateToken,
  COOKIE_NAME,
  cookieOptions
} from "../utils/token.js";

const loginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(128)
});

// POST /api/auth/login
export async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Username and password are required"
      });
    }

    const { username, password } = parsed.data;

    const result = await pool.query(
      `SELECT id, username, password_hash, roles
       FROM users
       WHERE username = $1`,
      [username.toLowerCase()]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({
        message: "Invalid username or password"
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid username or password"
      });
    }

    const token = generateToken(user.id);

    res.cookie(
      COOKIE_NAME,
      token,
      {
        ...cookieOptions(),
        maxAge: 8 * 60 * 60 * 1000
      }
    );

    return res.status(200).json({
      message: "Login successful",
      user: {
        id: user.id,
        username: user.username,
        roles: user.roles
      }
    });

  } catch (error) {
    next(error);
  }
}


// POST /api/auth/logout
export function logout(req, res) {
  res.clearCookie(
    COOKIE_NAME,
    cookieOptions()
  );

  return res.status(200).json({
    message: "Logout successful"
  });
}


// GET /api/auth/me
export function getCurrentUser(req, res) {
  return res.status(200).json({
    user: req.user
  });
}
