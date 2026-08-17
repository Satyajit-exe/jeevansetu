import { Schema, model, Document, Types } from "mongoose";

export interface IPatient extends Document {
  _id: Types.ObjectId;
  userId?: Types.ObjectId;
  patientId: string; // human-readable, e.g. JS-PAT-000001
  fullName: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  phone: string;
  address: string;
  village: string;
  panchayat?: string;
  district: string;
  landmark?: string;
  emergencyContact: { name: string; phone: string; relation?: string };
  bloodGroup?: string;
  allergies: string[];
  chronicConditions: string[];
  currentMedications: string[];
  assignedASHA?: Types.ObjectId;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

const patientSchema = new Schema<IPatient>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    patientId: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, index: true },
    age: { type: Number, required: true, min: 0, max: 130 },
    gender: { type: String, enum: ["MALE", "FEMALE", "OTHER"], required: true },
    phone: { type: String, required: true, index: true },
    address: { type: String, required: true },
    village: { type: String, required: true, index: true },
    panchayat: String,
    district: { type: String, required: true },
    landmark: String,
    emergencyContact: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      relation: String,
    },
    bloodGroup: String,
    allergies: { type: [String], default: [] },
    chronicConditions: { type: [String], default: [] },
    currentMedications: { type: [String], default: [] },
    assignedASHA: { type: Schema.Types.ObjectId, ref: "User", index: true },
    riskLevel: { type: String, enum: ["LOW", "MEDIUM", "HIGH"], default: "LOW" },
    isActive: { type: Boolean, default: true },
    version: { type: Number, default: 1 },
  },
  { timestamps: true }
);

patientSchema.index({ fullName: "text", village: "text", phone: "text" });

/** Generates the next sequential human-readable patient ID, e.g. JS-PAT-000001. */
export async function generatePatientId(): Promise<string> {
  const count = await Patient.countDocuments();
  return `JS-PAT-${String(count + 1).padStart(6, "0")}`;
}

export const Patient = model<IPatient>("Patient", patientSchema);
