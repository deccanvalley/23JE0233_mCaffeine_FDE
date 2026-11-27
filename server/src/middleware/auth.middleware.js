
import pool from "../config/database.js";

import {
  verifyToken,
  COOKIE_NAME
} from "../utils/token.js";


// Verify that a user is logged in
export async function requireAuth(req, res, next) {

  const token = req.cookies?.[COOKIE_NAME];

  if (!token) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  let decoded;

  try {
    decoded = verifyToken(token);

  } catch {
    return res.status(401).json({
      message: "Invalid or expired session"
    });
  }

  try {
    const result = await pool.query(
      `SELECT id, username, roles
       FROM users
       WHERE id = $1`,
      [decoded.sub]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({
        message: "User no longer exists"
      });
    }

    req.user = user;

    next();

  } catch (error) {
    next(error);
  }
}


// Verify that a user has the required role
export function requireRole(...allowedRoles) {

  return function (req, res, next) {

    if (!req.user) {
      return res.status(401).json({
        message: "Authentication required"
      });
    }

    const hasPermission = allowedRoles.some(
      role => req.user.roles.includes(role)
    );

    if (!hasPermission) {
      return res.status(403).json({
        message: "You do not have permission"
      });
    }

    next();
  };
}
