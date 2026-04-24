import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import {
  getSalesOrderReport,
  getSupervisorDashboard,
  listReportSalesOrders,
  listTimeEntriesForReview
} from "./report.service.js";

const router = Router();

router.get("/sales-orders", requireAuth, requireRole("admin", "supervisor"), async (req, res, next) => {
  try {
    const salesOrders = await listReportSalesOrders(req.query.status);
    res.json({ salesOrders });
  } catch (error) {
    next(error);
  }
});

router.get("/sales-orders/:salesOrderId", requireAuth, requireRole("admin", "supervisor"), async (req, res, next) => {
  try {
    const report = await getSalesOrderReport(req.params.salesOrderId, req.query.date);
    res.json(report);
  } catch (error) {
    next(error);
  }
});

router.get("/supervisor/dashboard", requireAuth, requireRole("admin", "supervisor"), async (req, res, next) => {
  try {
    const dashboard = await getSupervisorDashboard(req.query.date);
    res.json(dashboard);
  } catch (error) {
    next(error);
  }
});

router.get("/time-entries", requireAuth, requireRole("admin", "supervisor"), async (req, res, next) => {
  try {
    const entries = await listTimeEntriesForReview(req.query.date, req.query.departmentId);
    res.json({ entries });
  } catch (error) {
    next(error);
  }
});

export default router;
