import { query, queryOne } from "./db";
import { COMPANY } from "./brand";

/**
 * SMS automation.
 *
 * Two ways to send, chosen by environment variables (Vercel → Settings →
 * Environment Variables). Until one is set, every message is recorded with
 * status NOT_CONFIGURED.
 *
 * 1. Free: your own Android phone, with the open-source "SMS Gateway for
 *    Android" app (sms-gate.app) in Cloud mode. SMS go out from the phone's
 *    SIM, paid by its SMS bundle.
 *      SMS_ANDROID_USER       username shown in the app (Cloud Server section)
 *      SMS_ANDROID_PASSWORD   password shown in the app
 *      SMS_ANDROID_URL        optional, default https://api.sms-gate.app/3rdparty/v1
 *
 * 2. A paid SMS gateway (sender name such as DIVINECARE):
 *      SMS_API_URL, SMS_API_KEY, SMS_SENDER_ID
 *    adapt `sendThroughHttpGateway` to its request shape.
 *
 * If both are set, the Android phone is used.
 */

export const SMS_TEMPLATE_KEYS = ["booking_received", "admin_alert", "followup", "visit_reminder"] as const;
export type SmsTemplateKey = (typeof SMS_TEMPLATE_KEYS)[number];

export const SMS_DEFAULTS: Record<SmsTemplateKey, { label: string; when: string; enabled: boolean; text: string }> = {
  booking_received: {
    label: "Thank-you to a new client",
    when: "Right after someone sends a request on the website",
    enabled: true,
    text: `Habari {name}, asante kwa kuwasiliana na ${COMPANY.name}. Tumepokea ombi lako la {service}. Tutakupigia hivi karibuni kupanga tathmini BURE. Simu/WhatsApp: ${COMPANY.phone}`,
  },
  admin_alert: {
    label: "Alert to the office",
    when: "Right after a website request (sent to the office number)",
    enabled: true,
    text: "Booking mpya kutoka website: {name}, {phone}, {service}. Mpigie leo.",
  },
  followup: {
    label: "Follow-up to an undecided client",
    when: "2 days after the request, if it has not become a patient yet",
    enabled: true,
    text: `Habari {name}, ni ${COMPANY.name}. Bado tuko tayari kukusaidia na {service}. Ziara ya kwanza ya tathmini ni BURE. Tupigie au WhatsApp ${COMPANY.phone}.`,
  },
  visit_reminder: {
    label: "Visit reminder",
    when: "Reserved for visit reminders to families (turn on when the gateway is connected)",
    enabled: false,
    text: `Habari {name}, kumbusho: nesi wa ${COMPANY.name} atakutembelea kesho. Maswali: ${COMPANY.phone}.`,
  },
};

const settingKey = (k: SmsTemplateKey, part: "text" | "enabled") => `sms_${k}_${part}`;
const OFFICE_KEY = "sms_office_phone";

function androidConfigured(): boolean {
  return Boolean(process.env.SMS_ANDROID_USER && process.env.SMS_ANDROID_PASSWORD);
}

function httpGatewayConfigured(): boolean {
  return Boolean(process.env.SMS_API_URL && process.env.SMS_API_KEY);
}

export function smsConfigured(): boolean {
  return androidConfigured() || httpGatewayConfigured();
}

export function smsGatewayName(): "android" | "gateway" | null {
  if (androidConfigured()) return "android";
  if (httpGatewayConfigured()) return "gateway";
  return null;
}

/** 0627 858 827 / +255627858827 / 255627858827 → 255627858827 */
export function normalizePhone(raw: string): string | null {
  const d = raw.replace(/\D/g, "");
  if (/^0\d{9}$/.test(d)) return `255${d.slice(1)}`;
  if (/^255\d{9}$/.test(d)) return d;
  if (/^\d{9}$/.test(d)) return `255${d}`;
  if (d.length >= 10 && d.length <= 15) return d;
  return null;
}

