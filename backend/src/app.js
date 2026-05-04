import cors from "cors";
import express from "express";
import session from "express-session";
import passport from "passport";
import { env } from "./config/env.js";
import { createSessionStore } from "./db/session-store.js";
import { configurePassport } from "./modules/auth/auth.service.js";
import authRoutes from "./modules/auth/auth.routes.js";
import departmentRoutes from "./modules/departments/department.routes.js";
import salesOrderRoutes from "./modules/sales-orders/sales-order.routes.js";
import timeEntryRoutes from "./modules/time-entries/time-entry.routes.js";
import dailySubmissionRoutes from "./modules/daily-submissions/daily-submission.routes.js";
import reportRoutes from "./modules/reports/report.routes.js";
import userRoutes from "./modules/users/user.routes.js";
import { errorHandler } from "./middleware/error-handler.js";

export function createApp() {
  const app = express();
  configurePassport();

  if (env.trustProxy) {
    app.set("trust proxy", 1);
  }

  app.use(
    cors({
      origin: env.frontendUrl,
      credentials: true
    })
  );
  app.use(express.json());
  app.use(
    session({
      secret: env.sessionSecret,
      resave: false,
      saveUninitialized: false,
      rolling: true,
      cookie: {
        httpOnly: true,
        sameSite: env.sessionCookieSameSite,
        secure: env.sessionCookieSecure,
        maxAge: 1000 * 60 * 60 * 24 * 14
      },
      store: createSessionStore()
    })
  );
  app.use(passport.initialize());
  app.use(passport.session());

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/departments", departmentRoutes);
  app.use("/api", salesOrderRoutes);
  app.use("/api/time-entries", timeEntryRoutes);
  app.use("/api/daily-submissions", dailySubmissionRoutes);
  app.use("/api/reports", reportRoutes);
  app.use("/api", userRoutes);

  app.use(errorHandler);

  return app;
}
