import { z } from "zod";

export const loginSchema = z.object({
  password: z.string().min(1, "Password is required")
});

export const selectEmployeeSchema = z.object({
  employeeId: z.string().uuid("Employee is required")
});

