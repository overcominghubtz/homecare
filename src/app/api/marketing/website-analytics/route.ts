import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { assertMarketingAccess } from "@/lib/permissions";
import { getWebsiteSummary } from "@/lib/repo/website-analytics";

export async function GET(req: Request) {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  const denied = await assertMarketingAccess(session);
  if (denied) return denied;

  const daysParam = Number(new URL(req.url).searchParams.get("days") ?? 30);
  const days = [7, 30, 90].includes(daysParam) ? daysParam : 30;

  const summary = await getWebsiteSummary(days);
  return NextResponse.json({ summary });
}
