import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { Card, Badge, Alert } from "@/components/primitives";
import { Button } from "@/components/Button";
import { LoadingSkeleton, ErrorState, EmptyState } from "@/components/States";
import { Calendar, Clock, User, Phone, MapPin, Video, Check, X, CheckCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function DoctorAppointmentsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["doctor-appointments"],
    queryFn: () => api.get("/appointments").then((r) => r.data.data),
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await api.patch(`/appointments/${id}`, { status });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doctor-appointments"] });
    },
  });

  if (isLoading) return <LoadingSkeleton label="Loading booked appointments..." />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  const appointments = data || [];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "REQUESTED":
        return "amber";
      case "CONFIRMED":
        return "blue";
      case "COMPLETED":
        return "green";
      case "CANCELLED":
        return "gray";
      case "MISSED":
        return "red";
      default:
        return "gray";
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Appointments Schedule</h1>
        <p className="text-sm text-gray-500">Manage patient booking requests and confirm daily consultation times.</p>
      </div>

      {appointments.length === 0 ? (
        <EmptyState 
          title="No appointments booked" 
          description="Patients will be listed here once they schedule clinical checkups or online consultations with you."
        />
      ) : (
        <div className="space-y-4">
          {appointments.map((appt: any) => {
            const patient = appt.patientId || {};
            const isTelemedicine = appt.mode === "TELEMEDICINE";
            
            return (
              <Card key={appt._id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:shadow-md transition-shadow">
                <div className="space-y-3 flex-1">
                  {/* Header info */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex items-center gap-1 text-xs text-gray-500">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(appt.appointmentDate).toLocaleDateString(undefined, { 
                        weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' 
                      })}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-gray-500 border-l border-gray-200 pl-2">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(appt.appointmentDate).toLocaleTimeString(undefined, { 
                        hour: '2-digit', minute: '2-digit' 
                      })}
                    </span>
                    <Badge color={getStatusColor(appt.status)}>
                      {appt.status}
                    </Badge>
                    {isTelemedicine ? (
                      <Badge color="purple">
                        Video
                      </Badge>
                    ) : (
                      <Badge color="gray">In-Person</Badge>
                    )}
                  </div>

                  {/* Patient Info */}
                  <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                    <div className="flex gap-2">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-50 border border-gray-150">
                        <User className="h-4.5 w-4.5 text-gray-500" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">{patient.fullName || "Unregistered Patient"}</p>
                        <p className="text-xs text-gray-500">
                          {patient.age ? `${patient.age}y` : ""} {patient.gender ? `· ${patient.gender}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="text-xs space-y-1 text-gray-500">
                      <p className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {patient.village || "N/A Village"}
                      </p>
                      {patient.phone && (
                        <p className="flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {patient.phone}
                        </p>
                      )}
                    </div>

                    <div className="text-xs text-gray-500 sm:col-span-2 md:col-span-1">
                      <span className="font-semibold text-gray-700 block mb-0.5">Reason for Visit:</span>
                      <p className="italic bg-gray-50/50 rounded-lg p-2 border border-gray-100">{appt.reason}</p>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex shrink-0 gap-2 items-center justify-end border-t border-gray-150 pt-4 md:border-t-0 md:pt-0">
                  {appt.status === "REQUESTED" && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        loading={updateStatusMutation.isPending}
                        onClick={() => updateStatusMutation.mutate({ id: appt._id, status: "CANCELLED" })}
                        className="flex items-center gap-1 text-xs border-rose-200 text-rose-700 hover:bg-rose-50"
                      >
                        <X className="h-3.5 w-3.5" /> Decline
                      </Button>
                      <Button
                        size="sm"
                        loading={updateStatusMutation.isPending}
                        onClick={() => updateStatusMutation.mutate({ id: appt._id, status: "CONFIRMED" })}
                        className="flex items-center gap-1 text-xs bg-emerald-600 hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" /> Confirm
                      </Button>
                    </>
                  )}

                  {appt.status === "CONFIRMED" && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        loading={updateStatusMutation.isPending}
                        onClick={() => updateStatusMutation.mutate({ id: appt._id, status: "CANCELLED" })}
                        className="flex items-center gap-1 text-xs border-rose-200 text-rose-700 hover:bg-rose-50"
                      >
                        <X className="h-3.5 w-3.5" /> Cancel
                      </Button>
                      <Button
                        size="sm"
                        loading={updateStatusMutation.isPending}
                        onClick={() => updateStatusMutation.mutate({ id: appt._id, status: "COMPLETED" })}
                        className="flex items-center gap-1 text-xs bg-emerald-600 hover:bg-emerald-700"
                      >
                        <CheckCircle className="h-3.5 w-3.5" /> Mark Completed
                      </Button>
                      {isTelemedicine && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => navigate("/doctor/telemedicine")}
                          className="flex items-center gap-1 text-xs bg-brand-50 border border-brand-200 text-brand-700 hover:bg-brand-100/80"
                        >
                          <Video className="h-3.5 w-3.5" /> Join Room
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
