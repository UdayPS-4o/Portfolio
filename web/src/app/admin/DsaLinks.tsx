"use client";

import { useCallback, useEffect, useState } from "react";
import { API_BASE } from "@/lib/api";
import { ago, fmtStamp } from "@/lib/dsa";

interface Link {
  code: string;
  name: string;
  note: string | null;
  createdAt: number;
  views: number;
  visitors: number;
  firstViewAt: number | null;
  lastViewAt: number | null;
}

interface View {
  id: number;
  code: string | null;
  name: string | null;
  ts: number;
  visitor: string | null;
  ip: string | null;
  city: string | null;
  country: string | null;
  ua: string | null;
}

function device(ua: string | null): string {
  if (!ua) return "—";
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Other";
  const br = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /FxiOS|Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "";
  const inApp = /Instagram|FBAN|FBAV|LinkedInApp|WhatsApp|Snapchat|Twitter/.exec(ua)?.[0];
  return [os, inApp ?? br].filter(Boolean).join(" · ");
}

const place = (v: View) => [v.city, v.country].filter(Boolean).join(", ") || "—";

export default function DsaLinks({ token }: { token: string }) {
  const [links, setLinks] = useState<Link[]>([]);
  const [views, setViews] = useState<View[]>([]);
  const [untracked, setUntracked] = useState(0);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [now, setNow] = useState(() => Date.now());

  const call = useCallback(
    async (path: string, init?: RequestInit) => {
      const res = await fetch(`${API_BASE}/api/admin/dsa/${path}`, {
        ...init,
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error || `HTTP ${res.status}`);
      return body;
    },
    [token]
  );

  const load = useCallback(async () => {
    try {
      const r = await call("links");
      setLinks(r.links);
      setViews(r.views);
      setUntracked(r.untracked);
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [call]);

  useEffect(() => {
    load();
    const a = setInterval(load, 15_000);
    const b = setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, [load]);

  const url = (code: string) => `${typeof window !== "undefined" ? window.location.origin : ""}/dsa?r=${code}`;

  const copy = (code: string) => {
    navigator.clipboard?.writeText(url(code));
    setCopied(code);
    setTimeout(() => setCopied(null), 1500);
  };

  const create = async () => {
    if (!name.trim()) return;
    setErr("");
    try {
      const { code } = await call("links", { method: "POST", body: JSON.stringify({ name, note }) });
      setName("");
      setNote("");
      await load();
      copy(code);
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const remove = async (l: Link) => {
    if (!confirm(`Delete the link for “${l.name}”? Its view history is deleted too.`)) return;
    await call(`links/${l.code}`, { method: "DELETE" });
    load();
  };

  const editNote = async (l: Link) => {
    const n = prompt(`Note for ${l.name}`, l.note ?? "");
    if (n == null) return;
    await call(`links/${l.code}`, { method: "PATCH", body: JSON.stringify({ name: l.name, note: n }) });
    load();
  };

  const input =
    "rounded-lg border border-white/[0.08] bg-[#0e0e12] px-3 py-2 text-sm text-[#ededf0] outline-none placeholder:text-[#54545c] focus:border-[#ccff3d]/40";

  return (
    <div className="border-t border-white/[0.06]">
      <div className="flex flex-wrap items-center gap-3 px-6 py-4">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-[#8a8a93]">Share links</h3>
        <span className="text-xs text-[#54545c]">one link per person · see when they open /dsa</span>
        <span className="ml-auto text-xs text-[#54545c]">{untracked} views without a link</span>
      </div>

      <div className="flex flex-wrap gap-2 px-6 pb-4">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name (e.g. Riya)" className={`${input} w-44`} onKeyDown={(e) => e.key === "Enter" && create()} />
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" className={`${input} min-w-[200px] flex-1`} onKeyDown={(e) => e.key === "Enter" && create()} />
        <button
          onClick={create}
          disabled={!name.trim()}
          className="rounded-lg bg-[#ccff3d] px-4 py-2 text-xs font-semibold uppercase tracking-widest text-black transition-all hover:brightness-110 disabled:opacity-40"
        >
          Create & copy link
        </button>
      </div>
      {err && <div className="px-6 pb-3 text-xs text-[#ff8da1]">{err}</div>}

      <div className="space-y-2 px-6 pb-6">
        {links.length === 0 && <div className="py-6 text-center text-xs text-[#54545c]">No links yet</div>}
        {links.map((l) => {
          const lv = views.filter((v) => v.code === l.code);
          const fresh = l.lastViewAt != null && now - l.lastViewAt < 30 * 60_000;
          return (
            <div key={l.code} className="rounded-xl border border-white/[0.06] bg-[#0e0e12]">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {fresh && <span className="h-2 w-2 animate-pulse rounded-full bg-[#ccff3d]" title="viewed in the last 30 min" />}
                    <span className="font-semibold text-[#ededf0]">{l.name}</span>
                    <span className="font-mono text-[11px] text-[#54545c]">?r={l.code}</span>
                  </div>
                  {l.note && <div className="mt-0.5 truncate text-xs text-[#8a8a93]">{l.note}</div>}
                </div>
                <div className="text-right text-xs">
                  {l.views ? (
                    <>
                      <div className="text-[#ededf0]">
                        <span className="font-semibold text-[#ccff3d]">{l.views}</span> view{l.views === 1 ? "" : "s"} · {l.visitors} device{l.visitors === 1 ? "" : "s"}
                      </div>
                      <div className="text-[#8a8a93]">
                        last {ago(l.lastViewAt!, now)} · {fmtStamp(l.lastViewAt!)} IST
                      </div>
                    </>
                  ) : (
                    <div className="text-[#54545c]">not opened yet</div>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <SmallBtn onClick={() => copy(l.code)}>{copied === l.code ? "Copied ✓" : "Copy link"}</SmallBtn>
                  <SmallBtn onClick={() => setOpen(open === l.code ? null : l.code)} disabled={!l.views}>
                    {open === l.code ? "Hide" : "Views"}
                  </SmallBtn>
                  <SmallBtn onClick={() => editNote(l)}>Note</SmallBtn>
                  <SmallBtn onClick={() => remove(l)} danger>
                    ✕
                  </SmallBtn>
                </div>
              </div>
              {open === l.code && (
                <div className="overflow-auto border-t border-white/[0.06]">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-[#54545c]">
                        {["When (IST)", "Ago", "Place", "Device", "Device id", "IP"].map((h) => (
                          <th key={h} className="whitespace-nowrap px-4 py-2 font-semibold uppercase tracking-widest">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {lv.map((v) => (
                        <tr key={v.id} className="border-t border-white/[0.04]">
                          <td className="whitespace-nowrap px-4 py-2 font-mono text-[#ededf0]">{fmtStamp(v.ts)}</td>
                          <td className="whitespace-nowrap px-4 py-2 text-[#8a8a93]">{ago(v.ts, now)}</td>
                          <td className="whitespace-nowrap px-4 py-2 text-[#8a8a93]">{place(v)}</td>
                          <td className="whitespace-nowrap px-4 py-2 text-[#8a8a93]">{device(v.ua)}</td>
                          <td className="whitespace-nowrap px-4 py-2 font-mono text-[#54545c]">{v.visitor?.slice(0, 8) ?? "—"}</td>
                          <td className="whitespace-nowrap px-4 py-2 font-mono text-[#54545c]">{v.ip ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SmallBtn({ children, onClick, disabled, danger }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-md border px-2.5 py-1 text-[11px] transition-colors disabled:opacity-30 ${
        danger ? "border-[#ff5c7c]/25 text-[#ff5c7c] hover:bg-[#ff5c7c]/10" : "border-white/[0.1] text-[#ededf0] hover:bg-white/[0.05]"
      }`}
    >
      {children}
    </button>
  );
}
