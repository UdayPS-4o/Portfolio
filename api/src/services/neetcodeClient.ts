import { config } from "../config";

/**
 * Thin client for NeetCode's callable-function backend.
 *
 *   POST {base}/api/callableFunctionHttp
 *   Authorization: Bearer <Firebase ID token>
 *   {"data": {"functionId": "...", ...params}}
 *
 * The ID token only lives ~1h, so the admin stores a long-lived Firebase *refresh token*
 * and we exchange it here (securetoken API, public web key). A raw ID token is also
 * accepted for quick tests — it just goes "invalidated" within the hour.
 */

export type ErrorKind = "auth" | "network" | "api";

export class NeetcodeError extends Error {
  constructor(public kind: ErrorKind, message: string, public status?: number) {
    super(message);
  }
}

export interface RemoteSubmission {
  problemId: string;
  problemName?: string;
  difficulty?: string;
  language?: string;
  timestamp: string; // ISO, UTC
  v2SubmissionIndex?: number;
  status: string;
  time?: string | number; // seconds
  memory?: number; // KB
}

export interface DailyActivity {
  date: string;
  totalSubmissions: number;
  acceptedCount: number;
  submissions: RemoteSubmission[];
}

export type CredentialKind = "refresh" | "idtoken";

export function classifyCredential(raw: string): { kind: CredentialKind; value: string } {
  let v = raw.trim().replace(/^authorization:\s*/i, "").replace(/^bearer\s+/i, "").replace(/^["']|["']$/g, "").trim();
  // JWTs are three base64url segments and start with "eyJ"
  const isJwt = /^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(v);
  return { kind: isJwt ? "idtoken" : "refresh", value: v };
}

function jwtExp(jwt: string): number | null {
  try {
    const payload = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8"));
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

async function timedFetch(url: string, init: RequestInit, ms = 20000): Promise<Response> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctl.signal });
  } catch (e) {
    throw new NeetcodeError("network", `network error: ${(e as Error).message}`);
  } finally {
    clearTimeout(t);
  }
}

export class NeetcodeSession {
  private idToken: string | null = null;
  private idTokenExp = 0;
  private lastKey = "";

  constructor(private kind: CredentialKind, private value: string) {
    if (kind === "idtoken") {
      this.idToken = value;
      this.idTokenExp = jwtExp(value) ?? 0;
    }
  }

  /** Fresh Bearer token, exchanging the refresh token when needed. */
  async token(): Promise<string> {
    if (this.idToken && (this.kind === "idtoken" || Date.now() < this.idTokenExp - 60_000)) {
      if (this.kind === "idtoken" && this.idTokenExp && Date.now() >= this.idTokenExp) {
        throw new NeetcodeError("auth", "ID token has expired — paste a refresh token for permanent access");
      }
      return this.idToken;
    }
    const res = await timedFetch(`${config.neetcode.tokenUrl}?key=${encodeURIComponent(config.neetcode.firebaseApiKey)}`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: this.value }).toString(),
    });
    const body: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg: string = body?.error?.message || `HTTP ${res.status}`;
      // TOKEN_EXPIRED / INVALID_REFRESH_TOKEN / USER_DISABLED / USER_NOT_FOUND / MISSING_REFRESH_TOKEN
      const authish = res.status === 400 || res.status === 401 || res.status === 403;
      throw new NeetcodeError(authish ? "auth" : "api", `token exchange failed: ${msg}`, res.status);
    }
    this.idToken = body.id_token as string;
    this.idTokenExp = Date.now() + (parseInt(body.expires_in, 10) || 3600) * 1000;
    // Firebase may rotate refresh tokens; remember it for the caller to persist.
    if (body.refresh_token && body.refresh_token !== this.value) {
      this.value = body.refresh_token;
      this.lastKey = body.refresh_token;
    }
    return this.idToken!;
  }

  /** Non-empty only if Firebase rotated the refresh token during this session. */
  rotatedRefreshToken(): string | null {
    const k = this.lastKey;
    this.lastKey = "";
    return k || null;
  }

  async call<T = any>(functionId: string, params: Record<string, unknown> = {}): Promise<T> {
    const token = await this.token();
    const res = await timedFetch(`${config.neetcode.baseUrl}/api/callableFunctionHttp`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ data: { functionId, ...params } }),
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* non-JSON */
    }
    if (res.status === 401 || res.status === 403) {
      throw new NeetcodeError("auth", json?.error?.message || `HTTP ${res.status}`, res.status);
    }
    if (!res.ok) {
      throw new NeetcodeError("api", json?.error?.message || `HTTP ${res.status}: ${text.slice(0, 120)}`, res.status);
    }
    return (json?.data ?? json) as T;
  }

  /** day (UTC "YYYY-MM-DD") → activity count, for the whole heat-map. */
  async activityByDate(): Promise<Record<string, number>> {
    const d: any = await this.call("getUserStreakData");
    const src = d?.activityByDate ?? {};
    const out: Record<string, number> = {};
    for (const [day, v] of Object.entries<any>(src)) {
      const c = typeof v === "number" ? v : v?.count ?? 0;
      if (c > 0) out[day] = c;
    }
    return out;
  }

  async dailyActivity(date: string): Promise<DailyActivity> {
    const d: any = await this.call("getUserDailyActivity", { date });
    return {
      date: d?.date ?? date,
      totalSubmissions: d?.totalSubmissions ?? 0,
      acceptedCount: d?.acceptedCount ?? 0,
      submissions: Array.isArray(d?.submissions) ? d.submissions : [],
    };
  }
}
