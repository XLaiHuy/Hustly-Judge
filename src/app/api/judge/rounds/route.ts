import { z } from "zod";
import { db } from "@/lib/db";
import { body, fail, handle } from "@/lib/session";
import {
  category,
  label,
  picks,
  presets,
  rubric,
} from "@/features/judge-engine/contracts";
import {
  managed,
  owner,
  params,
  publicRound,
} from "@/features/judge-engine/server";
import { rubricCompiler } from "@/features/judge-engine/judgeOrchestrator";

export function GET(req: Request) {
  return handle(async () => {
    const p = params(req),
      id = p.get("id") || p.get("roundId");
    if (p.has("desk")) return { round: await managed(id || undefined) };
    const rounds = await db.judgeRound.findMany({
      where: {
        id: id || undefined,
        competitionId: p.get("competitionId") || undefined,
      },
      orderBy: { createdAt: "desc" },
    });
    return {
      rounds: rounds.map(publicRound),
      round: rounds[0] ? publicRound(rounds[0]) : null,
    };
  });
}
const schema = z.object({
  roundId: label.optional(),
  competitionId: label.optional(),
  name: label.optional(),
  preset: category.optional(),
  categoryType: category.optional(),
  topN: z.number().int().positive().max(1000).optional(),
  rubric: rubric.optional(),
  quickPicks: picks.optional(),
  generate: z.boolean().optional(),
});
export function POST(req: Request) {
  return handle(async () => {
    const data = schema.parse(await body(req));
    const create = !data.roundId && data.competitionId;
    const old = create ? null : await managed(data.roundId);
    const competitionId = old?.competitionId ?? data.competitionId ?? fail();
    if (!old) await owner(competitionId);
    const categoryType =
      data.preset ??
      data.categoryType ??
      category.parse(old?.categoryType ?? "Hackathon");
    const preset = presets[categoryType as keyof typeof presets];
    const rubricJson =
      data.rubric ??
      (data.preset || !old ? preset?.rubric : rubric.parse(old.rubricJson)) ??
      fail("Thiếu barem", 400);
    const changed =
      !old ||
      JSON.stringify(rubric.parse(old.rubricJson)) !==
        JSON.stringify(rubricJson);
    const result =
      changed || data.generate
        ? await rubricCompiler(categoryType, rubricJson)
        : null;
    const quickPicksJson =
      data.quickPicks ??
      (data.generate || (data.rubric && changed)
        ? result?.compiled.quickPicks
        : undefined) ??
      (data.preset || !old ? preset?.quickPicks : undefined) ??
      picks.parse(old?.quickPicksJson ?? []);
    const common = {
      categoryType,
      rubricJson,
      quickPicksJson,
      personasJson:
        result?.compiled.personas ?? z.array(label).parse(old?.personasJson),
      topN: data.topN ?? old?.topN ?? 8,
      allowedInputs:
        categoryType === "Hackathon"
          ? ["pdf_text", "web_url", "github_repo"]
          : ["pdf_text", "web_url"],
    };
    const round = old
      ? await db.judgeRound.update({ where: { id: old.id }, data: common })
      : await db.judgeRound.create({
          data: {
            ...common,
            competitionId,
            name: data.name ?? categoryType,
            quickPickToken: crypto.randomUUID(),
          },
        });
    return { round, mode: result?.mode, reason: result?.reason };
  });
}
