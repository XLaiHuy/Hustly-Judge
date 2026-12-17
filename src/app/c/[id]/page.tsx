import { db, detail } from "@/lib/db";
import { current } from "@/lib/session";
import { notFound } from "next/navigation";
import type { Params } from "@/lib/forms";
import Event from "@/ui/event";
import "./event.css";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/poppins/400.css";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/space-grotesk/400.css";
import "@fontsource/sora/400.css";
import "@fontsource/instrument-serif/400.css";
export default async function Page({
  params,
  searchParams,
}: Params & { searchParams: Promise<{ edit?: string }> }) {
  const item = await detail((await params).id);
  if (!item) notFound();
  const owner = (await current())?.id === item.ownerId;
  if (!owner)
    await db.competition.update({
      where: { id: item.id },
      data: { views: { increment: 1 } },
    });
  return (
    <Event
      item={item}
      owner={owner}
      edit={owner && (await searchParams).edit === "true"}
    />
  );
}
