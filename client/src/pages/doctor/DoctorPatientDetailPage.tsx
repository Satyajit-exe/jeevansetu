import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { patientApi, ehrApi } from "@/api";
import { api } from "@/api/client";
import { LoadingSkeleton, ErrorState } from "@/components/States";
import { Card, Badge, Input } from "@/components/primitives";
import { EHRTimeline } from "@/components/Patient";
import { Button } from "@/components/Button";
import { Plus, Trash2 } from "lucide-react";

interface MedLine {
  name: string;
  dosage: string;
  frequency: string;
  durationDays: number;
}

export default function DoctorPatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const patientQuery = useQuery({ queryKey: ["patient", id], queryFn: () => patientApi.get(id as string), enabled: Boolean(id) });
  const ehrQuery = useQuery({ queryKey: ["ehr", id], queryFn: () => ehrApi.get(id as string), enabled: Boolean(id) });

  const [meds, setMeds] = useState<MedLine[]>([{ name: "", dosage: "", frequency: "", durationDays: 5 }]);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  function updateMed(idx: number, field: keyof MedLine, value: string) {
    setMeds((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: field === "durationDays" ? Number(value) : value } : m)));
  }

  async function savePrescription() {
    if (!id) return;
    setSaving(true);
    try {
      await api.post("/prescriptions", { patientId: id, medicines: meds.filter((m) => m.name) });
      await ehrApi.addEvent(id, { eventType: "CONSULTATION", notes: note || "Consultation completed. Prescription issued." });
      qc.invalidateQueries({ queryKey: ["ehr", id] });
      setMeds([{ name: "", dosage: "", frequency: "", durationDays: 5 }]);
      setNote("");
    } finally {
      setSaving(false);
    }
  }

  if (patientQuery.isLoading || ehrQuery.isLoading) return <LoadingSkeleton />;
  if (patientQuery.isError || !patientQuery.data) return <ErrorState onRetry={() => patientQuery.refetch()} />;

  const patient = patientQuery.data;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Card>
        <h1 className="text-lg font-bold text-gray-900">{patient.fullName}</h1>
        <p className="text-sm text-gray-500">{patient.patientId} · {patient.age}y · {patient.gender} · {patient.village}</p>
        {patient.allergies.length > 0 && (
          <p className="mt-2 text-sm text-emergency-700">Allergies: {patient.allergies.join(", ")}</p>
        )}
        {patient.currentMedications.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {patient.currentMedications.map((m) => (
              <Badge key={m} color="blue">{m}</Badge>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">Write Prescription</p>
        <div className="space-y-2">
          {meds.map((med, idx) => (
            <div key={idx} className="grid grid-cols-4 gap-2">
              <Input placeholder="Medicine" value={med.name} onChange={(e) => updateMed(idx, "name", e.target.value)} />
              <Input placeholder="Dosage" value={med.dosage} onChange={(e) => updateMed(idx, "dosage", e.target.value)} />
              <Input placeholder="Frequency" value={med.frequency} onChange={(e) => updateMed(idx, "frequency", e.target.value)} />
              <div className="flex gap-1">
                <Input type="number" placeholder="Days" value={med.durationDays} onChange={(e) => updateMed(idx, "durationDays", e.target.value)} />
                <button onClick={() => setMeds((prev) => prev.filter((_, i) => i !== idx))} className="tap-target text-gray-400 hover:text-emergency-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
        <Button variant="ghost" size="sm" className="mt-2" onClick={() => setMeds((prev) => [...prev, { name: "", dosage: "", frequency: "", durationDays: 5 }])}>
          <Plus className="h-4 w-4" /> Add medicine
        </Button>
        <textarea className="mt-3 w-full rounded-lg border border-gray-300 p-3 text-sm" rows={2} placeholder="Consultation notes..." value={note} onChange={(e) => setNote(e.target.value)} />
        <Button className="mt-3" loading={saving} onClick={savePrescription}>
          Save Prescription &amp; Notes
        </Button>
      </Card>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-400">Health Record</h2>
        <EHRTimeline events={ehrQuery.data?.events ?? []} />
      </div>
    </div>
  );
}
