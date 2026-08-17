import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Phone, MapPin, Repeat } from "lucide-react";
import { patientApi, ehrApi, referralApi } from "@/api";
import { LoadingSkeleton, ErrorState } from "@/components/States";
import { Card, Badge } from "@/components/primitives";
import { EHRTimeline } from "@/components/Patient";
import { VoiceDataEntry } from "@/components/VoiceDataEntry";
import { Button } from "@/components/Button";
import { SOSButton } from "@/components/SOSButton";
import { Alert } from "@/components/primitives";

export default function ASHAPatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [referring, setReferring] = useState(false);
  const [referralSent, setReferralSent] = useState(false);

  const patientQuery = useQuery({ queryKey: ["patient", id], queryFn: () => patientApi.get(id as string), enabled: Boolean(id) });
  const ehrQuery = useQuery({ queryKey: ["ehr", id], queryFn: () => ehrApi.get(id as string), enabled: Boolean(id) });

  async function saveVoiceNote(notes: string) {
    if (!id) return;
    await ehrApi.addEvent(id, { eventType: "FOLLOW_UP", notes, aiGenerated: true });
    qc.invalidateQueries({ queryKey: ["ehr", id] });
  }

  async function createReferral() {
    if (!id) return;
    setReferring(true);
    try {
      await referralApi.create({ patientId: id, reason: "Referred by ASHA for further evaluation" });
      setReferralSent(true);
    } finally {
      setReferring(false);
    }
  }

  if (patientQuery.isLoading || ehrQuery.isLoading) return <LoadingSkeleton />;
  if (patientQuery.isError || !patientQuery.data) return <ErrorState onRetry={() => patientQuery.refetch()} />;

  const patient = patientQuery.data;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Card>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900">{patient.fullName}</h1>
            <p className="text-sm text-gray-500">{patient.patientId} · {patient.age}y · {patient.gender}</p>
          </div>
          <Badge color={patient.riskLevel === "HIGH" ? "red" : patient.riskLevel === "MEDIUM" ? "amber" : "green"}>{patient.riskLevel} risk</Badge>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
          <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> {patient.village}, {patient.district}</span>
          <a href={`tel:${patient.phone}`} className="inline-flex items-center gap-1 text-brand-600"><Phone className="h-4 w-4" /> {patient.phone}</a>
        </div>
        {patient.chronicConditions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {patient.chronicConditions.map((c) => (
              <Badge key={c} color="blue">{c}</Badge>
            ))}
          </div>
        )}
      </Card>

      <SOSButton patientId={patient._id} />

      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={createReferral} loading={referring}>
          <Repeat className="h-4 w-4" /> Refer to PHC
        </Button>
      </div>
      {referralSent && <Alert variant="success">Referral created and sent to the health centre.</Alert>}

      <VoiceDataEntry onConfirm={saveVoiceNote} />

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-400">Health Record Timeline</h2>
        <EHRTimeline events={ehrQuery.data?.events ?? []} />
      </div>
    </div>
  );
}
