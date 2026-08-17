import { Request, Response } from "express";
import { DoctorProfile } from "@/models/StaffProfiles";
import { User } from "@/models/User";
import { AppError } from "@/utils/AppError";
import { asyncHandler } from "@/utils/asyncHandler";
import { z } from "zod";

const updateProfileSchema = z.object({
  specialization: z.string().min(1),
  facility: z.string().min(1),
  licenseNumber: z.string().min(1),
  qualification: z.string().optional(),
  experienceYears: z.number().nonnegative().optional(),
  profilePhoto: z.string().optional(),
  consultationFee: z.number().nonnegative().optional(),
  consultationDuration: z.number().positive().optional(),
  onlineConsultationAvailable: z.boolean().optional(),
  clinicName: z.string().optional(),
  clinicAddress: z.string().optional(),
  clinicCity: z.string().optional(),
  clinicState: z.string().optional(),
  clinicPin: z.string().optional(),
  clinicPhone: z.string().optional(),
  workingDays: z.array(z.string()).optional(),
  workingHours: z.object({ start: z.string(), end: z.string() }).optional(),
  breakTime: z.object({ start: z.string(), end: z.string() }).optional(),
  availability: z.enum(["AVAILABLE", "IN_CONSULTATION", "OFFLINE"]).optional(),
});

export const getDoctorProfile = asyncHandler(async (req: Request, res: Response) => {
  let profile = await DoctorProfile.findOne({ userId: req.user!.id }).populate("userId", "name email phone");
  if (!profile) {
    // Return a default blank profile object for creation
    return res.json({
      success: true,
      data: {
        userId: req.user!.id,
        doctorId: `JS-DOC-${String(req.user!.id).substring(0, 6).toUpperCase()}`,
        specialization: "General Physician",
        facility: "Example Facility",
        licenseNumber: "PENDING",
        availability: "OFFLINE",
        isConfigured: false,
      },
    });
  }
  res.json({ success: true, data: profile });
});

export const updateDoctorProfile = asyncHandler(async (req: Request, res: Response) => {
  const data = updateProfileSchema.parse(req.body);
  
  let profile = await DoctorProfile.findOne({ userId: req.user!.id });
  if (!profile) {
    const doctorId = `JS-DOC-${String(req.user!.id).substring(0, 6).toUpperCase()}`;
    profile = new DoctorProfile({
      userId: req.user!.id,
      doctorId,
      availability: "OFFLINE",
    });
  }

  // Assign updated fields
  Object.assign(profile, data);
  profile.isConfigured = true;
  await profile.save();

  res.json({ success: true, data: profile });
});

export const getDoctor = asyncHandler(async (req: Request, res: Response) => {
  const profile = await DoctorProfile.findById(req.params.id).populate("userId", "name email phone");
  if (!profile) {
    const userProfile = await DoctorProfile.findOne({ userId: req.params.id }).populate("userId", "name email phone");
    if (!userProfile) throw AppError.notFound("Doctor profile not found");
    return res.json({ success: true, data: userProfile });
  }
  res.json({ success: true, data: profile });
});

export const listDoctors = asyncHandler(async (req: Request, res: Response) => {
  const { specialization, city, search } = req.query as Record<string, string>;
  const filter: Record<string, unknown> = { isConfigured: true };

  if (specialization) {
    filter.specialization = specialization;
  }
  if (city) {
    filter.clinicCity = { $regex: city, $options: "i" };
  }

  let doctorProfiles = await DoctorProfile.find(filter).populate("userId", "name email phone");

  if (search) {
    const searchRegex = new RegExp(search, "i");
    doctorProfiles = doctorProfiles.filter((doc: any) => {
      return (
        searchRegex.test(doc.userId?.name || "") ||
        searchRegex.test(doc.specialization || "") ||
        searchRegex.test(doc.clinicName || "")
      );
    });
  }

  res.json({ success: true, data: doctorProfiles });
});
