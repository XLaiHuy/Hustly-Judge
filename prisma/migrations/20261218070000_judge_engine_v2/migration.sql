BEGIN;
-- AlterTable
ALTER TABLE "Announcement" ADD COLUMN     "audienceScope" TEXT NOT NULL DEFAULT 'all_teams',
ADD COLUMN     "emailStatus" TEXT NOT NULL DEFAULT 'in_app_only',
ADD COLUMN     "recipientCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "recipientIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "targetRoundId" TEXT;

-- AlterTable
ALTER TABLE "JudgeReview" ADD COLUMN     "aiCriteriaDetailsJson" JSONB,
ADD COLUMN     "aiMode" TEXT NOT NULL DEFAULT 'live',
ADD COLUMN     "aiModeReason" TEXT,
ADD COLUMN     "aiProvider" TEXT NOT NULL DEFAULT 'fallback',
ADD COLUMN     "gradedByName" TEXT,
ADD COLUMN     "gradedByUserId" TEXT,
ADD COLUMN     "showcaseBadge" TEXT NOT NULL DEFAULT 'none',
ADD COLUMN     "showcaseSummaryJson" JSONB;

-- AlterTable
ALTER TABLE "JudgeRound" ADD COLUMN     "briefChunksJson" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "briefText" TEXT,
ADD COLUMN     "briefTitle" TEXT,
ADD COLUMN     "competitionRoundId" TEXT,
ADD COLUMN     "showcasePublished" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "JudgeSubmission" ADD COLUMN     "ownerUserId" TEXT,
ADD COLUMN     "postEventUpdateJson" JSONB,
ADD COLUMN     "reopenedForResubmit" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "revisionStatus" TEXT NOT NULL DEFAULT 'latest',
ADD COLUMN     "slideOrDriveUrl" TEXT,
ADD COLUMN     "sourceSubmissionId" TEXT,
ADD COLUMN     "structuredDossierJson" JSONB,
ADD COLUMN     "teamConsentStatus" TEXT NOT NULL DEFAULT 'none',
ADD COLUMN     "teamId" TEXT,
ADD COLUMN     "versionNumber" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "StressTestRun" ADD COLUMN     "teamId" TEXT;

-- AlterTable
ALTER TABLE "Submission" ADD COLUMN     "demoUrl" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "reopenedForResubmit" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "repoUrl" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "revisionStatus" TEXT NOT NULL DEFAULT 'latest',
ADD COLUMN     "slideOrDriveUrl" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "teamOptInShowcase" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "versionNumber" INTEGER NOT NULL DEFAULT 1,
ALTER COLUMN "score" SET DATA TYPE DOUBLE PRECISION;

-- Number existing revisions before enforcing uniqueness. Preserve past grading.
WITH versions AS (
 SELECT id, row_number() OVER w AS n, count(*) OVER (PARTITION BY "teamId","roundId") AS last
 FROM "Submission" WINDOW w AS (PARTITION BY "teamId","roundId" ORDER BY "createdAt",id)
)
UPDATE "Submission" s SET "versionNumber"=v.n, "revisionStatus"=CASE
 WHEN v.n < v.last THEN 'superseded'
 WHEN s.score IS NOT NULL OR s.advancing THEN 'locked' ELSE 'latest' END
FROM versions v WHERE v.id=s.id;
UPDATE "JudgeReview" SET "aiMode"='manual', "aiModeReason"='Legacy review';
UPDATE "JudgeRound" SET "categoryType"=CASE "categoryType"
 WHEN 'Case' THEN 'Case Competition' WHEN 'Custom' THEN 'Thiết kế / Sáng tạo'
 WHEN 'Pitch' THEN 'Pitch / Startup' WHEN 'Debate' THEN 'Debate / MUN'
 WHEN 'Research' THEN 'Research / Paper' ELSE "categoryType" END;
UPDATE "Announcement" a SET "recipientIds"=ARRAY(SELECT "userId" FROM "TeamMember" m WHERE m."competitionId"=a."competitionId") WHERE a.round NOT LIKE 'judge-draft/%';
UPDATE "Announcement" SET "recipientCount"=cardinality("recipientIds");

-- CreateIndex
CREATE UNIQUE INDEX "JudgeRound_competitionRoundId_key" ON "JudgeRound"("competitionRoundId");

-- CreateIndex
CREATE UNIQUE INDEX "JudgeSubmission_sourceSubmissionId_key" ON "JudgeSubmission"("sourceSubmissionId");

-- CreateIndex
CREATE INDEX "JudgeSubmission_roundId_revisionStatus_idx" ON "JudgeSubmission"("roundId", "revisionStatus");

-- CreateIndex
CREATE UNIQUE INDEX "Submission_teamId_roundId_versionNumber_key" ON "Submission"("teamId", "roundId", "versionNumber");

-- AddForeignKey
ALTER TABLE "JudgeRound" ADD CONSTRAINT "JudgeRound_competitionRoundId_fkey" FOREIGN KEY ("competitionRoundId") REFERENCES "Round"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JudgeSubmission" ADD CONSTRAINT "JudgeSubmission_sourceSubmissionId_fkey" FOREIGN KEY ("sourceSubmissionId") REFERENCES "Submission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
