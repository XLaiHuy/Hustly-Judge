import { mutation, fail } from "@/lib/session";
import { db } from "@/lib/db";
import { z } from "zod";
import { skills, profileFields } from "@/lib/options";
import type { Params } from "@/lib/forms";
export async function PATCH(req: Request, { params }: Params) {
  return mutation(req, async (u, b) => {
    if (u.id !== (await params).id) fail();
    const name = z.string().trim().min(1).max(80).parse(b.name);
    const profile: Record<string, any> = {};
    for (const k of [
      ...Object.keys(profileFields),
      "projects",
      "competitions",
    ]) {
      if (k === "name") continue;
      if (k === "skills") {
        profile.skills = z
          .array(z.enum(skills))
          .max(5)
          .parse(b.skills || []);
        continue;
      }
      const v = z
        .string()
        .trim()
        .max(2000)
        .parse(b[k] ?? "");
      if (
        v &&
        ["facebook", "instagram", "linkedin", "avatar", "cover", "cv"].includes(
          k,
        )
      )
        z.url({ protocol: /^https?$/ }).parse(v);
      if (k === "tribe" && v)
        z.enum(["Ferno", "Ocea", "Jade", "Aura"]).parse(v);
      profile[k] = v;
    }
    await db.user.update({ where: { id: u.id }, data: { name, profile } });
  });
}
