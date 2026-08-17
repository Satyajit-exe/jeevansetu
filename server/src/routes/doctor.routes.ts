import { Router } from "express";
import * as doctorController from "@/controllers/doctor.controller";
import { authenticate, authorize } from "@/middleware/auth";

const router = Router();
router.use(authenticate);

// Publicly searchable directory of doctors
router.get("/", doctorController.listDoctors);

// Access specific doctor details by ID
router.get("/:id", doctorController.getDoctor);

// Manage current logged-in doctor's profile configuration
router.get("/profile/me", authorize("DOCTOR"), doctorController.getDoctorProfile);
router.put("/profile/me", authorize("DOCTOR"), doctorController.updateDoctorProfile);

export default router;
