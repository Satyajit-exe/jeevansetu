import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { patientApi } from "@/api";
import { Input } from "@/components/primitives";
import { PatientCard } from "@/components/Patient";
import { LoadingSkeleton, ErrorState, EmptyState } from "@/components/States";
import { Button } from "@/components/Button";
import { db } from "@/offline/db";
import { useLiveQuery } from "dexie-react-hooks";
import { useConnectivityStore } from "@/store/connectivityStore";

export default function ASHAPatientsPage() {
  const [search, setSearch] = useState("");
  const isOnline = useConnectivityStore((s) => s.isOnline);

  const query = useQuery({ queryKey: ["asha-patients", search], queryFn: () => patientApi.list({ search }), enabled: isOnline });
  const localPatients = useLiveQuery(() => db.patients.where("syncStatus").equals("PENDING").toArray(), []);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Patients</h1>
        <Link to="/asha/patients/new">
          <Button size="sm">
            <Plus className="h-4 w-4" /> Register
          </Button>
        </Link>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input placeholder="Search by name, ID, phone, or village" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {!isOnline && (localPatients?.length ?? 0) > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-600">Saved offline (not yet synced)</p>
          <div className="space-y-2">
            {localPatients!.map((p) => (
              <div key={p.localId} className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="font-semibold text-gray-900">{p.fullName}</p>
                <p className="text-xs text-gray-500">{p.village} · {p.phone}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {!isOnline ? (
        <EmptyState title="You're offline" description="Showing only locally saved records. Registered patients will appear here once synced." />
      ) : query.isLoading ? (
        <LoadingSkeleton />
      ) : query.isError ? (
        <ErrorState onRetry={() => query.refetch()} />
      ) : query.data?.data.length === 0 ? (
        <EmptyState title="No patients found" />
      ) : (
        <div className="space-y-2">
          {query.data!.data.map((p) => (
            <PatientCard key={p._id} patient={p} basePath="/asha/patients" />
          ))}
        </div>
      )}
    </div>
  );
}
