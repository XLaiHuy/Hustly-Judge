import { db, list } from "@/lib/db";
import { mutation, fail } from "@/lib/session";
import { categories, types } from "@/lib/options";
import {
  choices,
  questionTypes,
  formats,
  templates,
  locations,
  fonts,
  motions,
  effects,
} from "@/lib/catalog";
import { z } from "zod";
export async function GET() {
  return Response.json(await list());
}
const str = z.string().trim().max(4000).default("");
const link = z
  .union([z.literal(""), z.url({ protocol: /^https?$/ })])
  .default("");
const draftLink = z
  .string()
  .trim()
  .max(4000)
  .refine(
    (s) => !/^(javascript|vbscript|data):/i.test(s.replace(/\s+/g, "")),
    "Unsafe link scheme",
  )
  .default("");
const image = z.union([
  link,
  z
    .string()
    .max(7000000)
    .regex(/^data:image\/(png|webp|jpeg);base64,[\w+/=]+$/),
]);
const safeInt = (fallback: number) =>
  z.preprocess((val) => {
    if (val === "" || val === null || val === undefined) return fallback;
    const n = Number(val);
    return Number.isFinite(n) && n >= 1 && n <= 30 ? Math.trunc(n) : fallback;
  }, z.number().int().min(1).max(30));
const makeForm = (publish: boolean) => {
  const lnk = publish ? link : draftLink;
  const img = publish
    ? image
    : z.union([
        draftLink,
        z
          .string()
          .max(7000000)
          .regex(/^data:image\/(png|webp|jpeg);base64,[\w+/=]+$/),
      ]);
  return z.object({
    title: str,
    host: str,
    description: str,
    banner: img.optional(),
    category: str,
    sub: str,
    type: str,
    start: str,
    end: str,
    appStart: str,
    deadline: str,
    booklet: lnk,
    facebook: lnk,
    instagram: lnk,
    web: lnk,
    email: str,
    min: publish ? z.coerce.number().int().min(1).max(30).default(1) : safeInt(1),
    max: publish ? z.coerce.number().int().min(1).max(30).default(5) : safeInt(5),
    hostType: str,
    location: str,
    format: str,
    audience: str,
    mode: str,
    external: lnk,
    template: str,
    mail: z.boolean().default(false),
    rounds: z
      .array(
        z.object({
          name: str,
          description: str,
          rules: str,
          start: str,
          end: str,
        }),
      )
      .default([]),
    prizes: z.array(z.object({ title: str, description: str })).default([]),
    contacts: z
      .array(z.object({ avatar: lnk, name: str, role: str, socialUrl: lnk }))
      .default([]),
    questions: z
      .array(
        z.object({
          scope: z.enum(["Team", "Member", "Additional"]),
          type: z.enum(questionTypes),
          label: str,
          helper: str,
          options: str,
          required: z.boolean().default(false),
        }),
      )
      .default([]),
  });
};
const date = (s: string) => new Date(s + (s.length === 16 ? ":00+07:00" : ""));
export async function POST(req: Request) {
  return mutation(req, async (u, b) => {
    if (u.role !== "ORGANIZER") fail("Organizer account required");
    const id = b.id ? z.string().parse(b.id) : undefined;
    const old = id ? await db.competition.findUnique({ where: { id } }) : null;
    if (id && old?.ownerId !== u.id) fail();
    if (b.action === "theme") {
      if (!old) fail();
      const themeConfig = z
        .object({
          color: z.string().regex(/^#[a-f0-9]{6}$/i),
          cover: image.optional(),
          font: z.enum(fonts),
          motion: z.enum(motions),
          effect: z.enum(effects),
        })
        .parse(b.theme);
      return db.competition.update({
        where: { id },
        data: {
          themeConfig,
          title: z.string().trim().min(1).max(500).parse(b.title),
        },
      });
    }
    if (old && old.status !== "DRAFT")
      fail("This competition is already published");
    const publish = b.action === "publish",
      d = makeForm(publish).parse(b);
    if (d.mode !== "External link") d.external = "";
    if (d.template === "Individual competition") {
      d.min = d.max = 1;
      d.questions = d.questions.map((q) => ({
        ...q,
        scope: q.scope === "Team" ? "Additional" : q.scope,
      }));
    }
    if (d.mode === "External link") {
      d.template ||= "Freestyle";
      d.questions = [];
      d.mail = false;
    }
    if (publish) {
      const missing = Object.entries({
        Title: d.title,
        Organization: d.host,
        Description: d.description,
        Category: Object.hasOwn(categories, d.category),
        "Sub-category":
          Object.hasOwn(categories, d.category) &&
          categories[d.category].includes(d.sub),
        "Competition type": types.includes(d.type),
        Location: locations.includes(d.location),
        Format: formats.includes(d.format),
        "Host type": d.hostType,
        "Open to": d.audience,
        "Start date": +date(d.start),
        "End date": +date(d.end),
        "Application start": +date(d.appStart),
        "Application deadline": +date(d.deadline),
        "Registration template": templates.includes(d.template),
        "External URL": d.mode !== "External link" || d.external,
      })
        .filter(([, x]) => !x)
        .map(([x]) => x);
      if (missing.length) fail("Please complete " + missing.join(", "), 400);
      if (
        d.min > d.max ||
        date(d.deadline) <= new Date() ||
        date(d.appStart) >= date(d.deadline) ||
        date(d.start) >= date(d.end) ||
        date(d.deadline) > date(d.end)
      )
        fail("Check team size and registration / event dates", 400);
      if (d.rounds.some((r) => !r.name || !(date(r.end) > date(r.start))))
        fail("Enter round names and valid start and end dates", 400);
      if (
        d.questions.some(
          (q) =>
            !q.label ||
            (choices.includes(q.type) &&
              q.options.split(",").filter((x) => x.trim()).length < 2),
        )
      )
        fail("Add question labels and at least two choices", 400);
      if (d.contacts.some((x) => !x.name) || d.prizes.some((x) => !x.title))
        fail("Enter organizer names and prize titles", 400);
    }
    const {
      title,
      host,
      description,
      category,
      type,
      location,
      hostType,
      audience,
      questions,
      ...info
    } = d;
    const deadline = +date(d.deadline) ? date(d.deadline) : new Date();
    const data = {
      title: title || "Untitled draft",
      host,
      description,
      category,
      type,
      location,
      hostType,
      audience,
      info,
      registrationSchema: questions,
      deadline,
      prize: d.prizes.map((p) => p.title).join(" · "),
      status: publish
        ? date(d.appStart) > new Date()
          ? "Upcoming"
          : "Open"
        : "DRAFT",
      ...(publish
        ? {
            prizes: { create: d.prizes },
            contacts: { create: d.contacts },
            rounds: {
              create: d.rounds.length
                ? d.rounds.map((r) => ({
                    name: r.name,
                    description: r.description,
                    rules: r.rules,
                    start: date(r.start),
                    deadline: date(r.end),
                  }))
                : [
                    {
                      name: "Final presentation",
                      start: date(d.start),
                      deadline: date(d.end),
                    },
                  ],
            },
          }
        : {}),
    };
    return id
      ? db.competition.update({ where: { id, status: "DRAFT" }, data })
      : db.competition.create({ data: { ...data, ownerId: u.id } });
  });
}
export const PATCH = POST;
