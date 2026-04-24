import { query } from "../../db/pool.js";
import { toEntryDate } from "../../lib/date.js";
import { HttpError } from "../../lib/http-error.js";

async function assertProductionNumberRule(departmentId, productionNumberId) {
  const departmentResult = await query(
    "SELECT id, code, production_number_mode FROM departments WHERE id = $1 AND is_active = TRUE",
    [departmentId]
  );
  const department = departmentResult.rows[0];

  if (!department) {
    throw new HttpError(404, "Department not found");
  }

  return department;
}

export async function startTimer(payload, user) {
  await assertProductionNumberRule(payload.departmentId, payload.productionNumberId);

  const activeTimer = await query(
    "SELECT id FROM time_entries WHERE user_id = $1 AND status = 'running' LIMIT 1",
    [user.id]
  );

  if (activeTimer.rows[0]) {
    throw new HttpError(400, "You already have a running timer");
  }

  const result = await query(
    `INSERT INTO time_entries (
       user_id, department_id, sales_order_id, production_number_id,
       entry_method, started_at, minutes, entry_date, status, created_by
     ) VALUES ($1, $2, $3, $4, 'timer', NOW(), 0, $5, 'running', $1)
     RETURNING *`,
    [user.id, payload.departmentId, payload.salesOrderId, payload.productionNumberId ?? null, toEntryDate()]
  );

  return result.rows[0];
}

export async function stopTimer(payload, user) {
  const result = await query(
    `SELECT id, started_at
     FROM time_entries
     WHERE id = $1 AND user_id = $2 AND status = 'running'`,
    [payload.timeEntryId, user.id]
  );

  const record = result.rows[0];

  if (!record) {
    throw new HttpError(404, "Running timer not found");
  }

  const minutes = Math.max(1, Math.round((Date.now() - new Date(record.started_at).getTime()) / 60000));

  const updateResult = await query(
    `UPDATE time_entries
     SET ended_at = NOW(), minutes = $2, status = 'saved', updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [payload.timeEntryId, minutes]
  );

  return updateResult.rows[0];
}

export async function createManualEntry(payload, user) {
  await assertProductionNumberRule(payload.departmentId, payload.productionNumberId);

  const result = await query(
    `INSERT INTO time_entries (
       user_id, department_id, sales_order_id, production_number_id,
       entry_method, minutes, entry_date, notes, status, created_by
     ) VALUES ($1, $2, $3, $4, 'manual', $5, $6, $7, 'saved', $1)
     RETURNING *`,
    [user.id, payload.departmentId, payload.salesOrderId, payload.productionNumberId ?? null, payload.minutes, payload.entryDate, payload.notes]
  );

  return result.rows[0];
}

export async function listMyEntries(userId, entryDate) {
  const result = await query(
    `SELECT te.id, te.entry_method, te.minutes, te.entry_date, te.status, te.started_at, te.ended_at,
            so.sales_order_number, so.job_name, pn.production_number, d.name AS department_name
     FROM time_entries te
     INNER JOIN sales_orders so ON so.id = te.sales_order_id
     LEFT JOIN production_numbers pn ON pn.id = te.production_number_id
     INNER JOIN departments d ON d.id = te.department_id
     WHERE te.user_id = $1 AND te.entry_date = $2
     ORDER BY te.created_at DESC`,
    [userId, entryDate]
  );

  return result.rows;
}

export async function updateTimeEntry(id, payload, userId) {
  const result = await query(
    `UPDATE time_entries
     SET minutes = $2,
         notes = $3,
         status = $4,
         is_corrected = TRUE,
         corrected_by = $5,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id, payload.minutes, payload.notes, payload.status, userId]
  );

  if (!result.rows[0]) {
    throw new HttpError(404, "Time entry not found");
  }

  return result.rows[0];
}
