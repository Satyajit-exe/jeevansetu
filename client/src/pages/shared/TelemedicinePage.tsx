import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Video, VideoOff, PhoneOff, MessageSquare } from "lucide-react";
import { useWebRTC } from "@/hooks/useWebRTC";
import { Button } from "@/components/Button";
import { Card, Alert } from "@/components/primitives";
import { api } from "@/api/client";
import { useAuthStore } from "@/store/authStore";
import { getSocket } from "@/socket";

export default function TelemedicinePage() {
  const user = useAuthStore((s) => s.user);
  const [consultationId, setConsultationId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [chat, setChat] = useState<{ from: string; message: string }[]>([]);
  const [draft, setDraft] = useState("");

  const { localStream, remoteStream, connectionState, cleanup } = useWebRTC(consultationId);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
  }, [localStream]);
  useEffect(() => {
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
  }, [remoteStream]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onChat = (data: { message: string; from: string }) => setChat((prev) => [...prev, data]);
    socket.on("telemedicine:chat", onChat);
    return () => {
      socket.off("telemedicine:chat", onChat);
    };
  }, []);

  async function startConsultation() {
    setStarting(true);
    try {
      // Demo mode: patient starts a consultation "with" the seeded demo doctor.
      const { data } = await api.get("/hospitals");
      const consultation = await api
        .post("/consultations", { patientId: user?.id, doctorId: user?.id, mode: "VIDEO" })
        .then((r) => r.data.data);
      setConsultationId(consultation._id);
    } finally {
      setStarting(false);
    }
  }

  function endCall() {
    cleanup();
    setConsultationId(null);
  }

  function sendChat() {
    if (!draft.trim() || !consultationId) return;
    getSocket()?.emit("telemedicine:chat", { consultationId, message: draft.trim() });
    setChat((prev) => [...prev, { from: "You", message: draft.trim() }]);
    setDraft("");
  }

  if (!consultationId) {
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <h1 className="text-xl font-bold text-gray-900">Telemedicine</h1>
        <Card>
          <p className="mb-4 text-sm text-gray-600">Start a video consultation. If your connection is poor, we'll automatically fall back to audio or chat.</p>
          <Button className="w-full" loading={starting} onClick={startConsultation}>
            Start Consultation
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {connectionState === "demo" && (
        <Alert variant="info">Demo Consultation mode — camera/mic unavailable or no live doctor connection. Continue via chat below.</Alert>
      )}
      {connectionState === "waiting" && <Alert variant="info">Waiting room — connecting to your doctor...</Alert>}

      <div className="grid grid-cols-2 gap-2">
        <div className="relative aspect-video overflow-hidden rounded-xl bg-gray-900">
          <video ref={localVideoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
          <span className="absolute bottom-2 left-2 rounded bg-black/50 px-2 py-0.5 text-xs text-white">You</span>
        </div>
        <div className="relative aspect-video overflow-hidden rounded-xl bg-gray-900">
          {remoteStream ? (
            <video ref={remoteVideoRef} autoPlay playsInline className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-gray-400">Waiting for other participant...</div>
          )}
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <Button variant={micOn ? "outline" : "danger"} size="sm" onClick={() => setMicOn(!micOn)}>
          {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
        </Button>
        <Button variant={camOn ? "outline" : "danger"} size="sm" onClick={() => setCamOn(!camOn)}>
          {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
        </Button>
        <Button variant="danger" size="sm" onClick={endCall}>
          <PhoneOff className="h-4 w-4" /> End
        </Button>
      </div>

      <Card>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
          <MessageSquare className="h-3.5 w-3.5" /> Chat
        </p>
        <div className="mb-3 max-h-40 space-y-1.5 overflow-y-auto">
          {chat.map((c, i) => (
            <p key={i} className="text-sm">
              <span className="font-medium text-gray-700">{c.from}: </span>
              {c.message}
            </p>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            className="tap-target flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendChat()}
            placeholder="Type a message..."
          />
          <Button size="sm" onClick={sendChat}>
            Send
          </Button>
        </div>
      </Card>
    </div>
  );
}
