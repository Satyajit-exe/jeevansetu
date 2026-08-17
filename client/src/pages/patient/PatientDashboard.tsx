import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Stethoscope, Pill, Calendar, FileText } from "lucide-react";
import { SOSButton } from "@/components/SOSButton";
import { Card } from "@/components/primitives";
import { LoadingSkeleton, ErrorState } from "@/components/States";
import { useAuthStore } from "@/store/authStore";
import { patientApi } from "@/api";

const tiles = [
  { to: "/patient/assistant", label: "Health Assistant", emoji: "🤖" },
  { to: "/patient/appointments/new", label: "Book Doctor", emoji: "📅" },
  { to: "/patient/telemedicine", label: "Video Consult", emoji: "📹" },
  { to: "/patient/medicines", label: "My Medicines", emoji: "💊" },
  { to: "/patient/appointments", label: "Appointments", emoji: "📋" },
  { to: "/patient/ehr", label: "Health Record", emoji: "📁" },
];

export default function PatientDashboard() {
  const user = useAuthStore((s) => s.user);

  // In this demo, the logged-in patient user is linked 1:1 to a Patient document by userId.
  // We look it up via the patients list search-by-name as a simple resolution path.
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["my-patient-record", user?.id],
    queryFn: () => patientApi.list({ search: user?.name ?? "" }),
    enabled: Boolean(user),
  });

  if (isLoading) return <LoadingSkeleton />;
  if (isError) return <ErrorState onRetry={() => refetch()} />;

  const myPatient = data?.data?.[0];

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Namaste, {user?.name?.split(" ")[0]} 🙏</h1>
        <p className="text-sm text-gray-500">Here's your health summary today.</p>
      </div>

      {myPatient && <SOSButton patientId={myPatient._id} />}

      <div className="grid grid-cols-2 gap-4">
        {tiles.map((tile) => (
          <Link key={tile.to} to={tile.to}>
            <Card className="flex flex-col items-center justify-center gap-2 py-8 text-center transition-shadow hover:shadow-md">
              <span className="text-4xl">{tile.emoji}</span>
              <span className="font-semibold text-gray-800">{tile.label}</span>
            </Card>
          </Link>
        ))}
      </div>

      {myPatient && (
        <Card>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">Assigned ASHA Worker</p>
          <p className="font-medium text-gray-800">
            {typeof myPatient.assignedASHA === "object" ? myPatient.assignedASHA?.name : "Not yet assigned"}
          </p>
        </Card>
      )}
    </div>
  );
}
