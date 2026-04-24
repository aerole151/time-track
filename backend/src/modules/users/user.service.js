import { query } from "../../db/pool.js";
import { HttpError } from "../../lib/http-error.js";

export async function listUsers() {
  const result = await query(
    `SELECT u.id, u.email, u.full_name, u.role, u.is_active, u.department_id, d.name AS department_name
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     ORDER BY u.full_name`
  );

  return result.rows;
}

export async function updateUser(id, payload) {
  const result = await query(
    `UPDATE users
     SET role = $2,
         department_id = $3,
         is_active = $4,
         updated_at = NOW()
     WHERE id = $1
     RETURNING id, email, full_name, role, department_id, is_active`,
    [id, payload.role, payload.departmentId || null, payload.isActive]
  );

  if (!result.rows[0]) {
    throw new HttpError(404, "User not found");
  }

  return result.rows[0];
}

