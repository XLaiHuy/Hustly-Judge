import { createHash, timingSafeEqual } from "node:crypto";
import { current } from "@/lib/session";
import { requireJudgeAccess } from "@/features/judge-engine/accessControl";
import { throttle } from "@/features/judge-engine/rateLimit";
import { z } from "zod";
import { draft, criterion, presets } from "@/features/judge-engine/contracts";
import { roundById } from "@/features/judge-engine/server";
import { webProbe } from "@/features/judge-engine/webProbe";
import { stressTestDraft } from "@/features/judge-engine/judgeOrchestrator";
import {
  extractEvidence,
  matchRubric,
} from "@/features/judge-engine/evidenceEngine";

const evidence = z.object({
  textOrPdfBase64: z.string().min(1).max(11200000),
  rubric: z
    .array(
      z.union([
        criterion.partial({ weight: true }),
        z.string().min(1).max(160),
      ]),
    )
    .min(1)
    .max(12)
    .optional(),
});
const probe = z.object({ url: z.string().min(1).max(2048) });
const tools = [
  {
    name: "extract_rubric_evidence",
    description: "Trích dẫn theo trang từ văn bản hoặc PDF base64",
    inputSchema: z.toJSONSchema(evidence),
  },
  {
    name: "probe_web_prototype",
    description: "Kiểm tra demo công khai bằng Chromium",
    inputSchema: z.toJSONSchema(probe),
  },
  {
    name: "stress_test_draft",
    description: "Rà soát bản nháp theo vòng chấm",
    inputSchema: z.toJSONSchema(draft),
  },
];
async function call(name: string, args: unknown) {
  if (name === "probe_web_prototype") return webProbe(probe.parse(args).url);
  if (name === "stress_test_draft") {
    const input = draft.parse(args);
    const round = await roundById(input.roundId);
    if (input.repoUrl && !round.allowedInputs.includes("github_repo"))
      throw new Response(null, { status: 400 });
    return stressTestDraft(round, input, undefined, false);
  }
  const { textOrPdfBase64, rubric } = evidence.parse(args);
  const pdf = textOrPdfBase64.replace(/^data:application\/pdf;base64,/, "");
  const doc = await extractEvidence(
    pdf.startsWith("JVBER") ? "" : textOrPdfBase64,
    pdf.startsWith("JVBER")
      ? new File([Buffer.from(pdf, "base64")], "input.pdf")
      : undefined,
  );
  const chunksByCriterion = await matchRubric(
    doc,
    (rubric ?? presets.Hackathon.rubric).map((c) =>
      typeof c === "string"
        ? { name: c, weight: 1 }
        : { ...c, weight: c.weight ?? 1 },
    ),
  );
  return {
    chunks: doc.chunks.map((c) => ({
      chunkKey: c.chunkKey,
      pageNumber: c.pageNumber,
      chunkIndex: c.chunkIndex,
      snippetText: c.content,
    })),
    chunksByCriterion,
    missingCriteria: chunksByCriterion
      .filter((c) => !c.chunkKey)
      .map((c) => c.name),
  };
}
const envelope = z.object({
  jsonrpc: z.literal("2.0"),
  method: z.string(),
  id: z.union([z.string(), z.number(), z.null()]).optional(),
  params: z.unknown().optional(),
});
export async function POST(req: Request) {
  const user = await current();
  const token = /^Bearer (\S+)$/i.exec(
    req.headers.get("authorization") ?? "",
  )?.[1];
  const key = process.env.MCP_API_KEY?.trim();
  const digest = (s: string) => createHash("sha256").update(s).digest();
  if (!user && !(token && key && timingSafeEqual(digest(key), digest(token))))
    return Response.json({ error: "Authentication required" }, { status: 401 });
  let id: string | number | null = null;
  const error = (code: number, message: string) =>
    Response.json({ jsonrpc: "2.0", id, error: { code, message } });
  const reply = (result: unknown) =>
    Response.json({ jsonrpc: "2.0", id, result });
  const origin = req.headers.get("origin");
  if (
    req.headers.get("sec-fetch-site") === "cross-site" ||
    (origin &&
      ![
        "https://" + req.headers.get("host"),
        "http://" + req.headers.get("host"),
      ].includes(origin))
  )
    return new Response(null, { status: 403 });
  if (
    !req.headers.get("content-type")?.includes("application/json") ||
    Number(req.headers.get("content-length")) > 12000000
  )
    return error(-32600, "Invalid request");
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return error(-32700, "Parse error");
  }
  const parsed = envelope.safeParse(raw);
  if (!parsed.success) return error(-32600, "Invalid request");
  const { method, params } = parsed.data;
  if (parsed.data.id === undefined) return new Response(null, { status: 202 });
  id = parsed.data.id;
  if (method === "initialize")
    return reply({
      protocolVersion: "2025-06-18",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "hustly-judge", version: "1.0.0" },
    });
  if (method === "tools/list") return reply({ tools });
  if (method !== "tools/call") return error(-32601, "Method not found");
  try {
    const input = z
      .object({ name: z.string(), arguments: z.unknown() })
      .parse(params);
    if (!tools.some((t) => t.name === input.name))
      return error(-32602, "Unknown tool");
    const args = z
      .object({
        roundId: z.string().min(1).optional(),
        demoUrl: z.string().optional(),
      })
      .parse(input.arguments);
    if (args.roundId)
      await requireJudgeAccess(
        args.roundId,
        input.name === "extract_rubric_evidence" ? "view" : "grade",
      );
    throttle(
      user ? "user:" + user.id : "bearer",
      input.name === "probe_web_prototype" ||
        (input.name === "stress_test_draft" && args.demoUrl)
        ? "probe"
        : "extract",
    );
    const result = await call(input.name, input.arguments);
    return reply({
      content: [{ type: "text", text: JSON.stringify(result) }],
      structuredContent: result,
      isError: false,
    });
  } catch (e) {
    if (e instanceof Response && e.status !== 400) return e;
    if (e instanceof z.ZodError || e instanceof Response)
      return error(-32602, "Invalid tool arguments");
    return reply({
      content: [{ type: "text", text: "Tool unavailable" }],
      isError: true,
    });
  }
}
