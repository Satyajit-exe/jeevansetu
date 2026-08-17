import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../server/src/config/db';

async function run() {
  try {
    console.log("Connecting using project db module...");
    await connectDB();
    console.log("Successfully connected!");

    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    
    for (const col of collections) {
      console.log(`Clearing collection: ${col.name}`);
      await db.collection(col.name).deleteMany({});
    }
    
    console.log("All collections have been successfully cleared!");
  } catch (err) {
    console.error("Error clearing database:", err);
  } finally {
    await disconnectDB();
  }
}

run();
