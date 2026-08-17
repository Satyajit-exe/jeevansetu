import { Router } from "express";
import * as emergencyController from "@/controllers/emergency.controller";
import { authenticate, authorize } from "@/middleware/auth";

const router = Router();
router.use(authenticate);

router.get("/", authorize("ASHA", "DOCTOR", "AMBULANCE", "ADMIN"), emergencyController.listEmergencies);
router.post("/", authorize("PATIENT", "ASHA", "CAREGIVER", "ADMIN"), emergencyController.createEmergency);
router.get("/:id", authorize("PATIENT", "ASHA", "DOCTOR", "AMBULANCE", "ADMIN", "CAREGIVER"), emergencyController.getEmergency);
router.patch("/:id/status", authorize("ASHA", "AMBULANCE", "DOCTOR", "ADMIN"), emergencyController.updateEmergencyStatus);
router.post("/:id/messages", authorize("ASHA", "AMBULANCE", "ADMIN"), emergencyController.sendEmergencyMessage);
router.get("/:id/messages", authorize("ASHA", "AMBULANCE", "ADMIN", "DOCTOR"), emergencyController.listEmergencyMessages);
router.post("/:id/escalate", authorize("PATIENT", "ADMIN"), emergencyController.escalateEmergency);

export default router;
