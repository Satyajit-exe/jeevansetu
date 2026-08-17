import { Schema, model, Document, Types } from "mongoose";
import { HEALTH_EVENT_TYPES, HealthEventType, ROLES, Role } from "@shared/constants";

export interface IHealthRecordEvent {
  eventId: string;
  eventType: HealthEventType;
  providerId: Types.ObjectId;
  providerRole: Role;
  date: Date;
  notes: string;
  vitals?: Record<string, string | number>;
  attachments?: string[];
  status: "DRAFT" | "CONFIRMED";
  aiGenerated: boolean; // true if drafted via voice/AI extraction, pending human confirmation
  createdAt: Date;
}

export interface IHealthRecord extends Document {
  _id: Types.ObjectId;
  patientId: Types.ObjectId;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  events: IHealthRecordEvent[];
  version: number;
}

const eventSchema = new Schema<IHealthRecordEvent>(
  {
    eventId: { type: String, required: true },
    eventType: { type: String, enum: HEALTH_EVENT_TYPES, required: true },
    providerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    providerRole: { type: String, enum: ROLES, required: true },
    date: { type: Date, required: true, default: Date.now },
    notes: { type: String, default: "" },
    vitals: { type: Schema.Types.Mixed },
    attachments: { type: [String], default: [] },
    status: { type: String, enum: ["DRAFT", "CONFIRMED"], default: "CONFIRMED" },
    aiGenerated: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const healthRecordSchema = new Schema<IHealthRecord>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true, unique: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    events: { type: [eventSchema], default: [] },
    version: { type: Number, default: 1 },
  },
  { timestamps: true }
);

export const HealthRecord = model<IHealthRecord>("HealthRecord", healthRecordSchema);
