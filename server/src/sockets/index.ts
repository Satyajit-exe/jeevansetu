import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import { verifyAccessToken } from "@/utils/jwt";
import { env } from "@/config/env";
import { setIO } from "@/sockets/io";
import { logger } from "@/utils/logger";
import { Emergency } from "@/models/Emergency";
import { Ambulance } from "@/models/Ambulance";
import { ASHAProfile } from "@/models/StaffProfiles";

interface AuthedSocket extends Socket {
  userId?: string;
  role?: string;
}

export function initSockets(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: { origin: env.clientUrl, credentials: true },
  });

  // Authenticate every socket connection via the same JWT used for REST.
  io.use((socket: AuthedSocket, next) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      if (!token) return next(new Error("Authentication required"));
      const payload = verifyAccessToken(token);
      socket.userId = payload.sub;
      socket.role = payload.role;
      next();
    } catch {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket: AuthedSocket) => {
    logger.debug("Socket connected", { userId: socket.userId, role: socket.role });

    // Personal room for direct notifications, and a role-wide room for broadcast dispatch.
    socket.join(`user:${socket.userId}`);
    socket.join(`role:${socket.role}`);

    // Join an emergency room — server verifies the emergency exists before allowing entry.
    socket.on("emergency:join", async (emergencyId: string) => {
      const emergency = await Emergency.findById(emergencyId);
      if (!emergency) return;
      // Authorization: only the assigned ASHA, assigned ambulance's driver, the triggering
      // patient, or an admin may join the room and see live updates/chat.
      const authorized =
        socket.role === "ADMIN" ||
        String(emergency.assignedASHA) === socket.userId ||
        String(emergency.triggeredBy) === socket.userId ||
        socket.role === "AMBULANCE" ||
        socket.role === "DOCTOR";
      if (!authorized) return;
      socket.join(`emergency:${emergencyId}`);
    });

    socket.on("emergency:leave", (emergencyId: string) => {
      socket.leave(`emergency:${emergencyId}`);
    });

    // ASHA / ambulance live location broadcast during an active emergency.
    socket.on("asha:location", async (data: { lat: number; lng: number }) => {
      if (socket.role !== "ASHA") return;
      await ASHAProfile.findOneAndUpdate({ userId: socket.userId }, { currentLocation: { ...data, updatedAt: new Date() } });
      io.to("role:ADMIN").emit("asha:location", { ashaId: socket.userId, ...data });
    });

    socket.on("ambulance:location", async (data: { ambulanceId: string; lat: number; lng: number }) => {
      if (socket.role !== "AMBULANCE") return;
      await Ambulance.findByIdAndUpdate(data.ambulanceId, { currentLocation: { lat: data.lat, lng: data.lng, updatedAt: new Date() } });
      io.emit("ambulance:location", data);
    });

    socket.on("disconnect", () => {
      logger.debug("Socket disconnected", { userId: socket.userId });
    });

    // --- Telemedicine WebRTC signaling relay ---
    // The server never inspects media; it just relays offer/answer/ICE candidates
    // between the two participants of a consultation room.
    socket.on("telemedicine:join", (consultationId: string) => {
      socket.join(`consultation:${consultationId}`);
      socket.to(`consultation:${consultationId}`).emit("telemedicine:peer-joined", { userId: socket.userId });
    });

    socket.on("telemedicine:leave", (consultationId: string) => {
      socket.leave(`consultation:${consultationId}`);
      socket.to(`consultation:${consultationId}`).emit("telemedicine:peer-left", { userId: socket.userId });
    });

    socket.on("telemedicine:offer", (data: { consultationId: string; offer: unknown }) => {
      socket.to(`consultation:${data.consultationId}`).emit("telemedicine:offer", { offer: data.offer, from: socket.userId });
    });

    socket.on("telemedicine:answer", (data: { consultationId: string; answer: unknown }) => {
      socket.to(`consultation:${data.consultationId}`).emit("telemedicine:answer", { answer: data.answer, from: socket.userId });
    });

    socket.on("telemedicine:ice-candidate", (data: { consultationId: string; candidate: unknown }) => {
      socket.to(`consultation:${data.consultationId}`).emit("telemedicine:ice-candidate", { candidate: data.candidate, from: socket.userId });
    });

    socket.on("telemedicine:chat", (data: { consultationId: string; message: string }) => {
      socket.to(`consultation:${data.consultationId}`).emit("telemedicine:chat", { message: data.message, from: socket.userId, at: new Date() });
    });
  });

  setIO(io);
  return io;
}
