import { body, current, handle, fail } from "@/lib/session";
import { db } from "@/lib/db";
import { z } from "zod";
export async function POST(req: Request) {
  return handle(async () => {
    const content = z
      .string()
      .trim()
      .min(2)
      .max(500)
      .parse((await body(req)).content);
    if (
      /^\w+:\/\//.test(content) &&
      !z.url({ protocol: /^https?$/ }).safeParse(content).success
    )
      fail("Enter a valid competition name or link", 400);
    return db.competitionRequest.create({
      data: { content, userId: (await current())?.id },
      select: { id: true },
    });
  });
}
