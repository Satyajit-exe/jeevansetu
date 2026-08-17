import { Router } from "express";
import * as ambulanceController from "@/controllers/ambulance.controller";
import { authenticate, authorize } from "@/middleware/auth";

const router = Router();
router.use(authenticate);

router.get("/", authorize("ASHA", "DOCTOR", "AMBULANCE", "ADMIN"), ambulanceController.listAmbulances);
router.patch("/:id/status", authorize("AMBULANCE", "ADMIN"), ambulanceController.updateAmbulanceStatus);
router.patch("/:id/location", authorize("AMBULANCE", "ADMIN"), ambulanceController.updateAmbulanceLocation);

export default router;
