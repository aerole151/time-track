import dotenv from "dotenv";

dotenv.config();

const googleWorkspaceDomains = (process.env.GOOGLE_WORKSPACE_DOMAIN || "company.com")
  .split(",")
  .map((domain) => domain.trim().toLowerCase())
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL || "",
  sessionSecret: process.env.SESSION_SECRET || "change-me",
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
  googleCallbackUrl: process.env.GOOGLE_CALLBACK_URL || "http://localhost:4000/api/auth/google/callback",
  googleWorkspaceDomains,
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  demoAuthBypass: process.env.DEMO_AUTH_BYPASS === "true"
};
