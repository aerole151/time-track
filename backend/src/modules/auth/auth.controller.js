import { env } from "../../config/env.js";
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

export async function demoLoginHandler(req, res, next) {
  try {
    if (!env.demoAuthBypass) {
      throw new HttpError(403, "Demo login is disabled");
    }

    const { email } = req.validated.body;
    const result = await query(
      `SELECT u.id, u.email, u.full_name, u.role, u.department_id, d.code AS department_code, d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.email = $1 AND u.is_active = TRUE`,
      [email.toLowerCase()]
    );

    const user = result.rows[0];

    if (!user) {
      throw new HttpError(404, "Demo user not found");
    }

    req.login(user, (error) => {
      if (error) {
        return next(error);
      }

      return res.json({ user });
    });
  } catch (error) {
    next(error);
  }
}

export function authFailureHandler(_req, res) {
  res.redirect(`${env.frontendUrl}/login?error=auth_failed`);
}

export function authSuccessHandler(_req, res) {
  res.redirect(`${env.frontendUrl}/app`);
}

