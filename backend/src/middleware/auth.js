import { HttpError } from "../lib/http-error.js";

export function requireAuth(req, _res, next) {
  if (!req.user) {
    return next(new HttpError(401, "Authentication required"));
  }

  next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new HttpError(401, "Authentication required"));
    }

    if (!roles.includes(req.user.role)) {
      return next(new HttpError(403, "You do not have access to this resource"));
    }

    next();
  };
}

