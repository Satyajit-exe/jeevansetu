import { Schema, model, Document, Types } from "mongoose";
import { REFERRAL_STATUSES, ReferralStatus } from "@shared/constants";

export interface IReferral extends Document {
  _id: Types.ObjectId;
  patientId: Types.ObjectId;
  referredBy: Types.ObjectId;
  referredTo?: Types.ObjectId; // hospital
  reason: string;
  status: ReferralStatus;
  notes?: string;
  closedAt?: Date;
}
const referralSchema = new Schema<IReferral>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true, index: true },
    referredBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    referredTo: { type: Schema.Types.ObjectId, ref: "Hospital" },
    reason: { type: String, required: true },
    status: { type: String, enum: REFERRAL_STATUSES, default: "CREATED", index: true },
    notes: String,
    closedAt: Date,
  },
  { timestamps: true }
);
export const Referral = model<IReferral>("Referral", referralSchema);

export interface ITask extends Document {
  title: string;
  description?: string;
  assignedTo: Types.ObjectId;
  patientId?: Types.ObjectId;
  relatedReferral?: Types.ObjectId;
  dueDate?: Date;
  status: "OPEN" | "IN_PROGRESS" | "DONE" | "OVERDUE";
  priority: "LOW" | "MEDIUM" | "HIGH";
}
const taskSchema = new Schema<ITask>(
  {
    title: { type: String, required: true },
    description: String,
    assignedTo: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    patientId: { type: Schema.Types.ObjectId, ref: "Patient" },
    relatedReferral: { type: Schema.Types.ObjectId, ref: "Referral" },
    dueDate: Date,
    status: { type: String, enum: ["OPEN", "IN_PROGRESS", "DONE", "OVERDUE"], default: "OPEN", index: true },
    priority: { type: String, enum: ["LOW", "MEDIUM", "HIGH"], default: "MEDIUM" },
  },
  { timestamps: true }
);
export const Task = model<ITask>("Task", taskSchema);
