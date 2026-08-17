import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { patientApi } from "@/api";
import { api } from "@/api/client";
import { Card, Select, Input, Alert } from "@/components/primitives";
import { Button } from "@/components/Button";
import { LoadingSkeleton } from "@/components/States";

const CATEGORIES = ["HYPERTENSION", "DIABETES", "MATERNAL_HEALTH", "CHILD_HEALTH", "ELDERLY_CARE", "FEVER_INFECTION", "NUTRITION", "MENTAL_HEALTH", "GENERAL_WELLNESS"];

export default function ScreeningPage() {
  const patients = useQuery({ queryKey: ["screening-patients"], queryFn: () => patientApi.list() });
  const [patientId, setPatientId] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [bp, setBp] = useState("");
  const [glucose, setGlucose] = useState("");
  const [notes, setNotes] = useState("");
  const [risk, setRisk] = useState<"LOW" | "MEDIUM" | "HIGH">("LOW");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!patientId) return;
    setSaving(true);
    try {
      await api.post("/screenings", {
        patientId,
        category,
        responses: { bp, glucose, notes },
        riskFlag: risk,
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  if (patients.isLoading) return <LoadingSkeleton />;

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-xl font-bold text-gray-900">Screening</h1>
      <p className="text-sm text-gray-500">
        Screening flags potential risk — it is <strong>not</strong> a diagnosis. High-risk results are marked for doctor review.
      </p>
      {saved && <Alert variant="success">Screening saved.</Alert>}
      <Card className="space-y-3">
        <Select label="Patient" value={patientId} onChange={(e) => setPatientId(e.target.value)}>
          <option value="">Select a patient</option>
          {patients.data?.data.map((p) => (
            <option key={p._id} value={p._id}>
              {p.fullName} ({p.village})
            </option>
          ))}
        </Select>
        <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c.replace(/_/g, " ")}
            </option>
          ))}
        </Select>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Blood Pressure" placeholder="e.g. 120/80" value={bp} onChange={(e) => setBp(e.target.value)} />
          <Input label="Blood Glucose" placeholder="e.g. 110 mg/dL" value={glucose} onChange={(e) => setGlucose(e.target.value)} />
        </div>
        <Select label="Risk flag" value={risk} onChange={(e) => setRisk(e.target.value as any)}>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High — needs doctor review</option>
        </Select>
        <Input label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <Button className="w-full" loading={saving} disabled={!patientId} onClick={submit}>
          Save Screening
        </Button>
      </Card>
    </div>
  );
}
