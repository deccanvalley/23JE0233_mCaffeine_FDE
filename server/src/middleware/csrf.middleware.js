

export function verifyOrigin(req, res, next) {

  const safeMethods = ["GET", "HEAD", "OPTIONS"];

  if (safeMethods.includes(req.method)) {
    return next();
  }

  const expectedOrigin =
    process.env.APP_ORIGIN;

  if (!expectedOrigin) {
    return next(
      new Error("APP_ORIGIN is not configured")
    );
  }

  const requestOrigin = req.get("origin");

  if (requestOrigin !== expectedOrigin) {
    return res.status(403).json({
      message: "Untrusted request origin"
    });
  }

  next();
}
