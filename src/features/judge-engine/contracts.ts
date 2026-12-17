import { z } from "zod";
export { default as presets } from "./presets.json";
export const category = z.enum([
  "Hackathon",
  "Case",
  "Custom",
  "Pitch",
  "Debate",
  "Research",
]);
export const label = z.string().trim().min(1).max(160);
export const criterion = z.object({
  name: label,
  weight: z.number().int().min(1).max(100),
});
export const rubric = z
  .array(criterion)
  .min(3)
  .max(12)
  .refine(
    (rows) =>
      rows.reduce((sum, row) => sum + row.weight, 0) === 100 &&
      new Set(rows.map((c) => c.name)).size === rows.length,
  );
export const picks = z
  .array(z.object({ label, selected: z.boolean() }))
  .max(12);
export const score = z.number().int().min(1).max(5);
export const assessment = z.object({
  name: label,
  score,
  chunkKey: z.string().nullable(),
  note: z.string().max(450),
  confidence: z.number().min(0).max(1),
});
export const links = {
  demoUrl: z.string().trim().max(2048).optional(),
  repoUrl: z.string().trim().max(512).optional(),
};
export const draft = z.object({
  ...links,
  roundId: label.default("hack-2026"),
  draftText: z.string().trim().min(1).max(24000),
  smallPool: z.boolean().default(false),
  question: z.string().max(2000).optional(),
  history: z.array(z.string().max(2000)).max(6).default([]),
});
export type Rubric = z.infer<typeof rubric>;
export type PickList = z.infer<typeof picks>;
export type Assessment = z.infer<typeof assessment> & {
  mode?: "manual" | "live";
};
export function total(r: Rubric, scores: number[]) {
  return (
    Math.round(
      r.reduce((sum, c, i) => sum + (c.weight * scores[i]) / 5, 0) * 100,
    ) / 100
  );
}
export function scoreValues(
  r: Rubric,
  rows: Assessment[],
  human: Record<string, number> | null,
) {
  return r.map(
    (c) =>
      (human && Object.hasOwn(human, c.name) ? human[c.name] : undefined) ??
      rows.find((x) => x.name === c.name)?.score ??
      3,
  );
}
export function flagsFor(reasons: string[]) {
  return {
    triageReasons: reasons,
    triagePriority: reasons.reduce(
      (n, key) =>
        n +
        ({
          broken_demo: 50,
          missing_evidence: 30,
          score_variance: 20,
          similar_content: 10,
          borderline_top_n: 40,
        }[key] ?? 0),
      0,
    ),
  };
}
