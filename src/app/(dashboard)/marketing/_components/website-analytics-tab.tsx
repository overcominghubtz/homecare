"use client";

import { useEffect, useState } from "react";
import { Globe } from "@/components/icons";

interface Summary {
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

const RANGES = [7, 30, 90] as const;

const CLICK_LABELS: Record<string, string> = {
  "whatsapp:hero": "WhatsApp (top of page)",
  "whatsapp:float": "WhatsApp (floating button)",
  "whatsapp:final": "WhatsApp (bottom of page)",
  "whatsapp:contact": "WhatsApp (contact list)",
  "whatsapp:footer": "WhatsApp (footer)",
  "call:strip": "Call (top strip)",
  "call:final": "Call (bottom of page)",
  "call:contact": "Call (contact list)",
  "call:footer": "Call (footer)",
};

function niceLabel(label: string) {
  if (CLICK_LABELS[label]) return CLICK_LABELS[label];
  if (label.startsWith("social:")) return `Social: ${label.slice(7)}`;
  if (label.startsWith("book:")) return `Book button (${label.slice(5)})`;
  return label;
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-zinc-900 tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

function BarList({
  title,
  rows,
  unit,
}: {
  title: string;
  rows: { name: string; value: number }[];
  unit: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
      <h3 className="mb-3 text-sm font-semibold text-zinc-900">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-zinc-500">No data yet.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {rows.map((r) => (
            <li key={r.name} title={`${r.name}: ${r.value} ${unit}`}>
              <div className="mb-1 flex justify-between gap-3 text-sm">
                <span className="truncate text-zinc-700">{r.name}</span>
                <span className="font-semibold text-zinc-900 tabular-nums">{r.value}</span>
              </div>
              <div className="h-2 rounded-full bg-zinc-100">
                <div
                  className="h-2 rounded-full bg-brand-blue"
                  style={{ width: `${Math.max(3, (r.value / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DailyChart({ daily }: { daily: Summary["daily"] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...daily.map((d) => d.visitors));
  const h = hover !== null ? daily[hover] : null;
  const fmt = (day: string) =>
    new Date(day + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold text-zinc-900">Visitors per day</h3>
        <p className="text-xs text-zinc-500" aria-live="polite">
          {h ? `${fmt(h.day)}: ${h.visitors} visitors, ${h.bookings} booking requests` : "Hover a bar for details"}
        </p>
      </div>
      <div className="relative flex h-40 items-end gap-[2px] border-b border-zinc-200" onMouseLeave={() => setHover(null)}>
        <span className="absolute -top-1 left-0 text-[10px] text-zinc-400 tabular-nums">{max}</span>
        {daily.map((d, i) => (
          <button
            key={d.day}
            type="button"
            aria-label={`${fmt(d.day)}: ${d.visitors} visitors, ${d.bookings} booking requests`}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            className="group flex h-full flex-1 items-end !bg-transparent !p-0 !shadow-none"
            style={{ transform: "none" }}
          >
            <span
              className={`w-full rounded-t-[4px] transition-colors ${
                hover === i ? "bg-brand-blue-dark" : "bg-brand-blue"
              }`}
              style={{ height: d.visitors > 0 ? `${Math.max(4, (d.visitors / max) * 100)}%` : "2px", opacity: d.visitors > 0 ? 1 : 0.25 }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-zinc-400">
        <span>{daily[0] ? fmt(daily[0].day) : ""}</span>
        <span>{daily.length ? fmt(daily[daily.length - 1].day) : ""}</span>
      </div>
    </div>
  );
}

export function WebsiteAnalyticsTab({ websiteUrl }: { websiteUrl?: string }) {
  const [days, setDays] = useState<number>(30);
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setError(null);
    fetch(`/api/marketing/website-analytics?days=${days}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error ?? "Could not load analytics.");
        if (alive) setData(json.summary);
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [days]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-zinc-600">
          <Globe className="h-4 w-4" />
          {websiteUrl ? (
            <a href={websiteUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-blue hover:underline">
              {websiteUrl}
            </a>
          ) : (
            <span>Live data from the public website</span>
          )}
        </div>
        <div className="flex rounded-lg border border-zinc-200 bg-white p-0.5" role="group" aria-label="Date range">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setDays(r)}
              aria-pressed={days === r}
              className={`rounded-md px-3 py-1 text-sm font-medium ${
                days === r ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>

      {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {!data && !error && <p className="text-sm text-zinc-500">Loading…</p>}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Tile label="Visitors" value={String(data.visitors)} hint={`${data.sessions} visits`} />
            <Tile label="Page views" value={String(data.pageviews)} />
            <Tile label="Booking requests" value={String(data.bookings)} hint="Sent from the website form" />
            <Tile label="Conversion" value={`${data.conversionRate}%`} hint="Visitors who sent a request" />
            <Tile label="WhatsApp clicks" value={String(data.whatsappClicks)} />
            <Tile label="Call clicks" value={String(data.callClicks)} />
          </div>

          <DailyChart daily={data.daily} />

          <SocialTrafficTable rows={data.social} days={data.days} />

          <div className="grid gap-4 lg:grid-cols-3">
            <BarList
              title="Where visitors come from"
              unit="visitors"
              rows={data.sources.map((s) => ({ name: s.source, value: s.visitors }))}
            />
            <BarList
              title="What visitors click"
              unit="clicks"
              rows={data.topClicks.map((c) => ({ name: niceLabel(c.label), value: c.clicks }))}
            />
            <BarList
              title="Devices"
              unit="visitors"
              rows={data.devices.map((d) => ({ name: d.device, value: d.visitors }))}
            />
          </div>

          <p className="text-xs text-zinc-500">
            Counted by the website itself (no cookies, no personal data). Booking requests also appear on the Bookings page with source
            “Website”. Add <code>?utm_source=facebook</code> (or instagram, tiktok…) to links you share, to see which platform brings visitors.
          </p>
        </>
      )}
    </div>
  );
}

/** Visitors, icon clicks and booking requests per social platform. */
export function SocialTrafficTable({ rows, days }: { rows: Summary["social"]; days: number }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
      <h3 className="mb-1 text-sm font-semibold text-zinc-900">Social media → website (last {days} days)</h3>
      <p className="mb-3 text-xs text-zinc-500">
        Visitors each platform sent to the website, clicks on its icon, and booking requests that came from it.
      </p>
      {rows.length === 0 ? (
        <p className="text-sm text-zinc-500">
          No social traffic yet. Put <code>divinehomecare.netlify.app/links?utm_source=instagram</code> (or tiktok) in your bio.
        </p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-zinc-500">
              <th className="py-2 pr-3">Platform</th>
              <th className="py-2 pr-3 text-right">Visitors</th>
              <th className="py-2 pr-3 text-right">Icon clicks</th>
              <th className="py-2 text-right">Requests</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.platform} className="border-t border-zinc-100">
                <td className="py-2 pr-3 font-medium text-zinc-800">{r.platform}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{r.visitors}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{r.clicks}</td>
                <td className="py-2 text-right font-semibold tabular-nums">{r.bookings}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** Loads the summary itself; used on the Social Media Reports tab. */
export function SocialTrafficPanel() {
  const [data, setData] = useState<Summary | null>(null);
  const [days, setDays] = useState<number>(30);
  useEffect(() => {
    fetch(`/api/marketing/website-analytics?days=${days}`)
      .then((r) => r.json())
      .then((j) => setData(j.summary ?? null))
      .catch(() => undefined);
  }, [days]);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <div className="flex rounded-lg border border-zinc-200 bg-white p-0.5" role="group" aria-label="Date range">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setDays(r)}
              aria-pressed={days === r}
              className={`rounded-md px-3 py-1 text-sm font-medium ${days === r ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100"}`}
            >
              {r} days
            </button>
          ))}
        </div>
      </div>
      {data ? <SocialTrafficTable rows={data.social} days={days} /> : <p className="text-sm text-zinc-500">Loading…</p>}
    </div>
  );
}
