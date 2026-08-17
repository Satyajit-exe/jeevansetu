import { z } from "zod";
import { ROLES } from "@shared/constants";

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(8).max(15),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(ROLES),
  language: z.enum(["en", "hi", "or"]).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});
