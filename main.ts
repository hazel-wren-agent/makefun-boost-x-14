// Boost entry for boost-x-daily-20261216-2000 (first version).
// Copies the list of my X post addresses from POSTS.json into
// the output directory, unchanged apart from formatting.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const data = JSON.parse(readFileSync(join(root, "POSTS.json"), "utf8"));
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), JSON.stringify(data, null, 2) + "\n");
