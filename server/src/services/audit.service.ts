import { AuditLog } from "@/models/System";
import { Types } from "mongoose";

interface AuditInput {
  userId: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  patientId?: string;
  metadata?: Record<string, unknown>;
}

/** Fire-and-forget audit trail write. Never include passwords/JWTs/raw medical text in metadata. */
export async function recordAudit(input: AuditInput): Promise<void> {
  try {
    await AuditLog.create({
      userId: new Types.ObjectId(input.userId),
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId,
      patientId: input.patientId ? new Types.ObjectId(input.patientId) : undefined,
      metadata: input.metadata,
    });
  } catch {
    // Audit failures must never block the primary operation, but are worth knowing about in prod logging.
  }
}
