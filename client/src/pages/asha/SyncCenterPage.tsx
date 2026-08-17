import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/offline/db";
import { runSync } from "@/offline/sync";
import { Card, Badge } from "@/components/primitives";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/States";
import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { useConnectivityStore } from "@/store/connectivityStore";

const statusColor: Record<string, "gray" | "green" | "blue" | "red" | "amber"> = {
  PENDING: "amber",
  SYNCING: "blue",
  SYNCED: "green",
  FAILED: "red",
  CONFLICT: "red",
};

export default function SyncCenterPage() {
  const ops = useLiveQuery(() => db.syncQueue.orderBy("createdAt").reverse().toArray(), []);
  const isOnline = useConnectivityStore((s) => s.isOnline);
  const [syncing, setSyncing] = useState(false);

  async function handleSync() {
    setSyncing(true);
    try {
      await runSync();
    } finally {
      setSyncing(false);
    }
  }

  const pending = ops?.filter((o) => o.status === "PENDING" || o.status === "FAILED").length ?? 0;
  const synced = ops?.filter((o) => o.status === "SYNCED").length ?? 0;
  const conflicts = ops?.filter((o) => o.status === "CONFLICT").length ?? 0;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Offline Sync Center</h1>
        <Button size="sm" loading={syncing} disabled={!isOnline} onClick={handleSync}>
          <RefreshCw className="h-4 w-4" /> Sync Now
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Card className="text-center"><p className="text-2xl font-bold text-amber-600">{pending}</p><p className="text-xs text-gray-500">Pending</p></Card>
        <Card className="text-center"><p className="text-2xl font-bold text-brand-600">{synced}</p><p className="text-xs text-gray-500">Synced</p></Card>
        <Card className="text-center"><p className="text-2xl font-bold text-emergency-600">{conflicts}</p><p className="text-xs text-gray-500">Conflicts</p></Card>
      </div>

      {!ops || ops.length === 0 ? (
        <EmptyState title="Nothing queued" description="Offline changes you make will appear here until they sync." />
      ) : (
        <div className="space-y-2">
          {ops.map((op) => (
            <Card key={op.operationId} className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-800">{op.entityType.replace("_", " ")} · {op.operationType}</p>
                <p className="text-xs text-gray-500">{new Date(op.createdAt).toLocaleString()}</p>
                {op.lastError && <p className="text-xs text-emergency-600">{op.lastError}</p>}
              </div>
              <Badge color={statusColor[op.status]}>{op.status}</Badge>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
