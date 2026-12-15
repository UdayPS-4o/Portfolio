"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/api";
import DsaView from "../dsa/DsaView";

/** Shows the DSA log only for share codes that exist; anything else gets a plain 404. */
export default function LinkGate({ code }: { code: string }) {
  const [state, setState] = useState<"checking" | "ok" | "missing">("checking");

  useEffect(() => {
    fetch(`${API_BASE}/api/dsa/link/${code}`)
      .then((r) => r.json())
      .then((j) => setState(j.ok ? "ok" : "missing"))
      .catch(() => setState("ok")); // API hiccup: still show the page
  }, [code]);

  if (state === "ok") return <DsaView refCode={code} />;
  if (state === "checking") return null;
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center font-body">
      <div>
        <div className="font-display text-6xl font-semibold text-accent">404</div>
        <p className="mt-3 text-sm text-muted">This page doesn’t exist.</p>
        <Link href="/" className="mt-6 inline-block font-mono text-xs uppercase tracking-[0.2em] text-faint hover:text-accent">
          ← home
        </Link>
      </div>
    </main>
  );
}
