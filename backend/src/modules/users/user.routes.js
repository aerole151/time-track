import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { userUpdateSchema, createEmployeeSchema } from "./user.schemas.js";
import { listUsers, listActiveEmployees, createEmployee, deactivateEmployee, updateUser } from "./user.service.js";

const router = Router();

router.get("/employees", requireAuth, async (_req, res, next) => {
  try {
    const employees = await listActiveEmployees();
    res.json({ employees });
  } catch (error) {
    next(error);
  }
});

router.post("/employees", requireAuth, validate(createEmployeeSchema), async (req, res, next) => {
  try {
    const employee = await createEmployee(req.validated.body);
    res.status(201).json({ employee });
  } catch (error) {
    next(error);
  }
});

router.delete("/employees/:id", requireAuth, async (req, res, next) => {
  try {
    await deactivateEmployee(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

router.get("/admin/users", requireAuth, requireRole("admin"), async (_req, res, next) => {
  try {
    const users = await listUsers();
    res.json({ users });
  } catch (error) {
    next(error);
  }
});

router.post("/admin/employees", requireAuth, requireRole("admin"), validate(createEmployeeSchema), async (req, res, next) => {
  try {
    const employee = await createEmployee(req.validated.body);
    res.status(201).json({ employee });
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
