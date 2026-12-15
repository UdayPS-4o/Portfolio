"use client";

import { useCallback, useEffect, useState } from "react";
import { API_BASE } from "@/lib/api";
import { ago, fmtStamp } from "@/lib/dsa";
import DsaLinks from "./DsaLinks";
import PushPanel from "./PushPanel";

type Health = "unset" | "healthy" | "invalidated" | "error";

interface Run {
  id: number;
  startedAt: number;
  finishedAt: number | null;
  ok: boolean;
  trigger: string | null;
  datesScanned: number;
  newSubmissions: number;
  errorKind: string | null;
  error: string | null;
}

interface Status {
  configured: boolean;
  credentialKind: "refresh" | "idtoken" | null;
  credentialMasked: string | null;
  credentialSavedAt: number | null;
  health: { status: Health; checkedAt: number | null; lastOkAt: number | null; invalidatedAt: number | null; error: string | null };
  syncing: boolean;
  intervalMin: number;
  autoSync: boolean;
  totalSubmissions: number;
  lastSubmissionAt: number | null;
  catalogSize: number;
  catalogGeneratedAt: string;
  runs: Run[];
}

const SNIPPET = `indexedDB.open('firebaseLocalStorageDb').onsuccess = e => {
  e.target.result.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage')
    .getAll().onsuccess = r => {
      const u = r.target.result.find(x => x.value && x.value.stsTokenManager);
      console.log(u.value.stsTokenManager.refreshToken);
    };
};`;

const BADGE: Record<Health, { label: string; cls: string; dot: string }> = {
  healthy: { label: "Healthy", cls: "border-[#ccff3d]/30 bg-[#ccff3d]/10 text-[#ccff3d]", dot: "bg-[#ccff3d]" },
  invalidated: { label: "Invalidated", cls: "border-[#ff5c7c]/30 bg-[#ff5c7c]/10 text-[#ff5c7c]", dot: "bg-[#ff5c7c]" },
  error: { label: "Unreachable", cls: "border-amber-400/30 bg-amber-400/10 text-amber-300", dot: "bg-amber-300" },
  unset: { label: "Not configured", cls: "border-white/10 bg-white/[0.04] text-[#8a8a93]", dot: "bg-[#54545c]" },
};

