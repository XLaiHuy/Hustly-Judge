import type { Prisma } from "@prisma/client";
export async function notify(
  tx: Prisma.TransactionClient,
  ids: (string | null)[],
  message: string,
  href: string,
  kind = "Competition",
  submissionEmail = false,
) {
  const users = await tx.user.findMany({
    where: { id: { in: ids.filter((x): x is string => !!x) } },
    select: { id: true, settings: true },
  });
  await tx.notification.createMany({
    data: users
      .map((u) => {
        const preferences = u.settings as Record<string, unknown>;
        return {
          userId: u.id,
          kind,
          message,
          href,
          inApp: preferences[kind] !== false,
          emailPending: submissionEmail || preferences[kind + "Email"] === true,
        };
      })
      .filter((x) => x.inApp || x.emailPending),
  });
}
