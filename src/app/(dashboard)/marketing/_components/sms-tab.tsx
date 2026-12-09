"use client";

import { useEffect, useState } from "react";

interface Template {
  key: string;
  label: string;
  when: string;
  enabled: boolean;
  text: string;
}

interface Settings {
  configured: boolean;
  gateway: "android" | "gateway" | null;
  senderId: string;
  officePhone: string;
  templates: Template[];
}

interface Message {
  id: string;
  to_phone: string;
  body: string;
  kind: string;
  status: string;
  error: string | null;
  created_at: string;
}

const STATUS_STYLE: Record<string, string> = {
  SENT: "bg-green-50 text-green-700",
  FAILED: "bg-red-50 text-red-700",
  QUEUED: "bg-blue-50 text-blue-700",
  NOT_CONFIGURED: "bg-amber-50 text-amber-800",
  SKIPPED: "bg-zinc-100 text-zinc-600",
};

const STATUS_LABEL: Record<string, string> = {
  SENT: "Sent",

  FAILED: "Failed",
  QUEUED: "Sending",
  NOT_CONFIGURED: "Waiting for gateway",
  SKIPPED: "Skipped",
};

const KIND_LABEL: Record<string, string> = {
  booking_received: "Thank-you",
  admin_alert: "Office alert",
  followup: "Follow-up",
  visit_reminder: "Visit reminder",
  manual: "Manual",
};

export function SmsTab() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [to, setTo] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const load = () =>
    fetch("/api/marketing/sms/settings")
      .then((r) => r.json())
      .then((j) => {
        if (j.settings) setSettings(j.settings);
        setMessages(j.messages ?? []);
      })
      .catch(() => setNote({ ok: false, text: "Could not load SMS settings." }));

  useEffect(() => {
    load();
  }, []);

  const updateTemplate = (key: string, patch: Partial<Template>) =>
    setSettings((s) => (s ? { ...s, templates: s.templates.map((t) => (t.key === key ? { ...t, ...patch } : t)) } : s));

  const save = async () => {
    if (!settings) return;
    setSaving(true);
    setNote(null);
    try {
      const res = await fetch("/api/marketing/sms/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          officePhone: settings.officePhone,
          templates: settings.templates.map(({ key, enabled, text }) => ({ key, enabled, text })),
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Could not save.");
      setSettings(j.settings);
      setNote({ ok: true, text: "SMS settings saved." });
    } catch (e) {
      setNote({ ok: false, text: e instanceof Error ? e.message : "Could not save." });
    } finally {
      setSaving(false);
    }
  };

  const sendManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setNote(null);
    try {
      const res = await fetch("/api/marketing/sms/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, body }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Could not send.");
      setBody("");
      setNote({
        ok: true,
        text: j.result?.status === "SENT" ? "SMS sent." : "Saved. It will not reach the phone until an SMS gateway is connected.",
      });
      load();
    } catch (err) {
      setNote({ ok: false, text: err instanceof Error ? err.message : "Could not send." });
    } finally {
      setSending(false);
    }
  };

  if (!settings) return <p className="text-sm text-zinc-500">Loading…</p>;

  return (
    <div className="flex flex-col gap-4">
      <div
        className={`rounded-xl border p-4 text-sm ${
          settings.configured ? "border-green-200 bg-green-50 text-green-800" : "border-amber-200 bg-amber-50 text-amber-900"
        }`}
      >
        {settings.configured ? (
          <p>
            {settings.gateway === "android" ? (
              <>
                <strong>Sending through your Android phone (free).</strong> SMS go out from the phone&apos;s SIM. Keep the
                phone on, charged and online with the SMS Gateway app running.
              </>
            ) : (
              <>
                <strong>SMS gateway connected.</strong> Automatic messages are being sent
                {settings.senderId ? ` as ${settings.senderId}` : ""}.
              </>
            )}
          </p>
        ) : (
          <p>
            <strong>No SMS gateway connected yet.</strong> Automations are set up and every message is recorded in the log
            below, but nothing reaches phones until one is connected. Free option: an Android phone with the SMS Gateway app
            (add SMS_ANDROID_USER and SMS_ANDROID_PASSWORD in Vercel settings).
          </p>
        )}
      </div>

      {note && (
        <p className={`rounded px-3 py-2 text-sm ${note.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{note.text}</p>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-zinc-900">Automatic SMS</h2>
          <p className="mb-4 mt-1 text-xs text-zinc-500">
            Placeholders: <code>{"{name}"}</code>, <code>{"{service}"}</code>, <code>{"{phone}"}</code>. Keep messages under 160
            characters to fit one SMS.
          </p>
          <div className="flex flex-col gap-4">
            {settings.templates.map((t) => (
              <div key={t.key} className="rounded-lg border border-zinc-200 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">{t.label}</p>
                    <p className="text-xs text-zinc-500">{t.when}</p>
                  </div>
                  <label className="flex shrink-0 items-center gap-2 text-sm font-medium text-zinc-700">
                    <input
                      type="checkbox"
                      checked={t.enabled}
                      onChange={(e) => updateTemplate(t.key, { enabled: e.target.checked })}
                    />
                    On
                  </label>
                </div>
                <textarea
                  value={t.text}
                  onChange={(e) => updateTemplate(t.key, { text: e.target.value })}
                  rows={3}
                  maxLength={480}
                  className="mt-2 w-full rounded border border-zinc-300 px-2 py-1.5 text-sm"
                />
                <p className={`text-right text-xs ${t.text.length > 160 ? "text-amber-700" : "text-zinc-400"}`}>
                  {t.text.length} characters{t.text.length > 160 ? ` · ${Math.ceil(t.text.length / 153)} SMS` : ""}
                </p>
              </div>
            ))}
          </div>
          <label className="mt-4 flex max-w-xs flex-col gap-1 text-xs font-medium text-zinc-600">
            Office number (receives the office alert)
            <input
              value={settings.officePhone}
              onChange={(e) => setSettings({ ...settings, officePhone: e.target.value })}
              className="rounded border border-zinc-300 px-2 py-1.5 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="mt-4 rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save SMS settings"}
          </button>
        </div>

        <form onSubmit={sendManual} className="flex flex-col gap-3 self-start rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-zinc-900">Send an SMS</h2>
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600">
            Phone number
            <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="07XX XXX XXX" required className="rounded border border-zinc-300 px-2 py-1.5 text-sm" />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600">
            Message
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={480} required className="rounded border border-zinc-300 px-2 py-1.5 text-sm" />
          </label>
          <button type="submit" disabled={sending} className="self-start rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {sending ? "Sending..." : "Send SMS"}
          </button>
        </form>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold text-zinc-900">SMS log</h2>
        {messages.length === 0 ? (
          <p className="text-sm text-zinc-500">No SMS yet. They appear here when a website request comes in.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-zinc-500">
                  <th className="py-2 pr-3">When</th>
                  <th className="py-2 pr-3">To</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Message</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((m) => (
                  <tr key={m.id} className="border-t border-zinc-100 align-top">
                    <td className="whitespace-nowrap py-2 pr-3 text-zinc-500">
                      {new Date(m.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </td>
                    <td className="whitespace-nowrap py-2 pr-3 tabular-nums">+{m.to_phone}</td>
                    <td className="whitespace-nowrap py-2 pr-3">{KIND_LABEL[m.kind] ?? m.kind}</td>
                    <td className="py-2 pr-3 text-zinc-700">{m.body}</td>
                    <td className="py-2">
                      <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[m.status] ?? ""}`} title={m.error ?? ""}>
                        {STATUS_LABEL[m.status] ?? m.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
