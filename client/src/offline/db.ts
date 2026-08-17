import Dexie, { Table } from "dexie";

export interface LocalPatient {
  localId: string; // client-generated uuid, used until server assigns a real _id
  serverId?: string;
  fullName: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  phone: string;
  address: string;
  village: string;
  district: string;
  landmark?: string;
  emergencyContact: { name: string; phone: string; relation?: string };
  chronicConditions: string[];
  currentMedications: string[];
  createdAt: string;
  syncStatus: "PENDING" | "SYNCED" | "FAILED" | "CONFLICT";
}

export interface LocalHealthEvent {
  localId: string;
  patientLocalId: string;
  patientServerId?: string;
  eventType: string;
  notes: string;
  vitals?: Record<string, string | number>;
  date: string;
  syncStatus: "PENDING" | "SYNCED" | "FAILED" | "CONFLICT";
}

export interface QueuedOperation {
  operationId: string; // uuid, used for idempotent server-side apply
  entityType: "PATIENT" | "HEALTH_EVENT" | "SCREENING" | "EMERGENCY";
  entityId?: string; // server id, if this is an update to something already synced
  operationType: "CREATE" | "UPDATE" | "DELETE";
  payload: Record<string, unknown>;
  createdAt: string;
  status: "PENDING" | "SYNCING" | "SYNCED" | "FAILED" | "CONFLICT";
  retryCount: number;
  lastError?: string;
}

class JeevanSetuDB extends Dexie {
  patients!: Table<LocalPatient, string>;
  healthEvents!: Table<LocalHealthEvent, string>;
  syncQueue!: Table<QueuedOperation, string>;

  constructor() {
    super("jeevansetu-offline");
    this.version(1).stores({
      patients: "localId, serverId, syncStatus, fullName, village",
      healthEvents: "localId, patientLocalId, patientServerId, syncStatus",
      syncQueue: "operationId, status, entityType, createdAt",
    });
  }
}

export const db = new JeevanSetuDB();
