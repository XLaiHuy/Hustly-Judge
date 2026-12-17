import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
function quiet(s) {
  if (!s.quiet || !s.until || s.quiet === s.until) return false;
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: s.timezone || "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
  return s.quiet < s.until
    ? time >= s.quiet && time < s.until
    : time >= s.quiet || time < s.until;
}
try {
  const rounds = await db.round.findMany({
    where: {
      deadline: { gt: new Date(), lte: new Date(Date.now() + 7 * 86400000) },
    },
    include: {
      competition: {
        include: {
          teams: {
            where: { application: { is: { status: { not: "Rejected" } } } },
            include: {
              members: { include: { user: { select: { settings: true } } } },
            },
          },
        },
      },
    },
  });
  for (const r of rounds)
    for (const t of r.competition.teams)
      for (const m of t.members) {
        const s = m.user.settings;
        if (
          quiet(s) ||
          r.deadline - Date.now() > Number(s.reminder || 1) * 86400000
        )
          continue;
        const dedupe =
          "deadline:" + m.userId + ":" + r.id + ":" + r.deadline.toISOString();
        await db.notification.upsert({
          where: { dedupe },
          update: {},
          create: {
            dedupe,
            userId: m.userId,
            inApp: s.Deadline !== false,
            emailPending: !!s.DeadlineEmail,
            href: "/competition/" + r.competitionId + "/pool#1",
            message:
              r.competition.title +
              " · " +
              r.name +
              " due " +
              r.deadline.toISOString(),
          },
        });
      }
  const url = process.env.MAIL_WEBHOOK_URL,
    token = process.env.MAIL_WEBHOOK_TOKEN;
  if (url && token) {
    if (new URL(url).protocol !== "https:")
      throw Error("Configure an HTTPS mail webhook");
    const pending = await db.notification.findMany({
      where: { emailPending: true },
      include: { user: { select: { email: true, settings: true } } },
    });
    for (const n of pending) {
      if (quiet(n.user.settings) || n.user.email.endsWith(".test")) continue;
      const res = await fetch(url, {
        method: "POST",
        redirect: "error",
        headers: {
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
          "Idempotency-Key": n.id,
        },
        body: JSON.stringify({
          to: n.user.email,
          message: n.message,
          href: n.href,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok)
        await db.notification.update({
          where: { id: n.id },
          data: { emailSent: new Date(), emailPending: false },
        });
      else console.warn("Mail service returned", res.status);
    }
  }
  console.log("Notification scan complete");
} finally {
  await db.$disconnect();
}
