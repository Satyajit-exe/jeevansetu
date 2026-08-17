import { useQuery } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Users, Siren, Repeat, Ambulance as AmbulanceIcon } from "lucide-react";
import { Card, Badge } from "@/components/primitives";
import { LoadingSkeleton, ErrorState } from "@/components/States";
import { patientApi, emergencyApi, ambulanceApi, referralApi } from "@/api";

const COLORS = ["#22a56d", "#f59e0b", "#e0342c"];

export default function AdminDashboard() {
  const patients = useQuery({ queryKey: ["admin-patients"], queryFn: () => patientApi.list({ limit: "100" }) });
  const emergencies = useQuery({ queryKey: ["admin-emergencies"], queryFn: () => emergencyApi.list() });
  const ambulances = useQuery({ queryKey: ["admin-ambulances"], queryFn: () => ambulanceApi.list() });
  const referrals = useQuery({ queryKey: ["admin-referrals"], queryFn: () => referralApi.list() });

  if (patients.isLoading || emergencies.isLoading || ambulances.isLoading || referrals.isLoading) return <LoadingSkeleton />;
  if (patients.isError) return <ErrorState onRetry={() => patients.refetch()} />;

  const villageCounts: Record<string, number> = {};
  patients.data?.data.forEach((p) => {
    villageCounts[p.village] = (villageCounts[p.village] ?? 0) + 1;
  });
  const villageData = Object.entries(villageCounts).map(([village, count]) => ({ village, count }));

  const riskCounts = { LOW: 0, MEDIUM: 0, HIGH: 0 };
  patients.data?.data.forEach((p) => (riskCounts[p.riskLevel] += 1));
  const riskData = [
    { name: "Low", value: riskCounts.LOW },
    { name: "Medium", value: riskCounts.MEDIUM },
    { name: "High", value: riskCounts.HIGH },
  ];

  const activeEmergencies = emergencies.data?.filter((e) => !["RESOLVED", "CANCELLED"].includes(e.status)).length ?? 0;

  const stats = [
    { label: "Total Patients", value: Number(patients.data?.meta?.total ?? patients.data?.data.length ?? 0), icon: Users },
    { label: "Active Emergencies", value: activeEmergencies, icon: Siren, danger: activeEmergencies > 0 },
    { label: "Ambulances Available", value: ambulances.data?.filter((a) => a.status === "AVAILABLE").length ?? 0, icon: AmbulanceIcon },
    { label: "Open Referrals", value: referrals.data?.filter((r) => r.status !== "CLOSED").length ?? 0, icon: Repeat },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Rural Health Command Center</h1>
        <Badge color="amber">Demo data — for evaluation purposes</Badge>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className={`text-center ${s.danger ? "border-emergency-300 bg-emergency-50" : ""}`}>
            <s.icon className={`mx-auto mb-2 h-6 w-6 ${s.danger ? "text-emergency-600" : "text-brand-600"}`} />
            <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-500">{s.label}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="mb-3 text-sm font-semibold text-gray-700">Village-wise Patients</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={villageData}>
              <XAxis dataKey="village" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#158458" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <p className="mb-3 text-sm font-semibold text-gray-700">Patient Risk Distribution</p>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={riskData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                {riskData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}
