import express from "express";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import { env } from "@/config/env";
import { logger } from "@/utils/logger";
import { notFoundHandler, errorHandler } from "@/middleware/errorHandler";
import { apiLimiter } from "@/middleware/rateLimit";

import authRoutes from "@/routes/auth.routes";
import patientRoutes from "@/routes/patient.routes";
import ehrRoutes from "@/routes/ehr.routes";
import emergencyRoutes from "@/routes/emergency.routes";
import ambulanceRoutes from "@/routes/ambulance.routes";
import referralRoutes from "@/routes/referral.routes";
import syncRoutes from "@/routes/sync.routes";
import aiRoutes from "@/routes/ai.routes";
import doctorRoutes from "@/routes/doctor.routes";
import { notificationRouter, taskRouter, consentRouter, auditRouter } from "@/routes/misc.routes";
import { appointmentRouter, consultationRouter, prescriptionRouter, screeningRouter, hospitalRouter } from "@/routes/clinical.routes";

import mongoose from "mongoose";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.clientUrl, credentials: true }));
  app.use(compression());
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true, limit: "2mb" }));
  app.use(cookieParser());
  app.use(
    morgan(env.isProduction ? "combined" : "dev", {
      stream: { write: (msg) => logger.info(msg.trim()) },
      skip: () => env.nodeEnv === "test",
    })
  );
  app.use("/api", apiLimiter);

  app.get("/health", async (_req, res) => {
    try {
      const db = mongoose.connection.db;
      if (!db) {
        return res.json({ success: true, status: "ok", dbConnected: false });
      }
      const collections = await db.listCollections().toArray();
      const stats = [];
      for (const col of collections) {
        const count = await db.collection(col.name).countDocuments();
        stats.push({ name: col.name, count });
      }
      res.json({
        success: true,
        status: "ok",
        dbName: mongoose.connection.name,
        collections: stats,
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/patients", patientRoutes);
  app.use("/api/patients/:patientId/ehr", ehrRoutes);
  app.use("/api/emergencies", emergencyRoutes);
  app.use("/api/ambulances", ambulanceRoutes);
  app.use("/api/referrals", referralRoutes);
  app.use("/api/sync", syncRoutes);
  app.use("/api/ai", aiRoutes);
  app.use("/api/doctors", doctorRoutes);
  app.use("/api/notifications", notificationRouter);
  app.use("/api/tasks", taskRouter);
  app.use("/api/consent", consentRouter);
  app.use("/api/audit", auditRouter);
  app.use("/api/appointments", appointmentRouter);
  app.use("/api/consultations", consultationRouter);
  app.use("/api/prescriptions", prescriptionRouter);
  app.use("/api/screenings", screeningRouter);
  app.use("/api/hospitals", hospitalRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
