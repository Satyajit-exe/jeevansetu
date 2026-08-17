import { Notification } from "@/models/System";
import { NotificationCategory } from "@shared/constants";
import { getIO } from "@/sockets/io";

interface NotifyInput {
  userId: string;
  category: NotificationCategory;
  title: string;
  body: string;
  relatedId?: string;
  priority?: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
}

/**
 * Demo NotificationProvider: persists to MongoDB (so it survives offline/reconnect)
 * and pushes live via Socket.IO to the user's personal room if connected.
 * A real SMS/push provider can be swapped in behind this same function signature.
 */
export async function notifyUser(input: NotifyInput) {
  const notification = await Notification.create({
    userId: input.userId,
    category: input.category,
    title: input.title,
    body: input.body,
    relatedId: input.relatedId,
    priority: input.priority ?? "MEDIUM",
  });

  try {
    getIO().to(`user:${input.userId}`).emit("notification:new", notification);
  } catch {
    // Socket layer may not be initialized in test contexts — notification is still persisted.
  }

  return notification;
}
