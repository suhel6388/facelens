-- AlterEnum
ALTER TYPE "UserRole" ADD VALUE 'SUPER_ADMIN';

-- CreateTable
CREATE TABLE "UserVisit" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "path" TEXT NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'GET',
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "referrer" TEXT,
    "visitedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserVisit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserVisit_userId_visitedAt_idx" ON "UserVisit"("userId", "visitedAt");

-- CreateIndex
CREATE INDEX "UserVisit_visitedAt_idx" ON "UserVisit"("visitedAt");

-- CreateIndex
CREATE INDEX "UserVisit_path_idx" ON "UserVisit"("path");

-- AddForeignKey
ALTER TABLE "UserVisit" ADD CONSTRAINT "UserVisit_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
