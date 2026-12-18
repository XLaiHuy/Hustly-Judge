import { requireJudgeAccess } from "@/features/judge-engine/accessControl";
import { db } from "@/lib/db";
import { body, fail, handle } from "@/lib/session";
import { picks } from "@/features/judge-engine/contracts";
type Context = { params: Promise<{ token: string }> };
const select = { name: true, quickPicksJson: true };
async function check(ctx: Context) {
  const quickPickToken = (await ctx.params).token;
  const r =
    (await db.judgeRound.findUnique({
      where: { quickPickToken },
      select: { id: true },
    })) ?? fail("Round not found", 404);
  await requireJudgeAccess(r.id, "manage");
  return r;
}
export function GET(_: Request, ctx: Context) {
  return handle(async () =>
    db.judgeRound.findUniqueOrThrow({ where: await check(ctx), select }),
  );
}
export function PATCH(req: Request, ctx: Context) {
  return handle(async () =>
    db.judgeRound.update({
      where: await check(ctx),
      data: { quickPicksJson: picks.parse((await body(req)).quickPicks) },
      select,
    }),
  );
}
