import { Router } from "express";
import * as patientController from "@/controllers/patient.controller";
import { authenticate, authorize } from "@/middleware/auth";

const router = Router();
router.use(authenticate);

router.get("/", authorize("ASHA", "DOCTOR", "ADMIN", "PATIENT"), patientController.listPatients);
router.post("/", authorize("ASHA", "ADMIN", "PATIENT"), patientController.createPatient);
router.get("/:id", authorize("ASHA", "DOCTOR", "ADMIN", "PATIENT", "CAREGIVER"), patientController.getPatient);
router.patch("/:id", authorize("ASHA", "DOCTOR", "ADMIN"), patientController.updatePatient);

export default router;
