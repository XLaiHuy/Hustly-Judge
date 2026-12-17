import { mutation } from "@/lib/session";
import { db } from "@/lib/db";
import { categories, types, statuses, sorts } from "@/lib/options";
import { z } from "zod";
const color = z.string().regex(/^#[a-f0-9]{6}$/i);
const flag = z.boolean();
const time = z.union([z.literal(""), z.iso.time()]);
const settings = z
  .object({
    theme: z.enum(["Light", "Dark", "System"]),
    accent: color,
    header: color,
    size: z.coerce.number().min(75).max(150),
    tags: flag,
    reduce: flag,
    density: z.enum(["Comfortable", "Compact"]),
    categories: z.array(
      z.enum([...Object.keys(categories), "Arts", "Marketing"]),
    ),
    types: z.array(z.enum(types)),
    statuses: z.array(z.enum(statuses)),
    sort: z.enum(sorts),
    open: flag,
    Competition: flag,
    Team: flag,
    Project: flag,
    Deadline: flag,
    CompetitionEmail: flag,
    TeamEmail: flag,
    ProjectEmail: flag,
    DeadlineEmail: flag,
    reminder: z.enum(["1", "3", "7"]),
    quiet: time,
    until: time,
    lang: z.enum(["EN", "VI"]),
    timezone: z.enum([
      ...Intl.supportedValuesOf("timeZone"),
      "Asia/Ho_Chi_Minh",
      "UTC",
    ]),
    date: z.enum(["DD/MM/YYYY", "MM/DD/YYYY"]),
  })
  .partial();
export async function PATCH(req: Request) {
  return mutation(req, async (u, b) => {
    const data = settings.parse({ ...(u.settings as object), ...b });
    await db.user.update({ where: { id: u.id }, data: { settings: data } });
  });
}
