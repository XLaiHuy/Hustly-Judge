import type { JudgeRound } from "@prisma/client";
import {
  cosineSimilarity,
  createEmbedding,
  tfidf,
} from "@/lib/ai/nvidiaClient";
import { extractEvidence } from "./evidenceEngine";
import { z } from "zod";
export async function indexBrief(text: string, file?: File) {
  const doc = await extractEvidence(text, file);
  return {
    briefText: doc.rawText,
    briefChunksJson: doc.chunks.map(({ content, embeddingJson }, i) => ({
      content,
      embeddingJson,
      citation: "Thể lệ · Mục " + (i + 1),
    })),
  };
}
export async function retrieveCompetitionContext(
  round: JudgeRound,
  query: string,
  topK = 5,
) {
  const chunks = z
    .array(
      z.object({
        content: z.string(),
        citation: z.string(),
        embeddingJson: z.array(z.number()),
      }),
    )
    .parse(round.briefChunksJson);
  if (!chunks.length) return [];
  const dense =
    chunks[0].embeddingJson.length !== 512 ? await createEmbedding(query) : [];
  const [q, ...vectors] =
    dense.length === chunks[0].embeddingJson.length
      ? [dense, ...chunks.map((c) => c.embeddingJson)]
      : tfidf([query, ...chunks.map((c) => c.content)]);
  return chunks
    .map(({ content, citation }, i) => ({
      content,
      citation,
      score: cosineSimilarity(q, vectors[i]),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
