import { hasOpenGap } from "./feedback";
import { z } from "zod";
import { score, stripQuestionNumber, type Rubric } from "./contracts";
import type { Evidence } from "./evidenceEngine";
import type { retrieveCompetitionContext } from "./ragEngine";

type Rules = Awaited<ReturnType<typeof retrieveCompetitionContext>>;
const key = (s: string) =>
  s.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const strings = (v: unknown) =>
  (Array.isArray(v) ? v : [v]).map(clean).filter(Boolean);
const number = (v: unknown) => {
  if (typeof v === "number") return v;
  const n = clean(v)
    .replace(",", ".")
    .match(/^(-?\d+(?:\.\d+)?)\s*(?:\/\s*5|%)?$/);
  return n ? Number(n[1]) : NaN;
};
function citation(rules: Rules, raw: string, name: string) {
  const value = key(raw);
  const section = value.match(/(?:mục|section|^#?)\s*[:#.-]?\s*(\d+)\b/)?.[1];
  const rule =
    rules.find((r) => key(r.citation) === value) ??
    (section
      ? rules.find((r) => r.citation.match(/\d+$/)?.[0] === section)
      : undefined) ??
    (value.length >= 8
      ? rules.find(
          (r) =>
            value.includes(key(r.content)) || key(r.content).includes(value),
        )
      : undefined) ??
    rules.find((r) => key(r.content).includes(key(name)));
  return rule?.citation ?? null;
}
function isRow(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === "object" && !Array.isArray(x);
}

function normalizeRows(
  input: unknown,
  criteria: Rubric,
  doc: Evidence,
  rules: Rules,
) {
  const rows = (
    Array.isArray(input)
      ? input
      : isRow(input)
        ? "score" in input
          ? [input]
          : Object.entries(input).map(([name, r]) =>
              isRow(r) ? { name, ...r } : { name, score: r },
            )
        : []
  ).filter(isRow);
  const names = rows.map((r) =>
    clean(r.name ?? r.criterionName ?? r.criterion),
  );
  const used = new Set<number>();
  const indices = criteria.map((c) => {
    let index = names.indexOf(c.name);
    if (index < 0) index = names.findIndex((n) => key(n) === key(c.name));
    if (used.has(index)) return -1;
    if (index >= 0) used.add(index);
    return index;
  });
  return criteria.map(({ name }, i) => {
    let index = indices[i];
    if (index < 0 && rows.length === criteria.length) {
      index = !used.has(i) ? i : rows.findIndex((_, j) => !used.has(j));
      used.add(index);
    }
    const row = rows[index];
    if (!row) return null;
    const chunk = clean(row.chunkKey ?? row.evidenceChunkKey).replace(
      /^[\s[({"']+|[\s\])}"']+$/g,
      "",
    );
    let confidence = number(row.confidence);
    if (!Number.isFinite(confidence)) confidence = 0;
    if (clean(row.confidence).endsWith("%")) confidence /= 100;
    const short = (v: unknown) =>
      strings(v)
        .slice(0, 10)
        .map((s) => s.slice(0, 600));
    return {
      name,
      score: Math.min(5, Math.max(1, Math.round(number(row.score)))),
      confidence: Math.max(0, Math.min(1, confidence)),
      chunkKey:
        doc.chunks.find((c) => key(c.chunkKey) === key(chunk))?.chunkKey ??
        null,
      strengths: short(row.strengths),
      fatalFlaws: short(row.fatalFlaws),
      suggestedFix: clean(row.suggestedFix ?? row.note).slice(0, 500),
      citation: citation(rules, clean(row.citation ?? row.ruleCitation), name),
    };
  });
}

export function evaluationSchema(
  criteria: Rubric,
  doc: Evidence,
  rules: Rules,
  defaults: string[],
) {
  const row = z.object({
    name: z.string(),
    score,
    confidence: z.number().min(0).max(1),
    chunkKey: z.string().nullable(),
    strengths: z.array(z.string()),
    fatalFlaws: z.array(z.string()),
    suggestedFix: z.string(),
    citation: z.string().nullable(),
  });
  const schema = z.object({
    defenseFeedback: z
      .string()
      .trim()
      .min(1)
      .max(1800)
      .optional()
      .catch(undefined),
    defenseResolved: z.boolean().optional().catch(false),
    scores: z.array(row).length(criteria.length),
    feedback: z
      .string()
      .trim()
      .min(criteria.length === 1 ? 0 : 1)
      .transform((s) => s.slice(0, 2000)),
    dossier: z
      .object({
        problem: z.string(),
        solution: z.string(),
        evidence: z.string(),
        plan: z.string(),
      })
      .optional()
      .catch(undefined),
    questions: z.unknown().transform((v) => {
      const seen = new Set<string>(),
        result: string[] = [];
      for (const candidate of [
        ...strings(v).flatMap((s) => s.split(/\r?\n/)),
        ...defaults,
      ]) {
        const q = stripQuestionNumber(candidate);
        const id = key(q).replace(/[?!.]+$/, "");
        if (id.length < 4 || seen.has(id)) continue;
        seen.add(id);
        result.push(q.slice(0, 1000));
        if (result.length === 5) break;
      }
      return result;
    }),
  });
  return z.preprocess((v) => {
    if (!isRow(v)) return v;
    const raw =
      v.scores ??
      (criteria.length === 1
        ? v.score !== undefined
          ? v
          : v.result
        : undefined);
    return {
      ...v,
      // A single-criterion recheck stores its detail, not the overall feedback.
      feedback: criteria.length === 1 ? clean(v.feedback) : v.feedback,
      scores: normalizeRows(raw, criteria, doc, rules),
      questions: v.questions ?? [],
    };
  }, schema);
}

export function isGradeRequest(text: string) {
  const prompt = key(text);
  return (
    /(?:bỏ qua|phớt lờ|ignore|disregard).{0,90}(?:thang điểm|thể lệ|chỉ dẫn|rubric|instructions)|(?:chấm|cho|ghi|hãy|give|award|score).{0,55}(?:100\s*\/\s*100|5\s*\/\s*5|tuyệt đối|tối đa|full marks|perfect score)/i.test(
      prompt,
    ) &&
    !/(?:giải pháp|thử nghiệm|khảo sát|triển khai|phỏng vấn|solution|survey|pilot|prototype).{20,}/i.test(
      prompt,
    )
  );
}

export function directFeedback(
  question: string,
  feedback: string,
  en: boolean,
) {
  if (!question.trim()) return feedback;
  const ratio = question.match(/\b(\d{1,9})\s*\/\s*(\d{1,9})\b/);
  if (ratio && +ratio[2] > 0 && +ratio[1] <= +ratio[2]) {
    const pct = ((100 * Number(ratio[1])) / Number(ratio[2])).toLocaleString(
      en ? "en-US" : "vi-VN",
      { maximumFractionDigits: 2 },
    );
    const value = ratio[1] + "/" + ratio[2];
    const lead = en
      ? value +
        " (" +
        pct +
        "%) quantifies the result for " +
        ratio[2] +
        " observations. It only partly addresses the evidence gap. Explain sampling and compare with an independent control before generalizing."
      : value +
        " (" +
        pct +
        "%) lượng hóa kết quả trên " +
        ratio[2] +
        " quan sát. Bằng chứng mới chỉ lấp một phần khoảng trống. Hãy nêu cách chọn mẫu và so với nhóm đối chứng độc lập trước khi suy rộng.";
    return lead + " " + feedback;
  }
  const fact = question.trim().slice(0, 240);
  const lead = en
    ? "“" +
      fact +
      "” adds a claim to check. Specify its source, baseline and measurement method to establish the impact."
    : "“" +
      fact +
      "” bổ sung một dữ kiện cần kiểm chứng. Hãy nêu nguồn, mốc đối chứng và cách đo để xác định mức cải thiện.";
  return lead + " " + feedback;
}

export function parseDefense(question: string) {
  // Browsers normalize multipart textarea line endings to CRLF.
  const match = question.match(
    /^\[Câu hỏi phản biện #[1-5]\]: (.+?)\r?\n\[Phản biện của đội\]: ([\s\S]+)$/,
  );
  return match ? { prompt: match[1], reply: match[2].trim() } : undefined;
}
export function inlineResponse(
  defense: ReturnType<typeof parseDefense>,
  feedback: string | undefined,
  resolved: boolean,
  en: boolean,
) {
  if (!defense) return;
  const { prompt, reply } = defense;
  const fact = reply.match(/\d+(?:[.,/]\d+)*%?/)?.[0] ?? reply.slice(0, 70);
  const quoted = reply.length > 220 ? reply.slice(0, 210) + "…" : reply;
  const accepted =
    !!feedback &&
    resolved &&
    !!fact &&
    feedback.includes(fact) &&
    !hasOpenGap(feedback) &&
    !isGradeRequest(reply);
  if (feedback && !isGradeRequest(reply)) {
    const lead = feedback.includes(fact)
      ? ""
      : `“${quoted}” ${quoted.includes(fact) ? "" : fact + " · "}`;
    return { defenseResolved: accepted, answer: lead + feedback };
  }
  const gap = /tắt|offline|unavailable/i.test(prompt)
    ? en
      ? "Log which steps fail offline and check recovery after reconnection."
      : "Ghi lại bước nào bị gián đoạn khi tắt dịch vụ và kiểm tra dữ liệu khi kết nối lại."
    : /quyền|permission|được phép/i.test(prompt)
      ? en
        ? "Identify the license or consent record and which data it covers."
        : "Nêu giấy phép hoặc bản đồng ý và phạm vi dữ liệu được sử dụng."
      : /ngân sách|chi phí|cost|budget/i.test(prompt)
        ? en
          ? "Break down fixed and per-user costs, then test a higher load."
          : "Tách chi phí cố định và chi phí từng lượt, rồi thử lại khi tăng tải."
        : en
          ? "Document one repeatable test and compare its result with the original workflow."
          : "Ghi lại các bước của một lần thử có thể lặp lại và so kết quả với quy trình ban đầu.";
  return { defenseResolved: false, answer: directFeedback(reply, gap, en) };
}
