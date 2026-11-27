
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is missing");
}

export const COOKIE_NAME = "auth_token";

export function generateToken(userId) {
  return jwt.sign(
    {},
    JWT_SECRET,
    {
      subject: String(userId),
      expiresIn: process.env.JWT_EXPIRES_IN || "8h",
      algorithm: "HS256",
      issuer: "pep-po-manager"
    }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET, {
    algorithms: ["HS256"],
    issuer: "pep-po-manager"
  });
}

export function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
  };
}
