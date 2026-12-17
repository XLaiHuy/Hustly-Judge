import { db } from "@/lib/db";
import { current } from "@/lib/session";
import { notFound } from "next/navigation";
import Profile from "@/ui/profile";
import type { Params } from "@/lib/forms";
export default async function Page({ params }: Params) {
  const { id } = await params;
  const owner = (await current())?.id === id;
  const u = await db.user.findUnique({
    where: { id },
    select: { name: true, profile: true },
  });
  if (!u) notFound();
  const teams = await db.team.findMany({
    where: { members: { some: { userId: id } }, application: { isNot: null } },
    include: { competition: true, application: true },
  });
  const projects = await db.project.findMany({
    where: {
      OR: [
        { ownerId: id },
        {
          roles: {
            some: {
              applications: { some: { userId: id, status: "ACCEPTED" } },
            },
          },
        },
      ],
      ...(owner ? {} : { info: { path: ["privacy"], equals: "Public" } }),
    },
  });
  const hosted = await db.competition.findMany({
    where: { ownerId: id, status: { not: "DRAFT" } },
  });
  return (
    <Profile
      id={id}
      owner={owner}
      initial={{ ...(u.profile as object), name: u.name }}
      projects={projects}
      events={[
        ...hosted,
        ...teams.map((t) => ({
          ...t.competition,
          award: t.application?.award,
        })),
      ]}
    />
  );
}
