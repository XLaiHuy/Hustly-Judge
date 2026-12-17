import { z } from "zod";
import { db } from "@/lib/db";
import { handle, fail } from "@/lib/session";
import {
  flagsFor,
  assessment,
  score,
  scoreValues,
  links,
  label,
  rubric,
  total,
  picks,
} from "@/features/judge-engine/contracts";
import { managed, params, payload } from "@/features/judge-engine/server";
import {
  comparePool,
  extractEvidence,
} from "@/features/judge-engine/evidenceEngine";
import {
  aiJudgeEvaluate,
  probeSummary,
} from "@/features/judge-engine/judgeOrchestrator";
import { webProbe } from "@/features/judge-engine/webProbe";
import { inspectGithub } from "@/features/judge-engine/githubInspector";

export function GET(req: Request) {
  return handle(async () => {
    const p = params(req);
    if (p.has("showcase")) {
      const competitionId = label.parse(p.get("competitionId"));
      const items = await db.judgeSubmission.findMany({
        where: {
          round: { competitionId },
          review: { decision: "selected_top_n", optInShowcase: true },
        },
        select: {
          id: true,
          teamName: true,
          title: true,
          rawText: true,
          demoUrl: true,
          round: { select: { categoryType: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
      });
      return {
        items: items.map(({ rawText, demoUrl, ...s }) => ({
          ...s,
          summary: rawText.slice(0, 320),
          demoUrl: demoUrl && /^https?:\/\//i.test(demoUrl) ? demoUrl : null,
        })),
      };
    }
    const round = await managed(p.get("roundId") || undefined);
    const search = p.get("search") || p.get("q") || "";
    const flag = p.get("flag");
    const rows = await db.judgeSubmission.findMany({
      where: { roundId: round.id },
      orderBy: [{ triagePriority: "desc" }, { createdAt: "desc" }],
      omit: { embeddingJson: true },
      include: {
        chunks: {
          omit: { embeddingJson: true },
          orderBy: [{ pageNumber: "asc" }, { chunkIndex: "asc" }],
        },
        review: true,
      },
    });
    const criteria = rubric.parse(round.rubricJson);
    for (const { review } of rows) {
      if (review)
        review.totalScore = total(
          criteria,
          scoreValues(
            criteria,
            z.array(assessment).parse(review.aiScoresJson),
            z
              .record(z.string(), score)
              .nullable()
              .parse(review.humanScoresJson),
          ),
        );
    }
    const sorted = rows
      .map((s) => s.review?.totalScore ?? 0)
      .sort((a, b) => b - a);
    const cutoff = sorted[round.topN - 1];
    const submissions = rows
      .map((s) => {
        if (
          cutoff != null &&
          Math.abs((s.review?.totalScore ?? 0) - cutoff) <= 3 &&
          !s.triageReasons.includes("borderline_top_n")
        )
          s.triageReasons.push("borderline_top_n");
        return s;
      })
      .filter(
        (s) =>
          (!flag ||
            flag === "all" ||
            s.triageReasons.includes(flag) ||
            (flag === "missing" &&
              s.triageReasons.some((x) =>
                ["missing_evidence", "broken_demo"].includes(x),
              ))) &&
          (s.teamName + " " + s.title)
            .toLowerCase()
            .includes(search.toLowerCase()),
      );
    return { submissions };
  });
}
const schema = z.object({
  roundId: label.optional(),
  teamName: label,
  title: label,
  text: z.string().optional(),
  rawText: z.string().optional(),
  ...links,
});
export function POST(req: Request) {
  return handle(async () => {
    const { data, file } = await payload(req);
    const { teamName, title, roundId, demoUrl, repoUrl, text, rawText } =
      schema.parse(data);
    const round = await managed(roundId);
    if (repoUrl && !round.allowedInputs.includes("github_repo"))
      fail("Vòng này không đọc GitHub", 400);
    const criteria = rubric.parse(round.rubricJson);
    const [doc, probe, repo] = await Promise.all([
      extractEvidence(text ?? rawText ?? "", file),
      demoUrl ? webProbe(demoUrl) : null,
      repoUrl ? inspectGithub(repoUrl) : null,
    ]);
    const [result, { refs }] = await Promise.all([
      aiJudgeEvaluate(doc, criteria, {
        link: probeSummary(probe),
        repo,
        notes: picks.parse(round.quickPicksJson).filter((q) => q.selected),
      }),
      comparePool(round.id, doc.rawText, doc.embeddingJson, false, teamName),
    ]);
    const values = result.scores.map((x) => x.score);
    const reasons = [];
    if (result.missingCriteria.length) reasons.push("missing_evidence");
    if (probe?.isBrokenOrStatic) reasons.push("broken_demo");
    if (refs.length) reasons.push("similar_content");
    if (Math.max(...values) - Math.min(...values) >= 3)
      reasons.push("score_variance");
    const submission = await db.judgeSubmission.create({
      data: {
        roundId: round.id,
        teamName,
        title,
        demoUrl,
        repoUrl,
        rawText: doc.rawText,
        embeddingJson: doc.embeddingJson,
        chunks: { create: doc.chunks },
        webProbeJson: probe ? JSON.parse(JSON.stringify(probe)) : undefined,
        repoInspectJson: repo ?? undefined,
        extractionStatus: result.missingCriteria.length
          ? "partial_missing"
          : "ok",
        missingCriteria: result.missingCriteria,
        similarRefsJson: refs,
        ...flagsFor(reasons),
        review: {
          create: {
            aiScoresJson: result.scores,
            aiFeedback: result.feedback,
            totalScore: total(criteria, values),
          },
        },
      },
      select: { id: true, review: true },
    });
    return {
      submission,
      mode: result.mode,
      provider: result.provider,
      reason: result.reason,
    };
  });
}
