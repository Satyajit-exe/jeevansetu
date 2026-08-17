import { useState, useRef } from "react";
import { Mic, Square, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/Button";
import { Card, Alert, Badge } from "@/components/primitives";
import { aiApi } from "@/api";

interface StructuredDraft {
  conditions: string[];
  symptoms: string[];
  durationText?: string;
  riskFlag: "LOW" | "MEDIUM" | "HIGH";
  summaryNote: string;
  disclaimer: string;
}

// The Web Speech API isn't available in every browser. When unavailable, we fall back
// to a manual "Demo Voice Mode" text box that goes through the same extraction pipeline,
// so the confirmation workflow — and the guarantee that AI output is never auto-saved — is identical.
const SpeechRecognitionImpl = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

export function VoiceDataEntry({ onConfirm }: { onConfirm: (notes: string, draft: StructuredDraft) => void }) {
  const [recording, setRecording] = useState(false);
  const [rawText, setRawText] = useState("");
  const [draft, setDraft] = useState<StructuredDraft | null>(null);
  const [extracting, setExtracting] = useState(false);
  const recognitionRef = useRef<any>(null);

  function startRecording() {
    if (!SpeechRecognitionImpl) return; // demo mode: user types instead
    const recognition = new SpeechRecognitionImpl();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (event: any) => {
      const text = Array.from(event.results).map((r: any) => r[0].transcript).join(" ");
      setRawText(text);
    };
    recognition.start();
    recognitionRef.current = recognition;
    setRecording(true);
  }

  function stopRecording() {
    recognitionRef.current?.stop();
    setRecording(false);
  }

  async function extract() {
    if (!rawText.trim()) return;
    setExtracting(true);
    try {
      const result = await aiApi.extract(rawText);
      setDraft(result);
    } finally {
      setExtracting(false);
    }
  }

  function confirmAndSave() {
    if (!draft) return;
    onConfirm(draft.summaryNote + (rawText ? ` (Original note: "${rawText}")` : ""), draft);
    setRawText("");
    setDraft(null);
  }

  return (
    <Card>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Voice-Assisted Data Entry</p>

      {!SpeechRecognitionImpl && <Alert variant="info">Demo Voice Mode — speech recognition isn't supported in this browser. Type the note instead.</Alert>}

      <textarea
        className="mt-3 w-full rounded-lg border border-gray-300 p-3 text-sm"
        rows={3}
        placeholder='e.g. "Ramesh, 52 years old, diabetes, fever for three days and weakness."'
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
      />

      <div className="mt-2 flex gap-2">
        {SpeechRecognitionImpl && (
          <Button type="button" variant="outline" size="sm" onClick={recording ? stopRecording : startRecording}>
            {recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />} {recording ? "Stop" : "Record"}
          </Button>
        )}
        <Button type="button" size="sm" onClick={extract} loading={extracting} disabled={!rawText.trim()}>
          Extract Structured Draft
        </Button>
      </div>

      {draft && (
        <div className="mt-4 rounded-lg border border-care-200 bg-care-50 p-3">
          <p className="mb-2 text-sm font-semibold text-care-800">Draft (review before saving)</p>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {draft.conditions.map((c) => (
              <Badge key={c} color="blue">{c}</Badge>
            ))}
            {draft.symptoms.map((s) => (
              <Badge key={s} color="amber">{s}</Badge>
            ))}
            {draft.riskFlag === "HIGH" && <Badge color="red">High risk</Badge>}
          </div>
          <p className="mb-2 text-sm text-gray-700">{draft.summaryNote}</p>
          <p className="mb-3 text-xs italic text-gray-500">{draft.disclaimer}</p>
          <Button type="button" size="sm" onClick={confirmAndSave}>
            <CheckCircle2 className="h-4 w-4" /> Confirm &amp; Save
          </Button>
        </div>
      )}
    </Card>
  );
}
