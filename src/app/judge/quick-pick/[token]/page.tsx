import { QuickPick } from "@/features/judge-engine/components/Rubric";
export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return <QuickPick token={(await params).token} />;
}
