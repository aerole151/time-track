import { query } from "../../db/pool.js";
import { toEntryDate } from "../../lib/date.js";

export async function listReportSalesOrders(status) {
  const params = [];
  let whereClause = "";

  if (status) {
    params.push(status);
    whereClause = "WHERE status = $1";
  }

  const result = await query(
    `SELECT so.id,
            so.sales_order_number,
            so.customer_name,
            so.job_name,
            so.status,
            so.estimated_hours,
            COALESCE(SUM(te.minutes), 0) / 60.0 AS cumulative_hours,
            COALESCE(SUM(CASE WHEN te.entry_date = CURRENT_DATE THEN te.minutes END), 0) / 60.0 AS hours_today
     FROM sales_orders so
     LEFT JOIN time_entries te ON te.sales_order_id = so.id
     ${whereClause}
     GROUP BY so.id
     ORDER BY so.sales_order_number`,
    params
  );

  return result.rows.map((row) => ({
    ...row,
    variance_hours:
      row.estimated_hours === null ? null : Number(row.cumulative_hours) - Number(row.estimated_hours)
  }));
}

export async function getSalesOrderReport(salesOrderId, date = toEntryDate()) {
  const [
    summaryResult,
    byProductionNumberResult,
    byDepartmentResult,
    byEmployeeResult,
    employeeEntryResult
  ] = await Promise.all([
    query(
      `SELECT so.id, so.sales_order_number, so.customer_name, so.job_name, so.estimated_hours,
              COALESCE(SUM(CASE WHEN te.entry_date = $2 THEN te.minutes END), 0) / 60.0 AS hours_today,
              COALESCE(SUM(te.minutes), 0) / 60.0 AS cumulative_hours
       FROM sales_orders so
       LEFT JOIN time_entries te ON te.sales_order_id = so.id
       WHERE so.id = $1
       GROUP BY so.id`,
      [salesOrderId, date]
    ),
    query(
      `SELECT COALESCE(pn.production_number, 'Unassigned') AS label, COALESCE(SUM(te.minutes), 0) / 60.0 AS hours
       FROM time_entries te
       LEFT JOIN production_numbers pn ON pn.id = te.production_number_id
       WHERE te.sales_order_id = $1
       GROUP BY COALESCE(pn.production_number, 'Unassigned')
       ORDER BY label`,
      [salesOrderId]
    ),
    query(
      `SELECT d.name AS label, COALESCE(SUM(te.minutes), 0) / 60.0 AS hours
       FROM time_entries te
       INNER JOIN departments d ON d.id = te.department_id
       WHERE te.sales_order_id = $1
       GROUP BY d.name
       ORDER BY d.name`,
      [salesOrderId]
    ),
    query(
      `SELECT u.id AS user_id, u.full_name AS label, COALESCE(SUM(te.minutes), 0) / 60.0 AS hours
       FROM time_entries te
       INNER JOIN users u ON u.id = te.user_id
       WHERE te.sales_order_id = $1
       GROUP BY u.id, u.full_name
       ORDER BY u.full_name`,
      [salesOrderId]
    ),
    query(
      `SELECT te.id,
              te.user_id,
              te.entry_date,
              te.minutes,
              te.entry_method,
              te.status,
              te.notes,
              d.name AS department_name,
              COALESCE(pn.production_number, 'Unassigned') AS production_number
       FROM time_entries te
       INNER JOIN users u ON u.id = te.user_id
       INNER JOIN departments d ON d.id = te.department_id
       LEFT JOIN production_numbers pn ON pn.id = te.production_number_id
       WHERE te.sales_order_id = $1
       ORDER BY u.full_name, te.entry_date DESC, te.created_at DESC`,
      [salesOrderId]
    )
  ]);

  const summary = summaryResult.rows[0] || null;
  const entriesByEmployee = employeeEntryResult.rows.reduce((employeeMap, entry) => {
    const employeeDates = employeeMap.get(entry.user_id) || new Map();
    const entryDate =
      typeof entry.entry_date === "string"
        ? entry.entry_date
        : entry.entry_date?.toISOString().slice(0, 10);
    const dateBucket = employeeDates.get(entryDate) || {
      date: entryDate,
      hours: 0,
      entries: []
    };

    const hours = Number(entry.minutes || 0) / 60;
    dateBucket.hours += hours;
    dateBucket.entries.push({
      id: entry.id,
      hours,
      minutes: entry.minutes,
      entry_method: entry.entry_method,
      status: entry.status,
      notes: entry.notes,
      department_name: entry.department_name,
      production_number: entry.production_number
    });

    employeeDates.set(entryDate, dateBucket);
    employeeMap.set(entry.user_id, employeeDates);
    return employeeMap;
  }, new Map());

  return {
    summary: summary
      ? {
          ...summary,
          variance_hours:
            summary.estimated_hours === null
              ? null
              : Number(summary.cumulative_hours) - Number(summary.estimated_hours)
        }
      : null,
    byProductionNumber: byProductionNumberResult.rows,
    byDepartment: byDepartmentResult.rows,
    byEmployee: byEmployeeResult.rows.map((employee) => ({
      ...employee,
      userId: employee.user_id,
      dates: Array.from(entriesByEmployee.get(employee.user_id)?.values() || []).map((entryDate) => ({
        ...entryDate,
        hours: Number(entryDate.hours.toFixed(2))
      }))
    }))
  };
}

