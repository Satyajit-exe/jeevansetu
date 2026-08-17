import { useQuery } from "@tanstack/react-query";
import { Calendar } from "lucide-react";
import { api } from "@/api/client";
import { Card, Badge } from "@/components/primitives";
import { LoadingSkeleton, ErrorState, EmptyState } from "@/components/States";
import { StatusBadge } from "@/components/StatusIndicators";

export function PatientAppointmentsPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["appointments"],
    queryFn: () => api.get("/appointments").then((r) => r.data.data),
  });

  if (isLoading) return <LoadingSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (!data || data.length === 0) return <EmptyState title="No appointments yet" description="Ask your ASHA worker to schedule a doctor consultation." />;

  return (
    <div className="mx-auto max-w-xl space-y-3">
      <h1 className="text-xl font-bold text-gray-900">Appointments</h1>
      {data.map((appt: any) => (
        <Card key={appt._id} className="flex items-center justify-between">
          <div>
            <p className="font-medium text-gray-800">{appt.reason}</p>
            <p className="flex items-center gap-1 text-xs text-gray-500">
              <Calendar className="h-3.5 w-3.5" /> {new Date(appt.appointmentDate).toLocaleString()}
            </p>
          </div>
          <StatusBadge status={appt.status} />
        </Card>
      ))}
    </div>
  );
}

export function PatientMedicinesPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["prescriptions"],
    queryFn: () => api.get("/prescriptions").then((r) => r.data.data),
  });

  if (isLoading) return <LoadingSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (!data || data.length === 0) return <EmptyState title="No prescriptions yet" />;

  return (
    <div className="mx-auto max-w-xl space-y-3">
      <h1 className="text-xl font-bold text-gray-900">Medicine</h1>
      {data.map((rx: any) => (
        <Card key={rx._id}>
          <p className="mb-2 text-xs text-gray-400">{new Date(rx.createdAt).toLocaleDateString()}</p>
          <div className="space-y-2">
            {rx.medicines.map((m: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                <div>
                  <p className="font-medium text-gray-800">{m.name}</p>
                  <p className="text-xs text-gray-500">{m.dosage} · {m.frequency}</p>
                </div>
                <Badge color="blue">{m.durationDays}d</Badge>
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
