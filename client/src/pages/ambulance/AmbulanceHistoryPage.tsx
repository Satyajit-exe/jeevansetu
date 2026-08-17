import { useQuery } from "@tanstack/react-query";
import { emergencyApi } from "@/api";
import { LoadingSkeleton, ErrorState, EmptyState } from "@/components/States";
import { Card } from "@/components/primitives";
import { StatusBadge } from "@/components/StatusIndicators";

export default function AmbulanceHistoryPage() {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ["ambulance-history"], queryFn: () => emergencyApi.list({ status: "RESOLVED" }) });

  if (isLoading) return <LoadingSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (!data || data.length === 0) return <EmptyState title="No past cases yet" />;

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <h1 className="text-xl font-bold text-gray-900">History</h1>
      {data.map((e) => (
        <Card key={e._id} className="flex items-center justify-between">
          <div>
            <p className="font-medium text-gray-800">{typeof e.patientId === "object" ? e.patientId.fullName : "Patient"}</p>
            <p className="text-xs text-gray-500">{new Date(e.createdAt).toLocaleString()}</p>
          </div>
          <StatusBadge status={e.status} />
        </Card>
      ))}
    </div>
  );
}
