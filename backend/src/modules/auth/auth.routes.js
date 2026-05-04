import { Router } from "express";
import passport from "passport";
import { loginSchema, selectEmployeeSchema } from "./auth.schemas.js";
import {
  loginHandler,
  getCurrentUserHandler,
  logoutHandler,
  selectEmployeeHandler,
  resetToKioskHandler
} from "./auth.controller.js";
import { validate } from "../../middleware/validate.js";
import { requireAuth } from "../../middleware/auth.js";

const router = Router();

router.get("/me", getCurrentUserHandler);
router.post("/login", validate(loginSchema), loginHandler);
router.post("/logout", logoutHandler);
router.post("/select-employee", requireAuth, validate(selectEmployeeSchema), selectEmployeeHandler);
router.post("/reset-kiosk", requireAuth, resetToKioskHandler);

export default router;

