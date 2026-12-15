import { Router } from "express";
import { dsaService } from "../services/dsaService";
import { sessionAdminAuth } from "./admin.route";

const router = Router();

/* ───── public: powers /dsa ───── */
router.get("/dsa/data", (_req, res) => {
  res.set("Cache-Control", "public, max-age=30");
  res.json(dsaService.publicData());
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
