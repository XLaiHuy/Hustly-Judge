import OpenAI from "openai";
import { z } from "zod";
function nim(key: string) {
  return new OpenAI({
    apiKey: key,
    baseURL: "https://integrate.api.nvidia.com/v1",
    timeout: 12000,
    maxRetries: 0,
  });
}
type Options = {
  maxTokens?: number;
  imageBase64?: string;
  signal?: AbortSignal;
};
export async function generateJsonWithFallback<T>(
  prompt: string,
  schema: z.ZodType<T>,
  opts: Options = {},
) {
  const nvidia = process.env.NVIDIA_API_KEY?.trim();
  const gemini = process.env.GEMINI_API_KEY?.trim();
  const maxTokens = opts.maxTokens ?? 1500;
  const image = opts.imageBase64;
  const parse = (text: string) => schema.parse(JSON.parse(text));
  if (nvidia)
    try {
      const r = await nim(nvidia).chat.completions.create(
        {
          model: image
            ? process.env.NVIDIA_VISION_MODEL ||
              "meta/llama-3.2-11b-vision-instruct"
            : process.env.NVIDIA_MODEL || "meta/llama-3.3-70b-instruct",
          messages: [
            {
              role: "user",
              content: image
                ? [
                    { type: "text", text: prompt },
                    {
                      type: "image_url",
                      image_url: { url: "data:image/png;base64," + image },
                    },
                  ]
                : prompt,
            },
          ],
          temperature: 0,
          max_tokens: maxTokens,
          response_format: { type: "json_object" },
        },
        { signal: opts.signal },
      );
      return {
        mode: "live",
        provider: "nvidia",
        data: parse(r.choices[0].message.content ?? ""),
      } as const;
    } catch {
      /* Retry with the second provider even on schema violations. */
    }
  if (gemini && !opts.signal?.aborted)
    try {
      const model = encodeURIComponent(
        process.env.GEMINI_MODEL || "gemini-2.5-flash",
      );
      const parts = image
        ? [
            { text: prompt },
            { inlineData: { mimeType: "image/png", data: image } },
          ]
        : [{ text: prompt }];
      const r = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/" +
          model +
          ":generateContent",
        {
          method: "POST",
          redirect: "error",
          signal: opts.signal ?? AbortSignal.timeout(12000),
          headers: {
            "x-goog-api-key": gemini,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              temperature: 0,
              maxOutputTokens: maxTokens,
              responseMimeType: "application/json",
            },
          }),
        },
      );
      if (r.ok)
        return {
          mode: "live",
          provider: "gemini",
          data: parse((await r.json()).candidates[0].content.parts[0].text),
        } as const;
    } catch {
      /* Never return provider errors or credentials to the browser. */
    }
  return {
    mode: "manual",
    provider: "fallback",
    reason:
      nvidia || gemini
        ? "AI unavailable or invalid response"
        : "AI keys missing",
    data: null,
  } as const;
}
export const generate = generateJsonWithFallback;
export function analyzeScreenshotVision<T>(
  imageBase64: string,
  prompt: string,
  schema: z.ZodType<T>,
  signal?: AbortSignal,
) {
  return generateJsonWithFallback(prompt, schema, { imageBase64, signal });
}
function normalize(v: number[]) {
  const norm = Math.sqrt(v.reduce((s, n) => s + n * n, 0)) || 1;
  return v.map((n) => n / norm);
}
// Shared vocabulary and document frequencies per comparison, fixed hashing for storage.
export function tfidf(documents: string[]) {
  const frequencies = new Map<string, number>();
  const terms = documents.map((text) => {
    const counts = new Map<string, number>();
    for (const word of text
      .normalize("NFC")
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? []) {
      if (!counts.has(word))
        frequencies.set(word, (frequencies.get(word) ?? 0) + 1);
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
    return counts;
  });
  return terms.map((counts) => {
    const vector = Array<number>(512).fill(0);
    for (const [word, count] of counts) {
      let hash = 2166136261;
      for (const c of word) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
      vector[hash & 511] +=
        (1 + Math.log(count)) *
        (1 + Math.log((1 + terms.length) / (1 + frequencies.get(word)!)));
    }
    return normalize(vector);
  });
}
export async function embeddings(texts: string[]) {
  const key = process.env.NVIDIA_API_KEY?.trim();
  if (key && texts.length)
    try {
      const client = nim(key);
      const batches = [];
      for (let i = 0; i < texts.length; i += 24)
        batches.push(texts.slice(i, i + 24));
      const vectors = (
        await Promise.all(
          batches.map(async (batch) => {
            const result = await client.embeddings.create({
              input: batch.map((t) => t.slice(0, 4000)),
              model: process.env.NVIDIA_EMBED_MODEL || "baai/bge-m3",
              encoding_format: "float",
            });
            return result.data
              .sort((a, b) => a.index - b.index)
              .map((x) =>
                normalize(z.array(z.number()).min(1).parse(x.embedding)),
              );
          }),
        )
      ).flat();
      if (
        vectors.length === texts.length &&
        vectors.every((v) => v.length === vectors[0].length)
      )
        return vectors;
    } catch {
      /* Fall back as a whole so vectors stay comparable. */
    }
  return tfidf(texts);
}
export async function createEmbedding(text: string) {
  return (await embeddings([text]))[0];
}
export function cosineSimilarity(a: number[], b: number[]) {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0,
    x = 0,
    y = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    x += a[i] ** 2;
    y += b[i] ** 2;
  }
  return Math.max(-1, Math.min(1, dot / (Math.sqrt(x * y) || 1)));
}
export type Emit = (event: string, data: unknown) => void;
export function streamReasoningSSE(run: (emit: Emit) => Promise<unknown>) {
  const encoder = new TextEncoder();
  let cancelled = false;
  return new Response(
    new ReadableStream({
      cancel() {
        cancelled = true;
      },
      async start(controller) {
        const emit: Emit = (event, data) => {
          if (!cancelled)
            controller.enqueue(
              encoder.encode(
                "event: " + event + "\ndata: " + JSON.stringify(data) + "\n\n",
              ),
            );
        };
        try {
          emit("result", await run(emit));
        } catch {
          emit("error", {
            mode: "manual",
            reason: "Không thể kiểm tra bản nháp. Hãy thử lại.",
          });
        } finally {
          if (!cancelled) controller.close();
        }
      },
    }),
    {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    },
  );
}