export interface SmsSettings {
  configured: boolean;
  gateway: "android" | "gateway" | null;
  senderId: string;
  officePhone: string;
  templates: { key: SmsTemplateKey; label: string; when: string; enabled: boolean; text: string }[];
}

export async function getSmsSettings(): Promise<SmsSettings> {
  const rows = await query<{ key: string; value: string | null }>(
    `SELECT key, value FROM app_settings WHERE key LIKE 'sms\\_%'`
  );
  const map = new Map(rows.map((r) => [r.key, r.value ?? ""]));
  return {
    configured: smsConfigured(),
    gateway: smsGatewayName(),
    senderId: process.env.SMS_SENDER_ID ?? "",
    officePhone: map.get(OFFICE_KEY) || COMPANY.phone,
    templates: SMS_TEMPLATE_KEYS.map((key) => {
      const d = SMS_DEFAULTS[key];
      const en = map.get(settingKey(key, "enabled"));
      return {
        key,
        label: d.label,
        when: d.when,
        enabled: en === undefined || en === "" ? d.enabled : en === "true",
        text: map.get(settingKey(key, "text")) || d.text,
      };
    }),
  };
}

export async function saveSmsSettings(input: {
  officePhone?: string;
  templates?: { key: SmsTemplateKey; enabled: boolean; text: string }[];
}): Promise<void> {
  const set = (k: string, v: string) =>
    query(
      `INSERT INTO app_settings (key, value, updated_at) VALUES ($1, $2, now())
       ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = now()`,
      [k, v]
    );
  if (input.officePhone !== undefined) await set(OFFICE_KEY, input.officePhone.trim());
  for (const t of input.templates ?? []) {
    if (!SMS_TEMPLATE_KEYS.includes(t.key)) continue;
    await set(settingKey(t.key, "enabled"), String(t.enabled));
    await set(settingKey(t.key, "text"), t.text.trim().slice(0, 480));
  }
}

export function fillTemplate(text: string, vars: Record<string, string | null | undefined>): string {
  return text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? "").toString()).replace(/\s{2,}/g, " ").trim();
}

type GatewayResult = { ok: boolean; ref?: string; error?: string };

/** Free: SMS Gateway for Android, Cloud mode (https://docs.sms-gate.app). */
async function sendThroughAndroid(to: string, body: string, id: string): Promise<GatewayResult> {
  const base = (process.env.SMS_ANDROID_URL || "https://api.sms-gate.app/3rdparty/v1").replace(/\/+$/, "");
  const auth = Buffer.from(`${process.env.SMS_ANDROID_USER}:${process.env.SMS_ANDROID_PASSWORD}`).toString("base64");
  const payload = JSON.stringify({ id, textMessage: { text: body }, phoneNumbers: [`+${to}`] });
  const post = (path: string) =>
    fetch(`${base}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Basic ${auth}` },
      body: payload,
    });
  try {
    let res = await post("/messages");
    // Older servers use the singular path.
    if (res.status === 404) res = await post("/message");
    const text = await res.text();
    if (!res.ok) return { ok: false, error: `${res.status} ${text.slice(0, 200)}` };
    let ref = id;
    try {
      ref = JSON.parse(text).id ?? id;
    } catch {
      // keep our id
    }
    return { ok: true, ref };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Network error" };
  }
}

async function sendThroughGateway(to: string, body: string, id: string): Promise<GatewayResult> {
  if (androidConfigured()) return sendThroughAndroid(to, body, id);
  return sendThroughHttpGateway(to, body);
}

/** A paid HTTP SMS gateway. Adapt the request shape to the chosen provider. */
async function sendThroughHttpGateway(to: string, body: string): Promise<GatewayResult> {
  const url = process.env.SMS_API_URL!;
  const key = process.env.SMS_API_KEY!;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ to, message: body, sender: process.env.SMS_SENDER_ID || undefined }),
    });
    const text = await res.text();
    if (!res.ok) return { ok: false, error: `${res.status} ${text.slice(0, 200)}` };
    return { ok: true, ref: text.slice(0, 120) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Network error" };
  }
}

