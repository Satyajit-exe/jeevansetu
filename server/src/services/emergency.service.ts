import { Emergency, generateEmergencyId, IGeoPoint } from "@/models/Emergency";
import { Patient } from "@/models/Patient";
import { Ambulance } from "@/models/Ambulance";
import { ASHAProfile } from "@/models/StaffProfiles";
import { User } from "@/models/User";
import { AppError } from "@/utils/AppError";
import { EMERGENCY_TRANSITIONS } from "@shared/constants";
import { getIO } from "@/sockets/io";
import { notifyUser } from "@/services/notification.service";
import { recordAudit } from "@/services/audit.service";

interface TriggerInput {
  patientId: string;
  triggeredBy: string;
  type: string;
  description?: string;
  location?: { lat: number; lng: number; source: "GPS" | "LAST_KNOWN" | "REGISTERED_ADDRESS" };
  clientOperationId?: string;
}

/**
 * Finds the nearest AVAILABLE ambulance. In the absence of a real routing/maps
 * provider (DemoMapProvider), "nearest" falls back to straight-line distance
 * against last-known ambulance coordinates, or the first available ambulance
 * if no coordinates are on file yet.
 */
async function findNearestAvailableAmbulance(near?: { lat: number; lng: number }) {
  const available = await Ambulance.find({ status: "AVAILABLE" });
  if (available.length === 0) return null;
  if (!near) return available[0];

  let best = available[0];
  let bestDist = Infinity;
  for (const amb of available) {
    if (!amb.currentLocation) continue;
    const d = Math.hypot(amb.currentLocation.lat - near.lat, amb.currentLocation.lng - near.lng);
    if (d < bestDist) {
      bestDist = d;
      best = amb;
    }
  }
  return best;
}

/**
 * Core SOS trigger. ASHA and ambulance are notified SIMULTANEOUSLY —
 * the ambulance dispatch does not wait on ASHA acknowledgement.
 */
export async function triggerEmergency(input: TriggerInput) {
  if (input.clientOperationId) {
    const existing = await Emergency.findOne({ clientOperationId: input.clientOperationId });
    if (existing) return existing;
  }

  const patient = await Patient.findById(input.patientId);
  if (!patient) throw AppError.notFound("Patient not found");

  const emergencyId = await generateEmergencyId();

  const location: IGeoPoint | undefined = input.location
    ? { lat: input.location.lat, lng: input.location.lng, source: input.location.source, capturedAt: new Date() }
    : undefined;

  const nearestAmbulance = await findNearestAvailableAmbulance(input.location);

  const emergency = await Emergency.create({
    emergencyId,
    clientOperationId: input.clientOperationId,
    patientId: patient._id,
    triggeredBy: input.triggeredBy,
    type: input.type,
    description: input.description,
    location,
    registeredAddress: `${patient.address}, ${patient.village}, ${patient.district}`,
    landmark: patient.landmark,
    assignedASHA: patient.assignedASHA,
    assignedAmbulance: nearestAmbulance?._id,
    priority: "CRITICAL",
    status: "TRIGGERED",
    timeline: [{ status: "TRIGGERED", at: new Date(), by: input.triggeredBy as any }],
  });

  if (nearestAmbulance) {
    nearestAmbulance.status = "DISPATCHED";
    nearestAmbulance.lastUpdated = new Date();
    await nearestAmbulance.save();
  }

  const io = getIO();
  io.to(`emergency:${emergency.id}`).emit("emergency:created", emergency);

  // Simultaneous notification — ASHA and ambulance are both alerted in parallel, neither blocks the other.
  const notifyTargets: Promise<unknown>[] = [];
  if (patient.assignedASHA) {
    notifyTargets.push(
      notifyUser({
        userId: String(patient.assignedASHA),
        category: "EMERGENCY",
        title: `🚨 Emergency: ${patient.fullName}`,
        body: `${input.type} reported in ${patient.village}. Immediate response needed.`,
        relatedId: emergency.id,
        priority: "CRITICAL",
      })
    );
  }
  if (nearestAmbulance?.userId) {
    notifyTargets.push(
      notifyUser({
        userId: String(nearestAmbulance.userId),
        category: "EMERGENCY",
        title: `🚨 Dispatch: ${patient.fullName}`,
        body: `Pick up near ${patient.village}. Emergency ID ${emergency.emergencyId}.`,
        relatedId: emergency.id,
        priority: "CRITICAL",
      })
    );
  }
  // Also broadcast to all ambulance-role sockets in a general dispatch room, since a specific
  // driver login isn't always mapped 1:1 to a vehicle in this demo.
  io.to("role:AMBULANCE").emit("ambulance:dispatched", { emergency, ambulance: nearestAmbulance });
  io.to("role:ADMIN").emit("emergency:created", emergency);

  await Promise.all(notifyTargets);
  await recordAudit({ userId: input.triggeredBy, action: "EMERGENCY_TRIGGERED", resourceType: "Emergency", resourceId: emergency.id, patientId: patient.id });

  // Kick off escalation timer in case ASHA doesn't acknowledge in time.
  scheduleEscalationCheck(emergency.id);

  return emergency;
}

