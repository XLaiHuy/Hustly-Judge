import { T } from "@/ui/i18n";
import { judge } from "@/features/registry";
import { db, withStatus, include } from "@/lib/db";
import { current } from "@/lib/session";
import { redirect } from "next/navigation";
export default async function Page() {
  const u = await current();
  if (!u) redirect("/auth/login?callbackUrl=/organizer");
  const items = (
    await db.competition.findMany({
      where: {
        OR: [{ ownerId: u.id }, { access: { some: { userId: u.id } } }],
      },
      include,
    })
  ).map(withStatus);
  return (
    <main className="wrap stack">
      <h1>
        <T s={"Organizer Dashboard"} />
      </h1>
      <a className="btn alt" href={judge.route}>
        <T s={"Judge Desk"} /> →
      </a>
      {u.role === "ORGANIZER" && (
        <a className="btn" href="/create-competition">
          <T s={"Post a competition"} />
        </a>
      )}
      {["DRAFT", "Open", "Upcoming", "Ongoing", "Completed"].map((status) => (
        <section className="stack" key={status}>
          <h2>
            <T s={status} /> · {items.filter((x) => x.status === status).length}
          </h2>
          {items
            .filter((x) => x.status === status)
            .map((x) => (
              <a
                className="panel"
                key={x.id}
                href={
                  (status === "DRAFT"
                    ? "/create-competition?draft="
                    : "/organizer/competitions/") + x.id
                }
              >
                {x.title} ·{" "}
                <T s={x.ownerId === u.id ? "Owner" : "Shared access"} />
              </a>
            ))}
        </section>
      ))}
    </main>
  );
}
