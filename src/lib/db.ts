import { PrismaClient, type Prisma } from "@prisma/client";
const globalDB = globalThis as typeof globalThis & { db?: PrismaClient };
export const db = (globalDB.db ??= new PrismaClient());
export const include = {
  rounds: { orderBy: { deadline: "asc" } },
  teams: {
    select: { id: true, name: true, _count: { select: { members: true } } },
  },
  _count: { select: { matches: true } },
} as const;

export type Item = Prisma.CompetitionGetPayload<{ include: typeof include }>;
export function withStatus(item: Item): Item {
  if (
    item.status === "Upcoming" &&
    new Date((item.info as any).appStart + ":00+07:00") <= new Date()
  )
    item.status = "Open";
  if (!["Open", "Ongoing"].includes(item.status) || item.deadline > new Date())
    return item;
  return {
    ...item,
    status: item.rounds.some((r) => r.deadline > new Date())
      ? "Ongoing"
      : "Completed",
  };
}
export async function list() {
  const rows = await db.competition.findMany({
    where: { status: { not: "DRAFT" } },
    include,
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
  });
  const priority = ["Open", "Upcoming", "Ongoing", "Completed"];
  return rows
    .map(withStatus)
    .sort((a, b) => priority.indexOf(a.status) - priority.indexOf(b.status));
}
export async function detail(id: string) {
  const row = await db.competition.findUnique({ where: { id }, include });
  return row?.status === "DRAFT" ? null : row && withStatus(row);
}
