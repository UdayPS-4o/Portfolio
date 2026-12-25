import { randomInt } from "node:crypto";
import { getDb } from "../db";

export interface JobLink {
  code: string;
  ref: string | null;
  company: string;
  role: string | null;
  createdAt: number;
  /** requests the server saw, scanners included */
  hits: number;
  botHits: number;
  /** main page visible in a real browser, own devices left out */
  opens: number;
  visitors: number;
  /** later visits (30+ min apart) by the same browsers, with or without the link */
  repeatVisits: number;
  firstOpenAt: number | null;
  lastOpenAt: number | null;
  city: string | null;
  country: string | null;
}

export interface JobOpen {
  id: number;
  ts: number;
  visitor: string | null;
  ip: string | null;
  city: string | null;
  country: string | null;
  ua: string | null;
}

export interface JobLinkInput {
  ref: string | null;
  company: string;
  role: string | null;
  /** wanted code, used when it is well formed and free */
  code: string | null;
}

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alikes, same as the DSA links
const CODE_RE = /^(?=[a-z]*[2-9])[a-hjkmnp-z2-9]{4}$/; // a digit keeps codes apart from page names
const VISIT_GAP_MS = 30 * 60_000;
const OWN_WINDOW_MS = 5 * 60_000;

/** SQL: this open came from one of the owner's own browsers. */
const OWN = `(o.own = 1 OR COALESCE(o.visitor, '') IN (SELECT visitor_id FROM owner_devices))`;
const REAL = `(o.bot = 0 AND NOT ${OWN})`;

export function isJobCode(code: string): boolean {
  return CODE_RE.test(code);
}

function newCode(): string {
  for (;;) {
    let out = "";
    for (let i = 0; i < 4; i++) out += ALPHABET[randomInt(ALPHABET.length)];
    if (isJobCode(out)) return out;
  }
}

