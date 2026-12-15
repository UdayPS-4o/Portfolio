import { randomBytes } from "node:crypto";
import { getDb } from "../db";

export interface DsaLink {
  code: string;
  name: string;
  note: string | null;
  createdAt: number;
  views: number;
  visitors: number;
  firstViewAt: number | null;
  lastViewAt: number | null;
}

export interface DsaView {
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

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // no look-alikes

function newCode(len = 7): string {
  const bytes = randomBytes(len);
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

export const dsaLinkRepository = {
  create(name: string, note: string | null): string {
    const db = getDb();
    for (let i = 0; i < 5; i++) {
      const code = newCode();
      const r = db
        .prepare(`INSERT OR IGNORE INTO dsa_links (code, name, note, created_at) VALUES (?, ?, ?, ?)`)
        .run(code, name, note, Date.now());
      if (r.changes) return code;
    }
    throw new Error("could not allocate a link code");
  },

  update(code: string, name: string, note: string | null): boolean {
    return getDb().prepare(`UPDATE dsa_links SET name = ?, note = ? WHERE code = ?`).run(name, note, code).changes > 0;
  },

  remove(code: string): boolean {
    const db = getDb();
    db.prepare(`DELETE FROM dsa_views WHERE code = ?`).run(code);
    return db.prepare(`DELETE FROM dsa_links WHERE code = ?`).run(code).changes > 0;
  },

  exists(code: string): boolean {
    return !!getDb().prepare(`SELECT 1 FROM dsa_links WHERE code = ?`).get(code);
  },

  list(): DsaLink[] {
    return getDb()
      .prepare(
        `SELECT l.code, l.name, l.note, l.created_at AS createdAt,
                COUNT(v.id) AS views, COUNT(DISTINCT v.visitor) AS visitors,
                MIN(v.ts) AS firstViewAt, MAX(v.ts) AS lastViewAt
           FROM dsa_links l LEFT JOIN dsa_views v ON v.code = l.code
          GROUP BY l.code ORDER BY l.created_at DESC`
      )
      .all() as DsaLink[];
  },

  addView(v: Omit<DsaView, "id" | "name">) {
    getDb()
      .prepare(`INSERT INTO dsa_views (code, ts, visitor, ip, city, country, ua) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(v.code, v.ts, v.visitor, v.ip, v.city, v.country, v.ua);
  },

  recentViews(limit = 200): DsaView[] {
    return getDb()
      .prepare(
        `SELECT v.id, v.code, l.name, v.ts, v.visitor, v.ip, v.city, v.country, v.ua
           FROM dsa_views v LEFT JOIN dsa_links l ON l.code = v.code
          ORDER BY v.ts DESC LIMIT ?`
      )
      .all(limit) as DsaView[];
  },

  untrackedCount(): number {
    return (getDb().prepare(`SELECT COUNT(*) AS n FROM dsa_views WHERE code IS NULL`).get() as { n: number }).n;
  },
};
