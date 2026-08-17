import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "@/app";
import { initSockets } from "@/sockets";
import http from "http";
import { v4 as uuid } from "uuid";

const app = createApp();
const server = http.createServer(app);
initSockets(server);

async function registerAndLogin(role: string, email: string) {
  const res = await request(app).post("/api/auth/register").send({
    name: `Test ${role}`, email, phone: "9876500002", password: "Password123", role,
  });
  return res.body.data.accessToken as string;
}

describe("Offline Sync", () => {
  it("applies a queued offline PATIENT create as a real MongoDB write", async () => {
    const ashaToken = await registerAndLogin("ASHA", `sync.asha.${Date.now()}@example.com`);

    const operationId = uuid();
    const res = await request(app)
      .post("/api/sync")
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({
        operations: [
          {
            operationId,
            entityType: "PATIENT",
            operationType: "CREATE",
            payload: {
              fullName: "Offline Registered Patient",
              age: 45,
              gender: "FEMALE",
              phone: "9000012345",
              address: "Remote House",
              village: "Remote Village",
              district: "Remote District",
              emergencyContact: { name: "Contact", phone: "9000054321" },
            },
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.data[0].status).toBe("SYNCED");
    expect(res.body.data[0].entityId).toBeTruthy();

    // Verify it's actually retrievable via the normal patients API — a real write, not a fake counter.
    const patientRes = await request(app)
      .get(`/api/patients/${res.body.data[0].entityId}`)
      .set("Authorization", `Bearer ${ashaToken}`);
    expect(patientRes.status).toBe(200);
    expect(patientRes.body.data.fullName).toBe("Offline Registered Patient");
  });

  it("is idempotent: replaying the same operationId does not create a duplicate patient", async () => {
    const ashaToken = await registerAndLogin("ASHA", `sync.idem.${Date.now()}@example.com`);
    const operationId = uuid();
    const op = {
      operationId,
      entityType: "PATIENT",
      operationType: "CREATE",
      payload: {
        fullName: "Idempotent Patient",
        age: 30,
        gender: "MALE",
        phone: "9000099887",
        address: "House",
        village: "Village",
        district: "District",
        emergencyContact: { name: "Contact", phone: "9000011223" },
      },
    };

    const first = await request(app).post("/api/sync").set("Authorization", `Bearer ${ashaToken}`).send({ operations: [op] });
    const second = await request(app).post("/api/sync").set("Authorization", `Bearer ${ashaToken}`).send({ operations: [op] });

    expect(first.body.data[0].status).toBe("SYNCED");
    expect(second.body.data[0].idempotent).toBe(true);

    const list = await request(app)
      .get("/api/patients")
      .query({ search: "Idempotent Patient" })
      .set("Authorization", `Bearer ${ashaToken}`);
    expect(list.body.data).toHaveLength(1);
  });
});

describe("Consent", () => {
  it("allows a patient to grant and later revoke consent", async () => {
    const patientToken = await registerAndLogin("PATIENT", `consent.patient.${Date.now()}@example.com`);
    const doctorReg = await request(app).post("/api/auth/register").send({
      name: "Consent Doctor", email: `consent.doctor.${Date.now()}@example.com`, phone: "9876500003", password: "Password123", role: "DOCTOR",
    });

    const ashaToken = await registerAndLogin("ASHA", `consent.asha.${Date.now()}@example.com`);
    const patient = await request(app)
      .post("/api/patients")
      .set("Authorization", `Bearer ${ashaToken}`)
      .send({
        fullName: "Consent Patient", age: 33, gender: "FEMALE", phone: "9000011000",
        address: "House", village: "Village", district: "District",
        emergencyContact: { name: "Contact", phone: "9000022000" },
      });

    const consent = await request(app)
      .post("/api/consent")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ patientId: patient.body.data._id, grantedTo: doctorReg.body.data.user.id, grantedToRole: "DOCTOR", scope: "SUMMARY" });

    expect(consent.status).toBe(201);
    expect(consent.body.data.status).toBe("PENDING");

    const granted = await request(app)
      .patch(`/api/consent/${consent.body.data._id}`)
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ status: "GRANTED" });
    expect(granted.body.data.status).toBe("GRANTED");

    const revoked = await request(app)
      .patch(`/api/consent/${consent.body.data._id}`)
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ status: "REVOKED" });
    expect(revoked.body.data.status).toBe("REVOKED");
  });
});
