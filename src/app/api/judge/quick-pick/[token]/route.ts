import { db } from "@/lib/db";
import { body, fail, handle } from "@/lib/session";
import { picks } from "@/features/judge-engine/contracts";
type Context = { params: Promise<{ token: string }> };
const select = { name: true, quickPicksJson: true };
export function GET(_: Request, { params }: Context) {
  return handle(
    async () =>
      (await db.judgeRound.findUnique({
        where: { quickPickToken: (await params).token },
        select,
      })) ?? fail("Liên kết hết hạn", 404),
  );
}
export function PATCH(req: Request, { params }: Context) {
  return handle(async () =>
    db.judgeRound.update({
      where: { quickPickToken: (await params).token },
      data: { quickPicksJson: picks.parse((await body(req)).quickPicks) },
      select,
    }),
  );
}
