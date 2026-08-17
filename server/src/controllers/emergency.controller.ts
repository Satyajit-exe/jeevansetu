import { Request, Response } from "express";
import { z } from "zod";
import { Emergency, EmergencyMessage } from "@/models/Emergency";
import { triggerEmergency, transitionEmergency } from "@/services/emergency.service";
import { AppError } from "@/utils/AppError";
import { asyncHandler } from "@/utils/asyncHandler";
import { getIO } from "@/sockets/io";
import { recordAudit } from "@/services/audit.service";

const triggerSchema = z.object({
  patientId: z.string(),
  type: z.string().min(1),
  description: z.string().optional(),
  location: z.object({ lat: z.number(), lng: z.number(), source: z.enum(["GPS", "LAST_KNOWN", "REGISTERED_ADDRESS"]) }).optional(),
});

export const createEmergency = asyncHandler(async (req: Request, res: Response) => {
  const data = triggerSchema.parse(req.body);
  const emergency = await triggerEmergency({ ...data, triggeredBy: req.user!.id });
  res.status(201).json({ success: true, data: emergency });
});

export const getEmergency = asyncHandler(async (req: Request, res: Response) => {
  const emergency = await Emergency.findById(req.params.id)
    .populate("patientId", "fullName age gender village phone emergencyContact")
    .populate("assignedASHA", "name phone")
    .populate("assignedAmbulance")
    .populate("destinationHospital", "name phone address");
  if (!emergency) throw AppError.notFound("Emergency not found");
  res.json({ success: true, data: emergency });
});

export const listEmergencies = asyncHandler(async (req: Request, res: Response) => {
  const { status, active } = req.query as Record<string, string>;
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (active === "true") filter.status = { $nin: ["RESOLVED", "CANCELLED"] };

  if (req.user!.role === "ASHA") filter.assignedASHA = req.user!.id;

  const emergencies = await Emergency.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("patientId", "fullName age gender village")
    .populate("assignedAmbulance", "vehicleNumber driverName status");
  res.json({ success: true, data: emergencies });
});

const statusUpdateSchema = z.object({ status: z.string(), note: z.string().optional() });

export const updateEmergencyStatus = asyncHandler(async (req: Request, res: Response) => {
  const data = statusUpdateSchema.parse(req.body);
  const emergency = await transitionEmergency(req.params.id, data.status, req.user!.id, data.note);
  res.json({ success: true, data: emergency });
});

const messageSchema = z.object({ message: z.string().min(1).max(1000) });

export const sendEmergencyMessage = asyncHandler(async (req: Request, res: Response) => {
  const data = messageSchema.parse(req.body);
  const emergency = await Emergency.findById(req.params.id);
  if (!emergency) throw AppError.notFound("Emergency not found");

  const message = await EmergencyMessage.create({
    emergencyId: emergency._id,
    senderId: req.user!.id,
    senderRole: req.user!.role,
    message: data.message,
  });

  getIO().to(`emergency:${emergency.id}`).emit("emergency:chat", message);
  res.status(201).json({ success: true, data: message });
});

export const listEmergencyMessages = asyncHandler(async (req: Request, res: Response) => {
  const messages = await EmergencyMessage.find({ emergencyId: req.params.id }).sort({ createdAt: 1 });
  res.json({ success: true, data: messages });
});

export const escalateEmergency = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const emergency = await Emergency.findById(id);
  if (!emergency) throw AppError.notFound("Emergency not found");

  if (emergency.status !== "TRIGGERED" || emergency.ashaAcknowledgedAt) {
    throw AppError.badRequest("Emergency has already been responded to or resolved");
  }

  emergency.status = "TRIGGERED";
  emergency.escalated = true;
  emergency.escalationHistory.push({
    at: new Date(),
    reason: "Manually escalated by patient due to delay",
    escalatedTo: "PHC_COORDINATOR",
  });

  await emergency.save();

  const io = getIO();
  io.to(`emergency:${emergency.id}`).emit("emergency:updated", emergency);
  io.to("role:ADMIN").emit("emergency:escalated", emergency);

  await recordAudit({
    userId: req.user!.id,
    action: "EMERGENCY_ESCALATED",
    resourceType: "Emergency",
    resourceId: emergency.id,
    patientId: String(emergency.patientId),
  });

  res.json({ success: true, data: emergency });
});
