import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import {
  createManualEntry,
  listMyEntries,
  startTimer,
  stopTimer,
  updateTimeEntry
} from "./time-entry.service.js";
import {
  manualEntrySchema,
  startTimerSchema,
  stopTimerSchema,
  updateTimeEntrySchema
} from "./time-entry.schemas.js";
import { toEntryDate } from "../../lib/date.js";

const router = Router();

router.post("/timer/start", requireAuth, validate(startTimerSchema), async (req, res, next) => {
  try {
    const record = await startTimer(req.validated.body, req.user);
    res.status(201).json({ timeEntry: record });
  } catch (error) {
    next(error);
  }
});

router.post("/timer/stop", requireAuth, validate(stopTimerSchema), async (req, res, next) => {
  try {
    const record = await stopTimer(req.validated.body, req.user);
    res.json({ timeEntry: record });
  } catch (error) {
    next(error);
  }
});

router.post("/manual", requireAuth, validate(manualEntrySchema), async (req, res, next) => {
  try {
    const record = await createManualEntry(req.validated.body, req.user);
    res.status(201).json({ timeEntry: record });
  } catch (error) {
    next(error);
  }
});

router.get("/mine", requireAuth, async (req, res, next) => {
  try {
    const entries = await listMyEntries(req.user.id, req.query.date || toEntryDate());
    res.json({ entries });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", requireAuth, requireRole("admin", "supervisor"), validate(updateTimeEntrySchema), async (req, res, next) => {
  try {
    const record = await updateTimeEntry(req.params.id, req.validated.body, req.user.id);
    res.json({ timeEntry: record });
  } catch (error) {
    next(error);
  }
});

export default router;

