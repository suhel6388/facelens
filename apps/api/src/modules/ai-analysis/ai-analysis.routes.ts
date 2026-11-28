import express, { Router } from "express";
import { aiImageAnalyzeSchema } from "@app/validation";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import type { AiAnalysisController } from "./ai-analysis.controller.js";

export function createAiAnalysisRouter(controller: AiAnalysisController): Router {
  const router = Router();

  router.use(requireAuth);
  router.post(
    "/analyze-image",
    express.json({ limit: "15mb" }),
    validate({ body: aiImageAnalyzeSchema }),
    controller.analyzeImage,
  );

  return router;
}
