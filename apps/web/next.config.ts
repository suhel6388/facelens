import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@app/types", "@app/ui", "@app/validation"],
  serverExternalPackages: [
    "@app/api",
    "@app/database",
    "@prisma/client",
    "bcryptjs",
    "bullmq",
    "express",
    "ioredis",
    "jsonwebtoken",
    "pino",
    "swagger-ui-express",
  ],
};

export default nextConfig;
