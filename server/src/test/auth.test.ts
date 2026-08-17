import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "@/app";
import { initSockets } from "@/sockets";
import http from "http";

const app = createApp();
const server = http.createServer(app);
initSockets(server);

describe("Auth", () => {
  it("registers a new user and returns tokens", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Test ASHA",
      email: "test.asha@example.com",
      phone: "9999999999",
      password: "Password123",
      role: "ASHA",
    });
    expect(res.status).toBe(201);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.role).toBe("ASHA");
  });

  it("rejects duplicate email registration", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Dup", email: "dup@example.com", phone: "9999999998", password: "Password123", role: "PATIENT",
    });
    const res = await request(app).post("/api/auth/register").send({
      name: "Dup2", email: "dup@example.com", phone: "9999999997", password: "Password123", role: "PATIENT",
    });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("EMAIL_TAKEN");
  });

  it("logs in with correct credentials and rejects wrong password", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Login Test", email: "login@example.com", phone: "9999999996", password: "CorrectPass1", role: "DOCTOR",
    });

    const good = await request(app).post("/api/auth/login").send({ email: "login@example.com", password: "CorrectPass1" });
    expect(good.status).toBe(200);

    const bad = await request(app).post("/api/auth/login").send({ email: "login@example.com", password: "WrongPass" });
    expect(bad.status).toBe(401);
    expect(bad.body.code).toBe("INVALID_CREDENTIALS");
  });

  it("rejects protected route access without a token", async () => {
    const res = await request(app).get("/api/patients");
    expect(res.status).toBe(401);
  });

  it("enforces RBAC: a DOCTOR cannot create a patient record", async () => {
    const reg = await request(app).post("/api/auth/register").send({
      name: "Doc User", email: "doctoruser@example.com", phone: "9999999995", password: "Password123", role: "DOCTOR",
    });
    const token = reg.body.data.accessToken;

    const res = await request(app)
      .post("/api/patients")
      .set("Authorization", `Bearer ${token}`)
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

    expect(res.status).toBe(403);
  });

  it("allows a PATIENT to create a patient record", async () => {
    const reg = await request(app).post("/api/auth/register").send({
      name: "Patient User", email: "patientuser@example.com", phone: "9999999994", password: "Password123", role: "PATIENT",
    });
    const token = reg.body.data.accessToken;

    const res = await request(app)
      .post("/api/patients")
      .set("Authorization", `Bearer ${token}`)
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
  });
});
