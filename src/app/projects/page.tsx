import { db } from "@/lib/db";
import { current } from "@/lib/session";
import Projects from "@/ui/projects";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ create?: string }>;
}) {
  const u = await current();
  const projects = await db.project.findMany({
    where: { info: { path: ["privacy"], equals: "Public" } },
    include: {
      followers: { where: { userId: u?.id || "" }, select: { userId: true } },
      _count: { select: { followers: true } },
      roles: {
        include: {
          applications: {
            where: { userId: u?.id || "" },
            select: { status: true },
          },
          _count: {
            select: { applications: { where: { status: "ACCEPTED" } } },
          },
        },
      },
      owner: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return (
    <Projects projects={projects} create={!!(await searchParams).create} />
  );
}
