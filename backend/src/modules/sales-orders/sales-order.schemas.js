import { z } from "zod";

export const salesOrderSchema = z.object({
  salesOrderNumber: z.string().min(1),
  customerName: z.string().min(1),
  /** Optional on create; stored as empty string when omitted. */
  jobName: z.string().optional().default(""),
  status: z.enum(["draft", "active", "inactive", "completed", "archived"]),
  estimatedHours: z.coerce.number().min(0).nullable().optional()
});

export const productionNumberSchema = z.object({
  salesOrderId: z.string().uuid(),
  productionNumber: z.string().min(1),
  description: z.string().optional().default(""),
  status: z.enum(["active", "inactive", "archived"]).default("active"),
  departmentIds: z.array(z.string().uuid()).default([])
});

/** Employee create: production number string only; links current department (e.g. FAB). */
export const employeeProductionNumberSchema = z.object({
  salesOrderId: z.string().uuid(),
  departmentId: z.string().uuid(),
  productionNumber: z.string().min(1)
});

