import { current, fail, handle, mutation } from "@/lib/session";
import { db } from "@/lib/db";
import { z } from "zod";
export async function GET() {
  return handle(async () => {
    const user = (await current()) ?? fail("Please log in", 401);
    const rows = await db.notification.findMany({
      where: { userId: user.id, inApp: true },
      select: {
        id: true,
        kind: true,
        href: true,
        read: true,
        message: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
    const ids = rows.map(
      (n) =>
        n.href.match(
          /^\/(?:competition|organizer\/competitions|projects|c)\/([\w-]+)/,
        )?.[1] || "",
    );
    const covers = new Map<string, string>();
    for (const c of await db.competition.findMany({
      where: { id: { in: ids } },
      select: { id: true, info: true },
    }))
      covers.set(c.id, (c.info as any).banner);
    for (const p of await db.project.findMany({
      where: { id: { in: ids } },
      select: { id: true, info: true },
    }))
      covers.set(p.id, (p.info as any).cover);
    return rows.map((n, i) => ({
      ...n,
      entityId: ids[i],
      cover: covers.get(ids[i]),
    }));
  });
}
export async function PATCH(req: Request) {
  return mutation(req, async (u, b) =>
    db.notification.updateMany({
      where: {
        userId: u.id,
        inApp: true,
        read: false,
        ...(b.all === true ? {} : { id: z.string().min(1).parse(b.id) }),
      },
      data: { read: true },
    }),
  );
}
