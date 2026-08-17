import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { patientApi } from "@/api";
import { Input } from "@/components/primitives";
import { PatientCard } from "@/components/Patient";
import { LoadingSkeleton, ErrorState, EmptyState } from "@/components/States";

export default function DoctorPatientsPage() {
  const [search, setSearch] = useState("");
  const query = useQuery({ queryKey: ["doctor-patients", search], queryFn: () => patientApi.list({ search }) });

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-bold text-gray-900">Patients</h1>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input placeholder="Search patients" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {query.isLoading ? (
        <LoadingSkeleton />
      ) : query.isError ? (
        <ErrorState onRetry={() => query.refetch()} />
      ) : query.data?.data.length === 0 ? (
        <EmptyState title="No patients found" />
      ) : (
        <div className="space-y-2">
          {query.data!.data.map((p) => (
            <PatientCard key={p._id} patient={p} basePath="/doctor/patients" />
          ))}
        </div>
      )}
    </div>
  );
}
