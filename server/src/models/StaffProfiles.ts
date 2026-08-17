import { Schema, model, Document, Types } from "mongoose";

export interface IASHAProfile extends Document {
  userId: Types.ObjectId;
  ashaId: string;
  assignedVillage: string;
  panchayat?: string;
  district: string;
  currentLocation?: { lat: number; lng: number; updatedAt: Date };
  availability: "AVAILABLE" | "BUSY" | "OFFLINE";
  activePatientCount: number;
  lastOnlineAt?: Date;
}

const ashaSchema = new Schema<IASHAProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    ashaId: { type: String, required: true, unique: true },
    assignedVillage: { type: String, required: true, index: true },
    panchayat: String,
    district: { type: String, required: true },
    currentLocation: {
      lat: Number,
      lng: Number,
      updatedAt: Date,
    },
    availability: { type: String, enum: ["AVAILABLE", "BUSY", "OFFLINE"], default: "OFFLINE" },
    activePatientCount: { type: Number, default: 0 },
    lastOnlineAt: Date,
  },
  { timestamps: true }
);
export const ASHAProfile = model<IASHAProfile>("ASHAProfile", ashaSchema);

export interface IDoctorProfile extends Document {
  userId: Types.ObjectId;
  doctorId: string;
  specialization: string;
  facility: string;
  licenseNumber: string;
  availability: "AVAILABLE" | "IN_CONSULTATION" | "OFFLINE";

  // Personal/Professional
  qualification?: string;
  experienceYears?: number;
  profilePhoto?: string;

  // Consultation
  consultationFee?: number;
  consultationDuration?: number;
  onlineConsultationAvailable?: boolean;

  // Clinic
  clinicName?: string;
  clinicAddress?: string;
  clinicCity?: string;
  clinicState?: string;
  clinicPin?: string;
  clinicPhone?: string;

  // Availability
  workingDays?: string[];
  workingHours?: { start: string; end: string };
  breakTime?: { start: string; end: string };
  isConfigured?: boolean;
}

const doctorSchema = new Schema<IDoctorProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    doctorId: { type: String, required: true, unique: true },
    specialization: { type: String, required: true },
    facility: { type: String, required: true },
    licenseNumber: { type: String, required: true },
    availability: { type: String, enum: ["AVAILABLE", "IN_CONSULTATION", "OFFLINE"], default: "OFFLINE" },

    // Personal/Professional
    qualification: String,
    experienceYears: Number,
    profilePhoto: String,

    // Consultation
    consultationFee: { type: Number, default: 0 },
    consultationDuration: { type: Number, default: 15 },
    onlineConsultationAvailable: { type: Boolean, default: false },

    // Clinic
    clinicName: String,
    clinicAddress: String,
    clinicCity: String,
    clinicState: String,
    clinicPin: String,
    clinicPhone: String,

    // Availability
    workingDays: { type: [String], default: ["MON", "TUE", "WED", "THU", "FRI", "SAT"] },
    workingHours: {
      start: { type: String, default: "09:00" },
      end: { type: String, default: "17:00" },
    },
    breakTime: {
      start: { type: String, default: "13:00" },
      end: { type: String, default: "14:00" },
    },
    isConfigured: { type: Boolean, default: false },
  },
  { timestamps: true }
);
export const DoctorProfile = model<IDoctorProfile>("DoctorProfile", doctorSchema);
