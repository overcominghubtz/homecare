import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { checkIntegrationKey } from "@/lib/integration-auth";
import { WEBSITE_EVENT_TYPES, insertWebsiteEvents } from "@/lib/repo/website-analytics";

/**
 * Receives analytics events from the public website. The website's
 * Netlify function holds the integration key and forwards the browser's
 * events here; browsers never see the key.
 */

const opt = (max: number) => z.string().trim().max(max).optional().nullable();

const eventSchema = z.object({
  visitorId: opt(64),
  sessionId: opt(64),
  type: z.enum(WEBSITE_EVENT_TYPES),
  path: opt(300),
  label: opt(120),
  referrer: opt(300),
  utmSource: opt(100),
  utmMedium: opt(100),
  utmCampaign: opt(100),
  device: opt(20),
  lang: opt(10),
  country: opt(4),
});

const bodySchema = z.object({ events: z.array(eventSchema).min(1).max(50) });

export async function POST(req: NextRequest) {
  const auth = checkIntegrationKey(req);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid data" },
      { status: 400 }
    );
  }

  const saved = await insertWebsiteEvents(parsed.data.events);
  return NextResponse.json({ saved }, { status: 201 });
}
