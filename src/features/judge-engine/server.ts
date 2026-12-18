import { db } from "@/lib/db";
import { fail, body } from "@/lib/session";
import { picks } from "./contracts";
import type { JudgeRound } from "@prisma/client";
export function params(req: Request) {
  return new URL(req.url).searchParams;
}
export async function roundById(id = "hack-2026") {
  return (
    (await db.judgeRound.findUnique({ where: { id } })) ??
    fail("Không tìm thấy vòng chấm", 404)
  );
}
export function publicRound(r: JudgeRound) {
  return {
    id: r.id,
    name: r.name,
    competitionId: r.competitionId,
    competitionRoundId: r.competitionRoundId,
    showcasePublished: r.showcasePublished,
    briefTitle: r.briefTitle,
    topN: r.topN,
    categoryType: r.categoryType,
    allowedInputs: r.allowedInputs,
    rubricJson: r.rubricJson,
    personasJson: r.personasJson,
    quickPicksJson: picks.parse(r.quickPicksJson).filter((q) => q.selected),
  };
}
export async function payload(
  req: Request,
): Promise<{ data: Record<string, unknown>; file?: File; images?: File[] }> {
  if (req.headers.get("sec-fetch-site") === "cross-site") fail();
  if (Number(req.headers.get("content-length")) > 25 * 1024 * 1024)
    fail("Tệp quá lớn", 413);
  if (req.headers.get("content-type")?.includes("multipart/form-data")) {
    const form = await req.formData();
    if (form.getAll("file").length > 1) fail("Invalid attachment", 400);
    const images = form
      .getAll("images")
      .filter((v): v is File => v instanceof File);
    if (
      images.length > 4 ||
      images.some(
        (v) =>
          !/^image\/(png|jpeg|webp)$/.test(v.type) || v.size > 4 * 1024 * 1024,
      )
    )
      fail("Invalid image", 400);
    const { file, ...data } = Object.fromEntries(form);
    for (const k of [
      "history",
      "quickPicks",
      "rubric",
      "generate",
      "preview",
      "showcasePublished",
      "topN",
      "smallPool",
    ])
      if (typeof data[k] === "string") data[k] = JSON.parse(data[k] as string);
    return { data, images, file: file instanceof File ? file : undefined };
  }
  return { data: await body(req) };
}

export async function clusters(round: JudgeRound) {
  const [rows, runs] = await Promise.all([
    db.judgeSubmission.findMany({
      where: {
        round: { competitionId: round.competitionId },
        revisionStatus: { not: "superseded" },
      },
      select: {
        teamId: true,
        teamName: true,
        missingCriteria: true,
        webProbeJson: true,
        review: { select: { aiCriteriaDetailsJson: true } },
      },
    }),
    db.stressTestRun.findMany({
      where: {
        round: { competitionId: round.competitionId },
        teamId: { not: null },
      },
      select: { teamId: true, verdictJson: true },
      orderBy: { createdAt: "desc" },
      distinct: ["teamId", "roundId"],
    }),
  ]);
  const teams = new Set<string>(),
    groups = new Map<string, Set<string>>();
  function add(team: string, name: string, issue: string) {
    const key = JSON.stringify([name, issue]);
    if (!groups.has(key)) groups.set(key, new Set());
    groups.get(key)!.add(team);
  }
  function collect(team: string, details: unknown, probe: unknown) {
    teams.add(team);
    if (Array.isArray(details))
      for (const d of details)
        if (Array.isArray(d?.fatalFlaws))
          for (const flaw of d.fatalFlaws)
            if (typeof flaw === "string" && flaw.trim())
              add(team, d.name, flaw.trim());
    if ((probe as { isBrokenOrStatic?: boolean })?.isBrokenOrStatic)
      add(
        team,
        "Prototype",
        (probe as { isStaticShell?: boolean }).isStaticShell
          ? "Static preview"
          : "Demo unavailable",
      );
  }
  for (const s of rows) {
    const id = s.teamId ?? "external:" + s.teamName.trim().toLowerCase();
    collect(id, s.review?.aiCriteriaDetailsJson, s.webProbeJson);
    for (const name of s.missingCriteria)
      add(id, name, "Missing evidence · " + name);
  }
  for (const s of runs) {
    const v = s.verdictJson as Record<string, unknown>;
    collect(s.teamId!, v.criteriaBreakdown, v.probe);
  }
  // A private quote or a rare issue must never become an announcement.
  return [...groups]
    .filter(([, ids]) => ids.size >= 5)
    .map(([key, ids]) => {
      const [criterionName, issueSummary] = JSON.parse(key);
      return {
        roundId: round.id,
        criterionName,
        issueSummary,
        affectedCount: ids.size,
        totalChecked: teams.size,
      };
    })
    .sort((a, b) => b.affectedCount - a.affectedCount);
}
