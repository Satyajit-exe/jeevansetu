import { useState } from "react";
import { AlertOctagon, X } from "lucide-react";
import { Button } from "@/components/Button";
import { useTranslation } from "@/i18n";
import { emergencyApi } from "@/api";
import { useNavigate } from "react-router-dom";
import { useConnectivityStore } from "@/store/connectivityStore";
import { triggerEmergencyOffline } from "@/offline/sync";

interface SOSButtonProps {
  patientId: string;
  size?: "banner" | "fab";
}

/** Captures GPS if available; falls back to null so the server uses registered address/landmark instead. */
function getCurrentLocation(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { timeout: 6000, maximumAge: 30000 }
    );
  });
}

export function SOSButton({ patientId, size = "banner" }: SOSButtonProps) {
  const t = useTranslation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [triggered, setTriggered] = useState<string | null>(null);
  const isOnline = useConnectivityStore((s) => s.isOnline);
  const navigate = useNavigate();

  async function handleTrigger() {
    setSubmitting(true);
    try {
      const coords = await getCurrentLocation();
      const payload = {
        patientId,
        type: "Medical Emergency",
        location: coords ? { ...coords, source: "GPS" as const } : undefined,
      };

      if (isOnline) {
        const emergency = await emergencyApi.trigger(payload);
        setTriggered(emergency._id);
      } else {
        const emergency = await triggerEmergencyOffline(payload);
        setTriggered(emergency._id);
      }
      setConfirmOpen(false);
    } catch (err) {
      console.error("SOS trigger error", err);
    } finally {
      setSubmitting(false);
    }
  }

  const isTriggeredOffline = triggered?.startsWith("offline-");

  return (
    <>
      <button
        onClick={() => setConfirmOpen(true)}
        className={`tap-target flex items-center justify-center gap-2 rounded-2xl bg-emergency-600 font-bold text-white shadow-lg shadow-emergency-600/30 transition-transform hover:bg-emergency-700 active:scale-95 ${
          size === "fab" ? "h-16 w-16 rounded-full" : "w-full px-6 py-5 text-xl"
        }`}
        aria-label={t.sos.button}
      >
        <AlertOctagon className={size === "fab" ? "h-8 w-8" : "h-7 w-7"} />
        {size === "banner" && t.sos.button}
      </button>

      {!isOnline && size === "banner" && (
        <p className="mt-1 text-center text-xs text-rose-600 font-medium">SOS works offline too — it will queue locally and sync when online.</p>
      )}

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between">
              <AlertOctagon className="h-10 w-10 text-emergency-600" />
              <button onClick={() => setConfirmOpen(false)} className="tap-target text-gray-400 hover:text-gray-600" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <h2 className="mb-2 text-lg font-bold text-gray-900">{t.sos.confirmTitle}</h2>
            <p className="mb-6 text-sm text-gray-600">
              {isOnline 
                ? t.sos.confirmBody 
                : "You are currently offline. Triggering SOS will save the emergency locally and send it immediately when connection is restored."}
            </p>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setConfirmOpen(false)}>
                {t.sos.cancel}
              </Button>
              <Button variant="danger" className="flex-1" loading={submitting} onClick={handleTrigger}>
                {t.sos.trigger}
              </Button>
            </div>
          </div>
        </div>
      )}

      {triggered && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
            <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${isTriggeredOffline ? "bg-amber-100" : "bg-emergency-100"}`}>
              <AlertOctagon className={`h-8 w-8 ${isTriggeredOffline ? "text-amber-600" : "text-emergency-600"}`} />
            </div>
            <h3 className="mb-2 text-lg font-bold text-gray-900">
              {isTriggeredOffline ? "⚠️ SOS Queued Locally (Offline)" : "🟢 SOS Sent to Server"}
            </h3>
            <p className="mb-6 text-sm text-gray-600">
              {isTriggeredOffline 
                ? "Your emergency request is saved locally. We are waiting for a connection to alert the responders. Keep this app open."
                : t.sos.triggered}
            </p>
            {isTriggeredOffline ? (
              <Button className="w-full" onClick={() => setTriggered(null)}>
                Got it
              </Button>
            ) : (
              <Button className="w-full" onClick={() => navigate(`/patient/emergency/${triggered}`)}>
                Track Emergency Status
              </Button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
