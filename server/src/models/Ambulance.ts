import { Schema, model, Document, Types } from "mongoose";
import { AMBULANCE_STATUSES, AmbulanceStatus } from "@shared/constants";

export interface IAmbulance extends Document {
  _id: Types.ObjectId;
  ambulanceId: string;
  userId?: Types.ObjectId; // login account for driver, if any
  vehicleNumber: string;
  driverName: string;
  phone: string;
  currentLocation?: { lat: number; lng: number; updatedAt: Date };
  status: AmbulanceStatus;
  assignedHospital?: Types.ObjectId;
  lastUpdated: Date;
}

const ambulanceSchema = new Schema<IAmbulance>(
  {
    ambulanceId: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    vehicleNumber: { type: String, required: true, unique: true },
    driverName: { type: String, required: true },
    phone: { type: String, required: true },
    currentLocation: { lat: Number, lng: Number, updatedAt: Date },
    status: { type: String, enum: AMBULANCE_STATUSES, default: "AVAILABLE", index: true },
    assignedHospital: { type: Schema.Types.ObjectId, ref: "Hospital" },
    lastUpdated: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
export const Ambulance = model<IAmbulance>("Ambulance", ambulanceSchema);

export interface IHospital extends Document {
  name: string;
  facilityType: "PHC" | "CHC" | "DISTRICT_HOSPITAL" | "TERTIARY";
  address: string;
  village: string;
  district: string;
  location?: { lat: number; lng: number };
  phone: string;
  emergencyAvailable: boolean;
  isActive: boolean;
}

const hospitalSchema = new Schema<IHospital>(
  {
    name: { type: String, required: true },
    facilityType: { type: String, enum: ["PHC", "CHC", "DISTRICT_HOSPITAL", "TERTIARY"], required: true },
    address: { type: String, required: true },
    village: { type: String, required: true },
    district: { type: String, required: true },
    location: { lat: Number, lng: Number },
    phone: { type: String, required: true },
    emergencyAvailable: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
export const Hospital = model<IHospital>("Hospital", hospitalSchema);
