import "./globals.css";
import "./platform.css";
import "./discovery.css";
import "@fontsource-variable/inter";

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
          canManage={canManage}
          demo={process.env.DEMO_LOGIN === "true"}
        >
          {children}
        </Shell>
      </body>
    </html>
  );
}
