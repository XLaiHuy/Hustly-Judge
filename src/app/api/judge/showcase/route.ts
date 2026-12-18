import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { current, handle, mutation, fail } from "@/lib/session";
import {
  getCompetitionRole,
  requireJudgeAccess,
  ownsEntry,
} from "@/features/judge-engine/accessControl";
import {
  badge,
  eligibleBadge,
  entry,
  summary,
  sectionText,
} from "@/features/judge-engine/showcase";
import { label, publicLink } from "@/features/judge-engine/contracts";
import { z } from "zod";
function link(value: string | null) {
  if (!value || !/^https?:\/\//i.test(value)) return;
  return publicLink.safeParse(value).data;
}
export function GET(req: Request) {
  return handle(async () => {
    const p = new URL(req.url).searchParams,
      u = await current();
    const roundId = p.get("roundId") || undefined;
    const competitionId =
      p.get("competitionId") ||
      (roundId
        ? (await db.judgeRound.findUnique({ where: { id: roundId } }))
            ?.competitionId
        : null);
    if (!competitionId) fail("Competition required", 400);
    const role = u && (await getCompetitionRole(competitionId, u.id));
    const q = p.get("q") || p.get("search") || "";
    const rows = await db.judgeSubmission.findMany({
      where: {
        roundId,
        round: { competitionId },
        revisionStatus: { not: "superseded" },
        teamConsentStatus: "approved",
        review: {
          optInShowcase: true,
          showcaseBadge: p.get("badge")
            ? badge.parse(p.get("badge"))
            : { not: "none" },
        },
        OR: [
          { teamName: { contains: q, mode: "insensitive" } },
          { title: { contains: q, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        teamId: true,
        ownerUserId: true,
        title: true,
        teamName: true,
        roundId: true,
        demoUrl: true,
        repoUrl: true,
        slideOrDriveUrl: true,
        sourceType: true,
        webProbeJson: true,
        postEventUpdateJson: true,
        review: {
          select: {
            showcaseBadge: true,
            showcaseSummaryJson: true,
            decision: true,
          },
        },
        round: {
          select: {
            name: true,
            categoryType: true,
            showcasePublished: true,
            topN: true,
          },
        },
      },
    });
    const items = await Promise.all(
      rows.map(async (s) => {
        const mine = await ownsEntry(s, u?.id);
        const redacted =
          !s.round.showcasePublished && !mine && (!role || role === "VIEWER");
        const screen = (s.webProbeJson as { screenshotDataUrl?: string })
          ?.screenshotDataUrl;
        return {
          id: s.id,
          title: s.title,
          teamName: s.teamName,
          round: s.round,
          roundId: s.roundId,
          badge: s.review?.showcaseBadge,
          ...(role === "OWNER" || role === "ADMIN"
            ? { advancing: s.review?.decision === "selected_top_n" }
            : {}),
          mine,
          redacted,
          ...(redacted
            ? {}
            : {
                demoUrl: link(s.demoUrl),
                repoUrl: link(s.repoUrl),
                slideOrDriveUrl: link(s.slideOrDriveUrl),
                sample: s.sourceType === "public_demo",
                summary: summary.safeParse(s.review?.showcaseSummaryJson).data,
                screenshot: screen?.startsWith("data:image/png;base64,")
                  ? screen
                  : undefined,
                postEventUpdateJson: s.postEventUpdateJson,
              }),
        };
      }),
    );
    return { items };
  });
}
async function published(id: string, userId: string) {
  const s = await entry(id);
  if (
    !s.round.showcasePublished ||
    !s.review.optInShowcase ||
    s.teamConsentStatus !== "approved" ||
    !(await ownsEntry(s, userId))
  )
    fail();
  return s;
}
export function PATCH(req: Request) {
  return mutation(req, async (u, b) => {
    if (typeof b.showcasePublished === "boolean") {
      const { round } = await requireJudgeAccess(
        label.parse(b.roundId),
        "manage",
      );
      return db.judgeRound.update({
        where: { id: round.id },
        data: { showcasePublished: b.showcasePublished },
        select: { showcasePublished: true },
      });
    }
    const id = label.parse(b.submissionId);
    if (b.showcaseBadge) {
      const s = await entry(id);
      await requireJudgeAccess(s.roundId, "manage");
      const showcaseBadge = eligibleBadge(b.showcaseBadge, s.review.decision);
      return db.judgeReview.update({
        where: {
          submissionId: id,
          optInShowcase: true,
          decision: s.review.decision,
        },
        data: { showcaseBadge },
        select: { showcaseBadge: true },
      });
    }
    const s = await published(id, u.id);
    const update = {
      ...(s.postEventUpdateJson as object),
      progressNote: z.string().trim().min(1).max(2000).parse(b.progressNote),
      updatedDemoUrl: publicLink.parse(b.updatedDemoUrl ?? ""),
      updatedAt: new Date().toISOString(),
    };
    return db.judgeSubmission.update({
      where: {
        id,
        postEventUpdateJson: s.postEventUpdateJson
          ? { equals: s.postEventUpdateJson }
          : { equals: Prisma.DbNull },
      },
      data: { postEventUpdateJson: update },
      select: { postEventUpdateJson: true },
    });
  });
}
export function POST(req: Request) {
  return mutation(req, async (u, b) => {
    const s = await published(label.parse(b.submissionId), u.id);
    const content = summary.parse(s.review.showcaseSummaryJson);
    return db.$transaction(
      async (tx) => {
        const row = await tx.judgeSubmission.findUniqueOrThrow({
          where: { id: s.id, teamConsentStatus: "approved" },
        });
        const update = row.postEventUpdateJson as Record<string, string> | null;
        if (update?.promotedProjectId)
          return { promotedProjectId: update.promotedProjectId };
        const project = await tx.project.create({
          data: {
            ownerId: u.id,
            title: s.title,
            description: [
              sectionText(content.problem),
              sectionText(content.solution),
              update?.progressNote,
            ]
              .filter(Boolean)
              .join("\n"),
            info: {
              type: "Product",
              duration: "1-3 months",
              privacy: "Public",
              recruiting: "Open now",
              links: update?.updatedDemoUrl ?? "",
            },
            roles: {
              create: {
                title: "Contributor",
                description: sectionText(content.solution),
                needed: 1,
                skills: "",
              },
            },
          },
        });
        await tx.judgeSubmission.update({
          where: { id: s.id },
          data: {
            postEventUpdateJson: {
              progressNote: "",
              ...update,
              promotedProjectId: project.id,
              updatedAt: new Date().toISOString(),
            },
          },
        });
        return { promotedProjectId: project.id };
      },
      { isolationLevel: "Serializable" },
    );
  });
}
