import { Router } from "express";
import * as ehrController from "@/controllers/ehr.controller";
import { authenticate, authorize } from "@/middleware/auth";

const router = Router({ mergeParams: true });
router.use(authenticate);

router.get("/", authorize("ASHA", "DOCTOR", "ADMIN", "PATIENT", "CAREGIVER"), ehrController.getHealthRecord);
router.post("/events", authorize("ASHA", "DOCTOR", "ADMIN"), ehrController.addHealthEvent);

export default router;
