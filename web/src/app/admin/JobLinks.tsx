"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { API_BASE } from "@/lib/api";
import { ago, fmtStamp } from "@/lib/dsa";
import { getVisitorId } from "@/lib/mythic/presence";

interface JobLink {
  code: string;
  ref: string | null;
  company: string;
  role: string | null;
  createdAt: number;
  hits: number;
  botHits: number;
  opens: number;
  visitors: number;
  repeatVisits: number;
  lastOpenAt: number | null;
  city: string | null;
  country: string | null;
}

interface Open {
  id: number;
  ts: number;
  visitor: string | null;
  ip: string | null;
  city: string | null;
  country: string | null;
  ua: string | null;
}

interface ImportRow {
  ref: string;
  company: string;
  role: string;
  code: string;
}

interface ImportResult {
  ref: string | null;
  company: string;
  role: string | null;
  code: string;
  created: boolean;
}

const CHUNK = 100; // the API takes 64 KB per request

/** Accepts JSON ([{ref, company, role}]) or tab-separated lines, with or without a header row. */
function parseImport(text: string): ImportRow[] {
  const t = text.trim();
  if (!t) return [];
  const row = (o: Record<string, unknown>): ImportRow => ({
    ref: String(o.ref ?? o.id ?? "").trim(),
    company: String(o.company ?? "").trim(),
    role: String(o.role ?? "").trim(),
    code: String(o.code ?? "").trim(),
  });
  if (t[0] === "[" || t[0] === "{") {
    const j = JSON.parse(t);
    return (Array.isArray(j) ? j : (j.links ?? [])).map(row).filter((r: ImportRow) => r.company);
  }
  const lines = t.split(/\r?\n/).map((l) => l.split("\t").map((c) => c.trim()));
  const head = lines[0].map((c) => c.toLowerCase());
  const named = head.includes("company");
  const cols = named ? head : ["ref", "company", "role"];
  return (named ? lines.slice(1) : lines).map((cells) => row(Object.fromEntries(cols.map((c, i) => [c, cells[i]])))).filter((r) => r.company);
}

function device(ua: string | null): string {
  if (!ua) return "—";
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Other";
  const br = /LinkedInApp/.test(ua) ? "LinkedIn app" : /Edg\//.test(ua) ? "Edge" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /FxiOS|Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "";
  return [os, br].filter(Boolean).join(" · ");
}

