import dotenv from "dotenv";

dotenv.config();

const googleWorkspaceDomains = (process.env.GOOGLE_WORKSPACE_DOMAIN || "company.com")
  .split(",")
  .map((domain) => domain.trim().toLowerCase())
  .filter(Boolean);

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT || 4000),
  host: process.env.HOST || "127.0.0.1",
  databaseUrl: process.env.DATABASE_URL || "",
  sessionSecret: process.env.SESSION_SECRET || "change-me",
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
  googleCallbackUrl: process.env.GOOGLE_CALLBACK_URL || "http://localhost:4000/api/auth/google/callback",
  googleWorkspaceDomains,
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  demoAuthBypass: process.env.DEMO_AUTH_BYPASS === "true",
  trustProxy: process.env.TRUST_PROXY === "true" || isProduction,
  sessionCookieSecure:
    process.env.SESSION_COOKIE_SECURE === undefined
      ? isProduction
      : process.env.SESSION_COOKIE_SECURE === "true",
  sessionCookieSameSite: process.env.SESSION_COOKIE_SAMESITE || "lax"
};
