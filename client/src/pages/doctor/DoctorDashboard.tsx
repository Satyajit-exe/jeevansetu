import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Users, Stethoscope, Siren, Repeat, Settings } from "lucide-react";
import { Card } from "@/components/primitives";
import { LoadingSkeleton, ErrorState } from "@/components/States";
import { patientApi, emergencyApi } from "@/api";
import { api } from "@/api/client";

export default function DoctorDashboard() {
  const patients = useQuery({ queryKey: ["doctor-patients"], queryFn: () => patientApi.list() });
  const consultations = useQuery({ queryKey: ["doctor-consultations"], queryFn: () => api.get("/consultations").then((r) => r.data.data) });
  const emergencies = useQuery({ queryKey: ["doctor-emergencies"], queryFn: () => emergencyApi.list({ active: "true" }) });
  const referrals = useQuery({ queryKey: ["doctor-referrals"], queryFn: () => api.get("/referrals").then((r) => r.data.data) });
  
  const doctorProfile = useQuery({ 
    queryKey: ["doctor-profile-me"], 
    queryFn: () => api.get("/doctors/profile/me").then((r) => r.data.data) 
  });

  if (patients.isLoading || doctorProfile.isLoading) return <LoadingSkeleton />;
  if (patients.isError) return <ErrorState onRetry={() => patients.refetch()} />;

  const stats = [
    { label: "Patients", value: patients.data?.data.length ?? 0, icon: Users, to: "/doctor/patients" },
    { label: "Consultations", value: consultations.data?.length ?? 0, icon: Stethoscope, to: "/doctor/telemedicine" },
    { label: "Emergency Cases", value: emergencies.data?.length ?? 0, icon: Siren, to: "/doctor/emergencies" },
    { label: "Referrals", value: referrals.data?.length ?? 0, icon: Repeat, to: "/doctor/referrals" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Doctor Dashboard</h1>
        <Link 
          to="/doctor/profile" 
          className="tap-target flex items-center gap-1.5 rounded-xl bg-brand-50 border border-brand-200 px-3.5 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100/80 transition-colors shadow-sm"
        >
          <Settings className="h-4 w-4" />
          Settings Profile
        </Link>
      </div>

      {doctorProfile.data && !doctorProfile.data.isConfigured && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border-l-4 border-amber-500 bg-amber-50/70 p-4 shadow-sm border border-amber-100">
          <div>
            <p className="font-bold text-amber-800 text-sm">⚠️ Profile Setup Required</p>
            <p className="text-xs text-amber-700 mt-0.5">Please specify your clinic facility details, consultation fees, and working hours so patients can book appointments with you.</p>
          </div>
          <Link to="/doctor/profile" className="tap-target shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-700 transition-colors">
            Configure Now
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} to={s.to}>
            <Card className="text-center hover:shadow-md transition-all active:scale-[0.98]">
              <s.icon className="mx-auto mb-2 h-6 w-6 text-brand-600" />
              <p className="text-2xl font-bold text-gray-900">{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
