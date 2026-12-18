import { login, handle, fail, body } from "@/lib/session";
import { db } from "@/lib/db";
import { cookies } from "next/headers";
import { z } from "zod";
import bcrypt from "bcryptjs";
export async function POST(
  req: Request,
  { params }: { params: Promise<{ action: string }> },
) {
  return handle(async () => {
    const { action } = await params;
    const b = await body(req);
    if (action === "logout") {
      (await cookies()).delete("session");
      return;
    }
    if (action === "demo" && process.env.DEMO_LOGIN === "true") {
      const id =
        b.role === "echo"
          ? "seed-member-sub_04"
          : "demo-" + z.enum(["student", "organizer", "judge"]).parse(b.role);
      await db.user.findUniqueOrThrow({ where: { id } });
      return login(id);
    }
    const email = z.email().parse(b.email).toLowerCase();
    const password = z
      .string()
      .min(8)
      .refine((s) => Buffer.byteLength(s) <= 72)
      .parse(b.password);
    if (action === "signup") {
      if (email.endsWith("@example.test")) fail("Reserved demo address", 400);
      if (await db.user.findUnique({ where: { email } }))
        fail("Email already registered", 409);
      const u = await db.user.create({
        data: {
          name: z.string().trim().min(1).max(80).parse(b.name),
          role: z.enum(["STUDENT", "ORGANIZER"]).parse(b.role),
          email,
          password: await bcrypt.hash(password, 11),
        },
      });
      return login(u.id);
    }
    const u = await db.user.findUnique({ where: { email } });
    if (
      action !== "login" ||
      !u ||
      !(await bcrypt.compare(password, u.password))
    )
      fail("Invalid email or password", 401);
    await login(u.id);
  });
}
