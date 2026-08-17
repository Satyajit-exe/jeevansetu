import { Schema, model, Document, Types } from "mongoose";
import { NOTIFICATION_CATEGORIES, NotificationCategory, CONSENT_STATUSES, ConsentStatus, SYNC_STATUSES, SyncStatus } from "@shared/constants";

export interface INotification extends Document {
  userId: Types.ObjectId;
  category: NotificationCategory;
  title: string;
  body: string;
  read: boolean;
  relatedId?: Types.ObjectId;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  createdAt: Date;
}
const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    category: { type: String, enum: NOTIFICATION_CATEGORIES, required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    read: { type: Boolean, default: false, index: true },
    relatedId: { type: Schema.Types.ObjectId },
    priority: { type: String, enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"], default: "MEDIUM" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
export const Notification = model<INotification>("Notification", notificationSchema);

export interface IConsent extends Document {
  patientId: Types.ObjectId;
  grantedTo: Types.ObjectId;
  grantedToRole: string;
  scope: "FULL_RECORD" | "SUMMARY" | "EMERGENCY_ONLY";
  status: ConsentStatus;
  grantedAt?: Date;
  revokedAt?: Date;
}
const consentSchema = new Schema<IConsent>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true, index: true },
    grantedTo: { type: Schema.Types.ObjectId, ref: "User", required: true },
    grantedToRole: { type: String, required: true },
    scope: { type: String, enum: ["FULL_RECORD", "SUMMARY", "EMERGENCY_ONLY"], default: "SUMMARY" },
    status: { type: String, enum: CONSENT_STATUSES, default: "PENDING", index: true },
    grantedAt: Date,
    revokedAt: Date,
  },
  { timestamps: true }
);
export const Consent = model<IConsent>("Consent", consentSchema);

export interface IAuditLog extends Document {
  userId: Types.ObjectId;
  action: string;
  resourceType: string;
  resourceId?: string;
  patientId?: Types.ObjectId;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}
const auditLogSchema = new Schema<IAuditLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    action: { type: String, required: true, index: true },
    resourceType: { type: String, required: true },
    resourceId: String,
    patientId: { type: Schema.Types.ObjectId, ref: "Patient", index: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
export const AuditLog = model<IAuditLog>("AuditLog", auditLogSchema);

export interface ISyncOperation extends Document {
  operationId: string;
  userId: Types.ObjectId;
  entityType: string;
  entityId?: string;
  operationType: "CREATE" | "UPDATE" | "DELETE";
  payload: Record<string, unknown>;
  status: SyncStatus;
  retryCount: number;
  lastError?: string;
  createdAt: Date;
}
const syncOperationSchema = new Schema<ISyncOperation>(
  {
    operationId: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    entityType: { type: String, required: true },
    entityId: String,
    operationType: { type: String, enum: ["CREATE", "UPDATE", "DELETE"], required: true },
    payload: { type: Schema.Types.Mixed, required: true },
    status: { type: String, enum: SYNC_STATUSES, default: "PENDING", index: true },
    retryCount: { type: Number, default: 0 },
    lastError: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
export const SyncOperation = model<ISyncOperation>("SyncOperation", syncOperationSchema);
