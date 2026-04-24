import { query } from "../../db/pool.js";

export async function listDepartments() {
  const result = await query(
    `SELECT id, code, name, production_number_mode
     FROM departments
     WHERE is_active = TRUE
     ORDER BY name`
  );

  return result.rows;
}

