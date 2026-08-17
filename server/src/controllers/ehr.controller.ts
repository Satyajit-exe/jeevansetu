import { Request, Response } from "express";
import { z } from "zod";
import { v4 as uuid } from "uuid";
import { HealthRecord } from "@/models/HealthRecord";
import { Patient } from "@/models/Patient";
import { AppError } from "@/utils/AppError";
import { asyncHandler } from "@/utils/asyncHandler";
import { recordAudit } from "@/services/audit.service";
import { HEALTH_EVENT_TYPES } from "@shared/constants";

const addEventSchema = z.object({
  eventType: z.enum(HEALTH_EVENT_TYPES),
  date: z.string().optional(),
  notes: z.string().min(1),
  vitals: z.record(z.union([z.string(), z.number()])).optional(),
  attachments: z.array(z.string()).optional(),
  status: z.enum(["DRAFT", "CONFIRMED"]).optional(),
  aiGenerated: z.boolean().optional(),
});

async function assertAccess(req: Request, patientId: string) {
  const patient = await Patient.findById(patientId);
  if (!patient) throw AppError.notFound("Patient not found");
  if (req.user!.role === "ASHA" && String(patient.assignedASHA) !== req.user!.id) {
    throw AppError.forbidden("You are not assigned to this patient");
  }
  if (req.user!.role === "PATIENT") {
    // A patient's own record: userId on Patient must match. (Simplified consent — full patient-scope
    // consent enforcement for doctors/caregivers is handled via the Consent model on read.)
    if (String(patient.userId) !== req.user!.id) throw AppError.forbidden("Access denied");
  }
  return patient;
}

export const getHealthRecord = asyncHandler(async (req: Request, res: Response) => {
  const patient = await assertAccess(req, req.params.patientId);

  let record = await HealthRecord.findOne({ patientId: patient._id }).populate("events.providerId", "name role");
  if (!record) {
    record = await HealthRecord.create({ patientId: patient._id, createdBy: req.user!.id, updatedBy: req.user!.id, events: [] });
  }

  await recordAudit({ userId: req.user!.id, action: "RECORD_VIEWED", resourceType: "HealthRecord", resourceId: record.id, patientId: patient.id });

  res.json({ success: true, data: record });
});

export const addHealthEvent = asyncHandler(async (req: Request, res: Response) => {
  const patient = await assertAccess(req, req.params.patientId);
  const data = addEventSchema.parse(req.body);

  let record = await HealthRecord.findOne({ patientId: patient._id });
  if (!record) {
    record = await HealthRecord.create({ patientId: patient._id, createdBy: req.user!.id, updatedBy: req.user!.id, events: [] });
  }

  record.events.push({
    eventId: uuid(),
    eventType: data.eventType,
    providerId: req.user!.id as any,
    providerRole: req.user!.role,
    date: data.date ? new Date(data.date) : new Date(),
    notes: data.notes,
    vitals: data.vitals,
    attachments: data.attachments ?? [],
    status: data.status ?? "CONFIRMED",
    aiGenerated: data.aiGenerated ?? false,
    createdAt: new Date(),
  });
  record.updatedBy = req.user!.id as any;
  record.version += 1;
  await record.save();

  await recordAudit({ userId: req.user!.id, action: "RECORD_UPDATED", resourceType: "HealthRecord", resourceId: record.id, patientId: patient.id, metadata: { eventType: data.eventType } });

  res.status(201).json({ success: true, data: record });
});
