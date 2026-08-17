export interface Patient {
  _id: string;
  patientId: string;
  fullName: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  phone: string;
  address: string;
  village: string;
  district: string;
  landmark?: string;
  emergencyContact: { name: string; phone: string; relation?: string };
  bloodGroup?: string;
  allergies: string[];
  chronicConditions: string[];
  currentMedications: string[];
  assignedASHA?: { _id: string; name: string; phone: string } | string;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface HealthRecordEvent {
  eventId: string;
  eventType: string;
  providerId: { _id: string; name: string; role: string } | string;
  providerRole: string;
  date: string;
  notes: string;
  vitals?: Record<string, string | number>;
  status: "DRAFT" | "CONFIRMED";
  aiGenerated: boolean;
  createdAt: string;
}

export interface HealthRecord {
  _id: string;
  patientId: string;
  events: HealthRecordEvent[];
  version: number;
}

export interface Emergency {
  _id: string;
  emergencyId: string;
  patientId: Patient | string;
  type: string;
  description?: string;
  status: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  registeredAddress: string;
  landmark?: string;
  location?: { lat: number; lng: number; source: string };
  assignedASHA?: { _id: string; name: string; phone: string } | string;
  assignedAmbulance?: { _id: string; vehicleNumber: string; driverName: string; status: string } | string;
  timeline: { status: string; at: string; note?: string }[];
  escalated?: boolean;
  ashaAcknowledgedAt?: string;
  createdAt: string;
}

export interface Ambulance {
  _id: string;
  ambulanceId: string;
  vehicleNumber: string;
  driverName: string;
  phone: string;
  status: string;
  currentLocation?: { lat: number; lng: number };
}

export interface Notification {
  _id: string;
  category: string;
  title: string;
  body: string;
  read: boolean;
  priority: string;
  createdAt: string;
}

export interface Referral {
  _id: string;
  patientId: { _id: string; fullName: string; village: string } | string;
  reason: string;
  status: string;
  notes?: string;
  createdAt: string;
}

export interface Task {
  _id: string;
  title: string;
  description?: string;
  patientId?: { _id: string; fullName: string; village: string } | string;
  dueDate?: string;
  status: string;
  priority: string;
}
