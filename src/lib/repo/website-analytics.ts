import { query } from "../db";

export const WEBSITE_EVENT_TYPES = ["pageview", "click", "booking", "scroll"] as const;
export type WebsiteEventType = (typeof WEBSITE_EVENT_TYPES)[number];

export interface WebsiteEventInput {
  visitorId?: string | null;
  sessionId?: string | null;
  type: WebsiteEventType;
  path?: string | null;
  label?: string | null;
  referrer?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  device?: string | null;
  lang?: string | null;
  country?: string | null;
}

const cut = (v: string | null | undefined, n: number) => (v ? String(v).slice(0, n) : null);

/** Inserts a batch of events in one statement. */
export async function insertWebsiteEvents(events: WebsiteEventInput[]): Promise<number> {
  if (events.length === 0) return 0;
  const cols = 12;
  const values: unknown[] = [];
  const rows = events.map((e, i) => {
    values.push(
      cut(e.visitorId, 64),
      cut(e.sessionId, 64),
      e.type,
      cut(e.path, 300),
      cut(e.label, 120),
      cut(e.referrer, 300),
      cut(e.utmSource, 100),
      cut(e.utmMedium, 100),
      cut(e.utmCampaign, 100),
      cut(e.device, 20),
      cut(e.lang, 10),
      cut(e.country, 4)
    );
    const base = i * cols;
    return `(${Array.from({ length: cols }, (_, k) => `$${base + k + 1}`).join(", ")})`;
  });
  await query(
    `INSERT INTO website_events
       (visitor_id, session_id, type, path, label, referrer, utm_source, utm_medium, utm_campaign, device, lang, country)
     VALUES ${rows.join(", ")}`,
    values
  );
  return events.length;
}

export interface WebsiteSummary {
  days: number;
  visitors: number;
  sessions: number;
  pageviews: number;
  bookings: number;
  whatsappClicks: number;
  callClicks: number;
  bookClicks: number;
  socialClicks: number;
  conversionRate: number;
  daily: { day: string; visitors: number; bookings: number }[];
  sources: { source: string; visitors: number }[];
  devices: { device: string; visitors: number }[];
  topClicks: { label: string; clicks: number }[];
  countries: { country: string; visitors: number }[];
  social: { platform: string; visitors: number; clicks: number; bookings: number }[];
}

