/**
 * Builds src/data/catalog.json from NeetCode's public front-end bundle.
 *
 * The bundle embeds the full problem table:
 *   {problem:"Contains Duplicate",pattern:"Arrays & Hashing",link:"contains-duplicate/",
 *    difficulty:"Easy",code:"0217-contains-duplicate",neetcode150:!0,blind75:!0,neetcode250:!0,
 *    ncLink:"duplicate-integer/"}
 * `code` carries the LeetCode number, `ncLink` is the NeetCode slug that submissions use.
 *
 * Usage:  npm run catalog        (needs network; commit the resulting JSON)
 * The API also calls refreshCatalog() from the admin panel to pick up new problems at runtime.
 */
import fs from "node:fs";
import path from "node:path";
import { fetchCatalog } from "../src/services/catalogService";

async function main() {
  const catalog = await fetchCatalog();
  const out = path.resolve(__dirname, "../src/data/catalog.json");
  fs.writeFileSync(out, JSON.stringify(catalog));
  const n250 = Object.values(catalog.problems).filter((p) => p.nc250).length;
  console.log(`wrote ${out}: ${Object.keys(catalog.problems).length} problems, ${n250} in NeetCode 250`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
