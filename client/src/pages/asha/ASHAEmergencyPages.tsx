import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { Phone, Navigation } from "lucide-react";
import { emergencyApi } from "@/api";
import { LoadingSkeleton, ErrorState, EmptyState } from "@/components/States";
import { Card } from "@/components/primitives";
import { StatusBadge } from "@/components/StatusIndicators";
import { Button } from "@/components/Button";
import { EMERGENCY_TRANSITIONS } from "@shared/constants";

export function ASHAEmergenciesListPage() {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["asha-emergencies"], queryFn: () => emergencyApi.list() });

  if (isLoading) return <LoadingSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (!data || data.length === 0) return <EmptyState title="No emergencies" description="You'll be alerted immediately if a patient triggers SOS." />;

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <h1 className="text-xl font-bold text-gray-900">Emergencies</h1>
      {data.map((e) => (
        <Link key={e._id} to={`/asha/emergencies/${e._id}`}>
          <Card className="flex items-center justify-between hover:shadow-md">
            <div>
              <p className="font-semibold text-gray-900">{typeof e.patientId === "object" ? e.patientId.fullName : "Patient"}</p>
              <p className="text-xs text-gray-500">{e.type} · {new Date(e.createdAt).toLocaleString()}</p>
            </div>
            <StatusBadge status={e.status} />
          </Card>
        </Link>
      ))}
    </div>
  );
}

export function ASHAEmergencyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["emergency", id], queryFn: () => emergencyApi.get(id as string), enabled: Boolean(id) });

  async function transition(status: string) {
    if (!id) return;
    await emergencyApi.updateStatus(id, status);
    qc.invalidateQueries({ queryKey: ["emergency", id] });
  }

  if (query.isLoading) return <LoadingSkeleton />;
  if (query.isError || !query.data) return <ErrorState onRetry={() => query.refetch()} />;

  const emergency = query.data;
  const patient = typeof emergency.patientId === "object" ? emergency.patientId : null;
  const nextOptions = EMERGENCY_TRANSITIONS[emergency.status] ?? [];

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Card className="border-emergency-300 bg-emergency-50">
        <p className="mb-1 text-lg font-bold text-emergency-800">🚨 {emergency.type}</p>
        {patient && (
          <>
            <p className="font-medium text-gray-800">{patient.fullName}, {patient.age}y</p>
            <p className="text-sm text-gray-600">{patient.village}</p>
          </>
        )}
        <p className="mt-2 text-sm text-gray-700">{emergency.registeredAddress}</p>
        {emergency.landmark && <p className="text-sm text-gray-600">Landmark: {emergency.landmark}</p>}
      </Card>

      <div className="grid grid-cols-2 gap-3">
        {patient && (
          <a href={`tel:${patient.phone}`}>
            <Button variant="outline" className="w-full"><Phone className="h-4 w-4" /> Call Patient</Button>
          </a>
        )}
        {emergency.location && (
          <a href={`https://www.openstreetmap.org/?mlat=${emergency.location.lat}&mlon=${emergency.location.lng}#map=17`} target="_blank" rel="noreferrer">
            <Button variant="outline" className="w-full"><Navigation className="h-4 w-4" /> Navigate</Button>
          </a>
        )}
      </div>

      <Card>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Status: <StatusBadge status={emergency.status} /></p>
        <div className="flex flex-wrap gap-2">
          {nextOptions.filter((s) => s !== "CANCELLED").map((status) => (
            <Button key={status} size="sm" onClick={() => transition(status)}>
              {status.replace(/_/g, " ")}
            </Button>
          ))}
        </div>
      </Card>

      <Link to={`/emergency/${id}`} className="block">
        <Button variant="secondary" className="w-full">Open Coordination Chat &amp; Live Status</Button>
      </Link>
    </div>
  );
}
