import request from "supertest";
import { describe, expect, it } from "vitest";
import { signAccessToken } from "../../lib/auth-crypto.js";
import { createApp } from "../../app.js";

describe("Gemini AI Image Analysis", () => {
  it("analyzes an uploaded image with the user's typed prompt", async () => {
    const app = createApp({
      geminiClient: async ({ prompt, mimeType }) => ({
        answer: `Visual summary for "${prompt}" (${mimeType}): Blue jacket, studio lighting.`,
        model: "gemini-2.5-flash",
      }),
    });

    const token = signAccessToken({
      sub: "user-1",
      sid: "session-1",
      role: "USER",
      emailVerified: true,
    });

    const res = await request(app)
      .post("/api/v1/ai/analyze-image")
      .set("Authorization", `Bearer ${token}`)
      .send({
        prompt: "What clothing and lighting appear in this image?",
        mimeType: "image/png",
        imageBase64:
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
        purposeConfirmed: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.model).toBe("gemini-2.5-flash");
    expect(res.body.data.answer).toContain("Blue jacket");
    expect(res.body.data.disclaimer).toContain("Does not verify personal identity");
  });

  it("strips data URI prefix and whitespace from imageBase64 before calling Gemini", async () => {
    let receivedBase64 = "";
    const app = createApp({
      geminiClient: async ({ imageBase64 }) => {
        receivedBase64 = imageBase64;
        return { answer: "OK", model: "gemini-2.5-flash" };
      },
    });

    const token = signAccessToken({
      sub: "user-1",
      sid: "session-1",
      role: "USER",
      emailVerified: true,
    });

    const res = await request(app)
      .post("/api/v1/ai/analyze-image")
      .set("Authorization", `Bearer ${token}`)
      .send({
        prompt: "Describe this image",
        mimeType: "image/png",
        imageBase64:
          "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=\n",
        purposeConfirmed: true,
      });

    expect(res.status).toBe(200);
    expect(receivedBase64).not.toContain("data:image/png;base64,");
    expect(receivedBase64).not.toContain("\n");
  });
});
