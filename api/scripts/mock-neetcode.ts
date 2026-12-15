/**
 * Local stand-in for NeetCode + Firebase securetoken, for developing/testing /dsa without a real account.
 *
 *   npm run mock:neetcode                       # listens on :4999
 *   NEETCODE_BASE_URL=http://localhost:4999 NEETCODE_TOKEN_URL=http://localhost:4999/token npm run dev
 *
 * Then paste  mock-refresh-token-VALID-0123456789  in /admin → DSA.
 * Paste anything else (≥20 chars) to see the "invalidated" state.
 * POST /__revoke flips the valid token to invalid; POST /__restore brings it back.
 */
import http from "node:http";
import { getCatalog } from "../src/services/catalogService";

const VALID_REFRESH = "mock-refresh-token-VALID-0123456789";
let revoked = false;
const ID_TOKEN = "mock-id-token";

const nc250 = Object.values(getCatalog().problems).filter((p) => p.nc250);

// deterministic PRNG so reloads give the same history
let seed = 42;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

interface Sub {
  problemId: string;
  problemName: string;
  difficulty: string;
  language: string;
  timestamp: string;
  v2SubmissionIndex: number;
  status: string;
  time: string;
  memory: number;
}
const byDay: Record<string, Sub[]> = {};

function gen() {
  const now = Date.now();
  let cursor = 0;
  for (let d = 120; d >= 0; d--) {
    if (rnd() < 0.45) continue; // rest day
    const day = new Date(now - d * 86400_000);
    const n = 1 + Math.floor(rnd() * 5);
    // IST evening / late-night heavy
    const startHour = [5, 7, 13, 17, 19, 21, 23][Math.floor(rnd() * 7)];
    let t = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), 0, 0) + startHour * 3600_000 - 5.5 * 3600_000 + rnd() * 3600_000;
    for (let i = 0; i < n; i++) {
      const p = nc250[(cursor++ * 7) % nc250.length];
      const tries = 1 + Math.floor(rnd() * 3);
      for (let k = 0; k < tries; k++) {
        t += (2 + rnd() * 20) * 60_000;
        if (t > now) continue;
        const iso = new Date(t).toISOString();
        const key = iso.slice(0, 10);
        (byDay[key] ||= []).push({
          problemId: p.id,
          problemName: p.name,
          difficulty: p.difficulty,
          language: "javascript",
          timestamp: iso,
          v2SubmissionIndex: k + 1,
          status: k === tries - 1 ? "Accepted" : rnd() < 0.5 ? "Wrong Answer" : "Time Limit Exceeded",
          time: (0.05 + rnd()).toFixed(3),
          memory: 20000 + Math.floor(rnd() * 30000),
        });
      }
    }
  }
}
gen();

const json = (res: http.ServerResponse, code: number, body: unknown) => {
  res.writeHead(code, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};

http
  .createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      if (req.url?.startsWith("/token")) {
        const p = new URLSearchParams(raw);
        if (p.get("refresh_token") === VALID_REFRESH && !revoked) {
          return json(res, 200, { id_token: ID_TOKEN, refresh_token: VALID_REFRESH, expires_in: "3600" });
        }
        return json(res, 400, { error: { code: 400, message: "TOKEN_EXPIRED" } });
      }
      if (req.url === "/__revoke") return (revoked = true), json(res, 200, { revoked });
      if (req.url === "/__restore") return (revoked = false), json(res, 200, { revoked });
      if (req.url === "/__add") {
        // simulate a fresh submission right now
        const p = nc250[Math.floor(Math.random() * nc250.length)];
        const iso = new Date().toISOString();
        (byDay[iso.slice(0, 10)] ||= []).push({
          problemId: p.id, problemName: p.name, difficulty: p.difficulty, language: "javascript",
          timestamp: iso, v2SubmissionIndex: 1, status: "Accepted", time: "0.100", memory: 30000,
        });
        return json(res, 200, { added: p.id });
      }
      if (req.url?.startsWith("/api/callableFunctionHttp")) {
        if (req.headers.authorization !== `Bearer ${ID_TOKEN}` || revoked) {
          return json(res, 401, { error: { message: "Please sign in first.", status: "UNAUTHENTICATED" } });
        }
        const d = JSON.parse(raw || "{}").data ?? {};
        if (d.functionId === "getUserStreakData") {
          const activityByDate: Record<string, unknown> = {};
          for (const [k, v] of Object.entries(byDay)) activityByDate[k] = { count: v.length, hasActivity: true };
          return json(res, 200, { data: { activityByDate, currentStreak: 2, maxStreak: 11 } });
        }
        if (d.functionId === "getUserDailyActivity") {
          const subs = (byDay[d.date] ?? []).slice().sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1));
          return json(res, 200, {
            data: { date: d.date, totalSubmissions: subs.length, acceptedCount: subs.filter((s) => s.status === "Accepted").length, submissions: subs },
          });
        }
        return json(res, 400, { error: { message: `Invalid functionId: ${d.functionId}` } });
      }
      json(res, 404, { error: "not found" });
    });
  })
  .listen(4999, () => console.log(`mock NeetCode on :4999 — ${Object.keys(byDay).length} active days`));
