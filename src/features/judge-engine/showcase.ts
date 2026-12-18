import { z } from "zod";
import { db } from "@/lib/db";
import { fail } from "@/lib/session";
export const badge = z.enum([
  "top_n",
  "highlight",
  "reference",
  "winner",
  "runner_up",
]);
export const summary = z.object({
  problem: z.string(),
  solution: z.string(),
  judgeHighlight: z.string(),
  takeaway: z.string(),
});
export function clean(s: string) {
  return s
    .replace(/\[Chưa thấy[^\]]*\]/gi, "")
    .replace(/https?:\/\/\S+|\S+@\S+|(?:\+?\d[ .-]?){9,}/g, "")
    .replace(/\b\d{1,3}\s*\/\s*(?:100|5)\b/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 450);
}
export async function entry(id: string) {
  const row = await db.judgeSubmission.findFirst({
    where: { id, revisionStatus: { not: "superseded" } },
    include: { review: true, round: true },
  });
  if (!row?.review) fail("Submission not found", 404);
  return { ...row, review: row.review };
}
