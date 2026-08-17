import { Router } from "express";
import * as referralController from "@/controllers/referral.controller";
import { authenticate, authorize } from "@/middleware/auth";

const router = Router();
router.use(authenticate);

router.get("/", authorize("ASHA", "DOCTOR", "ADMIN"), referralController.listReferrals);
router.post("/", authorize("ASHA", "DOCTOR", "ADMIN"), referralController.createReferral);
router.patch("/:id", authorize("ASHA", "DOCTOR", "ADMIN"), referralController.updateReferralStatus);

export default router;
