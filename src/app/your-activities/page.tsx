import { db, include, withStatus } from "@/lib/db";
import { current } from "@/lib/session";
import { redirect } from "next/navigation";
import Activities from "@/ui/activities";
export default async function Page() {
  const u = await current();
  if (!u) redirect("/auth/login?callbackUrl=/your-activities");
  const userId = u.id;
  const joined = await db.team.findMany({
    where: { members: { some: { userId } }, application: { isNot: null } },
    include: {
      competition: { include },
      application: { select: { status: true, award: true } },
    },
  });
  const hosted = (
    await db.competition.findMany({
      include,
      where: { OR: [{ ownerId: userId }, { access: { some: { userId } } }] },
    })
  ).map(withStatus);
  const projects = await db.project.findMany({
    where: {
      OR: [
        { ownerId: userId },
        {
          roles: {
            some: { applications: { some: { userId, status: "ACCEPTED" } } },
          },
        },
      ],
    },
  });
  const applications = await db.projectApplication.findMany({
    where: { userId },
    include: { role: { include: { project: true } } },
  });
  for (const t of joined) t.competition = withStatus(t.competition);
  return <Activities {...{ joined, hosted, projects, applications }} />;
}
