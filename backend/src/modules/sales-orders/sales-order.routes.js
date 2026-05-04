import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { employeeProductionNumberSchema, productionNumberSchema, salesOrderSchema } from "./sales-order.schemas.js";
import {
  createProductionNumber,
  createSalesOrder,
  listActiveSalesOrdersByDepartment,
  listAdminSalesOrders,
  listProductionNumbers,
  listProductionNumbersForSelection,
  updateProductionNumber,
  updateSalesOrder,
  upsertEmployeeProductionNumber
} from "./sales-order.service.js";

const router = Router();

router.get("/employee/active-sales-orders", requireAuth, async (req, res, next) => {
  try {
    const records = await listActiveSalesOrdersByDepartment(req.query.departmentId);
    res.json({ salesOrders: records });
  } catch (error) {
    next(error);
  }
});

router.get("/employee/production-numbers", requireAuth, async (req, res, next) => {
  try {
    const records = await listProductionNumbersForSelection(req.query.salesOrderId, req.query.departmentId);
    res.json({ productionNumbers: records });
  } catch (error) {
    next(error);
  }
});

router.post(
  "/employee/production-numbers",
  requireAuth,
  validate(employeeProductionNumberSchema),
  async (req, res, next) => {
    try {
      const result = await upsertEmployeeProductionNumber(req.validated.body, req.user.id);
      res.status(result.created ? 201 : 200).json(result);
    } catch (error) {
      next(error);
    }
  }
);

router.get("/admin/sales-orders", requireAuth, requireRole("admin"), async (_req, res, next) => {
  try {
    const records = await listAdminSalesOrders();
    res.json({ salesOrders: records });
  } catch (error) {
    next(error);
  }
});

router.post("/admin/sales-orders", requireAuth, requireRole("admin"), validate(salesOrderSchema), async (req, res, next) => {
  try {
    const record = await createSalesOrder(req.validated.body, req.user.id);
    res.status(201).json({ salesOrder: record });
  } catch (error) {
    next(error);
  }
});

router.patch("/admin/sales-orders/:id", requireAuth, requireRole("admin"), validate(salesOrderSchema), async (req, res, next) => {
  try {
    const record = await updateSalesOrder(req.params.id, req.validated.body);
    res.json({ salesOrder: record });
  } catch (error) {
    next(error);
  }
});

router.get("/admin/production-numbers", requireAuth, requireRole("admin"), async (_req, res, next) => {
  try {
    const records = await listProductionNumbers();
    res.json({ productionNumbers: records });
  } catch (error) {
    next(error);
  }
});

router.post(
  "/admin/production-numbers",
  requireAuth,
  requireRole("admin"),
  validate(productionNumberSchema),
  async (req, res, next) => {
    try {
      const record = await createProductionNumber(req.validated.body, req.user.id);
      res.status(201).json({ productionNumber: record });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/admin/production-numbers/:id",
  requireAuth,
  requireRole("admin"),
  validate(productionNumberSchema),
  async (req, res, next) => {
    try {
      const record = await updateProductionNumber(req.params.id, req.validated.body, req.user.id);
      res.json({ productionNumber: record });
    } catch (error) {
      next(error);
    }
  }
);

export default router;

