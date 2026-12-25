"use client";

import { useEffect } from "react";
import { API_BASE } from "@/lib/api";
import { JOB_CODE_RE, JOB_COOKIE } from "@/lib/jobLink";
import { getVisitorId } from "@/lib/mythic/presence";

const VISIBLE_MS = 2000;
const TICK_MS = 250;

/**
 * Main page side of a job link: picks up the code left by /<code>, forgets it straight away, and
 * reports an open once the page has been on screen for two seconds. Renders nothing.
 */
export default function JobLinkTracker() {
  useEffect(() => {
    const code = new RegExp(`(?:^|; )${JOB_COOKIE}=([^;]*)`).exec(document.cookie)?.[1] ?? "";
    if (!code) return;
    document.cookie = `${JOB_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
    if (!JOB_CODE_RE.test(code)) return;

    let own = false;
    try {
      own = !!localStorage.getItem("admin_token"); // signed in to /admin: this is Uday
    } catch {}

    const send = async () => {
      const body = JSON.stringify({ code, visitor: getVisitorId(), own, auto: navigator.webdriver === true });
      for (const wait of [0, 3000, 10_000]) {
        if (wait) await new Promise((r) => setTimeout(r, wait));
        try {
          const res = await fetch(`${API_BASE}/api/l/open`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
            keepalive: true,
          });
          if (res.ok) return;
        } catch {}
      }
    };

    let visible = 0;
    let last = performance.now();
    const iv = window.setInterval(() => {
      const now = performance.now();
      if (document.visibilityState === "visible") visible += Math.min(now - last, TICK_MS * 2);
      last = now;
      if (visible >= VISIBLE_MS) {
        clearInterval(iv);
        void send();
      }
    }, TICK_MS);
    // no cleanup on purpose: the cookie is already gone, so a remount could not start over
  }, []);

  return null;
}
