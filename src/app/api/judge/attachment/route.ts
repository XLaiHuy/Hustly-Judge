import { db } from "@/lib/db";
import { handle, fail } from "@/lib/session";
import { requireJudgeAccess } from "@/features/judge-engine/accessControl";
import { label } from "@/features/judge-engine/contracts";
export function GET(req: Request) {
  return handle(async () => {
    const id = label.parse(new URL(req.url).searchParams.get("submissionId"));
    const entry = await db.judgeSubmission.findUnique({
      where: { id },
      select: { roundId: true, sourceSubmissionId: true },
    });
    if (!entry?.sourceSubmissionId) fail("Submission not found", 404);
    await requireJudgeAccess(entry.roundId, "view");
    const sub = await db.submission.findUniqueOrThrow({
      where: { id: entry.sourceSubmissionId },
      select: { file: true, notes: true },
    });
    const [mime, bytes] = sub.file.split(",");
    const ext = mime.includes("wordprocessingml")
      ? "docx"
      : mime.includes("pdf")
        ? "pdf"
        : mime.includes("presentationml")
          ? "pptx"
          : mime.includes("zip")
            ? "zip"
            : "txt";
    throw new Response(bytes ? Buffer.from(bytes, "base64") : sub.notes, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Cache-Control": "private, no-store",
        "Content-Disposition": "attachment; filename=submission." + ext,
        "X-Content-Type-Options": "nosniff",
      },
    });
  });
}