/** Everything the Marketing → Website tab shows, for the last `days` days. */
export async function getWebsiteSummary(days: number): Promise<WebsiteSummary> {
  const since = `now() - ($1::int * interval '1 day')`;

  const [totals] = await query<{
    visitors: string;
    sessions: string;
    pageviews: string;
    bookings: string;
    whatsapp: string;
    calls: string;
    book_clicks: string;
    social: string;
  }>(
    `SELECT
       COUNT(DISTINCT visitor_id) FILTER (WHERE type = 'pageview') AS visitors,
       COUNT(DISTINCT session_id) FILTER (WHERE type = 'pageview') AS sessions,
       COUNT(*) FILTER (WHERE type = 'pageview') AS pageviews,
       COUNT(*) FILTER (WHERE type = 'booking') AS bookings,
       COUNT(*) FILTER (WHERE type = 'click' AND label LIKE 'whatsapp%') AS whatsapp,
       COUNT(*) FILTER (WHERE type = 'click' AND label LIKE 'call%') AS calls,
       COUNT(*) FILTER (WHERE type = 'click' AND label LIKE 'book%') AS book_clicks,
       COUNT(*) FILTER (WHERE type = 'click' AND label LIKE 'social:%') AS social
     FROM website_events WHERE created_at >= ${since}`,
    [days]
  );

  const daily = await query<{ day: string; visitors: string; bookings: string }>(
    `SELECT to_char(d, 'YYYY-MM-DD') AS day,
            COALESCE(COUNT(DISTINCT e.visitor_id) FILTER (WHERE e.type = 'pageview'), 0) AS visitors,
            COALESCE(COUNT(*) FILTER (WHERE e.type = 'booking'), 0) AS bookings
       FROM generate_series((now() - (($1::int - 1) * interval '1 day'))::date, now()::date, interval '1 day') d
       LEFT JOIN website_events e ON e.created_at::date = d::date
      GROUP BY d ORDER BY d`,
    [days]
  );

  const sources = await query<{ source: string; visitors: string }>(
    `SELECT COALESCE(NULLIF(utm_source, ''),
              CASE WHEN referrer IS NULL OR referrer = '' THEN 'Direct'
                   ELSE regexp_replace(referrer, '^https?://(www\\.)?([^/]+).*$', '\\2') END) AS source,
            COUNT(DISTINCT visitor_id) AS visitors
       FROM website_events
      WHERE type = 'pageview' AND created_at >= ${since}
      GROUP BY 1 ORDER BY 2 DESC LIMIT 8`,
    [days]
  );

  const devices = await query<{ device: string; visitors: string }>(
    `SELECT COALESCE(device, 'unknown') AS device, COUNT(DISTINCT visitor_id) AS visitors
       FROM website_events WHERE type = 'pageview' AND created_at >= ${since}
      GROUP BY 1 ORDER BY 2 DESC`,
    [days]
  );

  const topClicks = await query<{ label: string; clicks: string }>(
    `SELECT label, COUNT(*) AS clicks FROM website_events
      WHERE type = 'click' AND label IS NOT NULL AND created_at >= ${since}
      GROUP BY 1 ORDER BY 2 DESC LIMIT 10`,
    [days]
  );

  const countries = await query<{ country: string; visitors: string }>(
    `SELECT COALESCE(country, '??') AS country, COUNT(DISTINCT visitor_id) AS visitors
       FROM website_events WHERE type = 'pageview' AND created_at >= ${since}
      GROUP BY 1 ORDER BY 2 DESC LIMIT 6`,
    [days]
  );

  // Per social platform: visitors it sent, clicks on its icon, and requests it brought.
  const hay = "lower(coalesce(utm_source, '') || ' ' || coalesce(referrer, '') || ' ' || CASE WHEN type = 'click' THEN coalesce(label, '') ELSE '' END)";
  const social = await query<{ platform: string; visitors: string; clicks: string; bookings: string }>(
    `WITH tagged AS (
       SELECT *, CASE
         WHEN ${hay} ~ 'instagram|(^|[^a-z])ig([^a-z]|$)' THEN 'Instagram'
         WHEN ${hay} ~ 'tiktok' THEN 'TikTok'
         WHEN ${hay} ~ 'facebook|fb.com|(^|[^a-z])fb([^a-z]|$)' THEN 'Facebook'
         WHEN ${hay} ~ 'youtube|youtu.be' THEN 'YouTube'
         WHEN ${hay} ~ 'linkedin' THEN 'LinkedIn'
         WHEN ${hay} ~ 't.co/|twitter|social:x' THEN 'X'
         WHEN ${hay} ~ 'google' THEN 'Google'
       END AS platform
       FROM website_events WHERE created_at >= ${since}
     )
     SELECT platform,
            COUNT(DISTINCT visitor_id) FILTER (WHERE type = 'pageview') AS visitors,
            COUNT(*) FILTER (WHERE type = 'click' AND label LIKE 'social:%') AS clicks,
            COUNT(*) FILTER (WHERE type = 'booking') AS bookings
       FROM tagged WHERE platform IS NOT NULL
      GROUP BY platform ORDER BY 2 DESC, 3 DESC`,
    [days]
  );

  const n = (v: string | undefined) => Number(v ?? 0);
  const visitors = n(totals?.visitors);
  const bookings = n(totals?.bookings);

  return {
    days,
    visitors,
    sessions: n(totals?.sessions),
    pageviews: n(totals?.pageviews),
    bookings,
    whatsappClicks: n(totals?.whatsapp),
    callClicks: n(totals?.calls),
    bookClicks: n(totals?.book_clicks),
    socialClicks: n(totals?.social),
    conversionRate: visitors > 0 ? Math.round((bookings / visitors) * 1000) / 10 : 0,
    daily: daily.map((d) => ({ day: d.day, visitors: n(d.visitors), bookings: n(d.bookings) })),
    sources: sources.map((s) => ({ source: s.source, visitors: n(s.visitors) })),
    devices: devices.map((d) => ({ device: d.device, visitors: n(d.visitors) })),
    topClicks: topClicks.map((c) => ({ label: c.label, clicks: n(c.clicks) })),
    countries: countries.map((c) => ({ country: c.country, visitors: n(c.visitors) })),
    social: social.map((r) => ({ platform: r.platform, visitors: n(r.visitors), clicks: n(r.clicks), bookings: n(r.bookings) })),
  };
}
