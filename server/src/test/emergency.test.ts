import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import { createApp } from "@/app";
import { initSockets } from "@/sockets";
import http from "http";
import { Ambulance } from "@/models/Ambulance";

const app = createApp();
const server = http.createServer(app);
initSockets(server);

async function registerAndLogin(role: string, email: string) {
  const res = await request(app).post("/api/auth/register").send({
    name: `Test ${role}`, email, phone: "9876500001", password: "Password123", role,
  });
  return { token: res.body.data.accessToken as string, id: res.body.data.user.id as string };
}

describe("Emergency SOS", () => {
  let ashaToken: string;
  let patientId: string;

  beforeEach(async () => {
    const asha = await registerAndLogin("ASHA", `sos.asha.${Date.now()}@example.com`);
    ashaToken = asha.token;

    await Ambulance.create({
      ambulanceId: `JS-AMB-TEST-${Date.now()}`,
      vehicleNumber: `TEST-${Date.now()}`,
      driverName: "Test Driver",
      phone: "9000099999",
      status: "AVAILABLE",
    });

    const patientRes = await request(app)
      .post("/api/patients")
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({
        fullName: "Emergency Patient",
        age: 52,
        gender: "MALE",
        phone: "9000000001",
        address: "Emergency House",
        village: "Emergency Village",
        district: "Test District",
        emergencyContact: { name: "Family", phone: "9000000002" },
      });
    patientId = patientRes.body.data._id;
  });

  it("triggers an emergency, assigns an available ambulance, and sets status to TRIGGERED", async () => {
    const res = await request(app)
      .post("/api/emergencies")
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({ patientId, type: "Breathing difficulty" });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("TRIGGERED");
    expect(res.body.data.assignedAmbulance).toBeTruthy();
    expect(res.body.data.assignedASHA).toBeTruthy();

    const ambulance = await Ambulance.findById(res.body.data.assignedAmbulance);
    expect(ambulance?.status).toBe("DISPATCHED");
  });

  it("rejects an invalid state transition (skipping steps)", async () => {
    const created = await request(app)
      .post("/api/emergencies")
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({ patientId, type: "Chest pain" });

    // TRIGGERED -> HOSPITAL_REACHED is not a valid direct transition
    const res = await request(app)
      .patch(`/api/emergencies/${created.body.data._id}/status`)
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({ status: "HOSPITAL_REACHED" });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_TRANSITION");
  });

  it("walks through the full valid state machine to RESOLVED", async () => {
    const created = await request(app)
      .post("/api/emergencies")
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({ patientId, type: "Severe bleeding" });

    const id = created.body.data._id;
    const path = [
      "ACKNOWLEDGED",
      "ASHA_EN_ROUTE",
      "ASHA_REACHED",
      "AMBULANCE_ARRIVED",
      "PATIENT_PICKED_UP",
      "HOSPITAL_NOTIFIED",
      "HOSPITAL_REACHED",
      "RESOLVED",
    ];

    for (const status of path) {
      const res = await request(app)
        .patch(`/api/emergencies/${id}/status`)
        .set("Authorization", `Bearer ${ashaToken}`)
        .send({ status });
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe(status);
    }

    const final = await request(app).get(`/api/emergencies/${id}`).set("Authorization", `Bearer ${ashaToken}`);
    expect(final.body.data.status).toBe("RESOLVED");
    expect(final.body.data.timeline.length).toBeGreaterThanOrEqual(path.length);
  });

  it("persists emergency coordination chat messages", async () => {
    const created = await request(app)
      .post("/api/emergencies")
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({ patientId, type: "Fever" });

    const id = created.body.data._id;
    await request(app)
      .post(`/api/emergencies/${id}/messages`)
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({ message: "Patient is near the primary school." });

    const messages = await request(app)
      .get(`/api/emergencies/${id}/messages`)
      .set("Authorization", `Bearer ${ashaToken}`);

    expect(messages.status).toBe(200);
    expect(messages.body.data).toHaveLength(1);
    expect(messages.body.data[0].message).toContain("primary school");
  });
});
