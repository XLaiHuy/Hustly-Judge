import { mutation } from "@/lib/session";
import { updateProject } from "@/lib/update-project";
import type { Params } from "@/lib/forms";
export async function POST(req: Request, { params }: Params) {
  const { id } = await params;
  return mutation(req, (u, b) =>
    updateProject(u, {
      id,
      action: "apply",
      roleId: b.roleId,
      message: b.message,
    }),
  );
}
