import { db } from "@/lib/db";
import { mutation } from "@/lib/session";
import { updateProject } from "@/lib/update-project";
import { z } from "zod";
import { projectTypes, durations } from "@/lib/projects";
export async function GET() {
  return Response.json(
    await db.project.findMany({
      where: { info: { path: ["privacy"], equals: "Public" } },
      include: { roles: true },
    }),
  );
}
const title = z.string().trim().min(1).max(150);
const description = z.string().trim().min(1).max(1000);
export async function POST(req: Request) {
  return mutation(req, async (u, b) => {
    const data = z
      .object({
        title,
        description,
        type: z.enum(projectTypes),
        duration: z.enum(durations),
        privacy: z.enum(["Public", "Private"]),
        recruiting: z.enum(["Open now", "Not yet"]),
        cover: z
          .string()
          .max(7000000)
          .regex(/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/)
          .optional(),
        links: z.string().max(2000).default(""),
        roles: z
          .array(
            z.object({
              title,
              needed: z.coerce.number().int().min(1).max(100),
              skills: title,
              description,
            }),
          )
          .min(1)
          .max(30),
      })
      .parse(b);
    for (const link of data.links.split(/\s+/).filter(Boolean))
      z.url({ protocol: /^https?$/ }).parse(link);
    const { title: name, description: body, roles, ...info } = data;
    return db.project.create({
      data: {
        ownerId: u.id,
        title: name,
        description: body,
        info,
        roles: { create: roles },
      },
    });
  });
}
export async function PATCH(req: Request) {
  return mutation(req, updateProject);
}