export interface SendSmsInput {
  to: string;
  body: string;
  kind: string;
  relatedType?: "booking" | "lead" | null;
  relatedId?: string | null;
  createdById?: string | null;
}

/**
 * Records the SMS and sends it if a gateway is connected. Automatic messages
 * (kind ≠ manual) are sent at most once per record and phone number.
 */
export async function sendSms(input: SendSmsInput): Promise<{ id: string; status: string } | null> {
  const to = normalizePhone(input.to);
  if (!to) return null;
  const row = await queryOne<{ id: string }>(
    `INSERT INTO sms_messages (to_phone, body, kind, status, related_type, related_id, created_by_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT DO NOTHING RETURNING id`,
    [
      to,
      input.body.slice(0, 480),
      input.kind,
      smsConfigured() ? "QUEUED" : "NOT_CONFIGURED",
      input.relatedType ?? null,
      input.relatedId ?? null,
      input.createdById ?? null,
    ]
  );
  if (!row) return null; // already sent for this record
  if (!smsConfigured()) return { id: row.id, status: "NOT_CONFIGURED" };

  const r = await sendThroughGateway(to, input.body, row.id);
  await query(
    `UPDATE sms_messages SET status = $2, provider_ref = $3, error = $4, sent_at = CASE WHEN $2 = 'SENT' THEN now() END
      WHERE id = $1`,
    [row.id, r.ok ? "SENT" : "FAILED", r.ref ?? null, r.error ?? null]
  );
  return { id: row.id, status: r.ok ? "SENT" : "FAILED" };
}

/** Sends a template if it is switched on. */
export async function sendTemplate(
  key: SmsTemplateKey,
  to: string,
  vars: Record<string, string | null | undefined>,
  related?: { type: "booking" | "lead"; id: string }
) {
  const settings = await getSmsSettings();
  const t = settings.templates.find((x) => x.key === key);
  if (!t?.enabled) return null;
  return sendSms({
    to,
    body: fillTemplate(t.text, vars),
    kind: key,
    relatedType: related?.type ?? null,
    relatedId: related?.id ?? null,
  });
}

export async function getOfficePhone(): Promise<string> {
  return (await getSmsSettings()).officePhone;
}

export interface SmsMessageRow {
  id: string;
  to_phone: string;
  body: string;
  kind: string;
  status: string;
  error: string | null;
  related_type: string | null;
  related_id: string | null;
  created_at: string;
  sent_at: string | null;
}

export async function listSmsMessages(limit = 100): Promise<SmsMessageRow[]> {
  return query<SmsMessageRow>(
    `SELECT id, to_phone, body, kind, status, error, related_type, related_id, created_at, sent_at
       FROM sms_messages ORDER BY created_at DESC LIMIT $1`,
    [limit]
  );
}

/**
 * Daily: website requests from 2 days ago that have not become patients
 * get the follow-up SMS (once).
 */
export async function runSmsFollowUps(): Promise<{ candidates: number; recorded: number }> {
  const rows = await query<{ id: string; full_name: string; phone: string; service_type: string }>(
    `SELECT id, full_name, phone, service_type FROM bookings
      WHERE status IN ('NEW', 'ASSIGNED') AND patient_id IS NULL
        AND created_at::date = ((now() AT TIME ZONE 'Africa/Dar_es_Salaam')::date - 2)`
  );
  let recorded = 0;
  for (const b of rows) {
    const r = await sendTemplate(
      "followup",
      b.phone,
      { name: b.full_name.split(" ")[0], service: b.service_type, phone: b.phone },
      { type: "booking", id: b.id }
    );
    if (r) recorded++;
  }
  return { candidates: rows.length, recorded };
}
