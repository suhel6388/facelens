import type { AiImageAnalyzeInput } from "@app/validation";
import fs from "node:fs";
import path from "node:path";
import { AppError } from "../../middleware/error-handler.js";

export interface GeminiAnalysisResult {
  answer: string;
  model: string;
  disclaimer: string;
}

function loadGeminiEnv(): void {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_MODEL) {
    return;
  }

  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "../../.env"),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && typeof process.loadEnvFile === "function") {
      process.loadEnvFile(candidate);
      if (process.env.GEMINI_API_KEY && process.env.GEMINI_MODEL) {
        return;
      }
    }
  }
}

loadGeminiEnv();

export const GEMINI_API_KEY = process.env.GEMINI_API_KEY ?? "";
export const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";

export type GeminiClientFn = (params: {
  prompt: string;
  mimeType: string;
  imageBase64: string;
}) => Promise<{ answer: string; model: string }>;

const SYSTEM_INSTRUCTION =
  "You are FaceLens Visual Assistant. Analyze the provided image to answer the user's question about visible objects, text/OCR, clothing, colors, setting, lighting, or general visual attributes. Do NOT attempt to identify private individuals, guess real names, or infer sensitive personal data.";

export async function defaultGeminiClient(params: {
  prompt: string;
  mimeType: string;
  imageBase64: string;
}): Promise<{ answer: string; model: string }> {
  if (!GEMINI_API_KEY) {
    throw new AppError(
      503,
      "GEMINI_NOT_CONFIGURED",
      "GEMINI_API_KEY is not configured on the API server.",
    );
  }

  const model = GEMINI_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents: [
        {
          role: "user",
          parts: [
            { text: params.prompt },
            {
              inlineData: {
                mimeType: params.mimeType,
                data: params.imageBase64,
              },
            },
          ],
        },
      ],
    }),
    signal: AbortSignal.timeout(25000),
  });

  if (!res.ok) {
    throw new AppError(502, "GEMINI_API_ERROR", `Gemini API request failed (${res.status}).`);
  }

  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };

  const answer =
    json.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim() ?? "";

  if (!answer) {
    throw new AppError(502, "GEMINI_EMPTY_RESPONSE", "Gemini returned an empty response.");
  }

  return { answer, model };
}

export class AiAnalysisService {
  constructor(private readonly client: GeminiClientFn = defaultGeminiClient) {}

  async analyzeImage(input: AiImageAnalyzeInput): Promise<GeminiAnalysisResult> {
    const result = await this.client({
      prompt: input.prompt,
      mimeType: input.mimeType,
      imageBase64: input.imageBase64,
    });

    return {
      answer: result.answer,
      model: result.model,
      disclaimer:
        "AI-generated visual description only. Does not verify personal identity or search public websites.",
    };
  }
}
