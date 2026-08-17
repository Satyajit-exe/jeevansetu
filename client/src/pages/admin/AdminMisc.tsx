import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { patientApi, emergencyApi, hospitalApi } from "@/api";
import { api } from "@/api/client";
import { Input, Card, Badge } from "@/components/primitives";
import { PatientCard } from "@/components/Patient";
import { LoadingSkeleton, ErrorState, EmptyState } from "@/components/States";
import { StatusBadge } from "@/components/StatusIndicators";
import { Link } from "react-router-dom";

export function AdminPatientsPage() {
  const [search, setSearch] = useState("");
  const query = useQuery({ queryKey: ["admin-patients-list", search], queryFn: () => patientApi.list({ search, limit: "50" }) });

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-bold text-gray-900">All Patients</h1>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input placeholder="Search patients" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {query.isLoading ? <LoadingSkeleton /> : query.isError ? <ErrorState onRetry={() => query.refetch()} /> : query.data?.data.length === 0 ? (
        <EmptyState title="No patients found" />
      ) : (
        <div className="space-y-2">
          {query.data!.data.map((p) => (
            <PatientCard key={p._id} patient={p} basePath="/admin/patients" />
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminEmergenciesPage() {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["admin-emergencies-list"], queryFn: () => emergencyApi.list() });

  if (isLoading) return <LoadingSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (!data || data.length === 0) return <EmptyState title="No emergencies recorded" />;

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <h1 className="text-xl font-bold text-gray-900">All Emergencies</h1>
      {data.map((e) => (
        <Link key={e._id} to={`/emergency/${e._id}`}>
          <Card className="flex items-center justify-between hover:shadow-md">
            <div>
              <p className="font-medium text-gray-800">{typeof e.patientId === "object" ? e.patientId.fullName : "Patient"}</p>
              <p className="text-xs text-gray-500">{e.emergencyId} · {new Date(e.createdAt).toLocaleString()}</p>
            </div>
            <StatusBadge status={e.status} />
          </Card>
        </Link>
      ))}
    </div>
  );
}

export function AdminHospitalsPage() {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["admin-hospitals"], queryFn: () => hospitalApi.list() });

  if (isLoading) return <LoadingSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <h1 className="text-xl font-bold text-gray-900">Hospitals &amp; PHCs</h1>
      {(data ?? []).map((h: any) => (
        <Card key={h._id}>
          <p className="font-medium text-gray-800">{h.name}</p>
          <p className="text-xs text-gray-500">{h.facilityType} · {h.village}, {h.district}</p>
          <Badge color={h.emergencyAvailable ? "green" : "gray"}>{h.emergencyAvailable ? "Emergency Available" : "No Emergency"}</Badge>
        </Card>
      ))}
    </div>
  );
}

export function AdminAuditPage() {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["admin-audit"], queryFn: () => api.get("/audit").then((r) => r.data) });

  if (isLoading) return <LoadingSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  return (
    <div className="mx-auto max-w-2xl space-y-2">
      <h1 className="mb-2 text-xl font-bold text-gray-900">Audit Log</h1>
      {(data?.data ?? []).map((log: any) => (
        <Card key={log._id} className="text-sm">
          <p className="font-medium text-gray-800">{log.action.replace(/_/g, " ")}</p>
          <p className="text-xs text-gray-500">
            {log.userId?.name ?? "Unknown"} ({log.userId?.role}) · {log.resourceType} · {new Date(log.createdAt).toLocaleString()}
          </p>
        </Card>
      ))}
    </div>
  );
}
