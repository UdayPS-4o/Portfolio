import fs from "node:fs";
import path from "node:path";
import { config } from "../config";
import { createLogger } from "../utils/logger";
import bakedCatalog from "../data/catalog.json";

const log = createLogger("catalog");

export interface CatalogProblem {
  /** NeetCode slug — what submissions reference as `problemId` */
  id: string;
  name: string;
  pattern: string;
  difficulty: "Easy" | "Medium" | "Hard";
  /** LeetCode problem number (null when the problem isn't on LeetCode) */
  lc: number | null;
  lcSlug: string;
  nc150: boolean;
  nc250: boolean;
  blind75: boolean;
}

export interface Catalog {
  generatedAt: string;
  problems: Record<string, CatalogProblem>;
}

let cache: Catalog | null = null;

export function getCatalog(): Catalog {
  // baked in at build time (tsc bundles the JSON into dist)
  if (!cache) cache = bakedCatalog as unknown as Catalog;
  return cache;
}

export function setCatalog(c: Catalog) {
  cache = c;
}

/* ───────────────────────── scraping the public bundle ───────────────────────── */

const ENTRY_RE = /\{problem:"[^}]*\}/g;
const PAIR_RE = /([A-Za-z0-9_]+):("(?:[^"\\]|\\.)*"|!0|!1|-?\d+)/g;

function parseEntry(src: string): Record<string, string | boolean | number> {
  const out: Record<string, string | boolean | number> = {};
  for (const m of src.matchAll(PAIR_RE)) {
    const [, k, v] = m;
    if (v === "!0") out[k] = true;
    else if (v === "!1") out[k] = false;
    else if (v.startsWith('"')) out[k] = JSON.parse(v);
    else out[k] = Number(v);
  }
  return out;
}

const UA = "Mozilla/5.0 (compatible; portfolio-dsa-sync/1.0)";

export async function fetchCatalog(base = config.neetcode.baseUrl): Promise<Catalog> {
  const html = await (await fetch(base + "/", { headers: { "user-agent": UA } })).text();
  const mainFile = html.match(/src="(main\.[A-Za-z0-9]+\.js)"/)?.[1];
  if (!mainFile) throw new Error("could not locate NeetCode main bundle");
  const js = await (await fetch(`${base}/${mainFile}`, { headers: { "user-agent": UA } })).text();

  const problems: Record<string, CatalogProblem> = {};
  for (const m of js.matchAll(ENTRY_RE)) {
    const e = parseEntry(m[0]);
    const nc = String(e.ncLink ?? "").replace(/\/+$/, "");
    const code = String(e.code ?? "");
    if (!nc || !e.problem) continue;
    const num = code.match(/^(\d+)-/);
    const existing = problems[nc];
    problems[nc] = {
      id: nc,
      name: String(e.problem),
      pattern: String(e.pattern ?? ""),
      difficulty: (e.difficulty as CatalogProblem["difficulty"]) ?? "Medium",
      lc: num ? parseInt(num[1], 10) : null,
      lcSlug: String(e.link ?? "").replace(/\/+$/, ""),
      nc150: !!(e.neetcode150 || existing?.nc150),
      nc250: !!(e.neetcode250 || existing?.nc250),
      blind75: !!(e.blind75 || existing?.blind75),
    };
  }
  if (Object.keys(problems).length < 100) {
    throw new Error(`catalog parse looks wrong (${Object.keys(problems).length} problems)`);
  }
  return { generatedAt: new Date().toISOString(), problems };
}

/** Re-scrape the bundle, persist next to the shipped JSON (best effort) and swap the cache. */
export async function refreshCatalog(): Promise<Catalog> {
  const c = await fetchCatalog();
  setCatalog(c);
  try {
    const runtimeFile = path.resolve(path.dirname(config.dbPath), "catalog.json");
    fs.writeFileSync(runtimeFile, JSON.stringify(c));
  } catch (e) {
    log.warn("could not persist refreshed catalog", (e as Error).message);
  }
  return c;
}

/** Prefer a runtime-refreshed catalog (on the data volume) over the one baked into the image. */
export function loadRuntimeCatalog() {
  try {
    const runtimeFile = path.resolve(path.dirname(config.dbPath), "catalog.json");
    if (fs.existsSync(runtimeFile)) {
      const c = JSON.parse(fs.readFileSync(runtimeFile, "utf8")) as Catalog;
      const baked = getCatalog();
      if (new Date(c.generatedAt) > new Date(baked.generatedAt)) setCatalog(c);
    }
  } catch {
    /* ignore */
  }
}
