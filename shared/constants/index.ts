// Shared constants — single source of truth for enums used across
// server (Mongoose enum validation) and client (UI logic).

export const ROLES = [
  "PATIENT",
  "ASHA",
  "DOCTOR",
  "AMBULANCE",
  "ADMIN",
  "CAREGIVER",
] as const;
export type Role = (typeof ROLES)[number];

export const LANGUAGES = ["en", "hi", "or"] as const;
export type LanguageCode = (typeof LANGUAGES)[number];

export const AMBULANCE_STATUSES = [
  "AVAILABLE",
  "DISPATCHED",
  "EN_ROUTE",
  "ARRIVED",
  "PATIENT_PICKED_UP",
  "AT_HOSPITAL",
  "OFFLINE",
] as const;
export type AmbulanceStatus = (typeof AMBULANCE_STATUSES)[number];

// Ordered emergency state machine. Index order = allowed forward progression.
export const EMERGENCY_STATUSES = [
  "TRIGGERED",
  "ACKNOWLEDGED",
  "ASHA_EN_ROUTE",
  "AMBULANCE_DISPATCHED",
  "AMBULANCE_EN_ROUTE",
  "ASHA_REACHED",
  "AMBULANCE_ARRIVED",
  "PATIENT_PICKED_UP",
  "HOSPITAL_NOTIFIED",
  "HOSPITAL_REACHED",
  "RESOLVED",
] as const;
export type EmergencyStatus = (typeof EMERGENCY_STATUSES)[number] | "CANCELLED";

export const EMERGENCY_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
export type EmergencyPriority = (typeof EMERGENCY_PRIORITIES)[number];

export const HEALTH_EVENT_TYPES = [
  "REGISTRATION",
  "SCREENING",
  "CONSULTATION",
  "PRESCRIPTION",
  "LAB",
  "REFERRAL",
  "EMERGENCY",
  "FOLLOW_UP",
  "DISCHARGE",
] as const;
export type HealthEventType = (typeof HEALTH_EVENT_TYPES)[number];

export const REFERRAL_STATUSES = [
  "CREATED",
  "ACCEPTED",
  "IN_PROGRESS",
  "COMPLETED",
  "FOLLOW_UP_REQUIRED",
  "CLOSED",
] as const;
export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];

export const SYNC_STATUSES = ["PENDING", "SYNCING", "SYNCED", "FAILED", "CONFLICT"] as const;
export type SyncStatus = (typeof SYNC_STATUSES)[number];

export const CONSENT_STATUSES = ["GRANTED", "PENDING", "REVOKED"] as const;
export type ConsentStatus = (typeof CONSENT_STATUSES)[number];

export const NOTIFICATION_CATEGORIES = [
  "EMERGENCY",
  "APPOINTMENT",
  "FOLLOW_UP",
  "REFERRAL",
  "MEDICINE",
  "SYSTEM",
  "OFFLINE_SYNC",
] as const;
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

// Allowed forward transitions for the emergency state machine.
// Server is the ONLY place that may authorize a transition.
export const EMERGENCY_TRANSITIONS: Record<string, string[]> = {
  TRIGGERED: ["ACKNOWLEDGED", "CANCELLED"],
  ACKNOWLEDGED: ["ASHA_EN_ROUTE", "AMBULANCE_DISPATCHED", "CANCELLED"],
  ASHA_EN_ROUTE: ["ASHA_REACHED", "AMBULANCE_DISPATCHED", "CANCELLED"],
  AMBULANCE_DISPATCHED: ["AMBULANCE_EN_ROUTE", "CANCELLED"],
  AMBULANCE_EN_ROUTE: ["AMBULANCE_ARRIVED", "ASHA_REACHED", "CANCELLED"],
  ASHA_REACHED: ["AMBULANCE_ARRIVED", "AMBULANCE_EN_ROUTE", "CANCELLED"],
  AMBULANCE_ARRIVED: ["PATIENT_PICKED_UP", "CANCELLED"],
  PATIENT_PICKED_UP: ["HOSPITAL_NOTIFIED"],
  HOSPITAL_NOTIFIED: ["HOSPITAL_REACHED"],
  HOSPITAL_REACHED: ["RESOLVED"],
  RESOLVED: [],
  CANCELLED: [],
};
