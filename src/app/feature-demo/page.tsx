import { redirect } from "next/navigation";
import { current } from "@/lib/session";
import { poolUrl } from "@/features/judge-engine/routes";

export default async function Demo({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  if ((await current())?.role === "ORGANIZER") redirect("/organizer/judge-desk");
  const { id } = await searchParams;
  redirect(poolUrl(id || "demo-1"));
}
