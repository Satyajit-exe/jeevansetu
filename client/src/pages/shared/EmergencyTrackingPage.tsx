import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Phone, Send } from "lucide-react";
import { emergencyApi } from "@/api";
import { LoadingSkeleton, ErrorState } from "@/components/States";
import { Card, Badge } from "@/components/primitives";
import { StatusBadge } from "@/components/StatusIndicators";
import { Button } from "@/components/Button";
import { Input } from "@/components/primitives";
import { getSocket } from "@/socket";
import { Emergency } from "@/types/entities";
import { EMERGENCY_STATUSES } from "@shared/constants";

interface ChatMessage {
  _id: string;
  senderRole: string;
  message: string;
  createdAt: string;
}

export default function EmergencyTrackingPage() {
  const { id } = useParams<{ id: string }>();
  const [emergency, setEmergency] = useState<Emergency | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");

  const query = useQuery({ queryKey: ["emergency", id], queryFn: () => emergencyApi.get(id as string), enabled: Boolean(id) });

  useEffect(() => {
    if (query.data) setEmergency(query.data as Emergency);
  }, [query.data]);

  useEffect(() => {
    if (!id) return;
    emergencyApi.listMessages(id).then(setMessages).catch(() => void 0);

    const socket = getSocket();
    if (!socket) return;
    socket.emit("emergency:join", id);
    const onUpdate = (e: Emergency) => e._id === id && setEmergency(e);
    const onChat = (m: ChatMessage) => setMessages((prev) => [...prev, m]);
    socket.on("emergency:updated", onUpdate);
    socket.on("emergency:chat", onChat);
    return () => {
      socket.emit("emergency:leave", id);
      socket.off("emergency:updated", onUpdate);
      socket.off("emergency:chat", onChat);
    };
  }, [id]);

  async function sendMessage() {
    if (!draft.trim() || !id) return;
    await emergencyApi.sendMessage(id, draft.trim());
    setDraft("");
  }

  if (query.isLoading) return <LoadingSkeleton label="Loading emergency status..." />;
  if (query.isError || !emergency) return <ErrorState onRetry={() => query.refetch()} />;

  const patient = typeof emergency.patientId === "object" ? emergency.patientId : null;
  const currentIndex = EMERGENCY_STATUSES.indexOf(emergency.status as any);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Emergency {emergency.emergencyId}</h1>
          {patient && <p className="text-sm text-gray-500">{patient.fullName} · {patient.village}</p>}
        </div>
        <div className="flex items-center gap-2">
          {emergency.escalated && <Badge color="red">ESCALATED</Badge>}
          <StatusBadge status={emergency.status} />
        </div>
      </div>

      {emergency.status === "TRIGGERED" && !emergency.ashaAcknowledgedAt && (
        <Card className="border-amber-300 bg-amber-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-bold text-amber-800 text-sm">Response Delay?</p>
            <p className="text-xs text-amber-700 mt-0.5">If the assigned responder does not acknowledge shortly, you can escalate this request to the PHC health coordinator.</p>
          </div>
          <Button 
            variant="danger" 
            size="sm" 
            onClick={async () => {
              if (window.confirm("Are you sure you want to escalate this emergency? This will immediately alert the PHC Coordinator.")) {
                try {
                  const updated = await emergencyApi.escalate(emergency._id);
                  setEmergency(updated);
                } catch (e) {
                  console.error("Escalation failed", e);
                }
              }
            }}
            className="flex items-center gap-1 font-bold text-xs shrink-0"
          >
            🚨 ESCALATE
          </Button>
        </Card>
      )}

      {emergency.escalated && (
        <div className="rounded-2xl border-l-4 border-rose-500 bg-rose-50 p-4 text-xs font-bold text-rose-800 shadow-sm border border-rose-100">
          ⚠️ ESCALATED: This emergency has been escalated to the PHC Coordinator due to response delays. Alternate dispatchers are being alerted.
        </div>
      )}

      <Card>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">Live Status</p>
        <ol className="space-y-2">
          {EMERGENCY_STATUSES.map((status, idx) => (
            <li key={status} className="flex items-center gap-2 text-sm">
              <span className={`h-2.5 w-2.5 rounded-full ${idx <= currentIndex ? "bg-brand-500" : "bg-gray-200"}`} />
              <span className={idx <= currentIndex ? "font-medium text-gray-800" : "text-gray-400"}>{status.replace(/_/g, " ")}</span>
            </li>
          ))}
        </ol>
      </Card>

      <Card>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
          <MapPin className="h-3.5 w-3.5" /> Location
        </p>
        <p className="text-sm text-gray-700">{emergency.registeredAddress}</p>
        {emergency.landmark && <p className="text-sm text-gray-500">Landmark: {emergency.landmark}</p>}
        {emergency.location && (
          <p className="mt-1 text-xs text-gray-400">
            GPS: {emergency.location.lat.toFixed(4)}, {emergency.location.lng.toFixed(4)} ({emergency.location.source})
          </p>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">ASHA Worker</p>
          <p className="font-medium text-gray-800">{typeof emergency.assignedASHA === "object" ? emergency.assignedASHA?.name : "Assigning..."}</p>
          {typeof emergency.assignedASHA === "object" && emergency.assignedASHA?.phone && (
            <a href={`tel:${emergency.assignedASHA.phone}`} className="mt-1 inline-flex items-center gap-1 text-sm text-brand-600">
              <Phone className="h-3.5 w-3.5" /> Call
            </a>
          )}
        </Card>
        <Card>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">Ambulance</p>
          <p className="font-medium text-gray-800">
            {typeof emergency.assignedAmbulance === "object" ? emergency.assignedAmbulance?.vehicleNumber : "Dispatching..."}
          </p>
          {typeof emergency.assignedAmbulance === "object" && <Badge color="blue">{emergency.assignedAmbulance.status}</Badge>}
        </Card>
      </div>

      <Card>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Coordination Chat</p>
        <div className="mb-3 max-h-56 space-y-2 overflow-y-auto">
          {messages.length === 0 && <p className="text-sm text-gray-400">No messages yet.</p>}
          {messages.map((m) => (
            <div key={m._id} className="rounded-lg bg-gray-50 px-3 py-2 text-sm">
              <span className="mr-2 font-semibold text-gray-700">{m.senderRole}:</span>
              {m.message}
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type a message..." onKeyDown={(e) => e.key === "Enter" && sendMessage()} />
          <Button onClick={sendMessage} size="sm">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    </div>
  );
}
