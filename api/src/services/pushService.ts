import webpush from "web-push";
import { getDb } from "../db";
import { dsaRepository } from "../repositories/dsaRepository";
import { createLogger } from "../utils/logger";

const log = createLogger("push");

interface Vapid {
  publicKey: string;
  privateKey: string;
}

export interface PushSettings {
  /** also notify for /dsa views that didn't come through a share link */
  untracked: boolean;
}

export interface PushDevice {
  endpoint: string;
  label: string | null;
  createdAt: number;
  lastOkAt: number | null;
  lastError: string | null;
}

let ready = false;

/** VAPID keys are generated once and kept in SQLite, so nothing needs configuring. */
function vapid(): Vapid {
  let v = dsaRepository.getKv<Vapid>("vapid");
  if (!v) {
    v = webpush.generateVAPIDKeys();
    dsaRepository.setKv("vapid", v);
    log.info("generated VAPID keys");
  }
  if (!ready) {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "https://portfolio.udayps.com", v.publicKey, v.privateKey);
    ready = true;
  }
  return v;
}

export const pushService = {
  publicKey(): string {
    return vapid().publicKey;
  },

  settings(): PushSettings {
    return dsaRepository.getKv<PushSettings>("push_settings") ?? { untracked: false };
  },

  setSettings(s: Partial<PushSettings>): PushSettings {
    const next = { ...this.settings(), ...s };
    dsaRepository.setKv("push_settings", next);
    return next;
  },

  subscribe(sub: webpush.PushSubscription, label: string | null) {
    getDb()
      .prepare(
        `INSERT INTO push_subscriptions (endpoint, sub, label, created_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(endpoint) DO UPDATE SET sub = excluded.sub, label = excluded.label, last_error = NULL`
      )
      .run(sub.endpoint, JSON.stringify(sub), label, Date.now());
  },

  unsubscribe(endpoint: string): boolean {
    return getDb().prepare(`DELETE FROM push_subscriptions WHERE endpoint = ?`).run(endpoint).changes > 0;
  },

  devices(): PushDevice[] {
    return getDb()
      .prepare(
        `SELECT endpoint, label, created_at AS createdAt, last_ok_at AS lastOkAt, last_error AS lastError
           FROM push_subscriptions ORDER BY created_at DESC`
      )
      .all() as PushDevice[];
  },

  /** Sends to every registered device; drops ones the push service says are gone. */
  async send(payload: { title: string; body: string; url?: string; tag?: string }): Promise<{ sent: number; failed: number }> {
    vapid();
    const rows = getDb().prepare(`SELECT endpoint, sub FROM push_subscriptions`).all() as { endpoint: string; sub: string }[];
    let sent = 0;
    let failed = 0;
    await Promise.all(
      rows.map(async (r) => {
        try {
          await webpush.sendNotification(JSON.parse(r.sub), JSON.stringify(payload), { TTL: 3600 });
          getDb().prepare(`UPDATE push_subscriptions SET last_ok_at = ?, last_error = NULL WHERE endpoint = ?`).run(Date.now(), r.endpoint);
          sent++;
        } catch (e) {
          failed++;
          const status = (e as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) {
            this.unsubscribe(r.endpoint);
            log.info("removed expired push subscription");
          } else {
            const msg = `${status ?? ""} ${(e as Error).message}`.trim().slice(0, 200);
            getDb().prepare(`UPDATE push_subscriptions SET last_error = ? WHERE endpoint = ?`).run(msg, r.endpoint);
            log.warn(`push failed: ${msg}`);
          }
        }
      })
    );
    return { sent, failed };
  },
};

/** "iPhone · Safari", "Android · WhatsApp", … */
export function describeDevice(ua: string): string {
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "Unknown device";
  const app = /Instagram|FBAN|FBAV|LinkedInApp|WhatsApp|Snapchat|Twitter/.exec(ua)?.[0];
  const br = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /FxiOS|Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "";
  return [os, app ?? br].filter(Boolean).join(" · ");
}
