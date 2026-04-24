import connectPgSimple from "connect-pg-simple";
import session from "express-session";
import pg from "pg";
import { env } from "../config/env.js";

const PgStore = connectPgSimple(session);

export function createSessionStore() {
  return new PgStore({
    pool: new pg.Pool({ connectionString: env.databaseUrl }),
    tableName: "session"
  });
}

