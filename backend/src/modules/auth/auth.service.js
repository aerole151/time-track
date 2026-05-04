import passport from "passport";
import PassportLocal from "passport-local";
import { query } from "../../db/pool.js";
import { HttpError } from "../../lib/http-error.js";

const LocalStrategy = PassportLocal.Strategy;

const MASTER_PASSWORD = "upstream2017!";
const ADMIN_CODE = process.env.ADMIN_CODE || "Upstream@2017!";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@internal";
const ADMIN_FULL_NAME = process.env.ADMIN_FULL_NAME || "Upstream Data Admin";

export function configurePassport() {
  passport.serializeUser((user, done) => done(null, user.id));

  passport.deserializeUser(async (id, done) => {
    try {
      const result = await query(
        `SELECT u.id, u.full_name, u.role, u.department_id, d.code AS department_code, d.name AS department_name
         FROM users u
         LEFT JOIN departments d ON d.id = u.department_id
         WHERE u.id = $1 AND u.is_active = TRUE`,
        [id]
      );

      done(null, result.rows[0] || false);
    } catch (error) {
      done(error);
    }
  });

  // Simple strategy that validates password and creates/returns a kiosk user
  passport.use(
    new LocalStrategy(
      {
        usernameField: "password",
        passwordField: "password",
        passReqToCallback: true
      },
      async (_req, password, _password2, done) => {
        try {
          // Admin login: using admin code as the password
          if (password === ADMIN_CODE) {
            const adminResult = await query(
              `INSERT INTO users (email, full_name, role, is_active)
               VALUES ($1, $2, 'admin', TRUE)
               ON CONFLICT (email) DO UPDATE
                 SET full_name = EXCLUDED.full_name,
                     role = EXCLUDED.role,
                     is_active = TRUE,
                     updated_at = NOW()
               RETURNING id, full_name, role, department_id`,
              [ADMIN_EMAIL, ADMIN_FULL_NAME]
            );

            const adminUser = adminResult.rows[0];
            adminUser.department_code = null;
            adminUser.department_name = null;

            return done(null, adminUser);
          }

          // Employee / kiosk login: shared master password
          if (password !== MASTER_PASSWORD) {
            return done(new HttpError(401, "Invalid password"));
          }

          // Find or create a "kiosk" user that represents this session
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

          const user = kioskResult.rows[0];
          user.department_code = null;
          user.department_name = null;

          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    )
  );

  return passport;
}
