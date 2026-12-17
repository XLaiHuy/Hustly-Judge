import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET() {
  const database = await db.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  return Response.json(
    { database, nvidiaConfigured: !!process.env.NVIDIA_API_KEY?.trim() },
    { status: database ? 200 : 503 },
  );
}
