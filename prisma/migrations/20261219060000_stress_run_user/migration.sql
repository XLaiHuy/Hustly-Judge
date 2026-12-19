-- AlterTable
ALTER TABLE "StressTestRun" ADD COLUMN "userId" TEXT;
ALTER TABLE "StressTestRun" ADD COLUMN "slideOrDriveUrl" TEXT;

-- CreateIndex
CREATE INDEX "StressTestRun_roundId_userId_idx" ON "StressTestRun"("roundId", "userId");
CREATE INDEX "StressTestRun_roundId_teamId_idx" ON "StressTestRun"("roundId", "teamId");
