import "./globals.css";
import "./platform.css";
import "./discovery.css";
import "@fontsource-variable/inter";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@/features/judge-engine/components/judge.css";

import { Shell } from "@/ui/shell";
export const metadata = { title: "Hustly Space · Demo" };
import { current } from "@/lib/session";
import { db } from "@/lib/db";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await current();
  const canManage =
    user &&
    (user.role === "ORGANIZER" ||
      !!(await db.competitionMemberAccess.count({
        where: { userId: user.id },
      })));
  const deskIds = user
    ? (
        await db.competition.findMany({
          where: {
            OR: [
              { ownerId: user.id },
              {
                access: {
                  some: { userId: user.id, role: { in: ["ADMIN", "JUDGE"] } },
                },
              },
            ],
            status: { not: "DRAFT" },
          },
          select: { id: true },
          orderBy: { id: "asc" },
        })
      ).map((c) => c.id)
    : [];
  const notes = user
    ? await db.notification.findMany({
        where: { userId: user.id, inApp: true },
        select: { id: true, read: true },
        orderBy: { createdAt: "desc" },
      })
    : [];
  return (
    <html lang="en">
      <body>
        <Shell
          user={user}
          notes={notes}
          deskIds={deskIds}
          canManage={canManage}
          demo={process.env.DEMO_LOGIN === "true"}
        >
          {children}
        </Shell>
      </body>
    </html>
  );
}
