import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error("MONGODB_URI is not defined!");
  process.exit(1);
}

async function run() {
  try {
    console.log("Connecting directly to your Atlas cloud database using mongoose...");
    await mongoose.connect(uri!);
    console.log("Successfully connected!");

    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    
    console.log("\n=================================");
    console.log(" COLLECTIONS PRESENT IN YOUR ATLAS");
    console.log("=================================");
    
    for (let col of collections) {
      const count = await db.collection(col.name).countDocuments();
      console.log(`- Collection: ${col.name.padEnd(15)} | Documents: ${count}`);
    }
    console.log("=================================\n");
  } catch (err) {
    console.error("Error connecting:", err);
  } finally {
    await mongoose.disconnect();
  }
}

run();
