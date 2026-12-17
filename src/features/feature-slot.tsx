import { T } from "@/ui/i18n";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import type { Context } from "./registry";
export function Banner({ competitionId }: Context) {
  return (
    <Link className="row panel" href={"/feature-demo?id=" + competitionId}>
      <Sparkles size={16} /> <T s={"Explore feature demo →"} />
    </Link>
  );
}
export function Tab({ competitionId }: Context) {
  return (
    <>
      <h2>
        <T s={"Feature demo"} />
      </h2>
      <Banner competitionId={competitionId} />
    </>
  );
}
export function Panel({ title }: { title: string }) {
  return (
    <aside className="panel">
      <h3 className="row">
        <Sparkles size={16} /> <T s={"Organizer AI · Manual mode"} />
      </h3>
      <p>
        {title || "Competition draft"} <T s={"· Enter details below"} />
      </p>
    </aside>
  );
}
