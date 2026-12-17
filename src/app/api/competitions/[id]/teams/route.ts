import { db, detail } from "@/lib/db";
import { mutation, fail } from "@/lib/session";
import { notify } from "@/lib/notify";
import type { Params } from "@/lib/forms";
import { z } from "zod";
import { skills } from "@/lib/options";
const text = z.string().trim().min(1).max(3000);
const lookup = { id: true, name: true, profile: true };
export async function GET(_: Request, { params }: Params) {
  const item = await detail((await params).id);
  return item
    ? Response.json(item.teams)
    : Response.json({ error: "Competition not found" }, { status: 404 });
}
export async function POST(req: Request, { params }: Params) {
  const competitionId = (await params).id;
  return mutation(req, (u, b) =>
    db.$transaction(
      async (tx) => {
        const userId = u.id;
        const c = await tx.competition.findUnique({
          where: { id: competitionId },
          include: { rounds: true },
        });
        if (!c || c.status === "DRAFT") fail("Competition not found", 404);
        const info = c.info as any,
          href = "/competition/" + competitionId + "/pool";
        const where = { competitionId_userId: { competitionId, userId } };
        const mine = await tx.teamMember.findUnique({
          where,
          include: {
            team: {
              include: {
                application: true,
                members: { include: { user: { select: lookup } } },
              },
            },
          },
        });
        const team = mine?.team;
        const action = b.action;
        if (action === "topic")
          return tx.discussionTopic.create({
            data: {
              competitionId,
              author: u.name,
              category: z
                .enum(["Rules Q&A", "Find teammates", "Tips", "Off-topic"])
                .parse(b.category),
              body: text.parse(b.body),
              votes: [],
            },
          });
        if (action === "reply" || action === "vote") {
          const id = text.parse(b.id);
          const topic = await tx.discussionTopic.findFirstOrThrow({
            where: { id, competitionId },
          });
          if (action === "reply")
            return tx.discussionReply.create({
              data: { topicId: id, author: u.name, body: text.parse(b.body) },
            });
          return tx.discussionTopic.update({
            where: { id },
            data: {
              votes: topic.votes.includes(userId)
                ? topic.votes.filter((x) => x !== userId)
                : [...topic.votes, userId],
            },
          });
        }
        if (action === "read")
          return tx.announcement.updateMany({
            where: { competitionId, NOT: { readers: { has: userId } } },
            data: { readers: { push: userId } },
          });
        if (action === "submit") {
          if (!team?.application || team.application.status === "Rejected")
            fail("Register before submitting");
          const round = c.rounds.find((x) => x.id === b.roundId);
          if (
            !round ||
            round.deadline <= new Date() ||
            (round.start && round.start > new Date())
          )
            fail("Round closed");
          const link = b.link
            ? z.url({ protocol: /^https?$/ }).parse(b.link)
            : "";
          const file = b.file
            ? z
                .string()
                .max(7000000)
                .regex(
                  /^data:application\/(pdf|zip|x-zip-compressed|vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|presentationml\.presentation));base64,[\w+/=]+$/,
                )
                .parse(b.file)
            : "";
          if (!link && !file) fail("Attach a file or paste a link", 400);
          return tx.submission.create({
            data: {
              teamId: team.id,
              roundId: round.id,
              link,
              file,
              notes: z
                .string()
                .max(3000)
                .parse(b.notes || ""),
            },
          });
        }
        if (
          c.deadline <= new Date() ||
          info.external ||
          new Date(info.appStart + ":00+07:00") > new Date() ||
          !["Open", "Upcoming"].includes(c.status)
        )
          fail("Registration closed", 409);
        const solo = info.template === "Individual competition";
        const max = solo ? 1 : Number(info.max || 10);
        const desired = z
          .array(z.enum(skills))
          .max(3)
          .parse(b.looking || []);
        if (action === "match") {
          const profile = {
            university: text.parse(b.university),
            domain: text.parse(b.domain),
            specialization: text.parse(b.specialization),
            skills: z
              .array(z.enum(skills))
              .max(5)
              .parse(b.skills || []),
            facebook: b.facebook
              ? z.url({ protocol: /^https?$/ }).parse(b.facebook)
              : "",
            instagram: b.instagram
              ? z.url({ protocol: /^https?$/ }).parse(b.instagram)
              : "",
            linkedin: b.linkedin
              ? z.url({ protocol: /^https?$/ }).parse(b.linkedin)
              : "",
          };
          const data = { ...profile, looking: desired };
          if (b.sync)
            await tx.user.update({
              where: { id: userId },
              data: { profile: { ...(u.profile as object), ...profile } },
            });
          return tx.match.upsert({
            where,
            create: { userId, competitionId, info: data },
            update: { info: data },
          });
        }
        if (action === "join") {
          const target = await tx.team.findFirst({
            where: {
              id: text.parse(b.id),
              competitionId,
              openSpots: { gt: 0 },
              application: null,
            },
          });
          if (team || !target)
            fail("Team unavailable or you already belong to a team", 409);
          await tx.joinRequest.create({ data: { teamId: target.id, userId } });
          return notify(
            tx,
            [target.userId],
            u.name + " wants to join " + target.name,
            href,
            "Team",
          );
        }
        if (action === "Accept" || action === "Decline") {
          if (!team || team.userId !== userId || team.application) fail();
          const id = text.parse(b.id);
          await tx.joinRequest.update({
            where: {
              teamId_userId: { teamId: team.id, userId: id },
              status: "Pending",
            },
            data: { status: action },
          });
          if (action === "Accept") {
            if (team.openSpots < 1 || team.members.length >= max)
              fail("Team is full", 409);
            await tx.team.update({
              where: { id: team.id },
              data: {
                openSpots: { decrement: 1 },
                members: { create: { userId: id, competitionId } },
              },
            });
          }
          return notify(tx, [id], team.name + " · " + action, href, "Team");
        }
        if (action === "lookup" || action === "apply" || action === "create") {
          const others = await tx.user.findMany({
            where: {
              OR: [
                {
                  email: {
                    in: z
                      .array(z.email())
                      .max(30)
                      .parse(b.emails || []),
                  },
                },
                {
                  id: {
                    in: z
                      .array(text)
                      .max(30)
                      .parse(b.ids || []),
                  },
                  matches: { some: { competitionId } },
                },
              ],
            },
            select: lookup,
          });
          if (others.length !== (b.emails || []).length + (b.ids || []).length)
            fail("Check member emails and remove duplicates", 400);
          if (action === "lookup")
            return others.map(({ id, name, profile }) => {
              const { university, province, tribe } = profile as Record<
                string,
                string
              >;
              return { id, name, profile: { university, province, tribe } };
            });
          if (
            team &&
            (action === "create" || team.userId !== userId || team.application)
          )
            fail("Only one application per team and person", 409);
          const ids = [
            ...(team?.members.map((x) => x.userId) || [userId]),
            ...others.map((x) => x.id),
          ];
          if (
            ids.length > max ||
            (action === "apply" && !solo && ids.length < Number(info.min || 1))
          )
            fail("Check the team size requirements", 400);
          const name = solo
            ? u.name + " · " + userId
            : text.max(120).parse(b.name);
          const data = {
            name,
            slogan:
              action === "apply" && !solo
                ? text.parse(b.slogan)
                : String(b.slogan || ""),
            cover: b.cover
              ? z.url({ protocol: /^https?$/ }).parse(b.cover)
              : "",
            skills: desired,
            openSpots:
              action === "apply"
                ? 0
                : z.coerce
                    .number()
                    .int()
                    .min(0)
                    .max(max - ids.length)
                    .parse(b.spots || 0),
            members: {
              create: (team ? others.map((x) => x.id) : ids).map((userId) => ({
                userId,
                competitionId,
              })),
            },
          };
          const t = team
            ? await tx.team.update({ where: { id: team.id }, data })
            : await tx.team.create({
                data: {
                  ...data,
                  competition: { connect: { id: competitionId } },
                  user: {
                    connectOrCreate: {
                      where: { id: userId },
                      create: { id: userId },
                    },
                  },
                },
              });
          if (action === "apply") {
            const responses = z
              .record(z.string(), z.string().max(7000000))
              .parse(b.responses || {});
            for (const [i, q] of (c.registrationSchema as any[]).entries())
              for (const id of q.scope === "Member" ? ids : [""]) {
                const answer = responses[i + "-" + id]?.trim();
                if (answer && q.type === "Date") z.iso.date().parse(answer);
                if (answer && q.type === "Linear scale (1-5)")
                  z.enum(["1", "2", "3", "4", "5"]).parse(answer);
                if (
                  answer &&
                  q.type === "File upload" &&
                  !/^data:application\/(pdf|zip|x-zip-compressed|vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|presentationml\.presentation));base64,[\w+/=]+$/.test(
                    answer,
                  )
                )
                  fail("Invalid attachment", 400);
                if (q.required && !answer)
                  fail("Please answer " + q.label, 400);
                if (
                  answer &&
                  ["Multiple choice", "Checkboxes", "Dropdown"].includes(
                    q.type,
                  ) &&
                  q.options &&
                  answer.split(" | ").some(
                    (a) =>
                      !q.options
                        .split(",")
                        .map((x: string) => x.trim())
                        .includes(a),
                  )
                )
                  fail("Invalid choice", 400);
              }
            await tx.application.create({ data: { teamId: t.id, responses } });
            await notify(tx, ids, "Registered · " + c.title, href);
            await notify(
              tx,
              [c.ownerId],
              "New application · " + name,
              "/organizer/competitions/" + competitionId,
              "Competition",
              info.mail === true,
            );
          }
          return { id: t.id, name };
        }
        fail("Unknown action", 400);
      },
      { isolationLevel: "Serializable" },
    ),
  );
}
