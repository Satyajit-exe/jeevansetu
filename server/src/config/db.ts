import mongoose from "mongoose";
import { env } from "@/config/env";
import { logger } from "@/utils/logger";

export async function connectDB(): Promise<void> {
  mongoose.set("strictQuery", true);
  try {
    await mongoose.connect(env.mongodbUri);
    logger.info(`MongoDB connected: ${mongoose.connection.name}`);
  } catch (err) {
    logger.error("MongoDB connection failed", { error: (err as Error).message });
    process.exit(1);
  }

  mongoose.connection.on("disconnected", () => logger.warn("MongoDB disconnected"));
  mongoose.connection.on("error", (err) => logger.error("MongoDB error", { error: err.message }));
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}
