import { JOB_CODE_RE, JOB_COOKIE } from "@/lib/jobLink";

export const dynamic = "force-dynamic";

/** The API as seen from this server (container name in docker-compose.yml). */
const API = process.env.API_INTERNAL_URL || (process.env.NODE_ENV === "production" ? "http://uday-api:4000" : "http://localhost:4000");

/**
 * Job links: /k7m4 is rewritten here (see next.config.mjs) and always redirects to the main page.
 * The answer never waits for the API and is the same for unknown codes, so nobody meets an error
 * or learns which codes exist. The code travels in a short-lived cookie the main page clears.
 */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toLowerCase();
  const headers = new Headers({ Location: "/", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" });

  if (JOB_CODE_RE.test(code)) {
    const secure = req.headers.get("x-forwarded-proto")?.startsWith("https") ? "; Secure" : "";
    headers.append("Set-Cookie", `${JOB_COOKIE}=${code}; Path=/; Max-Age=120; SameSite=Lax${secure}`);

    const h = req.headers;
    const auto = req.method === "HEAD" || /prefetch|prerender|preview/i.test(`${h.get("sec-purpose")} ${h.get("purpose")} ${h.get("x-purpose")}`);
    // Not awaited, and not next/server's after(): that keeps the response open until the call ends.
    // A lost hit is fine; the visitor is already on the main page.
    void fetch(`${API}/api/l/hit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": h.get("user-agent") || "",
        "X-Forwarded-For": h.get("x-forwarded-for") || "",
      },
      body: JSON.stringify({ code, auto }),
      signal: AbortSignal.timeout(5000),
    }).catch(() => {});
  }

  return new Response(null, { status: 302, headers });
}
