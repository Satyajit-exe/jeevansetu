import { Schema, model, Document, Types } from "mongoose";

export interface IAppointment extends Document {
  patientId: Types.ObjectId;
  doctorId: Types.ObjectId;
  requestedBy: Types.ObjectId;
  appointmentDate: Date;
  mode: "TELEMEDICINE" | "IN_PERSON";
  status: "REQUESTED" | "CONFIRMED" | "COMPLETED" | "CANCELLED" | "MISSED";
  reason: string;
}
const appointmentSchema = new Schema<IAppointment>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true, index: true },
    doctorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    requestedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    appointmentDate: { type: Date, required: true, index: true },
    mode: { type: String, enum: ["TELEMEDICINE", "IN_PERSON"], default: "TELEMEDICINE" },
    status: { type: String, enum: ["REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED", "MISSED"], default: "REQUESTED", index: true },
    reason: { type: String, required: true },
  },
  { timestamps: true }
);

appointmentSchema.index(
  { doctorId: 1, appointmentDate: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ["REQUESTED", "CONFIRMED"] } }
  }
);

export const Appointment = model<IAppointment>("Appointment", appointmentSchema);

export interface IConsultation extends Document {
  appointmentId?: Types.ObjectId;
  patientId: Types.ObjectId;
  doctorId: Types.ObjectId;
  ashaId?: Types.ObjectId;
  startedAt: Date;
  endedAt?: Date;
  mode: "VIDEO" | "AUDIO" | "CHAT" | "DEMO";
  notes: string;
  status: "WAITING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
}
const consultationSchema = new Schema<IConsultation>(
  {
    appointmentId: { type: Schema.Types.ObjectId, ref: "Appointment" },
    patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true, index: true },
    doctorId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    ashaId: { type: Schema.Types.ObjectId, ref: "User" },
    startedAt: { type: Date, default: Date.now },
    endedAt: Date,
    mode: { type: String, enum: ["VIDEO", "AUDIO", "CHAT", "DEMO"], default: "DEMO" },
    notes: { type: String, default: "" },
    status: { type: String, enum: ["WAITING", "IN_PROGRESS", "COMPLETED", "CANCELLED"], default: "WAITING", index: true },
  },
  { timestamps: true }
);
export const Consultation = model<IConsultation>("Consultation", consultationSchema);

export interface IPrescription extends Document {
  consultationId?: Types.ObjectId;
  patientId: Types.ObjectId;
  doctorId: Types.ObjectId;
  medicines: { name: string; dosage: string; frequency: string; durationDays: number; instructions?: string }[];
  notes?: string;
}
const prescriptionSchema = new Schema<IPrescription>(
  {
    consultationId: { type: Schema.Types.ObjectId, ref: "Consultation" },
    patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true, index: true },
    doctorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    medicines: [
      {
        name: { type: String, required: true },
        dosage: { type: String, required: true },
        frequency: { type: String, required: true },
        durationDays: { type: Number, required: true },
        instructions: String,
      },
    ],
    notes: String,
  },
  { timestamps: true }
);
export const Prescription = model<IPrescription>("Prescription", prescriptionSchema);

export const SCREENING_CATEGORIES = [
  "HYPERTENSION",
  "DIABETES",
  "MATERNAL_HEALTH",
  "CHILD_HEALTH",
  "ELDERLY_CARE",
  "FEVER_INFECTION",
  "NUTRITION",
  "MENTAL_HEALTH",
  "GENERAL_WELLNESS",
] as const;

export interface IScreening extends Document {
  patientId: Types.ObjectId;
  conductedBy: Types.ObjectId;
  category: (typeof SCREENING_CATEGORIES)[number];
  responses: Record<string, string | number | boolean>;
  riskFlag: "LOW" | "MEDIUM" | "HIGH";
  aiNote?: string; // advisory only, never a diagnosis
  requiresDoctorReview: boolean;
}
const screeningSchema = new Schema<IScreening>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: "Patient", required: true, index: true },
    conductedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    category: { type: String, enum: SCREENING_CATEGORIES, required: true },
    responses: { type: Schema.Types.Mixed, default: {} },
    riskFlag: { type: String, enum: ["LOW", "MEDIUM", "HIGH"], default: "LOW" },
    aiNote: String,
    requiresDoctorReview: { type: Boolean, default: false },
  },
  { timestamps: true }
);
export const Screening = model<IScreening>("Screening", screeningSchema);
