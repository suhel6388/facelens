import type { NextFunction, Request, Response } from "express";
import type { AiImageAnalyzeInput } from "@app/validation";
import { sendSuccess } from "../../lib/http.js";
import type { AiAnalysisService } from "./ai-analysis.service.js";

export class AiAnalysisController {
  constructor(private readonly service: AiAnalysisService) {}

  analyzeImage = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = (res.locals.validated?.body ?? req.body) as AiImageAnalyzeInput;
      const result = await this.service.analyzeImage(body);
      sendSuccess(res, 200, result);
    } catch (err) {
      next(err);
    }
  };
}
