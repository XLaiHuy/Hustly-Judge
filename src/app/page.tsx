import { db, list } from "@/lib/db";
import { current } from "@/lib/session";
import Feed from "@/ui/feed";
export const dynamic = "force-dynamic";
export default async function Home() {
  const u = await current();
  const portfolio = u
    ? await db.user.findUnique({
        where: { id: u.id },
        select: {
          projects: { select: { id: true }, take: 1 },
          hosted: {
            where: { status: { not: "DRAFT" } },
            select: { id: true },
            take: 1,
          },
          applications: {
            where: { status: "ACCEPTED" },
            select: { id: true },
            take: 1,
          },
          teams: {
            where: { team: { application: { isNot: null } } },
            select: { teamId: true },
            take: 1,
          },
        },
      })
    : null;
  return <Feed items={await list()} portfolio={portfolio} />;
}