const ESCALATION_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes — configurable

function scheduleEscalationCheck(emergencyId: string) {
  setTimeout(async () => {
    const emergency = await Emergency.findById(emergencyId);
    if (!emergency) return;
    if (emergency.status === "TRIGGERED" && !emergency.ashaAcknowledgedAt) {
      emergency.escalated = true;
      emergency.escalationHistory.push({ at: new Date(), reason: "ASHA did not acknowledge within timeout", escalatedTo: "PHC_COORDINATOR" });
      await emergency.save();
      const io = getIO();
      io.to(`emergency:${emergency.id}`).emit("emergency:updated", emergency);
      io.to("role:ADMIN").emit("emergency:escalated", emergency);
    }
  }, ESCALATION_TIMEOUT_MS).unref();
}

/** Validates and applies a state transition. This is the ONLY authorized place state changes. */
export async function transitionEmergency(emergencyId: string, nextStatus: string, byUserId: string, note?: string) {
  const emergency = await Emergency.findById(emergencyId);
  if (!emergency) throw AppError.notFound("Emergency not found");

  const allowed = EMERGENCY_TRANSITIONS[emergency.status] ?? [];
  if (!allowed.includes(nextStatus)) {
    throw AppError.badRequest(`Cannot transition from ${emergency.status} to ${nextStatus}`, "INVALID_TRANSITION");
  }

  emergency.status = nextStatus;
  emergency.timeline.push({ status: nextStatus, at: new Date(), by: byUserId as any, note });

  if (nextStatus === "ACKNOWLEDGED") emergency.ashaAcknowledgedAt = new Date();
  if (nextStatus === "AMBULANCE_DISPATCHED") emergency.ambulanceAcknowledgedAt = new Date();

  if (nextStatus === "AMBULANCE_ARRIVED" && emergency.assignedAmbulance) {
    await Ambulance.findByIdAndUpdate(emergency.assignedAmbulance, { status: "ARRIVED", lastUpdated: new Date() });
  }
  if (nextStatus === "PATIENT_PICKED_UP" && emergency.assignedAmbulance) {
    await Ambulance.findByIdAndUpdate(emergency.assignedAmbulance, { status: "PATIENT_PICKED_UP", lastUpdated: new Date() });
  }
  if (nextStatus === "HOSPITAL_REACHED" && emergency.assignedAmbulance) {
    await Ambulance.findByIdAndUpdate(emergency.assignedAmbulance, { status: "AT_HOSPITAL", lastUpdated: new Date() });
  }
  if (nextStatus === "RESOLVED" && emergency.assignedAmbulance) {
    await Ambulance.findByIdAndUpdate(emergency.assignedAmbulance, { status: "AVAILABLE", lastUpdated: new Date() });
  }

  await emergency.save();

  const io = getIO();
  io.to(`emergency:${emergency.id}`).emit("emergency:updated", emergency);
  io.to("role:ADMIN").emit("emergency:updated", emergency);

  await recordAudit({ userId: byUserId, action: "EMERGENCY_STATUS_CHANGED", resourceType: "Emergency", resourceId: emergency.id, patientId: String(emergency.patientId), metadata: { nextStatus } });

  return emergency;
}
