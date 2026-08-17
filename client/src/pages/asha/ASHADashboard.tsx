import { useQuery } from "@tanstack/react-query";
import { Users, Siren, ListChecks, RefreshCw } from "lucide-react";
import { Card } from "@/components/primitives";
import { LoadingSkeleton, ErrorState } from "@/components/States";
import { patientApi, emergencyApi, taskApi } from "@/api";
import { useConnectivityStore } from "@/store/connectivityStore";
import { SyncStatus } from "@/components/StatusIndicators";
import { Link } from "react-router-dom";

export default function ASHADashboard() {
  const patients = useQuery({ queryKey: ["asha-patients"], queryFn: () => patientApi.list() });
  const emergencies = useQuery({ queryKey: ["asha-emergencies", "active"], queryFn: () => emergencyApi.list({ active: "true" }) });
  const tasks = useQuery({ queryKey: ["asha-tasks"], queryFn: () => taskApi.list() });
  const pendingCount = useConnectivityStore((s) => s.pendingCount);

  if (patients.isLoading || emergencies.isLoading || tasks.isLoading) return <LoadingSkeleton />;
  if (patients.isError) return <ErrorState onRetry={() => patients.refetch()} />;

  const stats = [
    { label: "Total Patients", value: Number(patients.data?.meta?.total ?? patients.data?.data.length ?? 0), icon: Users, to: "/asha/patients" },
    { label: "Active Emergencies", value: emergencies.data?.length ?? 0, icon: Siren, to: "/asha/emergencies", danger: (emergencies.data?.length ?? 0) > 0 },
    { label: "Open Tasks", value: tasks.data?.filter((t) => t.status !== "DONE").length ?? 0, icon: ListChecks, to: "/asha/tasks" },
    { label: "Pending Sync", value: pendingCount, icon: RefreshCw, to: "/asha/sync" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">ASHA Dashboard</h1>
        <SyncStatus />
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} to={s.to}>
            <Card className={`text-center ${s.danger ? "border-emergency-300 bg-emergency-50" : ""}`}>
              <s.icon className={`mx-auto mb-2 h-6 w-6 ${s.danger ? "text-emergency-600" : "text-brand-600"}`} />
              <p className="text-2xl font-bold text-gray-900">{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </Card>
          </Link>
        ))}
      </div>

      {(emergencies.data?.length ?? 0) > 0 && (
        <Card className="border-emergency-300 bg-emergency-50">
          <p className="mb-2 font-semibold text-emergency-800">🚨 Active Emergencies</p>
          {emergencies.data!.map((e) => (
            <Link key={e._id} to={`/asha/emergencies/${e._id}`} className="block rounded-lg bg-white px-3 py-2 text-sm shadow-sm mb-2 last:mb-0">
              {typeof e.patientId === "object" ? e.patientId.fullName : "Patient"} — {e.type} ({e.status.replace(/_/g, " ")})
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