export async function getSupervisorDashboard(date = toEntryDate()) {
  const [submissionsResult, missingResult, totalsResult] = await Promise.all([
    query(
      `SELECT u.id AS user_id, u.full_name, u.role, d.name AS department_name, ds.status, ds.submitted_at
       FROM users u
       INNER JOIN departments d ON d.id = u.department_id
       LEFT JOIN daily_submissions ds
         ON ds.user_id = u.id
        AND ds.department_id = u.department_id
        AND ds.submission_date = $1
       WHERE u.role = 'employee' AND u.is_active = TRUE
       ORDER BY d.name, u.full_name`,
      [date]
    ),
    query(
      `SELECT u.id AS user_id, u.full_name, d.name AS department_name,
              COALESCE(SUM(te.minutes), 0) / 60.0 AS logged_hours
       FROM users u
       INNER JOIN departments d ON d.id = u.department_id
       LEFT JOIN time_entries te
         ON te.user_id = u.id
        AND te.entry_date = $1
       WHERE u.role = 'employee' AND u.is_active = TRUE
       GROUP BY u.id, u.full_name, d.name
       HAVING COALESCE(SUM(te.minutes), 0) = 0
       ORDER BY d.name, u.full_name`,
      [date]
    ),
    query(
      `SELECT so.id, so.sales_order_number, so.job_name, d.name AS department_name,
              COALESCE(SUM(te.minutes), 0) / 60.0 AS hours
       FROM time_entries te
       INNER JOIN sales_orders so ON so.id = te.sales_order_id
       INNER JOIN departments d ON d.id = te.department_id
       WHERE te.entry_date = $1
       GROUP BY so.id, so.sales_order_number, so.job_name, d.name
       ORDER BY so.sales_order_number, d.name`,
      [date]
    )
  ]);

  return {
    submissions: submissionsResult.rows,
    missingHours: missingResult.rows,
    totals: totalsResult.rows
  };
}

export async function listTimeEntriesForReview(date = toEntryDate(), departmentId) {
  const params = [date];
  let departmentClause = "";

  if (departmentId) {
    params.push(departmentId);
    departmentClause = "AND te.department_id = $2";
  }

  const result = await query(
    `SELECT te.id, te.minutes, te.status, te.notes, te.entry_method, te.entry_date,
            u.full_name, d.name AS department_name, so.sales_order_number,
            so.job_name, pn.production_number
     FROM time_entries te
     INNER JOIN users u ON u.id = te.user_id
     INNER JOIN departments d ON d.id = te.department_id
     INNER JOIN sales_orders so ON so.id = te.sales_order_id
     LEFT JOIN production_numbers pn ON pn.id = te.production_number_id
     WHERE te.entry_date = $1
       ${departmentClause}
     ORDER BY d.name, u.full_name, so.sales_order_number, te.created_at DESC`,
    params
  );

  return result.rows;
}
