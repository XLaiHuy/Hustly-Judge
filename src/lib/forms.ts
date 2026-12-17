import { z } from "zod";
const field = z.string().trim().min(1).max(120);
export const types = [
  "Hackathon",
  "Case Competition",
  "Pitch / Startup",
  "Research / Paper",
  "Debate / MUN",
];
export const competition = z.object({
  title: field,
  host: field,
  hostType: field,
  category: field,
  type: field,
  audience: field,
  location: field,
  description: z.string().trim().min(1).max(3000),
  deadline: z.coerce
    .date()
    .refine(
      (date) => date.getTime() > Date.now(),
      "Choose a future registration deadline",
    ),
  prize: field,
  questions: z.array(field).max(10).default([]),
});
export const team = z.object({
  name: field,
  userId: z.uuid().optional(),
  answers: z.array(z.string().trim().min(1).max(300)).max(10).default([]),
});
export type Params = { params: Promise<{ id: string }> };
