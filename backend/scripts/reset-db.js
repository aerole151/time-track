import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { pool } from "../src/db/pool.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  const schemaPath = path.resolve(__dirname, "../sql/schema.sql");
  const schemaSql = await fs.readFile(schemaPath, "utf8");

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Wipe everything in the public schema (including session table).
    await client.query("DROP SCHEMA IF EXISTS public CASCADE");
    await client.query("CREATE SCHEMA public");

    // Recreate tables/extensions.
    await client.query(schemaSql);

    // Minimal baseline data: departments only.
    await client.query(
      `INSERT INTO departments (code, name, production_number_mode, is_active)
       VALUES
         ('FAB', 'Fabrication', 'required', TRUE),
         ('WELD', 'Welding', 'required', TRUE),
         ('ELEC', 'Electrical', 'optional', TRUE),
         ('ENG', 'Engine', 'optional', TRUE),
         ('ADMIN', 'Admin', 'hidden', TRUE)
       ON CONFLICT (code) DO UPDATE
         SET name = EXCLUDED.name,
             production_number_mode = EXCLUDED.production_number_mode,
             is_active = EXCLUDED.is_active,
             updated_at = NOW()`
    );

    await client.query("COMMIT");
    console.log("Database reset complete (departments only).");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});

