import { db } from "@/lib/db";
import { current, fail, body } from "@/lib/session";
import { picks, rubric } from "./contracts";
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
export async function owner(competitionId: string | null) {
  const user = (await current()) ?? fail("Vui lòng đăng nhập", 401);
  if (
    !competitionId ||
    !(await db.competition.findFirst({
      where: { id: competitionId, ownerId: user.id },
      select: { id: true },
    }))
  )
    fail();
}
export async function managed(id?: string) {
  const round = await roundById(id);
  await owner(round.competitionId);
  return round;
}
export function publicRound(r: JudgeRound) {
  return {
    id: r.id,
    name: r.name,
    competitionId: r.competitionId,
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
): Promise<{ data: Record<string, unknown>; file?: File }> {
  if (req.headers.get("sec-fetch-site") === "cross-site") fail();
  if (Number(req.headers.get("content-length")) > 12 * 1024 * 1024)
    fail("Tệp quá lớn", 413);
  if (req.headers.get("content-type")?.includes("multipart/form-data")) {
    const { file, ...data } = Object.fromEntries(await req.formData());
    return { data, file: file instanceof File ? file : undefined };
  }
  return { data: await body(req) };
}
export async function clusters(round: JudgeRound) {
  const rows = await db.judgeSubmission.findMany({
    where: { roundId: round.id },
    select: {
      teamName: true,
      missingCriteria: true,
      triageReasons: true,
      review: { select: { humanScoresJson: true, aiScoresJson: true } },
    },
    orderBy: { createdAt: "asc" },
  });
  const teams = [
    ...new Map(rows.map((s) => [s.teamName.trim().toLowerCase(), s])).values(),
  ];
  if (teams.length < 5) return [];
  const stats = rubric.parse(round.rubricJson).map(({ name }) => {
    const affectedCount = teams.filter((s) => {
      const human = s.review?.humanScoresJson;
      const ai = s.review?.aiScoresJson;
      const low =
        human &&
        typeof human === "object" &&
        !Array.isArray(human) &&
        Object.hasOwn(human, name)
          ? Number(human[name]) <= 2
          : Array.isArray(ai) &&
            ai.some(
              (a) =>
                a &&
                typeof a === "object" &&
                !Array.isArray(a) &&
                a.name === name &&
                Number(a.score) <= 2,
            );
      return (
        low ||
        s.missingCriteria.includes(name) ||
        (name === "Prototype" && s.triageReasons.includes("broken_demo"))
      );
    }).length;
    return {
      roundId: round.id,
      criterionName: name,
      issueSummary:
        name === "Prototype"
          ? "Kiểm tra đường dẫn và khả năng tương tác của bản demo."
          : "Bổ sung dẫn chứng cho " + name + ".",
      affectedCount,
      totalChecked: teams.length,
    };
  });
  return db.$transaction(
    async (tx) => {
      await tx.themeClusterStat.deleteMany({ where: { roundId: round.id } });
      await tx.themeClusterStat.createMany({ data: stats });
      return tx.themeClusterStat.findMany({
        where: { roundId: round.id },
        orderBy: { affectedCount: "desc" },
      });
    },
    { isolationLevel: "Serializable" },
  );
}
