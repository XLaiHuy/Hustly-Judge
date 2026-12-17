import { features } from "@/features/registry";
export function GET() {
  return Response.json({ ok: true, modules: features.map((f) => f.key) });
}
