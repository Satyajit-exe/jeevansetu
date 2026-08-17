import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createApp } from "@/app";
import { initSockets } from "@/sockets";
import http from "http";

const app = createApp();
const server = http.createServer(app);
initSockets(server);

async function registerAndLogin(role: string, email: string) {
  const res = await request(app).post("/api/auth/register").send({
    name: `Test ${role}`,
    email,
    phone: "9876500000",
    password: "Password123",
    role,
  });
  return res.body.data.accessToken as string;
}

describe("Patients & EHR", () => {
  let ashaToken: string;
  let doctorToken: string;

  beforeEach(async () => {
    ashaToken = await registerAndLogin("ASHA", `asha.${Date.now()}@example.com`);
    doctorToken = await registerAndLogin("DOCTOR", `doctor.${Date.now()}@example.com`);
  });

  it("allows an ASHA to create a patient, generating a sequential patientId and a HealthRecord", async () => {
    const res = await request(app)
      .post("/api/patients")
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({
        fullName: "Test Patient",
        age: 40,
        gender: "FEMALE",
        phone: "9000011111",
        address: "House 1",
        village: "Test Village",
        district: "Test District",
        emergencyContact: { name: "Contact", phone: "9000022222" },
      });

    expect(res.status).toBe(201);
    expect(res.body.data.patientId).toMatch(/^JS-PAT-\d{6}$/);

    const ehrRes = await request(app)
      .get(`/api/patients/${res.body.data._id}/ehr`)
      .set("Authorization", `Bearer ${ashaToken}`);
    expect(ehrRes.status).toBe(200);
    expect(ehrRes.body.data.events).toHaveLength(1);
    expect(ehrRes.body.data.events[0].eventType).toBe("REGISTRATION");
  });

  it("prevents an ASHA from viewing a patient assigned to a different ASHA", async () => {
    const otherAshaToken = await registerAndLogin("ASHA", `other.asha.${Date.now()}@example.com`);

    const created = await request(app)
      .post("/api/patients")
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({
        fullName: "Isolated Patient",
        age: 20,
        gender: "MALE",
        phone: "9000033333",
        address: "House 2",
        village: "Other Village",
        district: "Test District",
        emergencyContact: { name: "Contact", phone: "9000044444" },
      });

    const res = await request(app)
      .get(`/api/patients/${created.body.data._id}`)
      .set("Authorization", `Bearer ${otherAshaToken}`);

    expect(res.status).toBe(403);
  });

  it("detects an optimistic-concurrency conflict on stale updates", async () => {
    const created = await request(app)
      .post("/api/patients")
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({
        fullName: "Conflict Patient",
        age: 55,
        gender: "MALE",
        phone: "9000055555",
        address: "House 3",
        village: "Conflict Village",
        district: "Test District",
        emergencyContact: { name: "Contact", phone: "9000066666" },
      });

    const staleVersion = created.body.data.version; // 1

    // First update succeeds and bumps version to 2
    await request(app)
      .patch(`/api/patients/${created.body.data._id}`)
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({ riskLevel: "MEDIUM", version: staleVersion });

    // Second update still claims the stale version -> should conflict
    const conflictRes = await request(app)
      .patch(`/api/patients/${created.body.data._id}`)
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({ riskLevel: "HIGH", version: staleVersion });

    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body.code).toBe("SYNC_CONFLICT");
  });

  it("lets a doctor add a CONSULTATION event to a patient's EHR", async () => {
    const created = await request(app)
      .post("/api/patients")
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({
        fullName: "Doctor View Patient",
        age: 60,
        gender: "FEMALE",
        phone: "9000077777",
        address: "House 4",
        village: "Doc Village",
        district: "Test District",
        emergencyContact: { name: "Contact", phone: "9000088888" },
      });

    const res = await request(app)
      .post(`/api/patients/${created.body.data._id}/ehr/events`)
      .set("Authorization", `Bearer ${doctorToken}`)
      .send({ eventType: "CONSULTATION", notes: "Reviewed patient, prescribed medication." });

    expect(res.status).toBe(201);
    expect(res.body.data.events).toHaveLength(2);
  });
});
