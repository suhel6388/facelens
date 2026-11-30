import fs from "node:fs";
import path from "node:path";

const isTest = process.env.NODE_ENV === "test";

// Load .env from apps/api/.env or monorepo root ../../.env when running outside tests
if (
  !isTest &&
  (!process.env.DATABASE_URL ||
    !process.env.GEMINI_API_KEY ||
    !process.env.GOOGLE_CLIENT_ID ||
    !process.env.GOOGLE_CLIENT_SECRET)
) {
  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "../.env"),
    path.resolve(process.cwd(), "../../.env"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && typeof process.loadEnvFile === "function") {
      process.loadEnvFile(candidate);
    }
  }
}

const isProd = process.env.NODE_ENV === "production";

function readSecret(key: string, devFallback: string, fallbackEnvKey?: string): string {
  const value = process.env[key];
  if (value && value.trim().length > 0) {
    return value;
  }
  if (fallbackEnvKey) {
    const fallbackValue = process.env[fallbackEnvKey];
    if (fallbackValue && fallbackValue.trim().length > 0) {
      return fallbackValue;
    }
  }
  if (isProd) {
    console.warn(`[env] Missing ${key} in production; using fallback secret.`);
  }
  return devFallback;
}

function readOptionalSecret(key: string, devFallback: string): string {
  const value = process.env[key];
  if (value && value.trim().length > 0) {
    return value;
  }
  return isProd ? "" : devFallback;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProd,
  apiPort: Number(process.env.API_PORT ?? 4000),
  webOrigin: process.env.WEB_ORIGIN ?? "http://localhost:3000",
  redisUrl: process.env.REDIS_URL ?? "",
  aiServiceUrl: process.env.AI_SERVICE_URL ?? "http://localhost:8000",
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  geminiModel: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
  googleCallbackUrl: process.env.GOOGLE_CALLBACK_URL ?? "",
  razorpayKeySecret: readOptionalSecret("RAZORPAY_KEY_SECRET", "dev-razorpay-key-secret"),
  razorpayWebhookSecret: readOptionalSecret(
    "RAZORPAY_WEBHOOK_SECRET",
    "dev-razorpay-webhook-secret",
  ),
  accessTokenSecret: readSecret(
    "ACCESS_TOKEN_SECRET",
    "dev-access-secret-change-in-production",
    "SESSION_SECRET",
  ),
  refreshTokenSecret: readSecret(
    "REFRESH_TOKEN_SECRET",
    "dev-refresh-secret-change-in-production",
    "SESSION_SECRET",
  ),
  accessTokenTtlSeconds: 15 * 60,
  refreshTokenTtlDays: 14,
} as const;
