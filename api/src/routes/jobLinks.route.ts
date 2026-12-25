import { Router, type Request } from "express";
import { sessionAdminAuth } from "./admin.route";
import { istClock } from "./dsa.route";
import { isJobCode, jobLinkRepository, type JobLinkInput } from "../repositories/jobLinkRepository";
import { geoService } from "../services/geoService";
import { describeDevice, pushService } from "../services/pushService";
import { getClientIp } from "../utils/ip";
import { isBotUa } from "../utils/bots";
import { createLogger } from "../utils/logger";

const log = createLogger("job-links");
const router = Router();

const str = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");
const uaOf = (req: Request) => String(req.headers["user-agent"] || "").slice(0, 300);

/* Per-IP cap on the two public routes, so nobody can fill the database. */
const seen = new Map<string, { n: number; reset: number }>();
function tooMany(ip: string): boolean {
  const now = Date.now();
  if (seen.size > 5000) for (const [k, v] of seen) if (v.reset <= now) seen.delete(k);
  const cur = seen.get(ip);
  if (!cur || cur.reset <= now) {
    seen.set(ip, { n: 1, reset: now + 3600_000 });
    return false;
  }
  cur.n++;
  return cur.n > 60;
}

/* ───── public: both always answer { ok: true }, so they never tell whether a code exists ───── */

/** The web server saw a request for /<code>. Mail scanners and link previews land here too. */
router.post("/l/hit", (req, res) => {
  res.json({ ok: true });
  const code = str(req.body?.code, 8).toLowerCase();
  const ip = getClientIp(req);
  if (!isJobCode(code) || tooMany(ip) || !jobLinkRepository.find(code)) return;
  const ua = uaOf(req);
  jobLinkRepository.addHit({ code, ip, ua, bot: isBotUa(ua) || req.body?.auto === true });
});

/** The main page has been visible in a browser for a couple of seconds after /<code>. */
router.post("/l/open", async (req, res) => {
  res.json({ ok: true });
  try {
    const code = str(req.body?.code, 8).toLowerCase();
    const ip = getClientIp(req);
    if (!isJobCode(code) || tooMany(ip)) return;
    const link = jobLinkRepository.find(code);
    if (!link) return;

    const ua = uaOf(req);
    const ts = Date.now();
    const geo = await geoService.lookup(ip);
    const { real } = jobLinkRepository.addOpen({
      code,
      ts,
      visitor: str(req.body?.visitor, 40) || null,
      ip,
      city: geo.city || null,
      country: geo.country || null,
      ua,
      bot: isBotUa(ua) || req.body?.auto === true,
      own: req.body?.own === true,
    });
    if (!real || !jobLinkRepository.claimFirstOpen(code)) return;

    const where = [geo.city, geo.country].filter(Boolean).join(", ");
    await pushService.send({
      title: `💼 ${link.company} opened your portfolio`,
      body: [link.role, where, describeDevice(ua), `${istClock(ts)} IST`].filter(Boolean).join(" · "),
      url: "/admin",
      tag: `job-${code}`,
    });
  } catch (e) {
    log.warn(`open not recorded: ${(e as Error).message}`);
  }
});

/* ───── admin ───── */
router.get("/admin/job-links", sessionAdminAuth, (_req, res) => {
  res.json({ links: jobLinkRepository.list() });
});

/** Body: [{ ref, company, role, code? }] or { links: [...] }. Same ref again → same code. */
router.post("/admin/job-links", sessionAdminAuth, (req, res) => {
  const raw: unknown = Array.isArray(req.body) ? req.body : req.body?.links;
  if (!Array.isArray(raw) || !raw.length) return res.status(400).json({ error: "send a list of { ref, company, role }" });
  if (raw.length > 500) return res.status(400).json({ error: "at most 500 links per request" });
  const items: JobLinkInput[] = raw.map((r) => ({
    ref: str(r?.ref, 80) || null,
    company: str(r?.company, 120),
    role: str(r?.role, 160) || null,
    code: str(r?.code, 8).toLowerCase() || null,
  }));
  const bad = items.findIndex((i) => !i.company);
  if (bad >= 0) return res.status(400).json({ error: `row ${bad + 1}: company is required` });
  res.json({ links: jobLinkRepository.createMany(items) });
});

router.get("/admin/job-links/:code/opens", sessionAdminAuth, (req, res) => {
  res.json({ opens: jobLinkRepository.opens(req.params.code) });
});

router.patch("/admin/job-links/:code", sessionAdminAuth, (req, res) => {
  const company = str(req.body?.company, 120);
  if (!company) return res.status(400).json({ error: "company is required" });
  if (!jobLinkRepository.update(req.params.code, company, str(req.body?.role, 160) || null)) return res.status(404).json({ error: "not found" });
  res.json({ ok: true });
});

router.delete("/admin/job-links/:code", sessionAdminAuth, (req, res) => {
  if (!jobLinkRepository.remove(req.params.code)) return res.status(404).json({ error: "not found" });
  res.json({ ok: true });
});

/** "This is me": opens from these browsers are left out, past ones included. */
router.get("/admin/my-devices/:visitor", sessionAdminAuth, (req, res) => {
  res.json({ on: jobLinkRepository.isOwner(req.params.visitor) });
});

router.post("/admin/my-devices", sessionAdminAuth, (req, res) => {
  const visitor = str(req.body?.visitor, 40);
  if (!visitor) return res.status(400).json({ error: "visitor is required" });
  const on = req.body?.on !== false;
  jobLinkRepository.setOwner(visitor, on, on ? describeDevice(str(req.body?.ua, 300) || uaOf(req)) : null);
  res.json({ on });
});

export default router;
