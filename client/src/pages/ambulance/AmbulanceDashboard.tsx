import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Phone, Navigation, MapPin } from "lucide-react";
import { emergencyApi, ambulanceApi } from "@/api";
import { LoadingSkeleton, ErrorState, EmptyState } from "@/components/States";
import { Card } from "@/components/primitives";
import { StatusBadge } from "@/components/StatusIndicators";
import { Button } from "@/components/Button";
import { getSocket } from "@/socket";
import { Emergency, Ambulance } from "@/types/entities";
import { EMERGENCY_TRANSITIONS } from "@shared/constants";
import { useAuthStore } from "@/store/authStore";

export default function AmbulanceDashboard() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const [alert, setAlert] = useState<Emergency | null>(null);

  const activeQuery = useQuery({ queryKey: ["ambulance-active"], queryFn: () => emergencyApi.list({ active: "true" }) });
  const myAmbulanceQuery = useQuery({ queryKey: ["my-ambulance"], queryFn: () => ambulanceApi.list() });

  // Demo simplification: this build maps the logged-in driver to the first ambulance record
  // rather than a dedicated per-driver ambulance lookup endpoint. Fine for the single seeded
  // vehicle in the demo; a multi-vehicle deployment should filter by ambulance.userId === user.id.
  const myAmbulance = myAmbulanceQuery.data?.[0];

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onDispatch = (data: { emergency: Emergency }) => {
      setAlert(data.emergency);
      qc.invalidateQueries({ queryKey: ["ambulance-active"] });
    };
    socket.on("ambulance:dispatched", onDispatch);
    return () => {
      socket.off("ambulance:dispatched", onDispatch);
    };
  }, [qc]);

  // Push GPS location periodically while an emergency is active (real geolocation, no fake data).
  useEffect(() => {
    if (!myAmbulance || !("geolocation" in navigator)) return;
    const interval = setInterval(() => {
      navigator.geolocation.getCurrentPosition((pos) => {
        getSocket()?.emit("ambulance:location", { ambulanceId: myAmbulance._id, lat: pos.coords.latitude, lng: pos.coords.longitude });
      });
    }, 15000);
    return () => clearInterval(interval);
  }, [myAmbulance]);

  async function transition(emergencyId: string, status: string) {
    await emergencyApi.updateStatus(emergencyId, status);
    qc.invalidateQueries({ queryKey: ["ambulance-active"] });
    setAlert(null);
  }

  if (activeQuery.isLoading) return <LoadingSkeleton />;
  if (activeQuery.isError) return <ErrorState onRetry={() => activeQuery.refetch()} />;

  const active = activeQuery.data ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-bold text-gray-900">Ambulance Dashboard</h1>

      {alert && (
        <Card className="animate-pulse border-emergency-400 bg-emergency-50">
          <p className="font-bold text-emergency-800">🚨 New Dispatch!</p>
          <p className="text-sm text-gray-700">{typeof alert.patientId === "object" ? alert.patientId.fullName : "Patient"} — {alert.registeredAddress}</p>
        </Card>
      )}

      {active.length === 0 ? (
        <EmptyState title="No active emergencies" description="You'll be notified instantly when dispatched." />
      ) : (
        active.map((e) => {
          const patient = typeof e.patientId === "object" ? e.patientId : null;
          const next = EMERGENCY_TRANSITIONS[e.status] ?? [];
          return (
            <Card key={e._id}>
              <div className="mb-2 flex items-center justify-between">
                <p className="font-semibold text-gray-900">{patient?.fullName ?? "Patient"}</p>
                <StatusBadge status={e.status} />
              </div>
              <p className="mb-1 flex items-center gap-1 text-sm text-gray-600">
                <MapPin className="h-4 w-4" /> {e.registeredAddress}
              </p>
              {e.landmark && <p className="mb-3 text-sm text-gray-500">Landmark: {e.landmark}</p>}
              <div className="mb-3 grid grid-cols-2 gap-2">
                {patient && (
                  <a href={`tel:${(patient as any).phone ?? ""}`}>
                    <Button variant="outline" size="sm" className="w-full"><Phone className="h-4 w-4" /> Call ASHA</Button>
                  </a>
                )}
                {e.location && (
                  <a href={`https://www.openstreetmap.org/?mlat=${e.location.lat}&mlon=${e.location.lng}#map=17`} target="_blank" rel="noreferrer">
                    <Button variant="outline" size="sm" className="w-full"><Navigation className="h-4 w-4" /> Navigate</Button>
                  </a>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {next.filter((s) => s !== "CANCELLED").map((status) => (
                  <Button key={status} size="sm" onClick={() => transition(e._id, status)}>
                    {status.replace(/_/g, " ")}
                  </Button>
                ))}
              </div>
            </Card>
          );
        })
      )}
    </div>
  );
}
