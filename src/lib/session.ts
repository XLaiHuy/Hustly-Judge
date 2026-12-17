import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
const key = () => {
  if (!process.env.JWT_SECRET) throw Error("Set JWT_SECRET");
  return new TextEncoder().encode(process.env.JWT_SECRET);
};
export async function login(id: string) {
  (await cookies()).set(
    "session",
    await new SignJWT({})
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(id)
      .setExpirationTime("7d")
      .sign(key()),
    {
      httpOnly: true,
      secure: process.env.SECURE_COOKIE === "true",
      sameSite: "lax",
      path: "/",
      maxAge: 604800,
    },
  );
}
export async function current() {
  const token = (await cookies()).get("session")?.value;
  if (!token) return null;
  const id = (
    await jwtVerify(token, key(), { algorithms: ["HS256"] }).catch(() => null)
  )?.payload.sub;
  return id
    ? db.user.findUnique({ where: { id }, omit: { password: true } })
    : null;
}
export function fail(message = "Access denied", status = 403): never {
  throw Response.json({ error: message }, { status });
}
export async function handle(work: () => Promise<unknown>) {
  try {
    return Response.json((await work()) ?? { ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    if (e instanceof ZodError || e instanceof SyntaxError)
      return Response.json(
        { error: "Check required fields, links and allowed values." },
        { status: 400 },
      );
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      ["P2002", "P2034"].includes(e.code)
    )
      return Response.json(
        { error: "Already registered, duplicate name or conflicting update." },
        { status: 409 },
      );
    console.error(e instanceof Error ? e.name : "Request failed");
    return Response.json(
      { error: "Unable to save. Please retry." },
      { status: 500 },
    );
  }
}
export function body(req: Request) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    fail();
  return req.json();
}
export type Me = NonNullable<Awaited<ReturnType<typeof current>>>;
export function mutation(
  req: Request,
  work: (user: Me, data: any) => Promise<unknown>,
) {
  return handle(async () =>
    work((await current()) ?? fail("Please log in", 401), await body(req)),
  );
}