export default function DsaPanel({ token }: { token: string }) {
  const [st, setSt] = useState<Status | null>(null);
  const [cred, setCred] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [showHelp, setShowHelp] = useState(true);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const call = useCallback(
    async (path: string, init?: RequestInit) => {
      const res = await fetch(`${API_BASE}/api/admin/dsa/${path}`, {
        ...init,
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.error || `HTTP ${res.status}`);
      return body;
    },
    [token]
  );

  const refresh = useCallback(async () => {
    try {
      setSt(await call("status"));
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  }, [call]);

  useEffect(() => {
    refresh();
    const a = setInterval(refresh, 10_000);
    const b = setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, [refresh]);

  const run = async (name: string, fn: () => Promise<void>) => {
    setBusy(name);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const save = () =>
    run("save", async () => {
      const s: Status = await call("credential", { method: "POST", body: JSON.stringify({ credential: cred }) });
      setSt(s);
      setCred("");
      setMsg(
        s.health.status === "healthy"
          ? { ok: true, text: "Saved — token works. First sync started." }
          : { ok: false, text: `Saved, but NeetCode rejected it: ${s.health.error ?? s.health.status}` }
      );
    });

  const check = () =>
    run("check", async () => {
      const s: Status = await call("check", { method: "POST" });
      setSt(s);
      setMsg(s.health.status === "healthy" ? { ok: true, text: "Token is healthy." } : { ok: false, text: s.health.error ?? s.health.status });
    });

  const sync = (full: boolean) =>
    run(full ? "full" : "sync", async () => {
      const r = await call("sync", { method: "POST", body: JSON.stringify({ full }) });
      setSt(r.status);
      const x = r.result;
      setMsg(
        x.ok
          ? { ok: true, text: `Synced ${x.datesScanned} day(s), ${x.newSubmissions} new submission(s).` }
          : { ok: false, text: x.skipped ? `Skipped: ${x.skipped}` : `Sync failed (${x.errorKind}): ${x.error}` }
      );
    });

  const remove = () =>
    run("remove", async () => {
      if (!confirm("Remove the stored NeetCode token? Auto-sync will stop until you add a new one.")) return;
      setSt(await call("credential", { method: "DELETE" }));
      setMsg({ ok: true, text: "Token removed." });
    });

  const refreshCatalog = () =>
    run("catalog", async () => {
      const r = await call("refresh-catalog", { method: "POST" });
      setMsg({ ok: true, text: `Problem catalog refreshed (${r.problems} problems).` });
      await refresh();
    });

  const h = st?.health.status ?? "unset";
  const badge = BADGE[h];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 border-b border-white/[0.06] px-6 py-4">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-[#8a8a93]">NeetCode sync</h2>
        <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${badge.cls}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot} ${h === "healthy" ? "animate-pulse" : ""}`} />
          {badge.label}
        </span>
        {st?.syncing && <span className="text-xs text-[#8a8a93]">syncing…</span>}
        <a href="/dsa" target="_blank" rel="noreferrer" className="ml-auto text-xs text-[#8a8a93] hover:text-[#ccff3d]">
          open /dsa ↗
        </a>
      </div>

      <div className="grid gap-6 p-6 lg:grid-cols-[1.2fr_1fr]">
        {/* ── credential ── */}
        <div className="space-y-4">
          {h === "invalidated" && (
            <div className="rounded-xl border border-[#ff5c7c]/30 bg-[#ff5c7c]/[0.07] p-4 text-sm text-[#ffb3c1]">
              <b className="text-[#ff5c7c]">Token invalidated.</b> NeetCode rejected the stored credential
              {st?.health.invalidatedAt ? ` ${ago(st.health.invalidatedAt, now)}` : ""}
              {st?.health.error ? ` (${st.health.error})` : ""}. Auto-sync is paused and /dsa is showing stale data — paste a new token below.
            </div>
          )}

          <div>
            <label className="mb-2 block text-xs uppercase tracking-widest text-[#54545c]">
              {st?.configured ? "Replace token / cookie" : "Token / cookie"}
            </label>
            <textarea
              value={cred}
              onChange={(e) => setCred(e.target.value)}
              rows={3}
              spellCheck={false}
              autoComplete="off"
              placeholder="Paste the Firebase refresh token (recommended) or an ID token — “Bearer …” prefix is fine"
              className="w-full resize-y rounded-lg border border-white/[0.08] bg-[#0e0e12] px-3 py-2.5 font-mono text-xs text-[#ededf0] outline-none placeholder:text-[#54545c] focus:border-[#ccff3d]/40"
              style={{ WebkitTextSecurity: cred ? "disc" : "none" } as React.CSSProperties}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn primary disabled={!cred.trim() || !!busy} onClick={save}>
                {busy === "save" ? "Verifying…" : "Save & verify"}
              </Btn>
              <Btn disabled={!st?.configured || !!busy} onClick={check}>
                {busy === "check" ? "Checking…" : "Check health"}
              </Btn>
              <Btn disabled={!st?.configured || !!busy} onClick={remove} danger>
                Remove
              </Btn>
            </div>
          </div>

          {msg && (
            <div className={`rounded-lg border px-3 py-2 text-xs ${msg.ok ? "border-[#ccff3d]/25 text-[#ccff3d]" : "border-[#ff5c7c]/25 text-[#ff8da1]"}`}>
              {msg.text}
            </div>
          )}

          <button onClick={() => setShowHelp((v) => !v)} className="text-xs text-[#8a8a93] underline-offset-4 hover:text-[#ccff3d] hover:underline">
            {showHelp ? "Hide token snippet" : "Show token snippet"}
          </button>
          {showHelp && (
            <div className="space-y-3 rounded-xl border border-white/[0.06] bg-[#0e0e12] p-4 text-xs leading-relaxed text-[#8a8a93]">
              <p>
                NeetCode signs you in with Firebase. The short-lived ID token dies in ~1&nbsp;hour, so use the long-lived{" "}
                <b className="text-[#ededf0]">refresh token</b> — the server exchanges it for fresh ID tokens automatically.
              </p>
              <ol className="list-decimal space-y-1 pl-4">
                <li>Open neetcode.io while signed in, then DevTools → Console.</li>
                <li>Paste this and press Enter (it only prints, nothing is sent anywhere):</li>
              </ol>
              <pre className="overflow-x-auto rounded-lg bg-black/40 p-3 font-mono text-[11px] text-[#ededf0]">{SNIPPET}</pre>
              <div className="flex gap-2">
                <Btn
                  onClick={() => {
                    navigator.clipboard?.writeText(SNIPPET);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                >
                  {copied ? "Copied ✓" : "Copy snippet"}
                </Btn>
              </div>
              <p>
                Paste the printed value above. It becomes <i>Invalidated</i> if you sign out everywhere, change your password or revoke sessions — come back here and paste a fresh one.
              </p>
            </div>
          )}
        </div>

        {/* ── status ── */}
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-white/[0.06] bg-[#0e0e12] p-4 text-xs">
            <Item k="Stored token" v={st?.credentialMasked ? `${st.credentialMasked} · ${st.credentialKind === "refresh" ? "refresh" : "ID token"}` : "—"} mono />
            <Item k="Saved" v={st?.credentialSavedAt ? ago(st.credentialSavedAt, now) : "—"} />
            <Item k="Last checked" v={st?.health.checkedAt ? ago(st.health.checkedAt, now) : "never"} />
            <Item k="Last healthy" v={st?.health.lastOkAt ? ago(st.health.lastOkAt, now) : "never"} />
            <Item k="Submissions stored" v={String(st?.totalSubmissions ?? 0)} />
            <Item k="Latest submission" v={st?.lastSubmissionAt ? fmtStamp(st.lastSubmissionAt) + " IST" : "—"} />
            <Item k="Auto-sync" v={st ? (st.autoSync ? `every ${st.intervalMin} min` : "disabled") : "—"} />
            <Item k="Problem catalog" v={st ? `${st.catalogSize} problems` : "—"} />
          </dl>
          {h === "error" && st?.health.error && <div className="rounded-lg border border-amber-400/25 px-3 py-2 text-xs text-amber-300">{st.health.error}</div>}

          <div className="flex flex-wrap gap-2">
            <Btn primary disabled={!st?.configured || !!busy || st?.syncing} onClick={() => sync(false)}>
              {busy === "sync" ? "Syncing…" : "Sync now"}
            </Btn>
            <Btn disabled={!st?.configured || !!busy || st?.syncing} onClick={() => sync(true)}>
              {busy === "full" ? "Re-scanning…" : "Full re-scan"}
            </Btn>
            <Btn disabled={!!busy} onClick={refreshCatalog}>
              {busy === "catalog" ? "Refreshing…" : "Refresh problem list"}
            </Btn>
          </div>
        </div>
      </div>

      <PushPanel token={token} />
      <DsaLinks token={token} />

      {/* ── recent runs ── */}
      <div className="border-t border-white/[0.06]">
        <div className="px-6 py-3 text-xs font-semibold uppercase tracking-widest text-[#54545c]">Recent sync runs</div>
        <div className="overflow-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-[#54545c]">
                {["When (IST)", "Trigger", "Result", "Days scanned", "New", "Detail"].map((x) => (
                  <th key={x} className="whitespace-nowrap px-4 py-2 font-semibold uppercase tracking-widest">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(st?.runs ?? []).length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-[#54545c]">
                    No runs yet
                  </td>
                </tr>
              )}
              {(st?.runs ?? []).map((r) => (
                <tr key={r.id} className="border-t border-white/[0.04]">
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-[#8a8a93]">{fmtStamp(r.startedAt)}</td>
                  <td className="px-4 py-2 text-[#8a8a93]">{r.trigger}</td>
                  <td className="px-4 py-2">
                    {r.finishedAt == null ? <span className="text-[#8a8a93]">running</span> : r.ok ? <span className="text-[#ccff3d]">ok</span> : <span className="text-[#ff5c7c]">{r.errorKind ?? "failed"}</span>}
                  </td>
                  <td className="px-4 py-2 tabular-nums">{r.datesScanned}</td>
                  <td className="px-4 py-2 tabular-nums">{r.newSubmissions}</td>
                  <td className="max-w-[320px] truncate px-4 py-2 text-[#8a8a93]" title={r.error ?? ""}>
                    {r.error ?? ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Item({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-[#54545c]">{k}</dt>
      <dd className={`mt-0.5 truncate text-[#ededf0] ${mono ? "font-mono" : ""}`} title={v}>
        {v}
      </dd>
    </div>
  );
}

function Btn({
  children,
  onClick,
  disabled,
  primary,
  danger,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  primary?: boolean;
  danger?: boolean;
}) {
  const base = "rounded-lg px-4 py-2 text-xs font-semibold uppercase tracking-widest transition-all disabled:cursor-not-allowed disabled:opacity-40";
  const tone = primary
    ? "bg-[#ccff3d] text-black hover:brightness-110"
    : danger
    ? "border border-[#ff5c7c]/25 text-[#ff5c7c] hover:bg-[#ff5c7c]/10"
    : "border border-white/[0.1] text-[#ededf0] hover:bg-white/[0.05]";
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`${base} ${tone}`}>
      {children}
    </button>
  );
}
