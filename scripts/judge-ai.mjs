import assert from "node:assert/strict";
import { z } from "zod";
import {
  generateJsonWithFallback,
  parseModelJson,
  analyzeScreenshotVision,
  createEmbedding,
  cosineSimilarity,
} from "../src/lib/ai/nvidiaClient.ts";
delete process.env.NVIDIA_API_KEY;
delete process.env.GEMINI_API_KEY;
const schema = z.object({ message: z.string() });
for (const result of [
  await generateJsonWithFallback("test", schema),
  await analyzeScreenshotVision("", "test", schema),
]) {
  assert.equal(result.mode, "manual");
  assert.equal(result.data, null);
  assert.ok(result.reason);
}
const vector = await createEmbedding("khảo sát sinh viên");
assert.ok(Math.abs(cosineSimilarity(vector, vector) - 1) < 1e-6);
assert.equal(cosineSimilarity(vector, []), 0);
console.log("Manual text, vision & normalized vector OK");
assert.deepEqual(
  parseModelJson(
    'Result\n```json\n{"message":"braces } {","nested":{"n":1}}\n```\nDone',
  ),
  { message: "braces } {", nested: { n: 1 } },
);
assert.throws(() => parseModelJson('{"message":"incomplete"'), SyntaxError);
const original = globalThis.fetch;
try {
  process.env.NVIDIA_API_KEY = "test-only";
  process.env.GEMINI_API_KEY = "test-only";
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ host: new URL(url).host, request: JSON.parse(init.body) });
    if (calls.length === 1)
      return Response.json({
        choices: [{ message: { content: '{"wrong":true}' } }],
      });
    return Response.json({
      candidates: [{ content: { parts: [{ text: '{"message":"valid"}' }] } }],
    });
  };
  const valid = await generateJsonWithFallback("JSON", schema, {
    maxTokens: 1750,
  });
  assert.equal(valid.provider, "gemini");
  assert.deepEqual(
    calls.map((c) => c.host),
    ["integrate.api.nvidia.com", "generativelanguage.googleapis.com"],
  );
  assert.equal(calls[0].request.max_tokens, 1750);
  assert.equal(calls[1].request.generationConfig.temperature, 0);
  delete process.env.GEMINI_API_KEY;
  globalThis.fetch = async () =>
    Response.json({
      choices: [
        { message: { content: '{"feedback":123,"private":"test-only"}' } },
      ],
    });
  const bad = await generateJsonWithFallback(
    "JSON",
    z.object({ feedback: z.string() }),
  );
  assert.equal(bad.mode, "manual");
  assert.equal(bad.reason, "Invalid AI output · feedback · invalid_type");
  let attempts = 0;
  globalThis.fetch = async () => {
    if (++attempts === 1) return new Response("", { status: 503 });
    return Response.json({
      choices: [{ message: { content: '{"message":"recovered"}' } }],
    });
  };
  const retried = await generateJsonWithFallback("JSON", schema, {
    retryTransient: true,
  });
  assert.equal(retried.provider, "nvidia");
  assert.equal(retried.data.message, "recovered");
  assert.equal(attempts, 2);
  globalThis.fetch = async () => {
    throw Error("offline");
  };
  assert.equal((await generateJsonWithFallback("JSON", schema)).mode, "manual");
  console.log(
    "Invalid NVIDIA JSON shape -> Gemini, network failure -> manual OK (mock transport)",
  );
} finally {
  globalThis.fetch = original;
}
