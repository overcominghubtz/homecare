import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { assertMarketingAccess } from "@/lib/permissions";
import { normalizePhone, sendSms } from "@/lib/sms";

const schema = z.object({
  to: z.string().trim().min(9).max(30),
  body: z.string().trim().min(2, "Write the message").max(480),
});

/** A one-off SMS from Marketing (e.g. to a lead). */
export async function POST(req: Request) {
  const session = await getCurrentUser();
  const denied = await assertMarketingAccess(session);
  if (denied || !session) return denied!;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data" }, { status: 400 });
  }
  if (!normalizePhone(parsed.data.to)) {
    return NextResponse.json({ error: "Invalid phone number." }, { status: 400 });
  }
  const r = await sendSms({ to: parsed.data.to, body: parsed.data.body, kind: "manual", createdById: session.id });
  return NextResponse.json({ result: r }, { status: 201 });
}
