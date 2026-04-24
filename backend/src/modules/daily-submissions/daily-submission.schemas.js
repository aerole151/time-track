import { z } from "zod";

export const dailySubmissionSchema = z.object({
  departmentId: z.string().uuid(),
  submissionDate: z.string().min(10)
});

