"use client";

import { useCallback, useEffect, useState } from "react";
import { API_BASE } from "@/lib/api";
import { ago } from "@/lib/dsa";

interface Device {
  endpoint: string;
  label: string | null;
  createdAt: number;
  lastOkAt: number | null;
  lastError: string | null;
}

function urlB64ToUint8Array(b64: string): Uint8Array<ArrayBuffer> {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function thisDeviceLabel(): string {
  const ua = navigator.userAgent;
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "Mac" : "Device";
  const br = /Edg\//.test(ua) ? "Edge" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /FxiOS|Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "";
  return [os, br].filter(Boolean).join(" · ");
}

export default function PushPanel({ token }: { token: string }) {
  const [supported, setSupported] = useState(true);
  const [standaloneNeeded, setStandaloneNeeded] = useState(false);
  const [perm, setPerm] = useState<NotificationPermission>("default");
  const [myEndpoint, setMyEndpoint] = useState<string | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [publicKey, setPublicKey] = useState("");
  const [untracked, setUntracked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const call = useCallback(
    async (path: string, init?: RequestInit) => {
      const res = await fetch(`${API_BASE}/api/admin/push${path}`, {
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
    const r = await call("");
    setPublicKey(r.publicKey);
    setDevices(r.devices);
    setUntracked(!!r.settings?.untracked);
  }, [call]);

  useEffect(() => {
    const ok = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setSupported(ok);
    // iOS only allows web push from a site added to the Home Screen
    const ios = /iPhone|iPad/.test(navigator.userAgent);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    setStandaloneNeeded(ios && !standalone);
    if (ok) {
      setPerm(Notification.permission);
      navigator.serviceWorker
        .getRegistration("/admin")
        .then((reg) => reg?.pushManager.getSubscription())
        .then((sub) => setMyEndpoint(sub?.endpoint ?? null))
        .catch(() => {});
    }
    load().catch((e) => setMsg({ ok: false, text: (e as Error).message }));
  }, [load]);

  const enable = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const p = await Notification.requestPermission();
      setPerm(p);
      if (p !== "granted") throw new Error("Notifications are blocked for this site — allow them in the browser’s site settings.");
      const reg = await navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin" });
      await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8Array(publicKey) });
      const r = await call("/subscribe", { method: "POST", body: JSON.stringify({ subscription: sub.toJSON(), label: thisDeviceLabel() }) });
      setDevices(r.devices);
      setMyEndpoint(sub.endpoint);
      setMsg({ ok: true, text: "This device will now get notifications." });
    } catch (e) {
      const raw = (e as Error).message || String(e);
      const isBrave = !!(navigator as unknown as { brave?: unknown }).brave;
      const pushServiceDown = /push service|AbortError|Registration failed/i.test(raw) || (e as Error).name === "AbortError";
      setMsg({
        ok: false,
        text: pushServiceDown
          ? isBrave
            ? "Brave blocks the push service by default. Open brave://settings/privacy, turn on “Use Google services for push messaging”, restart Brave and try again."
            : "The browser’s push service refused the registration. Check that notifications aren’t blocked and the browser can reach its push service (some privacy settings or VPNs block it), then try again."
          : raw,
      });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (endpoint: string) => {
    if (endpoint === myEndpoint) {
      const reg = await navigator.serviceWorker.getRegistration("/admin");
      const sub = await reg?.pushManager.getSubscription();
      await sub?.unsubscribe().catch(() => {});
      setMyEndpoint(null);
    }
    const r = await call("/unsubscribe", { method: "POST", body: JSON.stringify({ endpoint }) });
    setDevices(r.devices);
  };

  const test = async () => {
    setBusy(true);
    try {
      const r = await call("/test", { method: "POST" });
      setDevices(r.devices);
      setMsg(r.sent ? { ok: true, text: `Sent to ${r.sent} device${r.sent === 1 ? "" : "s"}${r.failed ? ` (${r.failed} failed)` : ""}.` } : { ok: false, text: "No device received it — enable notifications first." });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const toggleUntracked = async () => {
    const r = await call("/settings", { method: "POST", body: JSON.stringify({ untracked: !untracked }) });
    setUntracked(!!r.settings.untracked);
  };

  const enabledHere = !!myEndpoint && devices.some((d) => d.endpoint === myEndpoint);
  const btn = "rounded-lg px-4 py-2 text-xs font-semibold uppercase tracking-widest transition-all disabled:opacity-40";

  return (
    <div className="border-t border-white/[0.06] px-6 py-5">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-[#8a8a93]">Notifications</h3>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
            enabledHere ? "border-[#ccff3d]/30 bg-[#ccff3d]/10 text-[#ccff3d]" : "border-white/10 text-[#8a8a93]"
          }`}
        >
          {enabledHere ? "On for this device" : "Off on this device"}
        </span>
        <span className="text-xs text-[#54545c]">get a push when someone opens a share link</span>
      </div>

      {!supported ? (
        <p className="mt-3 text-xs text-[#ff8da1]">This browser doesn’t support web push.</p>
      ) : standaloneNeeded ? (
        <p className="mt-3 text-xs leading-relaxed text-amber-300">
          On iPhone/iPad, push only works from the Home Screen app: tap Share → <b>Add to Home Screen</b>, open Admin from there, log in, and enable notifications.
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!enabledHere && (
          <button onClick={enable} disabled={busy || !supported || !publicKey} className={`${btn} bg-[#ccff3d] text-black hover:brightness-110`}>
            {busy ? "Enabling…" : "Enable on this device"}
          </button>
        )}
        <button onClick={test} disabled={busy || devices.length === 0} className={`${btn} border border-white/[0.1] text-[#ededf0] hover:bg-white/[0.05]`}>
          Send test
        </button>
        <label className="ml-1 flex cursor-pointer items-center gap-2 text-xs text-[#8a8a93]">
          <input type="checkbox" checked={untracked} onChange={toggleUntracked} className="accent-[#ccff3d]" />
          also notify for views without a share link
        </label>
      </div>
      {perm === "denied" && <p className="mt-2 text-xs text-[#ff8da1]">Notifications are blocked for this site. Allow them in the browser’s site settings, then try again.</p>}
      {msg && <p className={`mt-2 text-xs ${msg.ok ? "text-[#ccff3d]" : "text-[#ff8da1]"}`}>{msg.text}</p>}

      {devices.length > 0 && (
        <div className="mt-4 space-y-1.5">
          {devices.map((d) => (
            <div key={d.endpoint} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-[#0e0e12] px-3 py-2 text-xs">
              <span className="text-[#ededf0]">{d.label || "Device"}</span>
              {d.endpoint === myEndpoint && <span className="text-[#ccff3d]">this device</span>}
              <span className="text-[#54545c]">added {ago(d.createdAt)}</span>
              {d.lastOkAt && <span className="text-[#54545c]">last delivered {ago(d.lastOkAt)}</span>}
              {d.lastError && <span className="truncate text-[#ff8da1]">{d.lastError}</span>}
              <button onClick={() => remove(d.endpoint)} className="ml-auto rounded-md border border-[#ff5c7c]/25 px-2 py-0.5 text-[11px] text-[#ff5c7c] hover:bg-[#ff5c7c]/10">
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
