import { useState, useEffect, useRef } from "react";
import { Wifi, WifiOff, Clock, Database, RefreshCw, CheckCircle2, AlertTriangle, ChevronDown } from "lucide-react";
import { useConnectivityStore } from "@/store/connectivityStore";
import { useTranslation } from "@/i18n";
import { Badge } from "@/components/primitives";
import { runSync } from "@/offline/sync";

export function EmergencyBanner({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="flex items-center gap-2 border-l-4 border-emergency-600 bg-emergency-50 px-4 py-3 text-emergency-800">
      <AlertTriangle className="h-5 w-5 flex-shrink-0" />
      <span className="text-sm font-medium">{children}</span>
    </div>
  );
}

export function OfflineIndicator() {
  const isOnline = useConnectivityStore((s) => s.isOnline);
  const t = useTranslation();
  if (isOnline) return null;
  return (
    <div className="flex items-center justify-center gap-2 bg-gray-800 px-3 py-1.5 text-xs font-medium text-white">
      <WifiOff className="h-3.5 w-3.5" />
      {t.common.offline} — changes will sync automatically
    </div>
  );
}

export function SyncStatus() {
  const { syncState, pendingCount } = useConnectivityStore();
  const t = useTranslation();

  if (syncState === "SYNCING") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-care-700">
        <RefreshCw className="h-3.5 w-3.5 animate-spin" /> {t.common.syncing}
      </span>
    );
  }
  if (pendingCount > 0) {
    return <Badge color="amber">{pendingCount} {t.common.pendingSync}</Badge>;
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-700">
      <CheckCircle2 className="h-3.5 w-3.5" /> Synced
    </span>
  );
}

function formatRelativeTime(date: Date | null): string {
  if (!date) return "Never";
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
  if (seconds < 5) return "Just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

export function ConnectivityControl() {
  const { isOnline, syncState, pendingCount, lastSyncTime } = useConnectivityStore();
  const [isOpen, setIsOpen] = useState(false);
  const [syncingLocal, setSyncingLocal] = useState(false);
  const [relativeTime, setRelativeTime] = useState("Never");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setRelativeTime(formatRelativeTime(lastSyncTime));
    const interval = setInterval(() => {
      setRelativeTime(formatRelativeTime(lastSyncTime));
    }, 5000);
    return () => clearInterval(interval);
  }, [lastSyncTime]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleManualSync() {
    if (!isOnline || syncingLocal) return;
    setSyncingLocal(true);
    try {
      await runSync();
    } catch (e) {
      console.error("Manual sync failed", e);
    } finally {
      setSyncingLocal(false);
    }
  }

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm border transition-all active:scale-95 tap-target select-none ${
          isOnline
            ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100/80"
            : "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100/80"
        }`}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${isOnline ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
        <span>{isOnline ? "🟢 Online" : "🔴 Offline"}</span>
        <ChevronDown className="h-3 w-3 opacity-60" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 z-50 w-64 origin-top-right rounded-xl border border-gray-100 bg-white p-4 shadow-xl ring-1 ring-black/5 animate-in fade-in slide-in-from-top-1 duration-100">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-gray-100 pb-2">
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Connection Info</span>
              <span className={`inline-flex items-center gap-1 text-[11px] font-bold ${isOnline ? "text-emerald-600" : "text-rose-600"}`}>
                {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                {isOnline ? "Connected" : "Disconnected"}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-gray-500">
                <Clock className="h-3.5 w-3.5" /> Last Synced
              </span>
              <span className="font-semibold text-gray-700">{relativeTime}</span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-gray-500">
                <Database className="h-3.5 w-3.5" /> Pending Queue
              </span>
              <span className={`font-semibold ${pendingCount > 0 ? "text-amber-600" : "text-gray-700"}`}>
                {pendingCount} operation{pendingCount !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-gray-500">
                <RefreshCw className="h-3.5 w-3.5" /> Sync State
              </span>
              <span className="font-semibold text-gray-700">
                {syncState === "SYNCING" ? "Syncing..." : syncState === "ERROR" ? "Error" : "Idle"}
              </span>
            </div>

            {isOnline && pendingCount > 0 && (
              <button
                onClick={handleManualSync}
                disabled={syncingLocal || syncState === "SYNCING"}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand-600 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:opacity-50 tap-target"
              >
                {(syncingLocal || syncState === "SYNCING") ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Syncing...
                  </>
                ) : (
                  "Sync Now"
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const statusColorMap: Record<string, "gray" | "green" | "blue" | "red" | "amber"> = {
  TRIGGERED: "red",
  ACKNOWLEDGED: "amber",
  ASHA_EN_ROUTE: "amber",
  AMBULANCE_DISPATCHED: "amber",
  AMBULANCE_EN_ROUTE: "amber",
  ASHA_REACHED: "blue",
  AMBULANCE_ARRIVED: "blue",
  PATIENT_PICKED_UP: "blue",
  HOSPITAL_NOTIFIED: "blue",
  HOSPITAL_REACHED: "blue",
  RESOLVED: "green",
  CANCELLED: "gray",
  LOW: "gray",
  MEDIUM: "amber",
  HIGH: "red",
  CRITICAL: "red",
  AVAILABLE: "green",
  DISPATCHED: "amber",
  EN_ROUTE: "amber",
  OFFLINE: "gray",
};

export function StatusBadge({ status }: { status: string }) {
  return <Badge color={statusColorMap[status] ?? "gray"}>{status.replace(/_/g, " ")}</Badge>;
}
