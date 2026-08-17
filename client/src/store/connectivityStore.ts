import { create } from "zustand";
import { API_URL, SOCKET_URL } from "@/constants/env";

export type SyncState = "IDLE" | "SYNCING" | "ERROR";

interface ConnectivityState {
  isOnline: boolean;
  syncState: SyncState;
  pendingCount: number;
  lastSyncTime: Date | null;
  setOnline: (online: boolean) => void;
  setSyncState: (state: SyncState) => void;
  setPendingCount: (count: number) => void;
  setLastSyncTime: (time: Date | null) => void;
}

export const useConnectivityStore = create<ConnectivityState>((set) => ({
  isOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
  syncState: "IDLE",
  pendingCount: 0,
  lastSyncTime: null,
  setOnline: (online) => set({ isOnline: online }),
  setSyncState: (state) => set({ syncState: state }),
  setPendingCount: (count) => set({ pendingCount: count }),
  setLastSyncTime: (time) => set({ lastSyncTime: time }),
}));

export async function checkActualConnectivity(): Promise<boolean> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return false;
  }
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`${SOCKET_URL}/health`, {
      method: "GET",
      signal: controller.signal,
      headers: { "Cache-Control": "no-cache" }
    });
    clearTimeout(timeoutId);
    return res.status === 200;
  } catch (err) {
    return false;
  }
}

export async function updateConnectivity() {
  const store = useConnectivityStore.getState();
  const wasOnline = store.isOnline;
  const currentlyOnline = await checkActualConnectivity();
  
  if (wasOnline !== currentlyOnline) {
    store.setOnline(currentlyOnline);
  }
}

if (typeof window !== "undefined") {
  // Check initially
  updateConnectivity();

  // Listen to window events
  window.addEventListener("online", () => updateConnectivity());
  window.addEventListener("offline", () => updateConnectivity());

  // Periodically check actual connectivity
  setInterval(() => {
    updateConnectivity();
  }, 15000);
}
