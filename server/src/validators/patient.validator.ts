import { z } from "zod";

export const createPatientSchema = z.object({
  fullName: z.string().min(2).max(100),
  age: z.number().int().min(0).max(130),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  phone: z.string().min(8).max(15),
  address: z.string().min(2),
  village: z.string().min(1),
  panchayat: z.string().optional(),
  district: z.string().min(1),
  landmark: z.string().optional(),
  emergencyContact: z.object({ name: z.string().min(1), phone: z.string().min(8), relation: z.string().optional() }),
  bloodGroup: z.string().optional(),
  allergies: z.array(z.string()).optional(),
  chronicConditions: z.array(z.string()).optional(),
  currentMedications: z.array(z.string()).optional(),
  assignedASHA: z.string().optional(),
  riskLevel: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  // Present when this create came from the offline sync queue, to preserve client-side timestamps.
  clientCreatedAt: z.string().optional(),
});

export const updatePatientSchema = createPatientSchema.partial().extend({
  version: z.number().int().optional(), // used for optimistic-concurrency conflict detection
});
