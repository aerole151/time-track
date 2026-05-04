import { pool, query } from "../../db/pool.js";
import { HttpError } from "../../lib/http-error.js";

export async function listAdminSalesOrders() {
  const result = await query(
    `SELECT id, sales_order_number, customer_name, job_name, status, estimated_hours, is_active, created_at
     FROM sales_orders
     ORDER BY created_at DESC`
  );

  return result.rows;
}

export async function createSalesOrder(payload, userId) {
  const result = await query(
    `INSERT INTO sales_orders (
       sales_order_number, customer_name, job_name, status, estimated_hours, is_active, created_by
     ) VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, sales_order_number, customer_name, job_name, status, estimated_hours, is_active`,
    [
      payload.salesOrderNumber,
      payload.customerName,
      (payload.jobName ?? "").trim(),
      payload.status,
      payload.estimatedHours ?? null,
      payload.status !== "archived",
      userId
    ]
  );

  return result.rows[0];
}

export async function updateSalesOrder(id, payload) {
  const result = await query(
    `UPDATE sales_orders
     SET sales_order_number = $2,
         customer_name = $3,
         job_name = $4,
         status = $5,
         estimated_hours = $6,
         is_active = $7,
         updated_at = NOW()
     WHERE id = $1
     RETURNING id, sales_order_number, customer_name, job_name, status, estimated_hours, is_active`,
    [
      id,
      payload.salesOrderNumber,
      payload.customerName,
      (payload.jobName ?? "").trim(),
      payload.status,
      payload.estimatedHours ?? null,
      payload.status !== "archived"
    ]
  );

  if (!result.rows[0]) {
    throw new HttpError(404, "Sales Order not found");
  }

  return result.rows[0];
}

export async function listProductionNumbers() {
  const result = await query(
    `SELECT pn.id, pn.sales_order_id, so.sales_order_number, pn.production_number, pn.description, pn.status, pn.is_active,
            COALESCE(ARRAY_REMOVE(ARRAY_AGG(pnd.department_id), NULL), '{}') AS department_ids
     FROM production_numbers pn
     INNER JOIN sales_orders so ON so.id = pn.sales_order_id
     LEFT JOIN production_number_departments pnd ON pnd.production_number_id = pn.id
     GROUP BY pn.id, pn.sales_order_id, so.sales_order_number, pn.production_number, pn.description, pn.status, pn.is_active
     ORDER BY so.sales_order_number, pn.production_number`
  );

  return result.rows;
}

