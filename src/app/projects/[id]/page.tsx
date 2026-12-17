import { current } from "@/lib/session";
import { db } from "@/lib/db";
import type { Params } from "@/lib/forms";
import { notFound } from "next/navigation";
import { Project } from "@/ui/projects";
export default async function Page({ params }: Params) {
  const { id } = await params,
    u = await current();
  const p = await db.project.findUnique({
    where: { id },
    include: {
      owner: { select: { name: true } },
      roles: {
        include: {
          applications: { include: { user: { select: { name: true } } } },
        },
      },
    },
  });
  if (!p) notFound();
  const owner = p.ownerId === u?.id;
  if (
    (p.info as any).privacy === "Private" &&
    !owner &&
    !p.roles.some((r) =>
      r.applications.some((a) => a.userId === u?.id && a.status === "ACCEPTED"),
    )
  )
    notFound();
  return (
    <Project
      p={{
        ...p,
        roles: p.roles.map((r) => ({
          ...r,
          left:
            r.needed -
            r.applications.filter((a) => a.status === "ACCEPTED").length,
          applications: r.applications.filter(
            (a) => owner || a.userId === u?.id,
          ),
        })),
      }}
      owner={owner}
    />
  );
}
