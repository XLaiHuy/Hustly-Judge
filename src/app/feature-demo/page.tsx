import { T } from "@/ui/i18n";
import { features } from "@/features/registry";
export default async function Demo({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  return (
    <main className="wrap">
      <h1>
        <T s={"Extension slots"} />
      </h1>
      {features.map((f) => (
        <section key={f.key} className="panel">
          <h2>
            <T s={f.label} />
          </h2>
          <p>
            {f.key} · {id || <T s="No competition selected" />}
          </p>
          <a className="btn" href={f.api}>
            <T s={"Check API health"} />
          </a>
        </section>
      ))}
    </main>
  );
}
