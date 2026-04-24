import { z } from "zod";

export const startTimerSchema = z.object({
  departmentId: z.string().uuid(),
  salesOrderId: z.string().uuid(),
  productionNumberId: z.string().uuid().nullable().optional()
});

export const stopTimerSchema = z.object({
  timeEntryId: z.string().uuid()
});

export const manualEntrySchema = z.object({
  departmentId: z.string().uuid(),
  salesOrderId: z.string().uuid(),
  productionNumberId: z.string().uuid().nullable().optional(),
  minutes: z.coerce.number().int().min(1).max(720),
  entryDate: z.string().min(10),
  notes: z.string().optional().default("")
});

export const updateTimeEntrySchema = z.object({
  minutes: z.coerce.number().int().min(1).max(720),
  notes: z.string().optional().default(""),
  status: z.enum(["saved", "submitted", "corrected"]).default("corrected")
});

