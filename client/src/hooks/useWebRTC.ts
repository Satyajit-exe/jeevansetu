import { useEffect, useRef, useState, useCallback } from "react";
import { getSocket } from "@/socket";

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [{ urls: ["stun:stun.l.google.com:19302"] }],
};

/**
 * Real WebRTC peer connection wired to Socket.IO signaling (see server/src/sockets/index.ts).
 * Falls back gracefully: if camera/mic permissions are denied or no peer joins (e.g. no real
 * doctor connection available), the consultation UI switches to Demo Consultation / chat-only mode.
 */
export function useWebRTC(consultationId: string | null) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [connectionState, setConnectionState] = useState<"idle" | "waiting" | "connecting" | "connected" | "failed" | "demo">("idle");
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const isCallerRef = useRef(false);

  const cleanup = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    localStream?.getTracks().forEach((t) => t.stop());
    setLocalStream(null);
    setRemoteStream(null);
    setConnectionState("idle");
  }, [localStream]);

  useEffect(() => {
    if (!consultationId) return;
    const socket = getSocket();
    if (!socket) {
      setConnectionState("demo");
      return;
    }

    let cancelled = false;

    async function start() {
      setConnectionState("waiting");
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch {
        // No camera/mic access — demo/chat-only fallback, never blocks the consultation.
        setConnectionState("demo");
        return;
      }
      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      setLocalStream(stream);

      const pc = new RTCPeerConnection(ICE_SERVERS);
      pcRef.current = pc;
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      pc.ontrack = (event) => setRemoteStream(event.streams[0]);
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") setConnectionState("connected");
        if (pc.connectionState === "failed") setConnectionState("failed");
      };
      pc.onicecandidate = (event) => {
        if (event.candidate) socket!.emit("telemedicine:ice-candidate", { consultationId, candidate: event.candidate });
      };

      socket!.emit("telemedicine:join", consultationId);

      socket!.on("telemedicine:peer-joined", async () => {
        isCallerRef.current = true;
        setConnectionState("connecting");
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket!.emit("telemedicine:offer", { consultationId, offer });
      });

      socket!.on("telemedicine:offer", async (data: { offer: RTCSessionDescriptionInit }) => {
        setConnectionState("connecting");
        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket!.emit("telemedicine:answer", { consultationId, answer });
      });

      socket!.on("telemedicine:answer", async (data: { answer: RTCSessionDescriptionInit }) => {
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
      });

      socket!.on("telemedicine:ice-candidate", async (data: { candidate: RTCIceCandidateInit }) => {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
        } catch {
          /* candidate arrived before remote description in rare race — safe to ignore */
        }
      });
    }

    start();

    return () => {
      cancelled = true;
      socket?.emit("telemedicine:leave", consultationId);
      socket?.off("telemedicine:peer-joined");
      socket?.off("telemedicine:offer");
      socket?.off("telemedicine:answer");
      socket?.off("telemedicine:ice-candidate");
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consultationId]);

  return { localStream, remoteStream, connectionState, cleanup };
}