const place = (v: { city: string | null; country: string | null }) => [v.city, v.country].filter(Boolean).join(", ");
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export default function JobLinks({ token }: { token: string }) {
  const [links, setLinks] = useState<JobLink[] | null>(null);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [query, setQuery] = useState("");
  const [importing, setImporting] = useState(false);
  const [paste, setPaste] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [opens, setOpens] = useState<Open[]>([]);
  const [visitorId, setVisitorId] = useState("");
  const [mine, setMine] = useState<boolean | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const call = useCallback(
    async (path: string, init?: RequestInit) => {
      const res = await fetch(`${API_BASE}/api/admin/${path}`, {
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
      setLinks((await call("job-links")).links);
      setNow(Date.now());
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [call]);

  /** Runs an action, shows its error, then refreshes the list. */
  const run = async (fn: () => Promise<void>) => {
    setErr("");
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy(false);
    await load();
  };

  useEffect(() => {
    load();
    const iv = setInterval(load, 15_000);
    return () => clearInterval(iv);
  }, [load]);

  useEffect(() => {
    const id = getVisitorId();
    setVisitorId(id);
    call(`my-devices/${encodeURIComponent(id)}`)
      .then((r) => setMine(r.on))
      .catch(() => {});
  }, [call]);

  const copy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };
  const url = (code: string) => `${window.location.origin}/${code}`;

  const send = async (rows: ImportRow[]): Promise<ImportResult[]> => {
    const out: ImportResult[] = [];
    for (let i = 0; i < rows.length; i += CHUNK) {
      out.push(...(await call("job-links", { method: "POST", body: JSON.stringify({ links: rows.slice(i, i + CHUNK) }) })).links);
    }
    return out;
  };

  const create = () =>
    run(async () => {
      if (!company.trim()) return;
      const [l] = await send([{ ref: "", company, role, code: "" }]);
      setCompany("");
      setRole("");
      copy(l.code, url(l.code));
      setMsg(`Link for ${l.company} created and copied.`);
    });

  const parsed = useMemo(() => {
    try {
      return { rows: parseImport(paste), error: "" };
    } catch {
      return { rows: [], error: "This is not valid JSON." };
    }
  }, [paste]);

  const runImport = () =>
    run(async () => {
      const rows = parsed.rows;
      const res = await send(rows);
      const added = res.filter((r) => r.created).length;
      const changed = res.filter((r, i) => rows[i].code && rows[i].code !== r.code);
      setPaste("");
      setImporting(false);
      setMsg(
        `${added} added, ${res.length - added} already here.` +
          (changed.length ? ` Different code than in your list: ${changed.map((c) => `${c.company} → /${c.code}`).join(", ")}` : "")
      );
    });

  const rename = (l: JobLink) => {
    const c = prompt("Company", l.company);
    if (!c?.trim()) return;
    const r = prompt("Role", l.role ?? "");
    if (r == null) return;
    run(() => call(`job-links/${l.code}`, { method: "PATCH", body: JSON.stringify({ company: c, role: r }) }));
  };

  const remove = (l: JobLink) => {
    if (!confirm(`Delete the link for “${l.company}”? /${l.code} will only lead to the main page, and its history is deleted.`)) return;
    run(() => call(`job-links/${l.code}`, { method: "DELETE" }));
  };

  const toggleOpens = async (code: string) => {
    if (open === code) return setOpen(null);
    setOpens([]);
    setOpen(code);
    try {
      setOpens((await call(`job-links/${code}/opens`)).opens);
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const setOwner = (visitor: string, on: boolean, ua?: string | null) =>
    run(async () => {
      const here = visitor === visitorId;
      if (here) setMine(on);
      else setOpen(null);
      try {
        await call("my-devices", { method: "POST", body: JSON.stringify({ visitor, on, ua: ua ?? navigator.userAgent }) });
      } catch (e) {
        if (here) setMine(!on);
        throw e;
      }
    });

  const q = query.trim().toLowerCase();
  const shown = (links ?? []).filter((l) => !q || `${l.company} ${l.role ?? ""} ${l.code}`.toLowerCase().includes(q));
  const opened = shown.filter((l) => l.opens).sort((a, b) => b.lastOpenAt! - a.lastOpenAt!);
  const unopened = shown.filter((l) => !l.opens);

  const input =
    "min-w-0 rounded-lg border border-white/[0.08] bg-[#0e0e12] px-3 py-2 text-base text-[#ededf0] outline-none placeholder:text-[#54545c] focus:border-[#ccff3d]/40 sm:text-sm";

  const renderLink = (l: JobLink) => (
    <li key={l.code} className="rounded-xl border border-white/[0.06] bg-[#0e0e12]">
      <div className="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center">
        <div className="min-w-0 flex-1">
          <div className="break-words font-semibold text-[#ededf0]">{l.company}</div>
          {l.role && <div className="mt-0.5 break-words text-xs text-[#8a8a93]">{l.role}</div>}
          <div className="mt-1 font-mono text-[11px] text-[#8a8a93]">
            /{l.code} · created {fmtStamp(l.createdAt)}
          </div>
        </div>
        <div className="text-xs md:text-right">
          {l.opens > 0 && (
            <>
              <div className="text-[#ededf0]">
                opened <span className="font-semibold text-[#ccff3d]">{l.opens}×</span> by {plural(l.visitors, "browser")}
                {l.repeatVisits > 0 && ` · came back ${l.repeatVisits}×`}
              </div>
              <div className="mt-0.5 text-[#8a8a93]">
                last {ago(l.lastOpenAt!, now)} · {fmtStamp(l.lastOpenAt!)} IST
              </div>
              {place(l) && <div className="mt-0.5 text-[#8a8a93]">{place(l)}</div>}
            </>
          )}
          <div className="mt-0.5 text-[#8a8a93]">
            {plural(l.hits, "link hit")}
            {l.botHits > 0 && ` (${l.botHits} from bots)`}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Btn onClick={() => copy(l.code, url(l.code))}>{copied === l.code ? "Copied ✓" : "Copy link"}</Btn>
          {l.opens > 0 && <Btn onClick={() => toggleOpens(l.code)}>{open === l.code ? "Hide" : "Opens"}</Btn>}
          <Btn onClick={() => rename(l)}>Rename</Btn>
          <Btn onClick={() => remove(l)} danger>
            Delete
          </Btn>
        </div>
      </div>
      {open === l.code && (
        <ul className="divide-y divide-white/[0.04] border-t border-white/[0.06] text-xs">
          {opens.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-[#8a8a93]">
              <span className="font-mono text-[#ededf0]">{fmtStamp(o.ts)}</span>
              <span>{place(o) || "place unknown"}</span>
              <span>{device(o.ua)}</span>
              <span className="font-mono">
                visitor {o.visitor?.slice(0, 8) ?? "—"} · {o.ip ?? "—"}
              </span>
              {o.visitor && (
                <span className="md:ml-auto">
                  <Btn onClick={() => confirm("Leave this browser out of every link from now on?") && setOwner(o.visitor!, true, o.ua)}>This was me</Btn>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </li>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 border-b border-white/[0.06] px-4 py-4 sm:px-6">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-[#8a8a93]">Job links</h2>
        <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-xs tabular-nums text-[#ccff3d]">{links?.length ?? "…"}</span>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-[#ededf0] sm:ml-auto">
          <input
            type="checkbox"
            checked={!!mine}
            disabled={mine === null || busy}
            onChange={(e) => setOwner(visitorId, e.target.checked)}
            className="h-4 w-4 accent-[#ccff3d]"
          />
          This is me: don’t count this browser
        </label>
      </div>

      <div className="space-y-3 px-4 py-4 sm:px-6">
        <p className="max-w-prose text-xs leading-relaxed text-[#8a8a93]">
          An open means the main page was on screen for 2 seconds. A link hit is only a request: mail scanners and link previews cause those too.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company" aria-label="Company" className={`${input} sm:w-48`} onKeyDown={(e) => e.key === "Enter" && create()} />
          <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role (optional)" aria-label="Role" className={`${input} sm:flex-1`} onKeyDown={(e) => e.key === "Enter" && create()} />
          <button
            onClick={create}
            disabled={!company.trim() || busy}
            className="rounded-lg bg-[#ccff3d] px-4 py-2 text-sm font-semibold text-black transition-all hover:brightness-110 disabled:opacity-40"
          >
            Create and copy
          </button>
          <button onClick={() => setImporting(!importing)} className="rounded-lg border border-white/[0.1] px-4 py-2 text-sm text-[#ededf0] hover:bg-white/[0.05]">
            {importing ? "Close import" : "Bulk import"}
          </button>
        </div>

        {importing && (
          <div className="space-y-2 rounded-xl border border-white/[0.06] bg-[#0e0e12] p-3">
            <label htmlFor="job-import" className="block text-xs text-[#8a8a93]">
              Paste the whole links.tsv, or lines of id, company and role separated by tabs. An id that is already here keeps its link.
            </label>
            <textarea
              id="job-import"
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              rows={7}
              spellCheck={false}
              placeholder={"id\tcompany\tcode\turl\trole"}
              className="block w-full rounded-lg border border-white/[0.08] bg-[#070709] px-3 py-2 font-mono text-xs text-[#ededf0] outline-none placeholder:text-[#54545c] focus:border-[#ccff3d]/40"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={runImport}
                disabled={!parsed.rows.length || busy}
                className="rounded-lg bg-[#ccff3d] px-4 py-2 text-sm font-semibold text-black transition-all hover:brightness-110 disabled:opacity-40"
              >
                {busy ? "Importing…" : `Import ${plural(parsed.rows.length, "link")}`}
              </button>
              {parsed.error && <span className="text-xs text-[#ff8da1]">{parsed.error}</span>}
            </div>
          </div>
        )}
        {msg && <div className="break-words text-xs text-[#ccff3d]">{msg}</div>}
        {err && <div className="break-words text-xs text-[#ff8da1]">{err}</div>}
        {(links?.length ?? 0) > 8 && (
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search company, role or code" aria-label="Search links" className={`${input} w-full sm:w-80`} />
        )}
      </div>

      {links && (
        <div className="space-y-6 px-4 pb-6 sm:px-6">
          <section>
            <h3 className="mb-2 text-sm font-semibold text-[#ededf0]">Opened ({opened.length})</h3>
            {opened.length ? <ul className="space-y-2">{opened.map(renderLink)}</ul> : <p className="py-3 text-xs text-[#8a8a93]">No link has been opened by a person yet.</p>}
          </section>
          <section>
            <h3 className="mb-2 text-sm font-semibold text-[#ededf0]">Never opened ({unopened.length})</h3>
            {unopened.length > 0 && <ul className="space-y-2">{unopened.map(renderLink)}</ul>}
          </section>
        </div>
      )}
    </div>
  );
}

function Btn({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-md border px-2.5 py-1.5 text-[11px] transition-colors ${
        danger ? "border-[#ff5c7c]/25 text-[#ff5c7c] hover:bg-[#ff5c7c]/10" : "border-white/[0.1] text-[#ededf0] hover:bg-white/[0.05]"
      }`}
    >
      {children}
    </button>
  );
}
