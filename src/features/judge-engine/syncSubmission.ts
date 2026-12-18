import { db } from "@/lib/db";
import { fail } from "@/lib/session";
import { notify } from "@/lib/notify";
import { Prisma, type JudgeRound } from "@prisma/client";
import { comparePool, extractEvidence } from "./evidenceEngine";
import {
  aiJudgeEvaluate,
  buildShowcase,
  probeSummary,
} from "./judgeOrchestrator";
import { webProbe } from "./webProbe";
import { inspectGithub } from "./githubInspector";
import { category, flagsFor, presets, rubric, total } from "./contracts";
export async function ensureRound(id: string) {
  const r = await db.round.findUniqueOrThrow({
    where: { id },
    include: { competition: { select: { type: true } }, judgeRound: true },
  });
  if (r.judgeRound) return r.judgeRound;
  const categoryType = category.catch("Hackathon").parse(r.competition.type);
  const p = presets[categoryType];
  return db.judgeRound.upsert({
    where: { competitionRoundId: id },
    update: {},
    create: {
      competitionRoundId: id,
      name: r.name,
      competitionId: r.competitionId,
      categoryType,
      allowedInputs: p.allowedInputs,
      rubricJson: p.rubric,
      quickPicksJson: p.quickPicks,
      personasJson: p.rubric.slice(0, 3).map((c) => c.name),
      quickPickToken: crypto.randomUUID(),
    },
  });
}
export function dossier(text: string) {
  const lines = text
    .split(/[\n\f]+|(?<=[.!?])\s+/)
    .map((v) => v.trim())
    .filter(Boolean);
  const headings = [
    /^(?:bài toán|vấn đề|problem|insight)/i,
    /^(?:giải pháp|solution|approach)/i,
    /^(?:dẫn chứng|bằng chứng|evidence|results?)/i,
    /^(?:kế hoạch|plan|roadmap)/i,
  ];
  const sections: string[][] = [[], [], [], []];
  let current = 0;
  for (const line of lines) {
    const name = line.replace(/^(?:#+|\d+[.)])\s*/, "");
    const index = headings.findIndex((pattern) => pattern.test(name));
    if (index >= 0) current = index;
    sections[current].push(line);
  }
  const structured = sections.filter((a) => a.length).length >= 3;
  const section = (i: number) =>
    structured
      ? sections[i].join(" ")
      : lines
          .slice(
            Math.ceil((i * lines.length) / 4),
            Math.ceil(((i + 1) * lines.length) / 4),
          )
          .join(" ");
  return {
    problem: section(0),
    solution: section(1),
    evidence: section(2),
    plan: section(3),
  };
}
export async function analyzeSubmission(
  round: JudgeRound,
  b: {
    teamName: string;
    title: string;
    text: string;
    file?: File;
    demoUrl?: string;
    repoUrl?: string;
    slideOrDriveUrl?: string;
  },
) {
  if (b.repoUrl && !round.allowedInputs.includes("github_repo"))
    fail("GitHub is only available for Hackathon", 400);
  const criteria = rubric.parse(round.rubricJson);
  const [doc, probe, repo] = await Promise.all([
    extractEvidence(b.text, b.file),
    b.demoUrl ? webProbe(b.demoUrl) : null,
    b.repoUrl ? inspectGithub(b.repoUrl) : null,
  ]);
  const [result, { refs }, showcaseSummaryJson] = await Promise.all([
    aiJudgeEvaluate(doc, criteria, round, {
      repo,
      hasDemo: Boolean(b.demoUrl),
      link: probeSummary(probe),
      broken: probe?.isBrokenOrStatic,
      vision: probe?.visionSummary,
      slides: b.slideOrDriveUrl,
    }),
    comparePool(round.id, doc.rawText, doc.embeddingJson, false, b.teamName),
    buildShowcase(doc.rawText),
  ]);
  const values = result.scores.map((s) => s.score);
  const flags = [];
  if (result.missingCriteria.length) flags.push("missing_evidence");
  if (probe?.isBrokenOrStatic) flags.push("broken_demo");
  if (refs.length) flags.push("similar_content");
  if (Math.max(...values) - Math.min(...values) >= 3)
    flags.push("score_variance");
  return {
    roundId: round.id,
    title: b.title,
    teamName: b.teamName,
    rawText: doc.rawText,
    structuredDossierJson: result.dossier ?? dossier(doc.rawText),
    demoUrl: b.demoUrl,
    repoUrl: b.repoUrl,
    slideOrDriveUrl: b.slideOrDriveUrl,
    embeddingJson: doc.embeddingJson,
    chunks: { create: doc.chunks },
    webProbeJson: probe ? JSON.parse(JSON.stringify(probe)) : undefined,
    repoInspectJson: repo ?? undefined,
    missingCriteria: result.missingCriteria,
    extractionStatus: result.missingCriteria.length ? "partial_missing" : "ok",
    similarRefsJson: refs,
    ...flagsFor(flags),
    review: {
      create: {
        showcaseSummaryJson,
        aiMode: result.mode,
        aiProvider: result.provider,
        aiModeReason: result.reason,
        aiCriteriaDetailsJson: result.details,
        aiScoresJson: result.scores,
        aiFeedback: result.feedback,
        totalScore: total(criteria, values),
      },
    },
  };
}
export async function syncSubmissionToJudgeDesk(submissionId: string) {
  const sub = await db.submission.findUniqueOrThrow({
    where: { id: submissionId },
    include: { team: true, judgeSubmission: { select: { id: true } } },
  });
  if (sub.judgeSubmission || sub.revisionStatus === "superseded")
    return sub.judgeSubmission;
  const round = await ensureRound(sub.roundId);
  const [header, data] = sub.file.split(",");
  const ext = header.includes("pdf")
    ? "pdf"
    : header.includes("wordprocessingml")
      ? "docx"
      : header.includes("text/plain")
        ? "txt"
        : null;
  const file =
    data && ext
      ? new File([Buffer.from(data, "base64")], "submission." + ext)
      : undefined;
  const info = {
    teamName: sub.team.name,
    title: sub.team.name + " · " + round.name,
    text:
      sub.notes ||
      sub.link ||
      sub.demoUrl ||
      sub.repoUrl ||
      sub.slideOrDriveUrl ||
      "[attachment]",
    demoUrl: sub.demoUrl,
    repoUrl: round.allowedInputs.includes("github_repo")
      ? sub.repoUrl
      : undefined,
    slideOrDriveUrl: sub.slideOrDriveUrl,
  };
  let analysis;
  try {
    analysis = await analyzeSubmission(round, { ...info, file });
  } catch (e) {
    if (!file || !(e instanceof Response) || e.status !== 400) throw e;
    analysis = await analyzeSubmission(round, info);
    analysis.extractionStatus = "unreadable";
  }
  return db.$transaction(
    async (tx) => {
      const latest = await tx.submission.findUniqueOrThrow({
        where: { id: submissionId },
      });
      if (latest.revisionStatus === "superseded") return null;
      await tx.judgeSubmission.updateMany({
        where: {
          roundId: round.id,
          teamId: sub.teamId,
          versionNumber: { lt: sub.versionNumber },
        },
        data: { revisionStatus: "superseded", reopenedForResubmit: false },
      });
      if (sub.score != null) analysis.review.create.totalScore = sub.score;
      return tx.judgeSubmission.upsert({
        where: { sourceSubmissionId: sub.id },
        update: {},
        create: {
          ...analysis,
          sourceType: "official",
          sourceSubmissionId: sub.id,
          teamId: sub.teamId,
          ownerUserId: sub.team.userId,
          versionNumber: sub.versionNumber,
          revisionStatus: latest.revisionStatus,
          teamConsentStatus: sub.teamOptInShowcase ? "approved" : "none",
          review: {
            create: {
              ...analysis.review.create,
              humanFeedback: sub.feedback,
              decision: sub.advancing ? "selected_top_n" : "pending",
            },
          },
        },
        select: { id: true },
      });
    },
    { isolationLevel: "Serializable" },
  );
}
export async function syncReviewToSubmission(
  judgeSubmissionId: string,
  tx: Prisma.TransactionClient,
) {
  const row = await tx.judgeSubmission.update({
    where: { id: judgeSubmissionId, revisionStatus: { not: "superseded" } },
    data: { revisionStatus: "locked", reopenedForResubmit: false },
    include: { review: true },
  });
  if (!row.sourceSubmissionId || !row.review) return;
  const { totalScore, decision, humanFeedback } = row.review;
  const advancing = decision === "selected_top_n";
  const prev = await tx.submission.findUniqueOrThrow({
    where: { id: row.sourceSubmissionId },
    select: { score: true, feedback: true, advancing: true },
  });
  const changed =
    prev.score !== totalScore ||
    (prev.feedback ?? "") !== (humanFeedback ?? "") ||
    prev.advancing !== advancing;
  const sub = await tx.submission.update({
    where: {
      id: row.sourceSubmissionId,
      revisionStatus: { not: "superseded" },
    },
    data: {
      score: totalScore,
      feedback: humanFeedback,
      advancing,
      revisionStatus: "locked",
      reopenedForResubmit: false,
    },
    include: { team: { include: { members: true } }, round: true },
  });
  if (!changed) return;
  await notify(
    tx,
    sub.team.members.map((m) => m.userId),
    sub.round.name + " · " + totalScore + "/100 · " + (humanFeedback ?? ""),
    "/competition/" + sub.round.competitionId + "/pool?tab=rounds",
  );
}
