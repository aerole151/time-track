import { z } from "zod";

export const userUpdateSchema = z.object({
  role: z.enum(["admin", "supervisor", "employee"]),
  departmentId: z.string().uuid().nullable().optional(),
  isActive: z.boolean()
});

