import { HttpError } from "../lib/http-error.js";

export function validate(schema, source = "body") {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      return next(new HttpError(400, "Validation failed", result.error.flatten()));
    }

    req.validated = req.validated || {};
    req.validated[source] = result.data;
    next();
  };
}

