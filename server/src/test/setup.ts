import { beforeAll, afterAll, afterEach } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongod: MongoMemoryServer;

beforeAll(async () => {
  // NOTE: mongodb-memory-server downloads a real mongod binary on first run. In network-restricted
  // sandboxes without access to fastdl.mongodb.org this download will fail — point
  // MONGOMS_SYSTEM_BINARY at a locally installed mongod, or run these tests in CI/a normal dev
  // machine with internet access. See README "Testing" section.
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});
