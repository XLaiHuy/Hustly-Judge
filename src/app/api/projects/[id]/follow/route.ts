import { mutation, fail } from "@/lib/session";
import { db } from "@/lib/db";
import type { Params } from "@/lib/forms";
export async function POST(req: Request, { params }: Params) {
  const { id: projectId } = await params;
  return mutation(req, (u, b) =>
    db.$transaction(
      async (tx) => {
        const p = await tx.project.findUnique({ where: { id: projectId } });
        if (!p || (p.info as any).privacy !== "Public")
          fail("Project not found", 404);
        const key = { projectId, userId: u.id },
          where = { projectId_userId: key };
        const following =
          typeof b.following === "boolean"
            ? b.following
            : !(await tx.projectFollow.findUnique({ where }));
        if (following)
          await tx.projectFollow.upsert({ where, update: {}, create: key });
        else await tx.projectFollow.deleteMany({ where: key });
        return {
          following,
          count: await tx.projectFollow.count({ where: { projectId } }),
        };
      },
      { isolationLevel: "Serializable" },
    ),
  );
}
