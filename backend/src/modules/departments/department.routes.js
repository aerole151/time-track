import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { listDepartments } from "./department.service.js";

const router = Router();

router.get("/", requireAuth, async (_req, res, next) => {
  try {
    const departments = await listDepartments();
    res.json({ departments });
  } catch (error) {
    next(error);
  }
});

export default router;

