import { db } from "@/lib/db";
import { current } from "@/lib/session";
import { notFound, redirect } from "next/navigation";
import type { Params } from "@/lib/forms";
import Dashboard from "@/ui/dashboard";
export default async function Page({ params }: Params) {
  const { id } = await params,
    u = await current();
  if (!u) redirect("/auth/login?callbackUrl=/organizer/competitions/" + id);
  const c = await db.competition.findFirst({
    where: {
      id,
      OR: [{ ownerId: u.id }, { access: { some: { userId: u.id } } }],
    },
    include: {
      access: { include: { user: { select: { name: true } } } },
      teams: {
        include: {
          members: { include: { user: { select: { name: true } } } },
          application: true,
          submissions: {
            where: { revisionStatus: { not: "superseded" } },
            orderBy: { createdAt: "desc" },
          },
        },
      },
      rounds: { include: { judgeRound: { select: { id: true, topN: true } } } },
      announcements: {
        where: { NOT: { round: { startsWith: "judge-draft/" } } },
        omit: { recipientIds: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!c) notFound();
  if (c.status === "DRAFT") redirect("/create-competition?draft=" + id);
  return (
    <Dashboard
      c={c}
      role={
        u.id === c.ownerId
          ? "OWNER"
          : c.access.find((a) => a.userId === u.id)?.role
      }
    />
  );
}
