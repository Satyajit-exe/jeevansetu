import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { User } from "@/models/User";
import { registerSchema, loginSchema, forgotPasswordSchema } from "@/validators/auth.validator";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "@/utils/jwt";
import { AppError } from "@/utils/AppError";
import { asyncHandler } from "@/utils/asyncHandler";
import { recordAudit } from "@/services/audit.service";

function publicUser(user: any) {
  return { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role, language: user.language };
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const data = registerSchema.parse(req.body);

  const existing = await User.findOne({ email: data.email });
  if (existing) throw AppError.conflict("An account with this email already exists", "EMAIL_TAKEN");

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await User.create({
    name: data.name,
    email: data.email,
    phone: data.phone,
    passwordHash,
    role: data.role,
    language: data.language ?? "en",
  });

  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const refreshToken = signRefreshToken({ sub: user.id });
  user.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
  await user.save();

  await recordAudit({ userId: user.id, action: "REGISTER", resourceType: "User", resourceId: user.id });

  res.status(201).json({ success: true, data: { user: publicUser(user), accessToken, refreshToken } });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const data = loginSchema.parse(req.body);

  const user = await User.findOne({ email: data.email }).select("+passwordHash");
  if (!user || !user.isActive) throw AppError.unauthorized("Invalid email or password", "INVALID_CREDENTIALS");

  const valid = await bcrypt.compare(data.password, user.passwordHash);
  if (!valid) throw AppError.unauthorized("Invalid email or password", "INVALID_CREDENTIALS");

  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const refreshToken = signRefreshToken({ sub: user.id });
  user.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
  await user.save();

  await recordAudit({ userId: user.id, action: "LOGIN", resourceType: "User", resourceId: user.id });

  res.json({ success: true, data: { user: publicUser(user), accessToken, refreshToken } });
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  if (req.user) {
    await User.findByIdAndUpdate(req.user.id, { $unset: { refreshTokenHash: 1 } });
    await recordAudit({ userId: req.user.id, action: "LOGOUT", resourceType: "User", resourceId: req.user.id });
  }
  res.json({ success: true, data: null });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body as { refreshToken?: string };
  if (!refreshToken) throw AppError.unauthorized("Refresh token required");

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw AppError.unauthorized("Invalid or expired refresh token");
  }

  const user = await User.findById(payload.sub).select("+refreshTokenHash");
  if (!user || !user.refreshTokenHash) throw AppError.unauthorized("Session expired, please log in again");

  const matches = await bcrypt.compare(refreshToken, user.refreshTokenHash);
  if (!matches) throw AppError.unauthorized("Session expired, please log in again");

  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  res.json({ success: true, data: { accessToken } });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const data = forgotPasswordSchema.parse(req.body);
  // Demo mode: no real SMTP/SMS is configured. We respond generically (do not leak
  // whether an account exists) and log what a production flow would send.
  const user = await User.findOne({ email: data.email });
  if (user) {
    await recordAudit({ userId: user.id, action: "PASSWORD_RESET_REQUESTED", resourceType: "User", resourceId: user.id });
  }
  res.json({
    success: true,
    message: "If an account exists for that email, password reset instructions have been sent (demo mode: no email is actually sent).",
  });
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.user!.id);
  if (!user) throw AppError.notFound("User not found");
  res.json({ success: true, data: publicUser(user) });
});
