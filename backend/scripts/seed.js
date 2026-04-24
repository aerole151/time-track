import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { pool } from "../src/db/pool.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  const schemaPath = path.resolve(__dirname, "../sql/schema.sql");
  const schemaSql = await fs.readFile(schemaPath, "utf8");
  await pool.query(schemaSql);

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const departmentResult = await client.query(
      `INSERT INTO departments (code, name, production_number_mode)
       VALUES
         ('FAB', 'Fabrication', 'required'),
         ('WELD', 'Welding', 'required'),
         ('ELEC', 'Electrical', 'optional'),
         ('ENG', 'Engine', 'optional'),
         ('ADMIN', 'Admin', 'hidden')
       ON CONFLICT (code) DO UPDATE
         SET name = EXCLUDED.name,
             production_number_mode = EXCLUDED.production_number_mode,
             updated_at = NOW()
       RETURNING id, code`
    );

    const departmentMap = Object.fromEntries(departmentResult.rows.map((row) => [row.code, row.id]));

    const adminUser = await client.query(
      `INSERT INTO users (email, full_name, role, department_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO UPDATE
         SET full_name = EXCLUDED.full_name,
             role = EXCLUDED.role,
             department_id = EXCLUDED.department_id,
             updated_at = NOW()
       RETURNING id`,
      ["admin@company.com", "Alex Admin", "admin", departmentMap.ADMIN]
    );

    const adminId = adminUser.rows[0].id;

    const demoUsers = [
      ["aerole@upstreamdata.ca", "Aerole", "admin", departmentMap.ADMIN],
      ["supervisor@company.com", "Sam Supervisor", "supervisor", departmentMap.FAB],
      ["fab1@company.com", "Fran Fabricator", "employee", departmentMap.FAB],
      ["weld1@company.com", "Will Welder", "employee", departmentMap.WELD],
      ["electrical1@company.com", "Eli Electrical", "employee", departmentMap.ELEC],
      ["engine1@company.com", "Erin Engine", "employee", departmentMap.ENG]
    ];

    for (const [email, fullName, role, departmentId] of demoUsers) {
      await client.query(
        `INSERT INTO users (email, full_name, role, department_id, created_by)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (email) DO UPDATE
           SET full_name = EXCLUDED.full_name,
               role = EXCLUDED.role,
               department_id = EXCLUDED.department_id,
               updated_at = NOW()`,
        [email, fullName, role, departmentId, adminId]
      );
    }

    const salesOrderResult = await client.query(
      `INSERT INTO sales_orders (
         sales_order_number, customer_name, job_name, status, estimated_hours, created_by
       ) VALUES
         ('SO-1001', 'Northern Aggregates', 'Crusher Retrofit', 'active', 140, $1),
         ('SO-1002', 'Prairie Energy', 'Panel Upgrade', 'active', 64, $1),
         ('SO-1003', 'Riverline Foods', 'Conveyor Build', 'completed', 88, $1)
       ON CONFLICT (sales_order_number) DO UPDATE
         SET customer_name = EXCLUDED.customer_name,
             job_name = EXCLUDED.job_name,
             status = EXCLUDED.status,
             estimated_hours = EXCLUDED.estimated_hours,
             updated_at = NOW()
       RETURNING id, sales_order_number`,
      [adminId]
    );

    const salesOrderMap = Object.fromEntries(salesOrderResult.rows.map((row) => [row.sales_order_number, row.id]));

    const productionResult = await client.query(
      `INSERT INTO production_numbers (
         sales_order_id, production_number, description, status, created_by
       ) VALUES
         ($1, 'PN-1001-A', 'Main frame fabrication', 'active', $4),
         ($1, 'PN-1001-W', 'Main frame weld-out', 'active', $4),
         ($2, 'PN-1002-E', 'Control panel wiring', 'active', $4),
         ($3, 'PN-1003-F', 'Conveyor frame package', 'active', $4)
       ON CONFLICT (sales_order_id, production_number) DO UPDATE
         SET description = EXCLUDED.description,
             status = EXCLUDED.status,
             updated_at = NOW()
       RETURNING id, production_number`,
      [salesOrderMap["SO-1001"], salesOrderMap["SO-1002"], salesOrderMap["SO-1003"], adminId]
    );

    const productionMap = Object.fromEntries(productionResult.rows.map((row) => [row.production_number, row.id]));

    const mappings = [
      [productionMap["PN-1001-A"], departmentMap.FAB],
      [productionMap["PN-1001-W"], departmentMap.WELD],
      [productionMap["PN-1002-E"], departmentMap.ELEC],
      [productionMap["PN-1003-F"], departmentMap.FAB]
    ];

    for (const [productionNumberId, departmentId] of mappings) {
      await client.query(
        `INSERT INTO production_number_departments (production_number_id, department_id, created_by)
         VALUES ($1, $2, $3)
         ON CONFLICT (production_number_id, department_id) DO NOTHING`,
        [productionNumberId, departmentId, adminId]
      );
    }

    await client.query("COMMIT");
    console.log("Seed complete");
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
