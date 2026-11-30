import type { Express, Request, Response } from "express";

let cachedApp: Express | null = null;

async function getApp(): Promise<Express> {
  if (!cachedApp) {
    const { createApp } = await import("./app.js");
    cachedApp = createApp();
  }
  return cachedApp;
}

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const app = await getApp();
    app(req, res);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[api] Failed to initialize Express app:", err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          error: {
            code: "API_INIT_FAILED",
            message,
          },
        }),
      );
    }
  }
}
