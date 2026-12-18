import { cosineSimilarity, embeddings, tfidf } from "@/lib/ai/nvidiaClient";
import { db } from "@/lib/db";
import { fail } from "@/lib/session";
import type { Rubric } from "./contracts";
import JSZip from "jszip";

async function readFile(file: File) {
  if (file.size > 8 * 1024 * 1024) fail("Tệp vượt quá 8 MB", 413);
  const data = Buffer.from(await file.arrayBuffer());
  if (/\.pdf$/i.test(file.name)) {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data });
    try {
      const { pages } = await parser.getText({ pageJoiner: "" });
      return pages.map((p) => p.text).join("\f");
    } finally {
      await parser.destroy();
    }
  }
  if (/\.docx$/i.test(file.name)) {
    // Word has no fixed pagination. Preserve explicit and rendered page boundaries.
    const archive = await JSZip.loadAsync(data);
    const xml = await archive.file("word/document.xml")?.async("string");
    if (!xml) throw Error();
    const boundary = crypto.randomUUID();
    archive.file(
      "word/document.xml",
      xml.replace(
        /<w:(?:br\b[^>]*w:type=["']page["']|lastRenderedPageBreak\b)[^>]*\/>/g,
        "<w:t>" + boundary + "</w:t>",
      ),
    );
    const mammoth = await import("mammoth");
    return (
      await mammoth.extractRawText({
        buffer: await archive.generateAsync({ type: "nodebuffer" }),
      })
    ).value
      .split(boundary)
      .join("\f");
  }
  if (/\.txt$/i.test(file.name)) return data.toString("utf8");
  throw Error();
}
export async function extractEvidence(text: string, file?: File) {
  const rawText = (
    file?.size
      ? await readFile(file).catch(() =>
          fail("Không đọc được PDF, DOCX hoặc TXT", 400),
        )
      : text
  )
    .concat(file?.size && text ? "\n" + text : "")
    .replaceAll("\0", "");
  if (!rawText.trim() || rawText.length > 150000)
    fail("Cần văn bản có thể đọc được, tối đa 150.000 ký tự", 400);
  const chunks = rawText.split("\f").flatMap((page, i) =>
    page
      .split(/\r?\n+/)
      .flatMap((p) => p.trim().match(/[\s\S]{1,1200}/gu) ?? [])
      .map((content, j) => ({
        pageNumber: i + 1,
        chunkIndex: j + 1,
        chunkKey: "p" + (i + 1) + "_" + (j + 1),
        content,
      })),
  );
  if (!chunks.length || chunks.length > 300) fail("Cần từ 1 đến 300 đoạn", 400);
  const [embeddingJson, ...vectors] = await embeddings([
    rawText,
    ...chunks.map((c) => c.content),
  ]);
  return {
    rawText,
    embeddingJson,
    chunks: chunks.map((c, i) => ({ ...c, embeddingJson: vectors[i] })),
  };
}
export type Evidence = Awaited<ReturnType<typeof extractEvidence>>;
const hints: Record<string, string> = {
  "Thực tế": "triển khai tuần API chi phí",
  Insight: "khảo sát phỏng vấn sinh viên hỏi",
  "Tầm nhìn": "doanh thu phát triển mở rộng",
  "Sáng tạo": "khác biệt mới",
  Prototype: "demo giao diện thử nghiệm",
  "Tài chính": "ngân sách doanh thu lợi nhuận",
  "Bằng chứng": "khảo sát nghiên cứu",
};
export async function matchRubric(doc: Evidence, r: Rubric) {
  const queries = r.map((c) => c.name + " " + (hints[c.name] ?? ""));
  const embedded =
    doc.embeddingJson.length !== 512 ? await embeddings(queries) : [];
  const local =
    !embedded.length || embedded[0].length !== doc.embeddingJson.length;
  const vectors = local
    ? tfidf([...queries, ...doc.chunks.map((c) => c.content)])
    : embedded;
  return r.map(({ name }, i) => {
    const ranking = doc.chunks
      .map((chunk, j) => ({
        chunk,
        similarity: cosineSimilarity(
          vectors[i],
          local ? vectors[r.length + j] : chunk.embeddingJson,
        ),
      }))
      .sort((a, b) => b.similarity - a.similarity);
    const { chunk, similarity } = ranking[0];
    const ok = similarity >= (local ? 0.09 : 0.5);
    return {
      name,
      chunkKey: ok ? chunk.chunkKey : null,
      confidence: Math.max(0, similarity),
      pageNumber: ok ? chunk.pageNumber : null,
      snippetText: ok ? chunk.content : null,
    };
  });
}
export async function comparePool(
  roundId: string,
  text: string,
  vector: number[],
  small = false,
  excludeTeam = "",
) {
  const round = await db.judgeRound.findUniqueOrThrow({
    where: { id: roundId },
    select: { competitionId: true },
  });
  const pool = await db.judgeSubmission.findMany({
    where: {
      ...(round.competitionId
        ? { round: { competitionId: round.competitionId } }
        : { roundId }),
      revisionStatus: { not: "superseded" },
      ...(excludeTeam
        ? {}
        : {
            OR: [
              { sourceType: "public_demo" },
              {
                teamConsentStatus: "approved",
                review: { optInShowcase: true },
                round: { showcasePublished: true },
              },
            ],
          }),
    },
    select: { teamName: true, rawText: true, embeddingJson: true },
    orderBy: { createdAt: "desc" },
  });
  const names = new Set([excludeTeam.trim().toLowerCase()]);
  const rows = pool
    .filter((s) => {
      const key = s.teamName.trim().toLowerCase();
      if (names.has(key)) return false;
      names.add(key);
      return true;
    })
    .slice(0, small ? 3 : undefined);
  // Never mix dense provider embeddings with hashed TF-IDF vectors.
  const fallback = tfidf([text, ...rows.map((s) => s.rawText)]);
  const ranked = rows
    .map((s, i) => {
      const v = s.embeddingJson;
      const similarity =
        Array.isArray(v) &&
        v.length === vector.length &&
        vector.length !== 512 &&
        v.every((x) => typeof x === "number")
          ? cosineSimilarity(vector, v as number[])
          : cosineSimilarity(fallback[0], fallback[i + 1]);
      return {
        teamName: s.teamName,
        content: s.rawText.slice(0, 240),
        similarity,
      };
    })
    .sort((a, b) => b.similarity - a.similarity);
  const count = rows.length;
  const best = ranked[0]?.similarity ?? 0;
  return {
    refs: ranked.filter((s) => s.similarity >= 0.78).slice(0, 3),
    similarity:
      count < 5
        ? { kind: "Cliché Radar", count, locked: true }
        : {
            kind: "Crowded Idea Alert",
            count,
            locked: false,
            percent: Math.round(
              (100 * ranked.filter((s) => s.similarity >= 0.65).length) / count,
            ),
            signal:
              best >= 0.82
                ? "Đụng hàng trực diện"
                : best >= 0.65
                  ? "Cùng bài toán, hãy nhấn mạnh điểm khác biệt"
                  : "Chưa thấy ý tưởng gần",
          },
  };
}
