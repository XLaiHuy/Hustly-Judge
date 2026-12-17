-- CreateTable
CREATE TABLE "JudgeRound" (
    "id" TEXT NOT NULL,
    "competitionId" TEXT,
    "name" TEXT NOT NULL,
    "categoryType" TEXT NOT NULL,
    "allowedInputs" TEXT[] DEFAULT ARRAY['pdf_text']::TEXT[],
    "topN" INTEGER NOT NULL DEFAULT 8,
    "rubricJson" JSONB NOT NULL,
    "personasJson" JSONB NOT NULL DEFAULT '[]',
    "quickPicksJson" JSONB NOT NULL DEFAULT '[]',
    "quickPickToken" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JudgeRound_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JudgeSubmission" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "teamName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL DEFAULT 'synthetic',
    "rawText" TEXT NOT NULL,
    "demoUrl" TEXT,
    "repoUrl" TEXT,
    "webProbeJson" JSONB,
    "repoInspectJson" JSONB,
    "embeddingJson" JSONB,
    "extractionStatus" TEXT NOT NULL DEFAULT 'ok',
    "missingCriteria" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "similarRefsJson" JSONB NOT NULL DEFAULT '[]',
    "triageReasons" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "triagePriority" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JudgeSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvidenceChunk" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "pageNumber" INTEGER NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "chunkKey" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "embeddingJson" JSONB,

    CONSTRAINT "EvidenceChunk_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JudgeReview" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "aiScoresJson" JSONB NOT NULL,
    "humanScoresJson" JSONB,
    "totalScore" DOUBLE PRECISION NOT NULL,
    "aiFeedback" TEXT NOT NULL,
    "humanFeedback" TEXT,
    "decision" TEXT NOT NULL DEFAULT 'pending',
    "optInShowcase" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JudgeReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StressTestRun" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "teamDraftText" TEXT NOT NULL,
    "demoUrl" TEXT,
    "repoUrl" TEXT,
    "poolCountSnapshot" INTEGER NOT NULL,
    "verdictJson" JSONB NOT NULL,
    "historyJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StressTestRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ThemeClusterStat" (
    "id" TEXT NOT NULL,
    "roundId" TEXT NOT NULL,
    "criterionName" TEXT NOT NULL,
    "issueSummary" TEXT NOT NULL,
    "affectedCount" INTEGER NOT NULL,
    "totalChecked" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ThemeClusterStat_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JudgeRound_quickPickToken_key" ON "JudgeRound"("quickPickToken");

-- CreateIndex
CREATE UNIQUE INDEX "JudgeReview_submissionId_key" ON "JudgeReview"("submissionId");

-- AddForeignKey
ALTER TABLE "JudgeSubmission" ADD CONSTRAINT "JudgeSubmission_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "JudgeRound"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceChunk" ADD CONSTRAINT "EvidenceChunk_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "JudgeSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JudgeReview" ADD CONSTRAINT "JudgeReview_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "JudgeSubmission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StressTestRun" ADD CONSTRAINT "StressTestRun_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "JudgeRound"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ThemeClusterStat" ADD CONSTRAINT "ThemeClusterStat_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "JudgeRound"("id") ON DELETE CASCADE ON UPDATE CASCADE;
