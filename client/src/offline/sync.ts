import { v4 as uuid } from "uuid";
import { db, LocalPatient, LocalHealthEvent, QueuedOperation } from "@/offline/db";
import { api } from "@/api/client";
import { useConnectivityStore } from "@/store/connectivityStore";

/** Registers a new patient locally (works fully offline) and enqueues it for sync. */
export async function registerPatientOffline(input: Omit<LocalPatient, "localId" | "createdAt" | "syncStatus">) {
  const localId = uuid();
  const record: LocalPatient = { ...input, localId, createdAt: new Date().toISOString(), syncStatus: "PENDING" };
  await db.patients.add(record);
  await enqueue({
    operationId: uuid(),
    entityType: "PATIENT",
    operationType: "CREATE",
    payload: { ...input },
    createdAt: record.createdAt,
    status: "PENDING",
    retryCount: 0,
  });
  await refreshPendingCount();
  return record;
}

/** Adds an EHR event locally, tied to either a server-known patient id or a not-yet-synced local one. */
export async function addHealthEventOffline(input: Omit<LocalHealthEvent, "localId" | "syncStatus">) {
  const localId = uuid();
  const record: LocalHealthEvent = { ...input, localId, syncStatus: "PENDING" };
  await db.healthEvents.add(record);
  await enqueue({
    operationId: uuid(),
    entityType: "HEALTH_EVENT",
    operationType: "CREATE",
    payload: { patientId: input.patientServerId, eventType: input.eventType, notes: input.notes, vitals: input.vitals, date: input.date },
    createdAt: new Date().toISOString(),
    status: "PENDING",
    retryCount: 0,
  });
  await refreshPendingCount();
  return record;
}

/** Triggers an emergency offline by queuing the SOS operation. */
export async function triggerEmergencyOffline(input: { patientId: string; type: string; location?: any }) {
  const operationId = uuid();
  await enqueue({
    operationId,
    entityType: "EMERGENCY",
    operationType: "CREATE",
    payload: { ...input },
    createdAt: new Date().toISOString(),
    status: "PENDING",
    retryCount: 0,
  });
  await refreshPendingCount();
  return { _id: `offline-${operationId}`, offline: true, ...input };
}

async function enqueue(op: QueuedOperation) {
  await db.syncQueue.add(op);
}

async function refreshPendingCount() {
  const count = await db.syncQueue.where("status").anyOf("PENDING", "FAILED").count();
  useConnectivityStore.getState().setPendingCount(count);
}

/**
 * Pushes all pending/failed queued operations to the server in a single batch.
 * Real HTTP call against /api/sync — server applies each op against MongoDB and
 * returns a per-operation result, which is used to update local sync status.
 */
export async function runSync(): Promise<{ synced: number; failed: number; conflicts: number }> {
  const pending = await db.syncQueue.where("status").anyOf("PENDING", "FAILED").toArray();
  if (pending.length === 0) return { synced: 0, failed: 0, conflicts: 0 };

  useConnectivityStore.getState().setSyncState("SYNCING");

  let synced = 0,
    failed = 0,
    conflicts = 0;

  try {
    const { data } = await api.post("/sync", {
      operations: pending.map((op) => ({
        operationId: op.operationId,
        entityType: op.entityType,
        entityId: op.entityId,
        operationType: op.operationType,
        payload: op.payload,
        createdAt: op.createdAt,
      })),
    });

    for (const result of data.data as { operationId: string; status: string; entityId?: string; error?: string }[]) {
      const op = pending.find((p) => p.operationId === result.operationId);
      if (!op) continue;

      if (result.status === "SYNCED") {
        await db.syncQueue.update(op.operationId, { status: "SYNCED" });
        if (op.entityType === "PATIENT") {
          const local = await db.patients.where("localId").anyOf(await db.patients.toCollection().primaryKeys()).first();
          // Match by createdAt+fullName heuristically since we don't round-trip localId to server.
          const matches = await db.patients.filter((p) => p.syncStatus === "PENDING" && p.fullName === (op.payload as any).fullName).toArray();
          for (const m of matches) {
            await db.patients.update(m.localId, { syncStatus: "SYNCED", serverId: result.entityId });
          }
        }
        if (op.entityType === "HEALTH_EVENT") {
          const matches = await db.healthEvents.filter((e) => e.syncStatus === "PENDING" && e.notes === (op.payload as any).notes).toArray();
          for (const m of matches) {
            await db.healthEvents.update(m.localId, { syncStatus: "SYNCED" });
          }
        }
        synced += 1;
      } else if (result.status === "CONFLICT") {
        await db.syncQueue.update(op.operationId, { status: "CONFLICT", lastError: result.error });
        conflicts += 1;
      } else {
        await db.syncQueue.update(op.operationId, { status: "FAILED", lastError: result.error, retryCount: op.retryCount + 1 });
        failed += 1;
      }
    }
  } catch (err) {
    useConnectivityStore.getState().setSyncState("ERROR");
    throw err;
  }

  useConnectivityStore.getState().setLastSyncTime(new Date());
  useConnectivityStore.getState().setSyncState("IDLE");
  await refreshPendingCount();
  return { synced, failed, conflicts };
}

/** Call once at app boot and whenever connectivity is regained. */
export function watchConnectivityAndSync() {
  refreshPendingCount();
  window.addEventListener("online", () => {
    runSync().catch(() => void 0);
  });

  let previousOnline = useConnectivityStore.getState().isOnline;
  useConnectivityStore.subscribe((state) => {
    const currentOnline = state.isOnline;
    if (currentOnline && !previousOnline) {
      runSync().catch(() => void 0);
    }
    previousOnline = currentOnline;
  });
}