export const jobLinkRepository = {
  /** Creates links in one transaction. A ref that already has a link gets the same code back. */
  createMany(items: JobLinkInput[]): Array<{ ref: string | null; company: string; role: string | null; code: string; created: boolean }> {
    const db = getDb();
    const byRef = db.prepare(`SELECT code, company, role FROM job_links WHERE ref = ?`);
    const insert = db.prepare(`INSERT OR IGNORE INTO job_links (code, ref, company, role, created_at) VALUES (?, ?, ?, ?, ?)`);
    return db.transaction(() =>
      items.map((it) => {
        const have = it.ref ? (byRef.get(it.ref) as { code: string; company: string; role: string | null } | undefined) : undefined;
        if (have) return { ref: it.ref, ...have, created: false };
        for (let i = 0; i < 20; i++) {
          const code = i === 0 && it.code && isJobCode(it.code) ? it.code : newCode();
          if (insert.run(code, it.ref, it.company, it.role, Date.now()).changes) {
            return { ref: it.ref, company: it.company, role: it.role, code, created: true };
          }
        }
        throw new Error("could not allocate a link code");
      })
    )();
  },

  update(code: string, company: string, role: string | null): boolean {
    return getDb().prepare(`UPDATE job_links SET company = ?, role = ? WHERE code = ?`).run(company, role, code).changes > 0;
  },

  remove(code: string): boolean {
    const db = getDb();
    return db.transaction(() => {
      db.prepare(`DELETE FROM job_link_hits WHERE code = ?`).run(code);
      db.prepare(`DELETE FROM job_link_opens WHERE code = ?`).run(code);
      return db.prepare(`DELETE FROM job_links WHERE code = ?`).run(code).changes > 0;
    })();
  },

  find(code: string): { code: string; company: string; role: string | null } | undefined {
    return getDb().prepare(`SELECT code, company, role FROM job_links WHERE code = ?`).get(code) as
      | { code: string; company: string; role: string | null }
      | undefined;
  },

  addHit(h: { code: string; ip: string; ua: string; bot: boolean }) {
    getDb()
      .prepare(`INSERT INTO job_link_hits (code, ts, ip, ua, bot) VALUES (?, ?, ?, ?, ?)`)
      .run(h.code, Date.now(), h.ip, h.ua, h.bot ? 1 : 0);
  },

  addOpen(o: Omit<JobOpen, "id"> & { code: string; bot: boolean; own: boolean }): { id: number; real: boolean } {
    const db = getDb();
    const id = Number(
      db
        .prepare(`INSERT INTO job_link_opens (code, ts, visitor, ip, city, country, ua, bot, own) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(o.code, o.ts, o.visitor, o.ip, o.city, o.country, o.ua, o.bot ? 1 : 0, o.own ? 1 : 0).lastInsertRowid
    );
    const real = !!db.prepare(`SELECT 1 FROM job_link_opens o WHERE o.id = ? AND ${REAL}`).get(id);
    return { id, real };
  },

  /** True exactly once per link: the caller sends the "first open" notification. */
  claimFirstOpen(code: string): boolean {
    return getDb().prepare(`UPDATE job_links SET notified_at = ? WHERE code = ? AND notified_at IS NULL`).run(Date.now(), code).changes > 0;
  },

  list(): JobLink[] {
    const db = getDb();
    const links = db
      .prepare(
        `SELECT l.code, l.ref, l.company, l.role, l.created_at AS createdAt,
                COUNT(h.id) AS hits, COALESCE(SUM(h.bot), 0) AS botHits
           FROM job_links l
           LEFT JOIN job_link_hits h ON h.code = l.code AND NOT EXISTS (
             SELECT 1 FROM job_link_opens o
              WHERE o.code = h.code AND o.ip = h.ip AND ABS(o.ts - h.ts) < ${OWN_WINDOW_MS} AND ${OWN})
          GROUP BY l.code ORDER BY l.created_at DESC, l.company`
      )
      .all() as Array<Pick<JobLink, "code" | "ref" | "company" | "role" | "createdAt" | "hits" | "botHits">>;

    const opens = db
      .prepare(`SELECT o.code, o.ts, o.visitor, o.city, o.country FROM job_link_opens o WHERE ${REAL} ORDER BY o.ts`)
      .all() as Array<{ code: string; ts: number; visitor: string | null; city: string | null; country: string | null }>;
    const byCode = new Map<string, typeof opens>();
    for (const o of opens) {
      const list = byCode.get(o.code);
      if (list) list.push(o);
      else byCode.set(o.code, [o]);
    }

    const visitTimes = db.prepare(`SELECT created_at AS ts FROM visits WHERE visitor_id = ? AND created_at >= ?`);
    const repeats = (list: typeof opens): number => {
      const first = new Map<string, number>();
      for (const o of list) if (o.visitor && !first.has(o.visitor)) first.set(o.visitor, o.ts);
      let n = 0;
      for (const [visitor, from] of first) {
        const times = [
          ...list.filter((o) => o.visitor === visitor).map((o) => o.ts),
          ...(visitTimes.all(visitor, from) as Array<{ ts: number }>).map((v) => v.ts),
        ].sort((a, b) => a - b);
        for (let i = 1; i < times.length; i++) if (times[i] - times[i - 1] > VISIT_GAP_MS) n++;
      }
      return n;
    };

    return links.map((l) => {
      const list = byCode.get(l.code) ?? [];
      const last = list[list.length - 1];
      return {
        ...l,
        opens: list.length,
        visitors: new Set(list.map((o) => o.visitor)).size,
        repeatVisits: repeats(list),
        firstOpenAt: list[0]?.ts ?? null,
        lastOpenAt: last?.ts ?? null,
        city: last?.city ?? null,
        country: last?.country ?? null,
      };
    });
  },

  /** Real opens of one link, newest first. */
  opens(code: string, limit = 100): JobOpen[] {
    return getDb()
      .prepare(
        `SELECT o.id, o.ts, o.visitor, o.ip, o.city, o.country, o.ua
           FROM job_link_opens o WHERE o.code = ? AND ${REAL} ORDER BY o.ts DESC LIMIT ?`
      )
      .all(code, limit) as JobOpen[];
  },

  /** visitorId → company, for labelling the admin's Visits and Live tabs. */
  companyByVisitor(): Map<string, string> {
    const rows = getDb()
      .prepare(
        `SELECT o.visitor, l.company FROM job_link_opens o JOIN job_links l ON l.code = o.code
          WHERE o.visitor IS NOT NULL AND ${REAL} ORDER BY o.ts`
      )
      .all() as Array<{ visitor: string; company: string }>;
    return new Map(rows.map((r) => [r.visitor, r.company]));
  },

  /* ── the owner's own browsers ── */
  isOwner(visitorId: string): boolean {
    return !!getDb().prepare(`SELECT 1 FROM owner_devices WHERE visitor_id = ?`).get(visitorId);
  },

  setOwner(visitorId: string, on: boolean, label: string | null) {
    const db = getDb();
    if (on) {
      db.prepare(
        `INSERT INTO owner_devices (visitor_id, label, created_at) VALUES (?, ?, ?)
         ON CONFLICT(visitor_id) DO UPDATE SET label = excluded.label`
      ).run(visitorId, label, Date.now());
    } else {
      db.prepare(`DELETE FROM owner_devices WHERE visitor_id = ?`).run(visitorId);
    }
  },
};
