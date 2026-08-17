import { Request, Response } from "express";
import { z } from "zod";
import { Appointment, Consultation, Prescription, Screening, SCREENING_CATEGORIES } from "@/models/Clinical";
import { Hospital } from "@/models/Ambulance";
import { Patient } from "@/models/Patient";
import { AppError } from "@/utils/AppError";
import { asyncHandler } from "@/utils/asyncHandler";
import { notifyUser } from "@/services/notification.service";
import { getIO } from "@/sockets/io";

// ---- Appointments ----
const createAppointmentSchema = z.object({
  patientId: z.string(),
  doctorId: z.string(),
  appointmentDate: z.string(),
  mode: z.enum(["TELEMEDICINE", "IN_PERSON"]).optional(),
  reason: z.string().min(1),
});

export const listAppointments = asyncHandler(async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = {};
  if (req.user!.role === "DOCTOR") {
    filter.doctorId = req.user!.id;
  } else if (req.user!.role === "PATIENT") {
    const patient = await Patient.findOne({ userId: req.user!.id });
    filter.patientId = patient ? patient._id : null;
  }
  const appointments = await Appointment.find(filter).sort({ appointmentDate: 1 }).populate("patientId", "fullName village").populate("doctorId", "name");
  res.json({ success: true, data: appointments });
});

export const createAppointment = asyncHandler(async (req: Request, res: Response) => {
  const data = createAppointmentSchema.parse(req.body);
  const parsedDate = new Date(data.appointmentDate);

  const overlapping = await Appointment.findOne({
    doctorId: data.doctorId,
    appointmentDate: parsedDate,
    status: { $in: ["REQUESTED", "CONFIRMED"] },
  });
  if (overlapping) {
    throw AppError.badRequest("This appointment slot is no longer available.");
  }

  try {
    const appointment = await Appointment.create({
      ...data,
      appointmentDate: parsedDate,
      requestedBy: req.user!.id,
    });
    await notifyUser({
      userId: data.doctorId,
      category: "APPOINTMENT",
      title: "New appointment request",
      body: data.reason,
      relatedId: appointment.id,
    });
    res.status(201).json({ success: true, data: appointment });
  } catch (err: any) {
    if (err.code === 11000) {
      throw AppError.badRequest("This appointment slot is no longer available.");
    }
    throw err;
  }
});

const appointmentStatusSchema = z.object({ status: z.enum(["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED", "MISSED"]) });
export const updateAppointmentStatus = asyncHandler(async (req: Request, res: Response) => {
  const data = appointmentStatusSchema.parse(req.body);
  const appointment = await Appointment.findByIdAndUpdate(req.params.id, { status: data.status }, { new: true });
  if (!appointment) throw AppError.notFound("Appointment not found");
  res.json({ success: true, data: appointment });
});

// ---- Consultations (Telemedicine) ----
const startConsultationSchema = z.object({
  patientId: z.string(),
  doctorId: z.string(),
  appointmentId: z.string().optional(),
  mode: z.enum(["VIDEO", "AUDIO", "CHAT", "DEMO"]).optional(),
});

export const startConsultation = asyncHandler(async (req: Request, res: Response) => {
  const data = startConsultationSchema.parse(req.body);
  const consultation = await Consultation.create({ ...data, status: "WAITING" });
  res.status(201).json({ success: true, data: consultation });
});

const updateConsultationSchema = z.object({
  status: z.enum(["WAITING", "IN_PROGRESS", "COMPLETED", "CANCELLED"]).optional(),
  notes: z.string().optional(),
});

export const updateConsultation = asyncHandler(async (req: Request, res: Response) => {
  const data = updateConsultationSchema.parse(req.body);
  const update: Record<string, unknown> = { ...data };
  if (data.status === "COMPLETED") update.endedAt = new Date();
  const consultation = await Consultation.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!consultation) throw AppError.notFound("Consultation not found");
  res.json({ success: true, data: consultation });
});

export const listConsultations = asyncHandler(async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = {};
  if (req.user!.role === "DOCTOR") filter.doctorId = req.user!.id;
  const consultations = await Consultation.find(filter).sort({ createdAt: -1 }).populate("patientId", "fullName village");
  res.json({ success: true, data: consultations });
});

// ---- Prescriptions ----
const createPrescriptionSchema = z.object({
  patientId: z.string(),
  consultationId: z.string().optional(),
  medicines: z.array(z.object({ name: z.string(), dosage: z.string(), frequency: z.string(), durationDays: z.number(), instructions: z.string().optional() })).min(1),
  notes: z.string().optional(),
});

export const createPrescription = asyncHandler(async (req: Request, res: Response) => {
  const data = createPrescriptionSchema.parse(req.body);
  const prescription = await Prescription.create({ ...data, doctorId: req.user!.id });
  res.status(201).json({ success: true, data: prescription });
});

export const listPrescriptions = asyncHandler(async (req: Request, res: Response) => {
  const { patientId } = req.query as Record<string, string>;
  const filter: Record<string, unknown> = {};
  if (req.user!.role === "PATIENT") {
    const patient = await Patient.findOne({ userId: req.user!.id });
    filter.patientId = patient ? patient._id : null;
  } else if (patientId) {
    filter.patientId = patientId;
  }
  const prescriptions = await Prescription.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, data: prescriptions });
});

// ---- Screenings ----
const createScreeningSchema = z.object({
  patientId: z.string(),
  category: z.enum(SCREENING_CATEGORIES),
  responses: z.record(z.union([z.string(), z.number(), z.boolean()])),
  riskFlag: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  aiNote: z.string().optional(),
});

export const createScreening = asyncHandler(async (req: Request, res: Response) => {
  const data = createScreeningSchema.parse(req.body);
  const screening = await Screening.create({
    ...data,
    conductedBy: req.user!.id,
    requiresDoctorReview: data.riskFlag === "HIGH",
  });
  res.status(201).json({ success: true, data: screening });
});

export const listScreeningsForPatient = asyncHandler(async (req: Request, res: Response) => {
  const screenings = await Screening.find({ patientId: req.params.patientId }).sort({ createdAt: -1 });
  res.json({ success: true, data: screenings });
});

// ---- Hospitals ----
export const listHospitals = asyncHandler(async (_req: Request, res: Response) => {
  const hospitals = await Hospital.find({ isActive: true });
  res.json({ success: true, data: hospitals });
});
