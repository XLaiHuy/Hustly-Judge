import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { current } from "@/lib/session";
import { getCompetitionRole } from "@/features/judge-engine/accessControl";
import samples from "../../../../prisma/judge-samples.json";
import styles from "./deck.module.css";

export default async function SampleDeck({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const paper = samples.policy.find((x) => x.id === id);
  const item =
    paper ?? [...samples.cases, ...samples.startup].find((x) => x.id === id);
  if (!item) notFound();
  const round = await db.judgeRound.findUnique({
    where: {
      id: paper
        ? "policy-2026"
        : id.startsWith("startup-")
          ? "startup-2026"
          : "case-2026",
    },
    select: { showcasePublished: true, competitionId: true },
  });
  if (!round?.competitionId) notFound();
  if (!round.showcasePublished) {
    const user = await current();
    const role =
      user && (await getCompetitionRole(round.competitionId, user.id));
    if (!role || role === "VIEWER") notFound();
  }
  const headings = paper
    ? ["Lập trường", "Đề xuất", "Phản biện", "Điều kiện thực thi"]
    : ["Bài toán", "Giải pháp", "Kết quả thử nghiệm", "Kế hoạch"];
  return (
    <main className={styles.deck} lang="vi">
      <header>
        <small>{item.team} · Dữ liệu mô phỏng</small>
        <h1>{item.title}</h1>
        {paper && (
          <p>
            <a href={paper.source} target="_blank" rel="noopener noreferrer">
              Nguồn tham khảo · Liên Hợp Quốc ↗
            </a>
          </p>
        )}
        <nav>
          {headings.map((h, i) => (
            <a key={h} href={"#slide-" + i}>
              {i + 1}. {h}
            </a>
          ))}
        </nav>
      </header>
      {[item.problem, item.solution, item.evidence, item.plan].map((p, i) => (
        <section key={i} id={"slide-" + i}>
          <small>
            {item.team} · 0{i + 1} / 04
          </small>
          <h2>{headings[i]}</h2>
          <p>{p}</p>
        </section>
      ))}
    </main>
  );
}
