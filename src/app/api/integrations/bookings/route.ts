import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { checkIntegrationKey } from "@/lib/integration-auth";
import { createBookingSchema } from "@/lib/validation/bookings";
import { createBooking } from "@/lib/repo/bookings";
import { ensureIntegrationUser } from "@/lib/repo/integration-user";
import { query } from "@/lib/db";
import { notifyOnce, pushConfigured } from "@/lib/push";
import { createLeadFromWebsiteBooking, leadSourceFromUtm } from "@/lib/repo/marketing-workspace";
import { getOfficePhone, sendTemplate } from "@/lib/sms";

/** Push alert to every approved admin; failures never block the booking. */
async function alertAdmins(booking: { id: string }, name: string, service: string) {
  if (!pushConfigured()) return;
  try {
    const admins = await query<{ id: string }>(
      `SELECT id FROM users WHERE role = 'ADMIN' AND status = 'APPROVED'`
    );
    await Promise.all(
      admins.map((a) =>
        notifyOnce({
          userId: a.id,
          kind: "website_booking",
          dedupeKey: `website_booking:${booking.id}:${a.id}`,
          payload: {
            title: "New booking from the website",
            body: `${name}: ${service}`,
            url: `/bookings/${booking.id}`,
          },
        }).catch(() => null)
      )
    );
  } catch {
    // Alerts are best effort.
  }
}

/**
 * Mlango wa kupokea bookings kutoka app ya wateja.
 *
 * `POST /api/bookings` ipo tayari, lakini inahitaji `getCurrentUser()`
 * — cookie ya session ya admin aliyeingia kwenye browser. Server ya app
 * ya wateja haina browser wala cookie, kwa hiyo haiwezi kuitumia kamwe.
 * Ndiyo maana mlango huu upo.
 *
 * Umewekwa `/api/integrations/` na si kuongeza ufunguo kwenye ule wa
 * zamani kwa makusudi: njia mbili tofauti za kuthibitisha kwenye
 * function moja ni jinsi mtu anavyokosea kuruhusu asiyestahili. Ule ni
 * wa binadamu; huu ni wa mashine, na unafanya kitu kimoja tu.
 *
 * Bookings zinazoingia hapa zinakuwa na status NEW, kama nyingine zote,
 * na zinaonekana kwenye ukurasa uleule wa /bookings.
 */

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

  // Schema ileile inayotumika kwenye fomu ya admin. Ikibadilika,
  // inabadilika pande zote mbili kwa wakati mmoja — ambayo ndiyo hoja.
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid data" },
      { status: 400 }
    );
  }
  const d = parsed.data;

  const integrationUser = await ensureIntegrationUser();

  const booking = await createBooking({
    fullName: d.fullName,
    phone: d.phone,
    serviceType: d.serviceType,
    preferredDate: d.preferredDate ? d.preferredDate : null,
    notes: d.notes ? d.notes : null,
    createdById: integrationUser.id,
    // Requests from the client app are "Website / app" unless it says otherwise.
    source: d.source ?? "WEBSITE",
    sourceDetail: d.sourceDetail ? d.sourceDetail : null,
  });

  await alertAdmins(booking, d.fullName, d.serviceType);

  // Extra details the website sends alongside the booking.
  const extra = (body ?? {}) as Record<string, unknown>;
  const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
  const utmSource = str(extra.utmSource, 100);
  const utmMedium = str(extra.utmMedium, 30);
  const location = str(extra.location, 200);

  // Also in the Leads list, linked to this booking, for Marketing follow-up.
  try {
    await createLeadFromWebsiteBooking({
      bookingId: booking.id,
      name: d.fullName,
      phone: d.phone,
      interest: d.serviceType,
      location,
      notes: d.notes ? d.notes : null,
      source: leadSourceFromUtm(utmSource, utmMedium),
      userId: integrationUser.id,
    });
  } catch (e) {
    console.error("lead from website booking failed", e);
  }

  // Automatic SMS (recorded even while no gateway is connected).
  try {
    const vars = { name: d.fullName.split(" ")[0], phone: d.phone, service: d.serviceType };
    await sendTemplate("booking_received", d.phone, vars, { type: "booking", id: booking.id });
    await sendTemplate("admin_alert", await getOfficePhone(), { ...vars, name: d.fullName }, { type: "booking", id: booking.id });
  } catch (e) {
    console.error("sms after website booking failed", e);
  }

  return NextResponse.json({ booking }, { status: 201 });
}

/**
 * GET haipo kwa makusudi. Mlango huu ni wa kuingiza tu — app ya wateja
 * haina sababu ya kusoma bookings za wengine, na Next.js itarudisha
 * 405 yenyewe kwa method yoyote isiyotangazwa hapa.
 */
