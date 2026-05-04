import passport from "passport";
import { query } from "../../db/pool.js";
import { HttpError } from "../../lib/http-error.js";

export function getCurrentUserHandler(req, res) {
  res.json({ user: req.user || null });
}

export function logoutHandler(req, res, next) {
  req.logout((error) => {
    if (error) {
      return next(error);
    }

    req.session.destroy(() => {
      res.status(204).send();
    });
  });
}

export async function loginHandler(req, res, next) {
  passport.authenticate("local", (error, user, info) => {
    if (error) {
      return next(error);
    }

    if (!user) {
      return next(new HttpError(401, info?.message || "Invalid credentials"));
    }

    req.login(user, (loginError) => {
      if (loginError) {
        return next(loginError);
      }

      return res.json({ user });
    });
  })(req, res, next);
}

export async function selectEmployeeHandler(req, res, next) {
  try {
    const result = await query(
      `SELECT u.id, u.full_name, u.role, u.department_id, d.code AS department_code, d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.id = $1 AND u.is_active = TRUE AND u.role = 'employee'`,
      [req.validated.body.employeeId]
    );

    const employee = result.rows[0];
    if (!employee) {
      return next(new HttpError(404, "Employee not found"));
    }

    req.login(employee, (loginError) => {
      if (loginError) {
        return next(loginError);
      }

      return res.json({ user: employee });
    });
  } catch (error) {
    next(error);
  }
}

export async function resetToKioskHandler(req, res, next) {
  try {
    const kioskResult = await query(
      `INSERT INTO users (email, full_name, role, is_active)
       VALUES ('kiosk@internal', 'Kiosk', 'employee', TRUE)
       ON CONFLICT (email) DO UPDATE
         SET full_name = EXCLUDED.full_name,
             role = EXCLUDED.role,
             is_active = TRUE,
             updated_at = NOW()
       RETURNING id, full_name, role, department_id`
    );

    const kioskUser = kioskResult.rows[0];
    kioskUser.department_code = null;
    kioskUser.department_name = null;

    req.login(kioskUser, (loginError) => {
      if (loginError) {
        return next(loginError);
      }

      return res.json({ user: kioskUser });
    });
  } catch (error) {
    next(error);
  }
}

