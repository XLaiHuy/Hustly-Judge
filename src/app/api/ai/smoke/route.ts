import { generate } from "@/lib/ai/nvidiaClient";
import { z } from "zod";
export async function POST() {
  return Response.json(
    await generate(
      'Reply only with JSON {"ok":true}',
      z.object({ ok: z.literal(true) }),
    ),
  );
}
