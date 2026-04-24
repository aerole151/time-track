import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { userUpdateSchema } from "./user.schemas.js";
import { listUsers, updateUser } from "./user.service.js";

const router = Router();

router.get("/admin/users", requireAuth, requireRole("admin"), async (_req, res, next) => {
  try {
    const users = await listUsers();
    res.json({ users });
  } catch (error) {
    next(error);
  }
});

router.patch("/admin/users/:id", requireAuth, requireRole("admin"), validate(userUpdateSchema), async (req, res, next) => {
  try {
    const user = await updateUser(req.params.id, req.validated.body);
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

export default router;
