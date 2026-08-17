import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "@/utils/jwt";
import { AppError } from "@/utils/AppError";
import { Role } from "@shared/constants";
import { User } from "@/models/User";

export interface AuthUser {
  id: string;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/** Verifies the bearer JWT and confirms the user still exists and is active. */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw AppError.unauthorized("Authentication token required");
    }
    const token = header.slice("Bearer ".length);
    const payload = verifyAccessToken(token);

    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      throw AppError.unauthorized("Account is inactive or does not exist");
    }

    req.user = { id: user.id, role: user.role };
    next();
  } catch (err) {
    next(AppError.unauthorized("Invalid or expired token"));
  }
}

/** RBAC guard — backend is the source of truth for authorization, never the frontend. */
export function authorize(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(AppError.unauthorized());
    if (!allowedRoles.includes(req.user.role)) {
      return next(AppError.forbidden(`Role '${req.user.role}' is not permitted to perform this action`));
    }
    next();
  };
}
