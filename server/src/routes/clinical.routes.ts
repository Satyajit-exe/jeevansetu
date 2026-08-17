import { Router } from "express";
import * as clinical from "@/controllers/clinical.controller";
import { authenticate, authorize } from "@/middleware/auth";

export const appointmentRouter = Router();
appointmentRouter.use(authenticate);
appointmentRouter.get("/", authorize("ASHA", "DOCTOR", "PATIENT", "ADMIN"), clinical.listAppointments);
appointmentRouter.post("/", authorize("ASHA", "PATIENT", "ADMIN"), clinical.createAppointment);
appointmentRouter.patch("/:id", authorize("DOCTOR", "ADMIN"), clinical.updateAppointmentStatus);

export const consultationRouter = Router();
consultationRouter.use(authenticate);
consultationRouter.get("/", authorize("DOCTOR", "ASHA", "ADMIN"), clinical.listConsultations);
consultationRouter.post("/", authorize("DOCTOR", "ASHA", "PATIENT", "ADMIN"), clinical.startConsultation);
consultationRouter.patch("/:id", authorize("DOCTOR", "ADMIN"), clinical.updateConsultation);

export const prescriptionRouter = Router();
prescriptionRouter.use(authenticate);
prescriptionRouter.get("/", authorize("DOCTOR", "ASHA", "PATIENT", "ADMIN"), clinical.listPrescriptions);
prescriptionRouter.post("/", authorize("DOCTOR"), clinical.createPrescription);

export const screeningRouter = Router();
screeningRouter.use(authenticate);
screeningRouter.post("/", authorize("ASHA", "DOCTOR", "ADMIN"), clinical.createScreening);
screeningRouter.get("/:patientId", authorize("ASHA", "DOCTOR", "ADMIN"), clinical.listScreeningsForPatient);

export const hospitalRouter = Router();
hospitalRouter.use(authenticate);
hospitalRouter.get("/", clinical.listHospitals);
