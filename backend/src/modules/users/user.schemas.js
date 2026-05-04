import { z } from "zod";

export const userUpdateSchema = z.object({
  role: z.enum(["admin", "supervisor", "employee"]),
  departmentId: z.string().uuid().nullable().optional(),
  isActive: z.boolean()
});

export const createEmployeeSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  departmentId: z.string().uuid().nullable().optional()
});

