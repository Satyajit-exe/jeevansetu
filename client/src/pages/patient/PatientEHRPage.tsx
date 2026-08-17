import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import { patientApi, ehrApi } from "@/api";
import { LoadingSkeleton, ErrorState, EmptyState } from "@/components/States";
import { EHRTimeline } from "@/components/Patient";

export default function PatientEHRPage() {
  const user = useAuthStore((s) => s.user);

  const patientQuery = useQuery({
    queryKey: ["my-patient-record", user?.id],
    queryFn: () => patientApi.list({ search: user?.name ?? "" }),
    enabled: Boolean(user),
  });
  const patientId = patientQuery.data?.data?.[0]?._id;

  const ehrQuery = useQuery({
    queryKey: ["my-ehr", patientId],
    queryFn: () => ehrApi.get(patientId as string),
    enabled: Boolean(patientId),
  });

  if (patientQuery.isLoading || ehrQuery.isLoading) return <LoadingSkeleton />;
  if (patientQuery.isError || ehrQuery.isError) return <ErrorState onRetry={() => { patientQuery.refetch(); ehrQuery.refetch(); }} />;
  if (!patientId) return <EmptyState title="No linked patient record found" />;

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-xl font-bold text-gray-900">My Health Record</h1>
      <EHRTimeline events={ehrQuery.data?.events ?? []} />
    </div>
  );
}
