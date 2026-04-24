import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { dailySubmissionSchema } from "./daily-submission.schemas.js";
import { submitDailyHours } from "./daily-submission.service.js";

const router = Router();

router.post("/", requireAuth, validate(dailySubmissionSchema), async (req, res, next) => {
  try {
    const submission = await submitDailyHours(req.validated.body, req.user.id);
    res.status(201).json({ submission });
  } catch (error) {
    next(error);
  }
});

export default router;

