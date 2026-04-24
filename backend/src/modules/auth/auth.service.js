import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { env } from "../../config/env.js";
import { query } from "../../db/pool.js";
import { HttpError } from "../../lib/http-error.js";

function getGoogleDisplayName(profile) {
  return (
    profile.displayName?.trim() ||
    [profile.name?.givenName, profile.name?.familyName].filter(Boolean).join(" ").trim() ||
    "New Employee"
  );
}

export function configurePassport() {
  passport.serializeUser((user, done) => done(null, user.id));

  passport.deserializeUser(async (id, done) => {
    try {
      const result = await query(
        `SELECT u.id, u.email, u.full_name, u.role, u.department_id, d.code AS department_code, d.name AS department_name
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

  if (!env.googleClientId || !env.googleClientSecret) {
    return passport;
  }

  passport.use(
    new GoogleStrategy(
      {
        clientID: env.googleClientId,
        clientSecret: env.googleClientSecret,
        callbackURL: env.googleCallbackUrl
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value?.toLowerCase();
          const fullName = getGoogleDisplayName(profile);
          const isAllowedWorkspaceEmail =
            !!email &&
            env.googleWorkspaceDomains.some((domain) => email.endsWith(`@${domain}`));

          if (!isAllowedWorkspaceEmail) {
            return done(new HttpError(403, "Only company Google Workspace accounts are allowed"));
          }

          const existingUserResult = await query(
            `SELECT id, email, full_name, role, department_id, is_active
             FROM users
             WHERE email = $1`,
            [email]
          );

          const existingUser = existingUserResult.rows[0];

          if (existingUser && !existingUser.is_active) {
            return done(new HttpError(403, "Your account is inactive"));
          }

          let user;

          if (existingUser) {
            const updatedUserResult = await query(
              `UPDATE users
               SET google_subject = $1,
                   full_name = $2,
                   updated_at = NOW()
               WHERE id = $3
               RETURNING id, email, full_name, role, department_id`,
              [profile.id, fullName, existingUser.id]
            );
            user = updatedUserResult.rows[0];
          } else {
            const insertedUserResult = await query(
              `INSERT INTO users (email, full_name, role, department_id, google_subject, is_active)
               VALUES ($1, $2, 'employee', NULL, $3, TRUE)
               RETURNING id, email, full_name, role, department_id`,
              [email, fullName, profile.id]
            );
            user = insertedUserResult.rows[0];
          }

          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    )
  );

  return passport;
}

export async function getCurrentUser(userId) {
  const result = await query(
    `SELECT u.id, u.email, u.full_name, u.role, u.department_id, d.code AS department_code, d.name AS department_name
     FROM users u
     LEFT JOIN departments d ON d.id = u.department_id
     WHERE u.id = $1`,
    [userId]
  );

  return result.rows[0];
}
