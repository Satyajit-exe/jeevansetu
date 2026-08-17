import { Request, Response } from "express";
import { z } from "zod";
import { Referral, Task } from "@/models/Referral";
import { REFERRAL_STATUSES } from "@shared/constants";
import { AppError } from "@/utils/AppError";
import { asyncHandler } from "@/utils/asyncHandler";
import { notifyUser } from "@/services/notification.service";
import { recordAudit } from "@/services/audit.service";
import { Patient } from "@/models/Patient";

const createSchema = z.object({
  patientId: z.string(),
  referredTo: z.string().optional(),
  reason: z.string().min(1),
  notes: z.string().optional(),
});

export const listReferrals = asyncHandler(async (req: Request, res: Response) => {
  const { status, patientId } = req.query as Record<string, string>;
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (patientId) filter.patientId = patientId;
  if (req.user!.role === "ASHA") filter.referredBy = req.user!.id;

  const referrals = await Referral.find(filter).sort({ createdAt: -1 }).populate("patientId", "fullName village").populate("referredTo", "name");
  res.json({ success: true, data: referrals });
});

export const createReferral = asyncHandler(async (req: Request, res: Response) => {
  const data = createSchema.parse(req.body);
  const referral = await Referral.create({ ...data, referredBy: req.user!.id });

  await recordAudit({ userId: req.user!.id, action: "REFERRAL_CREATED", resourceType: "Referral", resourceId: referral.id, patientId: data.patientId });

  res.status(201).json({ success: true, data: referral });
});

const statusSchema = z.object({ status: z.enum(REFERRAL_STATUSES), notes: z.string().optional() });

export const updateReferralStatus = asyncHandler(async (req: Request, res: Response) => {
  const data = statusSchema.parse(req.body);
  const referral = await Referral.findById(req.params.id);
  if (!referral) throw AppError.notFound("Referral not found");

  if (req.user!.role === "ASHA" && String(referral.referredBy) !== req.user!.id) {
    throw AppError.forbidden("You are not authorized to update this referral");
  }

  referral.status = data.status;
  if (data.notes) referral.notes = data.notes;
  if (data.status === "CLOSED") referral.closedAt = new Date();
  await referral.save();

  // Closed-loop: when a referral needs follow-up, auto-create a task for the referring ASHA.
  if (data.status === "FOLLOW_UP_REQUIRED") {
    const patient = await Patient.findById(referral.patientId);
    await Task.create({
      title: `Follow up with ${patient?.fullName ?? "patient"}`,
      description: `Referral ${referral.id} requires follow-up after treatment.`,
      assignedTo: referral.referredBy,
      patientId: referral.patientId,
      relatedReferral: referral.id,
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      priority: "HIGH",
    });
    await notifyUser({
      userId: String(referral.referredBy),
      category: "FOLLOW_UP",
      title: "Follow-up task created",
      body: `${patient?.fullName ?? "A patient"} needs a follow-up visit after referral.`,
      relatedId: referral.id,
      priority: "HIGH",
    });
  }

  await recordAudit({ userId: req.user!.id, action: "REFERRAL_UPDATED", resourceType: "Referral", resourceId: referral.id, patientId: String(referral.patientId) });

  res.json({ success: true, data: referral });
});
