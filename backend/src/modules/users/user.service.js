import { query } from "../../db/pool.js";
import { HttpError } from "../../lib/http-error.js";

function slugifyForEmail(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 40);
}

function generateInternalEmail(fullName) {
  const base = slugifyForEmail(fullName) || "employee";
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base}.${suffix}@internal`;
}

export async function listUsers() {
  const result = await query(
    `SELECT u.id, u.email, u.full_name, u.role, u.is_active, u.department_id, d.name AS department_name
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     ORDER BY u.full_name`
  );

  return result.rows;
}

export async function listActiveEmployees() {
  const result = await query(
    `SELECT u.id, u.full_name, u.role, u.is_active, u.department_id, d.code AS department_code, d.name AS department_name
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     WHERE u.is_active = TRUE AND u.role = 'employee'
     ORDER BY u.full_name`
  );

  return result.rows;
}

export async function createEmployee(payload) {
  // Check if employee with same name already exists.
  // Deleting an employee in the UI deactivates them; recreating should reactivate.
  const existingResult = await query(
    `SELECT id, is_active, role
     FROM users
     WHERE LOWER(full_name) = LOWER($1)`,
    [payload.fullName]
  );

  if (existingResult.rows.length > 0) {
    const existing = existingResult.rows[0];

    if (existing.is_active) {
      throw new HttpError(409, "Employee with this name already exists");
    }

    const result = await query(
      `UPDATE users
       SET role = 'employee',
           department_id = $2,
           is_active = TRUE,
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, email, full_name, role, department_id, is_active`,
      [existing.id, payload.departmentId || null]
    );

    return result.rows[0];
  }

  const email = generateInternalEmail(payload.fullName);

  const result = await query(
    `INSERT INTO users (email, full_name, role, department_id, is_active)
     VALUES ($1, $2, $3, $4, TRUE)
     RETURNING id, email, full_name, role, department_id, is_active`,
    [email, payload.fullName, "employee", payload.departmentId || null]
  );

  return result.rows[0];
}

export async function deactivateEmployee(id) {
  const result = await query(
    `UPDATE users
     SET is_active = FALSE,
         updated_at = NOW()
     WHERE id = $1 AND role = 'employee'
     RETURNING id`,
    [id]
  );

  if (!result.rows[0]) {
    throw new HttpError(404, "Employee not found");
  }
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

