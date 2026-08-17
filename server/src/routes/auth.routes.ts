import { Router } from "express";
import * as authController from "@/controllers/auth.controller";
import { authenticate } from "@/middleware/auth";
import { authLimiter } from "@/middleware/rateLimit";

const router = Router();

router.post("/register", authLimiter, authController.register);
router.post("/login", authLimiter, authController.login);
router.post("/logout", authenticate, authController.logout);
router.post("/refresh", authLimiter, authController.refresh);
router.post("/forgot-password", authLimiter, authController.forgotPassword);
router.get("/me", authenticate, authController.me);

export default router;
