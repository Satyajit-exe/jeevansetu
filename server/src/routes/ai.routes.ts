import { Router } from "express";
import { z } from "zod";
import { aiProvider } from "@/services/ai.provider";
import { authenticate, authorize } from "@/middleware/auth";
import { asyncHandler } from "@/utils/asyncHandler";

const router = Router();
router.use(authenticate);

const extractSchema = z.object({ text: z.string().min(1).max(2000) });

router.post(
  "/extract",
  authorize("ASHA", "DOCTOR", "ADMIN"),
  asyncHandler(async (req, res) => {
    const { text } = extractSchema.parse(req.body);
    const draft = await aiProvider.extractStructuredNote(text);
    res.json({ success: true, data: draft });
  })
);

const summarizeSchema = z.object({ notes: z.array(z.string()).max(50) });

router.post(
  "/summarize",
  authorize("ASHA", "DOCTOR", "ADMIN"),
  asyncHandler(async (req, res) => {
    const { notes } = summarizeSchema.parse(req.body);
    const summary = await aiProvider.summarizePatientHistory(notes);
    res.json({ success: true, data: { summary } });
  })
);

const chatSchema = z.object({
  message: z.string().min(1).max(2000),
  history: z.array(
    z.object({
      role: z.string(),
      content: z.string(),
    })
  ).optional(),
});

router.post(
  "/chat",
  authorize("PATIENT", "ASHA", "DOCTOR", "ADMIN"),
  asyncHandler(async (req, res) => {
    const { message, history } = chatSchema.parse(req.body);
    const reply = await aiProvider.chat(message, history || []);
    res.json({ success: true, data: reply });
  })
);

export default router;
