import { Link } from "react-router-dom";
import { MapPin, Phone, Clock } from "lucide-react";
import { Card, Badge } from "@/components/primitives";
import { Patient, HealthRecordEvent } from "@/types/entities";

const riskColor: Record<string, "gray" | "green" | "amber" | "red"> = { LOW: "green", MEDIUM: "amber", HIGH: "red" };

export function PatientCard({ patient, basePath }: { patient: Patient; basePath: string }) {
  return (
    <Link to={`${basePath}/${patient._id}`}>
      <Card className="transition-shadow hover:shadow-md">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-semibold text-gray-900">{patient.fullName}</p>
            <p className="text-xs text-gray-500">
              {patient.patientId} · {patient.age}y · {patient.gender}
            </p>
          </div>
          <Badge color={riskColor[patient.riskLevel]}>{patient.riskLevel} risk</Badge>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" /> {patient.village}
          </span>
          <span className="inline-flex items-center gap-1">
            <Phone className="h-3.5 w-3.5" /> {patient.phone}
          </span>
        </div>
      </Card>
    </Link>
  );
}

const eventLabels: Record<string, string> = {
  REGISTRATION: "Registered",
  SCREENING: "Screening",
  CONSULTATION: "Consultation",
  PRESCRIPTION: "Prescription",
  LAB: "Lab Result",
  REFERRAL: "Referral",
  EMERGENCY: "Emergency",
  FOLLOW_UP: "Follow-up",
  DISCHARGE: "Discharge",
};

export function EHRTimeline({ events }: { events: HealthRecordEvent[] }) {
  if (events.length === 0) return <p className="py-6 text-center text-sm text-gray-500">No health record events yet.</p>;

  const sorted = [...events].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <ol className="relative border-l border-gray-200 pl-5">
      {sorted.map((event) => (
        <li key={event.eventId} className="mb-6 last:mb-0">
          <span className="absolute -left-[7px] mt-1.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-brand-500" />
          <div className="flex items-center gap-2">
            <p className="font-semibold text-gray-900">{eventLabels[event.eventType] ?? event.eventType}</p>
            {event.status === "DRAFT" && <Badge color="amber">Draft</Badge>}
            {event.aiGenerated && <Badge color="blue">AI-assisted</Badge>}
          </div>
          <p className="mb-1 inline-flex items-center gap-1 text-xs text-gray-500">
            <Clock className="h-3 w-3" /> {new Date(event.date).toLocaleString()}
          </p>
          <p className="text-sm text-gray-700">{event.notes}</p>
          {event.vitals && Object.keys(event.vitals).length > 0 && (
            <div className="mt-1 flex flex-wrap gap-2">
              {Object.entries(event.vitals).map(([k, v]) => (
                <span key={k} className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                  {k}: {v}
                </span>
              ))}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
