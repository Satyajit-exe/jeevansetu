import { Request, Response } from "express";
import { z } from "zod";
import { Ambulance } from "@/models/Ambulance";
import { AMBULANCE_STATUSES } from "@shared/constants";
import { AppError } from "@/utils/AppError";
import { asyncHandler } from "@/utils/asyncHandler";
import { getIO } from "@/sockets/io";

export const listAmbulances = asyncHandler(async (_req: Request, res: Response) => {
  const ambulances = await Ambulance.find().populate("assignedHospital", "name");
  res.json({ success: true, data: ambulances });
});

const statusSchema = z.object({ status: z.enum(AMBULANCE_STATUSES) });

export const updateAmbulanceStatus = asyncHandler(async (req: Request, res: Response) => {
  const data = statusSchema.parse(req.body);
  const ambulance = await Ambulance.findByIdAndUpdate(req.params.id, { status: data.status, lastUpdated: new Date() }, { new: true });
  if (!ambulance) throw AppError.notFound("Ambulance not found");
  getIO().to("role:ADMIN").emit("ambulance:status", ambulance);
  res.json({ success: true, data: ambulance });
});

const locationSchema = z.object({ lat: z.number(), lng: z.number() });

export const updateAmbulanceLocation = asyncHandler(async (req: Request, res: Response) => {
  const data = locationSchema.parse(req.body);
  const ambulance = await Ambulance.findByIdAndUpdate(
    req.params.id,
    { currentLocation: { lat: data.lat, lng: data.lng, updatedAt: new Date() }, lastUpdated: new Date() },
    { new: true }
  );
  if (!ambulance) throw AppError.notFound("Ambulance not found");
  getIO().emit("ambulance:location", { ambulanceId: ambulance.id, lat: data.lat, lng: data.lng });
  res.json({ success: true, data: ambulance });
});
