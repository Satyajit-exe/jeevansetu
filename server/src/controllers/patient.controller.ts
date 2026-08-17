import { Request, Response } from "express";
import { Patient, generatePatientId } from "@/models/Patient";
import { HealthRecord } from "@/models/HealthRecord";
import { createPatientSchema, updatePatientSchema } from "@/validators/patient.validator";
import { AppError } from "@/utils/AppError";
import { asyncHandler } from "@/utils/asyncHandler";
import { recordAudit } from "@/services/audit.service";
import { v4 as uuid } from "uuid";

export const listPatients = asyncHandler(async (req: Request, res: Response) => {
  const { search, village, riskLevel, assignedASHA, page = "1", limit = "20" } = req.query as Record<string, string>;

  const filter: Record<string, unknown> = { isActive: true };

  // Enforce access control filter depending on role
  if (req.user!.role === "ASHA") {
    filter.assignedASHA = req.user!.id;
  } else if (req.user!.role === "PATIENT") {
    filter.userId = req.user!.id;
  } else if (assignedASHA) {
    filter.assignedASHA = assignedASHA;
  }

  if (village) filter.village = village;
  if (riskLevel) filter.riskLevel = riskLevel;
  if (search) {
    filter.$or = [
      { fullName: { $regex: search, $options: "i" } },
      { patientId: { $regex: search, $options: "i" } },
      { phone: { $regex: search, $options: "i" } },
      { village: { $regex: search, $options: "i" } },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const [items, total] = await Promise.all([
    Patient.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate("assignedASHA", "name phone"),
    Patient.countDocuments(filter),
  ]);

  res.json({ success: true, data: items, meta: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) } });
});

export const getPatient = asyncHandler(async (req: Request, res: Response) => {
  const patient = await Patient.findById(req.params.id).populate("assignedASHA", "name phone");
  if (!patient) throw AppError.notFound("Patient not found");

  const assignedASHAId = patient.assignedASHA
    ? ((patient.assignedASHA as any)._id?.toString() || patient.assignedASHA.toString())
    : undefined;

  if (req.user!.role === "ASHA" && assignedASHAId !== req.user!.id) {
    throw AppError.forbidden("You are not assigned to this patient");
  }

  if (req.user!.role === "PATIENT" && String(patient.userId) !== req.user!.id) {
    throw AppError.forbidden("You are not authorized to view this record");
  }

  await recordAudit({ userId: req.user!.id, action: "RECORD_VIEWED", resourceType: "Patient", resourceId: patient.id, patientId: patient.id });

  res.json({ success: true, data: patient });
});

export const createPatient = asyncHandler(async (req: Request, res: Response) => {
  const data = createPatientSchema.parse(req.body);
  const patientId = await generatePatientId();

  const patient = await Patient.create({
    ...data,
    patientId,
    assignedASHA: data.assignedASHA ?? (req.user!.role === "ASHA" ? req.user!.id : undefined),
    userId: req.user!.role === "PATIENT" ? req.user!.id : undefined,
  });

  // Every patient gets a HealthRecord shell immediately with a REGISTRATION event.
  await HealthRecord.create({
    patientId: patient._id,
    createdBy: req.user!.id,
    updatedBy: req.user!.id,
    events: [
      {
        eventId: uuid(),
        eventType: "REGISTRATION",
        providerId: req.user!.id,
        providerRole: req.user!.role,
        date: new Date(),
        notes: `Patient registered${req.user!.role === "ASHA" ? " by ASHA worker" : ""}.`,
        status: "CONFIRMED",
        aiGenerated: false,
      },
    ],
  });

  await recordAudit({ userId: req.user!.id, action: "RECORD_CREATED", resourceType: "Patient", resourceId: patient.id, patientId: patient.id });

  res.status(201).json({ success: true, data: patient });
});

export const updatePatient = asyncHandler(async (req: Request, res: Response) => {
  const data = updatePatientSchema.parse(req.body);
  const patient = await Patient.findById(req.params.id);
  if (!patient) throw AppError.notFound("Patient not found");

  if (req.user!.role === "ASHA" && String(patient.assignedASHA) !== req.user!.id) {
    throw AppError.forbidden("You are not assigned to this patient");
  }

  // Optimistic concurrency: if the client's known version is stale, surface a conflict
  // instead of silently overwriting — critical for the offline-sync use case.
  if (data.version !== undefined && data.version !== patient.version) {
    throw AppError.conflict("This record was modified elsewhere since you last loaded it.", "SYNC_CONFLICT");
  }

  const { version: _v, clientCreatedAt: _c, ...updates } = data;
  Object.assign(patient, updates);
  patient.version += 1;
  await patient.save();

  await recordAudit({ userId: req.user!.id, action: "RECORD_UPDATED", resourceType: "Patient", resourceId: patient.id, patientId: patient.id });

  res.json({ success: true, data: patient });
});
