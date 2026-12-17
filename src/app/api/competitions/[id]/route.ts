import { detail } from "@/lib/db";
import type { Params } from "@/lib/forms";
export async function GET(_: Request, { params }: Params) {
  const item = await detail((await params).id);
  return item
    ? Response.json(item)
    : Response.json({ error: "Competition not found" }, { status: 404 });
}
