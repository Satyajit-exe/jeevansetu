import { Router } from "express";
import * as misc from "@/controllers/misc.controller";
import { authenticate, authorize } from "@/middleware/auth";

export const notificationRouter = Router();
notificationRouter.use(authenticate);
notificationRouter.get("/", misc.listNotifications);
notificationRouter.patch("/:id/read", misc.markNotificationRead);
notificationRouter.patch("/read-all", misc.markAllNotificationsRead);

export const taskRouter = Router();
taskRouter.use(authenticate);
taskRouter.get("/", misc.listTasks);
taskRouter.post("/", authorize("ASHA", "DOCTOR", "ADMIN"), misc.createTask);
taskRouter.patch("/:id", misc.updateTask);

export const consentRouter = Router();
consentRouter.use(authenticate);
consentRouter.get("/", misc.listConsent);
consentRouter.post("/", authorize("PATIENT", "ADMIN"), misc.createConsent);
consentRouter.patch("/:id", authorize("PATIENT", "ADMIN"), misc.updateConsentStatus);

export const auditRouter = Router();
auditRouter.use(authenticate, authorize("ADMIN"));
auditRouter.get("/", misc.listAuditLogs);
