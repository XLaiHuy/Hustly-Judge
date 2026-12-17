import { db } from "./db";
import { fail, type Me } from "./session";
import { notify } from "./notify";
import { z } from "zod";
const title = z.string().trim().min(1).max(150);
const description = z.string().trim().min(1).max(1000);
export function updateProject(u: Me, b: any) {
  return db.$transaction(
    async (tx) => {
      const id = title.parse(b.id);
      const project = await tx.project.findUnique({
        where: { id },
        include: { roles: { include: { applications: true } } },
      });
      if (!project) fail("Project not found", 404);
      const info = project.info as any,
        owner = project.ownerId === u.id,
        href = "/projects/" + id;
      if (b.action === "status" && owner)
        return tx.project.update({
          where: { id },
          data: {
            status: z.enum(["Active", "Completed"]).parse(b.status),
            info: {
              ...info,
              recruiting: z.enum(["Open now", "Not yet"]).parse(b.recruiting),
            },
          },
        });
      const role = project.roles.find((x) => x.id === b.roleId);
      if (!role) fail("Choose a role", 400);
      const open =
        project.status === "Active" &&
        info.recruiting === "Open now" &&
        role.applications.filter((x) => x.status === "ACCEPTED").length <
          role.needed;
      if (b.action === "apply") {
        if (owner || !open || info.privacy === "Private")
          fail("Role unavailable");
        await tx.projectApplication.create({
          data: {
            userId: u.id,
            roleId: role.id,
            message: description.parse(b.message),
          },
        });
        return notify(
          tx,
          [project.ownerId],
          u.name + " applied for " + role.title,
          href,
          "Project",
        );
      }
      const a = role.applications.find((x) => x.id === b.applicationId);
      if (!owner || !a || a.status !== "PENDING") fail();
      const status = z.enum(["ACCEPTED", "REJECTED"]).parse(b.action);
      if (!open && status === "ACCEPTED")
        fail("Recruitment closed or role filled", 409);
      await tx.projectApplication.update({
        where: { id: a.id },
        data: { status },
      });
      return notify(
        tx,
        [a.userId],
        project.title + " · " + status,
        href,
        "Project",
      );
    },
    { isolationLevel: "Serializable" },
  );
}
