import { z } from "zod";
import { db } from "@/lib/db";
import { fail, handle } from "@/lib/session";
import {
  category,
  label,
  picks,
  presets,
  rubric,
} from "@/features/judge-engine/contracts";
import { params, payload, publicRound } from "@/features/judge-engine/server";
import {
  requireJudgeAccess,
  requireCompetitionAccess,
} from "@/features/judge-engine/accessControl";
import { indexBrief } from "@/features/judge-engine/ragEngine";
import { rubricCompiler } from "@/features/judge-engine/judgeOrchestrator";
export function GET(req: Request) {
  return handle(async () => {
    const p = params(req),
      id = p.get("id") || p.get("roundId") || undefined;
    if (p.has("desk")) {
      const { round, role } = await requireJudgeAccess(label.parse(id), "view");
      return { round, role };
    }
    const rows = await db.judgeRound.findMany({
      where: {
        id,
        competitionId: p.get("competitionId") || undefined,
        competitionRoundId: p.get("competitionRoundId") || undefined,
      },
      orderBy: { createdAt: "asc" },
    });
    const rounds = rows.map(publicRound);
    return { rounds, round: rounds[0] ?? null };
  });
}
const schema = z.object({
  roundId: label.optional(),
  competitionId: label.optional(),
  competitionRoundId: label.optional(),
  name: label.optional(),
  preset: category.optional(),
  categoryType: category.optional(),
  topN: z.number().int().positive().max(1000).optional(),
  rubric: rubric.optional(),
  quickPicks: picks.optional(),
  generate: z.boolean().optional(),
  preview: z.boolean().optional(),
  briefText: z.string().max(150000).optional(),
  briefTitle: label.optional(),
  showcasePublished: z.boolean().optional(),
});
export function POST(req: Request) {
  return handle(async () => {
    const { data, file } = await payload(req);
    const b = schema.parse(data);
    // Switching a preset does not read or edit the brief's embedding vectors.
    const presetOnly = Boolean(
      b.preset && b.roundId && !file?.size && Object.keys(b).length === 2,
    );
    const old = b.roundId
      ? ((await db.judgeRound.findUnique({
          where: { id: b.roundId },
          omit: { briefChunksJson: presetOnly },
        })) ?? fail("Round not found", 404))
      : null;
    const competitionId = (old ? old.competitionId : b.competitionId) ?? fail();
    await requireCompetitionAccess(competitionId, "manage");
    const real =
      (await db.round.findFirst({
        where: {
          id: b.competitionRoundId ?? old?.competitionRoundId ?? undefined,
          competitionId,
        },
        orderBy: { deadline: "asc" },
      })) ?? fail("Round not found", 404);
    if (old?.competitionRoundId && real.id !== old.competitionRoundId)
      fail("Round mismatch", 409);
    const categoryType =
      b.preset ??
      b.categoryType ??
      category.parse(old?.categoryType ?? "Hackathon");
    const preset = presets[categoryType],
      reset = !old || b.preset || categoryType !== old.categoryType;
    const rubricJson =
      b.rubric ?? (reset ? preset.rubric : rubric.parse(old!.rubricJson));
    const brief =
      file?.size || b.briefText?.trim()
        ? await indexBrief(b.briefText ?? "", file)
        : b.briefText === ""
          ? { briefText: "", briefChunksJson: [] }
          : undefined;
    const result = b.generate
      ? await rubricCompiler(
          categoryType,
          rubricJson,
          brief?.briefText ?? old?.briefText ?? "",
        )
      : null;
    const common = {
      categoryType,
      competitionRoundId: real.id,
      allowedInputs: preset.allowedInputs,
      rubricJson,
      quickPicksJson:
        result?.compiled.quickPicks ??
        b.quickPicks ??
        (reset ? preset.quickPicks : picks.parse(old!.quickPicksJson)),
      personasJson:
        result?.compiled.personas ?? rubricJson.slice(0, 3).map((c) => c.name),
      topN: b.topN ?? old?.topN ?? 8,
      ...brief,
      briefTitle: b.briefTitle ?? file?.name,
      showcasePublished: b.showcasePublished,
    };
    if (
      old &&
      b.topN &&
      b.topN <
        (await db.judgeReview.count({
          where: {
            decision: "selected_top_n",
            submission: {
              roundId: old.id,
              revisionStatus: { not: "superseded" },
            },
          },
        }))
    )
      fail("Top N below selected count", 409);
    if (b.generate && b.preview && old)
      return {
        round: { ...old, ...common },
        mode: result?.mode,
        provider: result?.provider,
        reason: result?.reason,
      };
    const round = old
      ? await db.judgeRound.update({
          where: { id: old.id, competitionId },
          data: common,
          omit: { briefChunksJson: presetOnly },
        })
      : await db.judgeRound.create({
          data: {
            ...common,
            competitionId,
            name: b.name ?? real.name,
            quickPickToken: crypto.randomUUID(),
          },
        });
    return {
      round,
      mode: result?.mode,
      provider: result?.provider,
      reason: result?.reason,
    };
  });
}
