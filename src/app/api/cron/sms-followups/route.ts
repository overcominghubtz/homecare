import { NextRequest, NextResponse } from "next/server";
import { cronAuthorized } from "@/lib/cron-auth";
import { runSmsFollowUps } from "@/lib/sms";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Vercel Cron, once a day (see vercel.json): follow-up SMS to undecided clients. */
export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json({ error: "CRON_SECRET is not set." }, { status: 503 });
  }
  if (!cronAuthorized(req)) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  }
  try {
    const result = await runSmsFollowUps();
    console.log("[cron] sms-followups", JSON.stringify(result));
    return NextResponse.json(result);
  } catch (err) {
    console.error("[cron] sms-followups failed:", err);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
