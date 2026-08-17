const MongoClient = require('mongodb').MongoClient;
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from .env
dotenv.config({ path: path.join(__dirname, '../.env') });

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error("MONGODB_URI is not defined in your .env file!");
  process.exit(1);
}

async function run() {
  const client = new MongoClient(uri);
  try {
    console.log("Connecting directly to your Atlas cloud database...");
    await client.connect();
    console.log("Successfully connected!");

    const db = client.db('jeevansetu');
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
    console.error("Error connecting to database:", err);
  } finally {
    await client.close();
  }
}

run();
