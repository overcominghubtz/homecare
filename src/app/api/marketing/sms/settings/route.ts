import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { assertMarketingAccess } from "@/lib/permissions";
import { SMS_TEMPLATE_KEYS, getSmsSettings, listSmsMessages, saveSmsSettings } from "@/lib/sms";

export async function GET() {
  const session = await getCurrentUser();
  const denied = await assertMarketingAccess(session);
  if (denied) return denied;
  const [settings, messages] = await Promise.all([getSmsSettings(), listSmsMessages(100)]);
  return NextResponse.json({ settings, messages });
}

const schema = z.object({
  officePhone: z.string().trim().max(30).optional(),
  templates: z
    .array(z.object({ key: z.enum(SMS_TEMPLATE_KEYS), enabled: z.boolean(), text: z.string().trim().min(5).max(480) }))
    .optional(),
});

export async function PUT(req: Request) {
  const session = await getCurrentUser();
  const denied = await assertMarketingAccess(session);
  if (denied) return denied;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data" }, { status: 400 });
  }
  await saveSmsSettings(parsed.data);
  return NextResponse.json({ settings: await getSmsSettings() });
}
