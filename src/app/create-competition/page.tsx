import { T } from "@/ui/i18n";
import { db } from "@/lib/db";
import { current } from "@/lib/session";
import { redirect } from "next/navigation";
import Wizard from "@/ui/wizard";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ draft?: string }>;
}) {
  const u = await current();
  if (!u) redirect("/auth/login?callbackUrl=/create-competition");
  if (u.role !== "ORGANIZER")
    return (
      <main className="wrap">
        <T s={"Please sign in with an Organizer account."} />
      </main>
    );
  const drafts = await db.competition.findMany({
    where: { ownerId: u.id, status: "DRAFT" },
    orderBy: { createdAt: "desc" },
  });
  return <Wizard drafts={drafts} id={(await searchParams).draft} />;
}
