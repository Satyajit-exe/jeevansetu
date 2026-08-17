import { Request, Response } from "express";
import { z } from "zod";
import { Notification, Consent, AuditLog } from "@/models/System";
import { Task } from "@/models/Referral";
import { Patient } from "@/models/Patient";
import { AppError } from "@/utils/AppError";
import { asyncHandler } from "@/utils/asyncHandler";
import { recordAudit } from "@/services/audit.service";
import { CONSENT_STATUSES } from "@shared/constants";

// ---- Notifications ----
export const listNotifications = asyncHandler(async (req: Request, res: Response) => {
  const notifications = await Notification.find({ userId: req.user!.id }).sort({ createdAt: -1 }).limit(100);
  const unreadCount = await Notification.countDocuments({ userId: req.user!.id, read: false });
  res.json({ success: true, data: notifications, meta: { unreadCount } });
});

export const markNotificationRead = asyncHandler(async (req: Request, res: Response) => {
  const notification = await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user!.id }, { read: true }, { new: true });
  if (!notification) throw AppError.notFound("Notification not found");
  res.json({ success: true, data: notification });
});

export const markAllNotificationsRead = asyncHandler(async (req: Request, res: Response) => {
  await Notification.updateMany({ userId: req.user!.id, read: false }, { read: true });
  res.json({ success: true, data: null });
});

// ---- Tasks ----
const createTaskSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  assignedTo: z.string(),
  patientId: z.string().optional(),
  dueDate: z.string().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
});

export const listTasks = asyncHandler(async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = {};
  if (req.user!.role !== "ADMIN") filter.assignedTo = req.user!.id;
  const tasks = await Task.find(filter).sort({ dueDate: 1 }).populate("patientId", "fullName village");
  res.json({ success: true, data: tasks });
});

export const createTask = asyncHandler(async (req: Request, res: Response) => {
  const data = createTaskSchema.parse(req.body);
  const task = await Task.create({ ...data, dueDate: data.dueDate ? new Date(data.dueDate) : undefined });
  res.status(201).json({ success: true, data: task });
});

const updateTaskSchema = z.object({ status: z.enum(["OPEN", "IN_PROGRESS", "DONE", "OVERDUE"]) });
export const updateTask = asyncHandler(async (req: Request, res: Response) => {
  const data = updateTaskSchema.parse(req.body);
  const task = await Task.findById(req.params.id);
  if (!task) throw AppError.notFound("Task not found");

  if (req.user!.role !== "ADMIN" && String(task.assignedTo) !== req.user!.id) {
    throw AppError.forbidden("You are not authorized to update this task");
  }

  task.status = data.status;
  await task.save();
  res.json({ success: true, data: task });
});

// ---- Consent ----
const createConsentSchema = z.object({
  patientId: z.string(),
  grantedTo: z.string(),
  grantedToRole: z.string(),
  scope: z.enum(["FULL_RECORD", "SUMMARY", "EMERGENCY_ONLY"]),
});

export const listConsent = asyncHandler(async (req: Request, res: Response) => {
  const { patientId } = req.query as Record<string, string>;
  const filter: Record<string, unknown> = {};
  if (req.user!.role === "PATIENT") {
    const patient = await Patient.findOne({ userId: req.user!.id });
    filter.patientId = patient ? patient._id : null;
  } else if (req.user!.role === "DOCTOR") {
    filter.grantedTo = req.user!.id;
  } else if (patientId) {
    filter.patientId = patientId;
  }
  const consents = await Consent.find(filter).populate("grantedTo", "name role");
  res.json({ success: true, data: consents });
});

export const createConsent = asyncHandler(async (req: Request, res: Response) => {
  const data = createConsentSchema.parse(req.body);
  const consent = await Consent.create({ ...data, status: "PENDING" });
  await recordAudit({ userId: req.user!.id, action: "CONSENT_GRANTED", resourceType: "Consent", resourceId: consent.id, patientId: data.patientId });
  res.status(201).json({ success: true, data: consent });
});

const consentStatusSchema = z.object({ status: z.enum(CONSENT_STATUSES) });
export const updateConsentStatus = asyncHandler(async (req: Request, res: Response) => {
  const data = consentStatusSchema.parse(req.body);
  const consent = await Consent.findById(req.params.id);
  if (!consent) throw AppError.notFound("Consent not found");
  consent.status = data.status;
  if (data.status === "GRANTED") consent.grantedAt = new Date();
  if (data.status === "REVOKED") consent.revokedAt = new Date();
  await consent.save();
  await recordAudit({
    userId: req.user!.id,
    action: data.status === "REVOKED" ? "CONSENT_REVOKED" : "CONSENT_GRANTED",
    resourceType: "Consent",
    resourceId: consent.id,
    patientId: String(consent.patientId),
  });
  res.json({ success: true, data: consent });
});

// ---- Audit (admin only, enforced at route level) ----
export const listAuditLogs = asyncHandler(async (req: Request, res: Response) => {
  const { patientId, action, page = "1", limit = "50" } = req.query as Record<string, string>;
  const filter: Record<string, unknown> = {};
  if (patientId) filter.patientId = patientId;
  if (action) filter.action = action;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));

  const [items, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip((pageNum - 1) * limitNum).limit(limitNum).populate("userId", "name role"),
    AuditLog.countDocuments(filter),
  ]);
  res.json({ success: true, data: items, meta: { total, page: pageNum, limit: limitNum } });
});
