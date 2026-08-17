import mongoose from "mongoose";
import { connectDB, disconnectDB } from "@/config/db";
import { logger } from "@/utils/logger";

async function run() {
  try {
    logger.info("Connecting to database to perform cleanup...");
    await connectDB();
    logger.info("Successfully connected!");

    const db = mongoose.connection.db;
    if (!db) {
      throw new Error("Database reference not found");
    }

    const collections = await db.listCollections().toArray();
    for (const col of collections) {
      logger.info(`Clearing collection: ${col.name}`);
      await db.collection(col.name).deleteMany({});
    }

    logger.info("All database collections have been successfully cleared!");
  } catch (err: any) {
    logger.error("Error clearing database", { error: err.message });
  } finally {
    await disconnectDB();
  }
}

run();
