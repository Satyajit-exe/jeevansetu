import mongoose, { Schema, model, Document, Types } from "mongoose";
import { EMERGENCY_PRIORITIES, EmergencyPriority } from "@shared/constants";

export interface IGeoPoint {
  lat: number;
  lng: number;
  source: "GPS" | "LAST_KNOWN" | "REGISTERED_ADDRESS";
  capturedAt: Date;
}

export interface IEmergency extends Document {
  _id: Types.ObjectId;
  emergencyId: string;
  clientOperationId?: string;
  patientId: Types.ObjectId;
  triggeredBy: Types.ObjectId;
  type: string;
  description?: string;
  location?: IGeoPoint;
  registeredAddress: string;
  landmark?: string;
  assignedASHA?: Types.ObjectId;
  assignedAmbulance?: Types.ObjectId;
  destinationHospital?: Types.ObjectId;
  status: string;
  priority: EmergencyPriority;
  ashaAcknowledgedAt?: Date;
  ambulanceAcknowledgedAt?: Date;
  escalated: boolean;
  escalationHistory: { at: Date; reason: string; escalatedTo?: string }[];
  timeline: { status: string; at: Date; by?: Types.ObjectId; note?: string }[];
  createdAt: Date;
  updatedAt: Date;
}

const emergencySchema = new Schema<IEmergency>(
  {
    emergencyId: { type: String, required: true, unique: true, index: true },
    clientOperationId: { type: String, index: true },
    patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true, index: true },
    triggeredBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, required: true },
    description: String,
    location: {
      lat: Number,
      lng: Number,
      source: { type: String, enum: ["GPS", "LAST_KNOWN", "REGISTERED_ADDRESS"] },
      capturedAt: Date,
    },
    registeredAddress: { type: String, required: true },
    landmark: String,
    assignedASHA: { type: Schema.Types.ObjectId, ref: "User", index: true },
    assignedAmbulance: { type: Schema.Types.ObjectId, ref: "Ambulance", index: true },
    destinationHospital: { type: Schema.Types.ObjectId, ref: "Hospital" },
    status: { type: String, default: "TRIGGERED", index: true },
    priority: { type: String, enum: EMERGENCY_PRIORITIES, default: "HIGH" },
    ashaAcknowledgedAt: Date,
    ambulanceAcknowledgedAt: Date,
    escalated: { type: Boolean, default: false },
    escalationHistory: [{ at: Date, reason: String, escalatedTo: String }],
    timeline: [{ status: String, at: { type: Date, default: Date.now }, by: { type: Schema.Types.ObjectId, ref: "User" }, note: String }],
  },
  { timestamps: true }
);

emergencySchema.index({ createdAt: -1 });

const counterSchema = new Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});
export const Counter = mongoose.models.Counter || model("Counter", counterSchema);

export async function generateEmergencyId(): Promise<string> {
  const CounterModel = mongoose.models.Counter || model("Counter", counterSchema);
  const res = await CounterModel.findOneAndUpdate(
    { _id: "emergencyId" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `JS-EMG-${String(res.seq).padStart(6, "0")}`;
}

export const Emergency = model<IEmergency>("Emergency", emergencySchema);

export interface IEmergencyMessage extends Document {
  emergencyId: Types.ObjectId;
  senderId: Types.ObjectId;
  senderRole: string;
  message: string;
  createdAt: Date;
}
const emergencyMessageSchema = new Schema<IEmergencyMessage>(
  {
    emergencyId: { type: Schema.Types.ObjectId, ref: "Emergency", required: true, index: true },
    senderId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    senderRole: { type: String, required: true },
    message: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
export const EmergencyMessage = model<IEmergencyMessage>("EmergencyMessage", emergencyMessageSchema);
