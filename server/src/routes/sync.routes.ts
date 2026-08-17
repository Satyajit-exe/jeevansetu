import { Router } from "express";
import * as syncController from "@/controllers/sync.controller";
import { authenticate, authorize } from "@/middleware/auth";

const router = Router();
router.use(authenticate, authorize("ASHA", "ADMIN"));

router.post("/", syncController.pushSyncOperations);
router.get("/pending", syncController.getPendingSync);

export default router;
