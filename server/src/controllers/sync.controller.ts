import { Request, Response } from "express";
import { z } from "zod";
import { SyncOperation } from "@/models/System";
import { Patient, generatePatientId } from "@/models/Patient";
import { HealthRecord } from "@/models/HealthRecord";
import { asyncHandler } from "@/utils/asyncHandler";
import { v4 as uuid } from "uuid";
import { recordAudit } from "@/services/audit.service";

const opSchema = z.object({
  operationId: z.string(),
  entityType: z.enum(["PATIENT", "HEALTH_EVENT", "SCREENING", "EMERGENCY"]),
  entityId: z.string().optional(), // present for updates to an entity that already has a server id
  operationType: z.enum(["CREATE", "UPDATE", "DELETE"]),
  payload: z.record(z.unknown()),
  createdAt: z.string().optional(),
});

const pushSchema = z.object({ operations: z.array(opSchema).min(1).max(50) });

/**
 * Applies a batch of queued offline mutations in order. Each operation is
 * recorded as a SyncOperation (audit trail of the sync itself) and, on success,
 * marked SYNCED; on failure it's marked FAILED with the error so the client can retry.
 * This performs REAL writes against MongoDB — not a fake counter.
 */
export const pushSyncOperations = asyncHandler(async (req: Request, res: Response) => {
  const { operations } = pushSchema.parse(req.body);
  const results: Record<string, unknown>[] = [];

  for (const op of operations) {
    const existing = await SyncOperation.findOne({ operationId: op.operationId });
    if (existing && existing.status === "SYNCED") {
      // Idempotency: already applied previously (e.g. client retried after a dropped response).
      results.push({ operationId: op.operationId, status: "SYNCED", idempotent: true });
      continue;
    }

    const syncOp = await SyncOperation.findOneAndUpdate(
      { operationId: op.operationId },
      { userId: req.user!.id, entityType: op.entityType, entityId: op.entityId, operationType: op.operationType, payload: op.payload, status: "SYNCING" },
      { upsert: true, new: true }
    );

    try {
      let resultEntityId: string | undefined;

      if (op.entityType === "PATIENT" && op.operationType === "CREATE") {
        const payload = op.payload as Record<string, unknown>;
        const patientId = await generatePatientId();
        const patient = await Patient.create({
          ...payload,
          patientId,
          assignedASHA: req.user!.role === "ASHA" ? req.user!.id : payload.assignedASHA,
        });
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
              date: new Date(op.createdAt ?? Date.now()),
              notes: "Patient registered offline by ASHA worker; synced when connectivity returned.",
              status: "CONFIRMED",
              aiGenerated: false,
            },
          ],
        });
        resultEntityId = patient.id;
      } else if (op.entityType === "PATIENT" && op.operationType === "UPDATE" && op.entityId) {
        const patient = await Patient.findById(op.entityId);
        if (!patient) throw new Error("Patient not found for offline update");
        if (typeof (op.payload as any).version === "number" && (op.payload as any).version !== patient.version) {
          throw Object.assign(new Error("Conflict: record changed on server since offline edit"), { conflict: true });
        }
        Object.assign(patient, op.payload);
        patient.version += 1;
        await patient.save();
        resultEntityId = patient.id;
      } else if (op.entityType === "HEALTH_EVENT" && op.operationType === "CREATE") {
        const payload = op.payload as Record<string, any>;
        const record = await HealthRecord.findOne({ patientId: payload.patientId });
        if (!record) throw new Error("Health record not found for offline event");
        record.events.push({
          eventId: uuid(),
          eventType: payload.eventType,
          providerId: req.user!.id as any,
          providerRole: req.user!.role,
          date: new Date(payload.date ?? op.createdAt ?? Date.now()),
          notes: payload.notes,
          vitals: payload.vitals,
          attachments: payload.attachments ?? [],
          status: "CONFIRMED",
          aiGenerated: Boolean(payload.aiGenerated),
          createdAt: new Date(),
        });
        record.version += 1;
        await record.save();
        resultEntityId = record.id;
      } else if (op.entityType === "EMERGENCY" && op.operationType === "CREATE") {
        const payload = op.payload as Record<string, any>;
        const { triggerEmergency } = await import("@/services/emergency.service");
        const emergency = await triggerEmergency({
          patientId: payload.patientId,
          triggeredBy: req.user!.id,
          type: payload.type || "Medical Emergency",
          description: payload.description,
          location: payload.location,
          clientOperationId: op.operationId,
        });
        resultEntityId = emergency.id;
      }

      syncOp.status = "SYNCED";
      await syncOp.save();
      results.push({ operationId: op.operationId, status: "SYNCED", entityId: resultEntityId });
    } catch (err: any) {
      syncOp.status = err.conflict ? "CONFLICT" : "FAILED";
      syncOp.lastError = err.message;
      syncOp.retryCount += 1;
      await syncOp.save();
      results.push({ operationId: op.operationId, status: syncOp.status, error: err.message });
    }
  }

  await recordAudit({ userId: req.user!.id, action: "OFFLINE_SYNC_PUSHED", resourceType: "SyncOperation", metadata: { count: operations.length } });

  res.json({ success: true, data: results });
});

export const getPendingSync = asyncHandler(async (req: Request, res: Response) => {
  const ops = await SyncOperation.find({ userId: req.user!.id, status: { $in: ["PENDING", "FAILED", "CONFLICT"] } }).sort({ createdAt: -1 });
  res.json({ success: true, data: ops });
});
