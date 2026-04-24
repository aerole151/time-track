import { query } from "../../db/pool.js";

export async function submitDailyHours(payload, userId) {
  const result = await query(
    `INSERT INTO daily_submissions (user_id, department_id, submission_date, status)
     VALUES ($1, $2, $3, 'submitted')
     ON CONFLICT (user_id, department_id, submission_date)
     DO UPDATE SET status = 'submitted', submitted_at = NOW(), updated_at = NOW()
     RETURNING *`,
    [userId, payload.departmentId, payload.submissionDate]
  );

  await query(
    `UPDATE time_entries
     SET status = 'submitted', updated_at = NOW()
     WHERE user_id = $1 AND department_id = $2 AND entry_date = $3 AND status <> 'running'`,
    [userId, payload.departmentId, payload.submissionDate]
  );

  return result.rows[0];
}