export async function createProductionNumber(payload, userId) {
  const connection = await pool.connect();
  try {
    await connection.query("BEGIN");
    const insertResult = await connection.query(
      `INSERT INTO production_numbers (
         sales_order_id, production_number, description, status, is_active, created_by
       ) VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, sales_order_id, production_number, description, status, is_active`,
      [payload.salesOrderId, payload.productionNumber, payload.description, payload.status, payload.status !== "archived", userId]
    );

    const record = insertResult.rows[0];

    for (const departmentId of payload.departmentIds) {
      await connection.query(
        `INSERT INTO production_number_departments (production_number_id, department_id, created_by)
         VALUES ($1, $2, $3)`,
        [record.id, departmentId, userId]
      );
    }

    await connection.query("COMMIT");
    return record;
  } catch (error) {
    await connection.query("ROLLBACK");
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateProductionNumber(id, payload, userId) {
  const connection = await pool.connect();
  try {
    await connection.query("BEGIN");
    const updateResult = await connection.query(
      `UPDATE production_numbers
       SET sales_order_id = $2,
           production_number = $3,
           description = $4,
           status = $5,
           is_active = $6,
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, sales_order_id, production_number, description, status, is_active`,
      [id, payload.salesOrderId, payload.productionNumber, payload.description, payload.status, payload.status !== "archived"]
    );

    if (!updateResult.rows[0]) {
      throw new HttpError(404, "Production Number not found");
    }

    await connection.query("DELETE FROM production_number_departments WHERE production_number_id = $1", [id]);

    for (const departmentId of payload.departmentIds) {
      await connection.query(
        `INSERT INTO production_number_departments (production_number_id, department_id, created_by)
         VALUES ($1, $2, $3)`,
        [id, departmentId, userId]
      );
    }

    await connection.query("COMMIT");
    return updateResult.rows[0];
  } catch (error) {
    await connection.query("ROLLBACK");
    throw error;
  } finally {
    connection.release();
  }
}

export async function listActiveSalesOrdersByDepartment(departmentId) {
  const result = await query(
    `SELECT DISTINCT so.id, so.sales_order_number, so.customer_name, so.job_name, so.estimated_hours
     FROM sales_orders so
     LEFT JOIN production_numbers pn ON pn.sales_order_id = so.id
     LEFT JOIN production_number_departments pnd ON pnd.production_number_id = pn.id
     LEFT JOIN departments d ON d.id = pnd.department_id
     WHERE so.status = 'active'
       AND so.is_active = TRUE
       AND (
         d.id = $1
         OR NOT EXISTS (
           SELECT 1
           FROM production_numbers pn2
           INNER JOIN production_number_departments pnd2 ON pnd2.production_number_id = pn2.id
           WHERE pn2.sales_order_id = so.id
         )
       )
     ORDER BY so.sales_order_number`,
    [departmentId]
  );

  return result.rows;
}

export async function listProductionNumbersForSelection(salesOrderId, departmentId) {
  const result = await query(
    `SELECT pn.id, pn.production_number, pn.description
     FROM production_numbers pn
     LEFT JOIN production_number_departments pnd ON pnd.production_number_id = pn.id
     WHERE pn.sales_order_id = $1
       AND pn.is_active = TRUE
       AND (
         pnd.department_id = $2
         OR NOT EXISTS (
           SELECT 1 FROM production_number_departments pnd2 WHERE pnd2.production_number_id = pn.id
         )
       )
     ORDER BY pn.production_number`,
    [salesOrderId, departmentId]
  );

  return result.rows;
}

async function assertSalesOrderAccessibleForDepartment(salesOrderId, departmentId) {
  const result = await query(
    `SELECT DISTINCT so.id
     FROM sales_orders so
     LEFT JOIN production_numbers pn ON pn.sales_order_id = so.id
     LEFT JOIN production_number_departments pnd ON pnd.production_number_id = pn.id
     LEFT JOIN departments d ON d.id = pnd.department_id
     WHERE so.status = 'active'
       AND so.is_active = TRUE
       AND so.id = $1
       AND (
         d.id = $2
         OR NOT EXISTS (
           SELECT 1
           FROM production_numbers pn2
           INNER JOIN production_number_departments pnd2 ON pnd2.production_number_id = pn2.id
           WHERE pn2.sales_order_id = so.id
         )
       )
     LIMIT 1`,
    [salesOrderId, departmentId]
  );

  if (!result.rows[0]) {
    throw new HttpError(403, "Sales Order is not available for this department");
  }
}

/**
 * Employee adds a production number for the current sales order.
 * Reuses the row if the same number already exists (unique per sales order) and ensures the
 * employee's department is linked (e.g. FAB) in production_number_departments.
 */
export async function upsertEmployeeProductionNumber(payload, userId) {
  const trimmed = String(payload.productionNumber || "").trim();
  if (!trimmed) {
    throw new HttpError(400, "Production number is required");
  }

  await assertSalesOrderAccessibleForDepartment(payload.salesOrderId, payload.departmentId);

  const connection = await pool.connect();
  try {
    await connection.query("BEGIN");

    const existing = await connection.query(
      `SELECT id, sales_order_id, production_number, description, status, is_active
       FROM production_numbers
       WHERE sales_order_id = $1 AND production_number = $2`,
      [payload.salesOrderId, trimmed]
    );

    let record;
    let created = false;
    if (existing.rows[0]) {
      record = existing.rows[0];
    } else {
      const insertResult = await connection.query(
        `INSERT INTO production_numbers (
           sales_order_id, production_number, description, status, is_active, created_by
         ) VALUES ($1, $2, $3, 'active', TRUE, $4)
         RETURNING id, sales_order_id, production_number, description, status, is_active`,
        [payload.salesOrderId, trimmed, "", userId]
      );
      record = insertResult.rows[0];
      created = true;
    }

    await connection.query(
      `INSERT INTO production_number_departments (production_number_id, department_id, created_by)
       VALUES ($1, $2, $3)
       ON CONFLICT (production_number_id, department_id) DO NOTHING`,
      [record.id, payload.departmentId, userId]
    );

    await connection.query("COMMIT");
    return { productionNumber: record, created };
  } catch (error) {
    await connection.query("ROLLBACK");
    throw error;
  } finally {
    connection.release();
  }
}
