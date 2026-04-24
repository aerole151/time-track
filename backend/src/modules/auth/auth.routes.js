import { Router } from "express";
import passport from "passport";
import { demoLoginSchema } from "./auth.schemas.js";
import {
  authFailureHandler,
  authSuccessHandler,
  demoLoginHandler,
  getCurrentUserHandler,
  logoutHandler
} from "./auth.controller.js";
import { validate } from "../../middleware/validate.js";

const router = Router();

router.get("/me", getCurrentUserHandler);
router.post("/demo-login", validate(demoLoginSchema), demoLoginHandler);
router.post("/logout", logoutHandler);
router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));
router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: "/api/auth/failure", session: true }),
  authSuccessHandler
);
router.get("/failure", authFailureHandler);

export default router;

