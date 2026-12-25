import { Router } from "express";
import { dsaService } from "../services/dsaService";
import { sessionAdminAuth } from "./admin.route";
import { dsaLinkRepository } from "../repositories/dsaLinkRepository";
import { geoService } from "../services/geoService";
import { getClientIp } from "../utils/ip";
import { describeDevice, pushService } from "../services/pushService";
import { createLogger } from "../utils/logger";

const log = createLogger("dsa-route");

export function istClock(ts: number): string {
  const d = new Date(ts + 5.5 * 3600_000);
  const h = d.getUTCHours();
  return `${((h + 11) % 12) + 1}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

const router = Router();

/* ───── public: powers /dsa ───── */
router.get("/dsa/data", (_req, res) => {
  res.set("Cache-Control", "public, max-age=30");
  res.json(dsaService.publicData());
});

/* ───── public: record a page view (optionally via a per-person share link) ───── */
const viewHits = new Map<string, { n: number; reset: number }>();
router.post("/dsa/view", async (req, res) => {
  const ip = getClientIp(req);
  const now = Date.now();
  const hit = viewHits.get(ip);
  if (hit && hit.reset > now && hit.n >= 30) return res.status(429).json({ ok: false });
  viewHits.set(ip, hit && hit.reset > now ? { n: hit.n + 1, reset: hit.reset } : { n: 1, reset: now + 3600_000 });

  const rawCode = typeof req.body?.code === "string" ? req.body.code.trim().toLowerCase().slice(0, 16) : "";
  const code = rawCode && dsaLinkRepository.exists(rawCode) ? rawCode : null;
  const visitor = typeof req.body?.visitor === "string" ? req.body.visitor.slice(0, 40) : null;
  const ua = String(req.headers["user-agent"] || "").slice(0, 300);
  const geo = await geoService.lookup(ip);
  dsaLinkRepository.addView({ code, ts: now, visitor, ip, city: geo.city || null, country: geo.country || null, ua });
  res.json({ ok: true, tracked: !!code });

  // notify the admin's registered devices
  if (code || pushService.settings().untracked) {
    const link = code ? dsaLinkRepository.list().find((l) => l.code === code) : null;
    const where = [geo.city, geo.country].filter(Boolean).join(", ");
    const nth = link ? `view #${link.views}` : "";
    pushService
      .send({
        title: link ? `👀 ${link.name} opened your DSA log` : "👀 Someone opened your DSA log",
        body: [where, describeDevice(ua), `${istClock(now)} IST`, nth].filter(Boolean).join(" · "),
        url: "/admin",
        tag: code ? `dsa-${code}` : "dsa-untracked",
      })
      .catch((e) => log.warn(`push send failed: ${(e as Error).message}`));
  }
});

/* ───── public: does a share link exist? (powers the /<code> route) ───── */
router.get("/dsa/link/:code", (req, res) => {
  res.json({ ok: dsaLinkRepository.exists(String(req.params.code).toLowerCase()) });
});

/* ───── admin: push notifications ───── */
router.get("/admin/push", sessionAdminAuth, (_req, res) => {
  res.json({ publicKey: pushService.publicKey(), settings: pushService.settings(), devices: pushService.devices() });
});

router.post("/admin/push/subscribe", sessionAdminAuth, (req, res) => {
  const sub = req.body?.subscription;
  if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) return res.status(400).json({ error: "invalid subscription" });
  const label = typeof req.body?.label === "string" ? req.body.label.slice(0, 80) : null;
  pushService.subscribe(sub, label);
  res.json({ ok: true, devices: pushService.devices() });
});

router.post("/admin/push/unsubscribe", sessionAdminAuth, (req, res) => {
  const endpoint = typeof req.body?.endpoint === "string" ? req.body.endpoint : "";
  pushService.unsubscribe(endpoint);
  res.json({ ok: true, devices: pushService.devices() });
});

router.post("/admin/push/settings", sessionAdminAuth, (req, res) => {
  res.json({ settings: pushService.setSettings({ untracked: !!req.body?.untracked }) });
});

router.post("/admin/push/test", sessionAdminAuth, async (_req, res) => {
  const r = await pushService.send({ title: "🔔 Test notification", body: "Push notifications are working on this device.", url: "/admin", tag: "test" });
  res.json({ ...r, devices: pushService.devices() });
});

/* ───── admin: share links ───── */
router.get("/admin/dsa/links", sessionAdminAuth, (_req, res) => {
  res.json({ links: dsaLinkRepository.list(), views: dsaLinkRepository.recentViews(300), untracked: dsaLinkRepository.untrackedCount() });
});

router.post("/admin/dsa/links", sessionAdminAuth, (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 80) : "";
  const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 500) || null : null;
  if (!name) return res.status(400).json({ error: "name is required" });
  const code = dsaLinkRepository.create(name, note);
  res.json({ code });
});

router.patch("/admin/dsa/links/:code", sessionAdminAuth, (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 80) : "";
  const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 500) || null : null;
  if (!name) return res.status(400).json({ error: "name is required" });
  if (!dsaLinkRepository.update(req.params.code, name, note)) return res.status(404).json({ error: "not found" });
  res.json({ ok: true });
});

router.delete("/admin/dsa/links/:code", sessionAdminAuth, (req, res) => {
  if (!dsaLinkRepository.remove(req.params.code)) return res.status(404).json({ error: "not found" });
  res.json({ ok: true });
});

/* ───── admin ───── */
router.get("/admin/dsa/status", sessionAdminAuth, (_req, res) => {
  res.json(dsaService.adminStatus());
});

router.post("/admin/dsa/credential", sessionAdminAuth, async (req, res) => {
  const raw = typeof req.body?.credential === "string" ? req.body.credential : "";
  if (!raw.trim()) return res.status(400).json({ error: "credential is required" });
  try {
    dsaService.saveCredential(raw);
  } catch (e) {
    return res.status(400).json({ error: (e as Error).message });
  }
  // validate straight away so the admin sees healthy / invalidated immediately
  const health = await dsaService.checkHealth();
  if (health.status === "healthy") void dsaService.sync("save");
  res.json({ ...dsaService.adminStatus(), health });
});

router.delete("/admin/dsa/credential", sessionAdminAuth, (_req, res) => {
  dsaService.clearCredential();
  res.json(dsaService.adminStatus());
});

router.post("/admin/dsa/check", sessionAdminAuth, async (_req, res) => {
  await dsaService.checkHealth();
  res.json(dsaService.adminStatus());
});

router.post("/admin/dsa/sync", sessionAdminAuth, async (req, res) => {
  const result = await dsaService.sync("manual", { full: !!req.body?.full });
  res.json({ result, status: dsaService.adminStatus() });
});

router.post("/admin/dsa/refresh-catalog", sessionAdminAuth, async (_req, res) => {
  try {
    res.json({ ok: true, ...(await dsaService.refreshCatalog()) });
  } catch (e) {
    res.status(502).json({ ok: false, error: (e as Error).message });
  }
});

export default router;
