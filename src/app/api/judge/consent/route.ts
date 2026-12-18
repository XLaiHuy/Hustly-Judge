import { db } from "@/lib/db";
import { notify } from "@/lib/notify";
import { mutation, fail } from "@/lib/session";
import {
  requireJudgeAccess,
  ownsEntry,
} from "@/features/judge-engine/accessControl";
import { eligibleBadge, entry } from "@/features/judge-engine/showcase";
import { label } from "@/features/judge-engine/contracts";
import { caseStudy, summary } from "@/features/judge-engine/caseStudy";
import { buildShowcase } from "@/features/judge-engine/judgeOrchestrator";
import { z } from "zod";
export function POST(req: Request) {
  return mutation(req, async (_, b) => {
    const row = await entry(label.parse(b.submissionId));
    await requireJudgeAccess(row.roundId, "manage");
    const nominate = b.showcaseBadge !== "none" && b.optInShowcase !== false;
    const showcaseBadge = nominate
      ? eligibleBadge(b.showcaseBadge, row.review.decision)
      : "none";
    // Preserve a complete draft for this revision. Only legacy nominations need extraction.
    const previous = caseStudy.safeParse(row.review.showcaseSummaryJson);
    const draft = previous.success
      ? previous.data
      : nominate
        ? await buildShowcase(row.rawText)
        : summary.safeParse(row.review.showcaseSummaryJson).data;
    const pending = nominate && row.teamConsentStatus !== "approved";
    const newlyPending = pending && row.teamConsentStatus !== "pending_team";
    const teamConsentStatus = pending
      ? "pending_team"
      : !nominate && row.teamConsentStatus === "pending_team"
        ? "none"
        : row.teamConsentStatus;
    return db.$transaction(async (tx) => {
      await tx.judgeReview.update({
        where: { submissionId: row.id, decision: row.review.decision },
        data: {
          showcaseBadge,
          optInShowcase: nominate,
          showcaseSummaryJson: draft,
        },
      });
      await tx.judgeSubmission.update({
        where: { id: row.id, teamConsentStatus: row.teamConsentStatus },
        data: { teamConsentStatus },
      });
      if (newlyPending && row.teamId) {
        const members = await tx.teamMember.findMany({
          where: { teamId: row.teamId },
        });
        await notify(
          tx,
          members.map((m) => m.userId),
          "Review library nomination · " + row.title,
          "/competition/" +
            row.round.competitionId +
            "/pool?tab=rounds#consent",
        );
      }
      return { teamConsentStatus, showcaseSummaryJson: draft };
    });
  });
}
export function PATCH(req: Request) {
  return mutation(req, async (u, b) => {
    const s = await entry(label.parse(b.submissionId));
    if (!(await ownsEntry(s, u.id))) fail();
    const action = z.enum(["approve", "decline", "revoke"]).parse(b.action);
    if (action !== "revoke" && s.teamConsentStatus !== "pending_team")
      fail("No pending nomination", 409);
    const approved = action === "approve",
      teamConsentStatus = approved
        ? "approved"
        : action === "decline"
          ? "declined"
          : "none";
    await db.$transaction(async (tx) => {
      await tx.judgeSubmission.update({
        where: { id: s.id, teamConsentStatus: s.teamConsentStatus },
        data: { teamConsentStatus },
      });
      await tx.judgeReview.update({
        where: { submissionId: s.id },
        data: { optInShowcase: approved },
      });
      if (s.sourceSubmissionId)
        await tx.submission.update({
          where: { id: s.sourceSubmissionId },
          data: { teamOptInShowcase: approved },
        });
    });
    return { teamConsentStatus };
  });
}
