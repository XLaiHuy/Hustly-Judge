import { z } from "zod";
import { db } from "@/lib/db";
import { fail } from "@/lib/session";
import { advancingBadges } from "./contracts";
export const badge = z.enum([
  "top_n",
  "highlight",
  "reference",
  "winner",
  "runner_up",
]);
export function eligibleBadge(value: unknown, decision: string) {
  const showcaseBadge = badge.parse(value);
  if (advancingBadges.has(showcaseBadge) && decision !== "selected_top_n")
    fail(
      "Chỉ đội đã chọn vào Top N mới được gắn nhãn Top N, Quán quân hoặc Á quân.",
      409,
    );
  return showcaseBadge;
}
const profile = z.object({
  title: z.string().optional(),
  problem: z.string(),
  solution: z.string(),
  judgeHighlight: z.string().optional(),
  pros: z.string().optional(),
  cons: z.string().optional(),
  takeaway: z.string(),
});
export const summary = profile.extend({ en: profile.optional() });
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
