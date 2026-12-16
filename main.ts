// Boost entry for boost-x-daily-20261216-2000 (second version).
//
// Reads POSTS.json, checks every address by hand (splitting the
// URL into its pieces instead of trusting it blindly), and writes
// a normalised copy to the output directory. The X posts are the
// real entry; this program only carries their addresses across.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function die(reason: string): never {
  console.error("POSTS.json rejected: " + reason);
  process.exit(1);
}

function checkAddress(value: unknown): string {
  if (typeof value !== "string") die("an address was not text");
  const text = (value as string).trim();
  if (text === "https://x.com/<handle>/status/<id>") return text;
  const parts = text.split("/");
  // Expect: https: / (empty) / host / handle / status / digits
  if (parts.length !== 6 || parts[0] !== "https:") die("bad shape: " + text);
  if (parts[2] !== "x.com" && parts[2] !== "twitter.com") die("bad host: " + text);
  if (!/^[A-Za-z0-9_]{1,15}$/.test(parts[3])) die("bad handle: " + text);
  if (parts[4] !== "status") die("missing /status/: " + text);
  if (!/^[0-9]{5,}$/.test(parts[5])) die("bad post id: " + text);
  return "https://x.com/" + parts[3] + "/status/" + parts[5];
}

let parsed: { posts?: unknown };
try {
  parsed = JSON.parse(readFileSync(join(root, "POSTS.json"), "utf8"));
} catch {
  die("POSTS.json could not be read as JSON");
}
if (!parsed || !Array.isArray(parsed.posts)) die("no posts array found");
if (parsed.posts.length < 1 || parsed.posts.length > 4) die("need 1 to 4 posts");

const cleaned = parsed.posts.map(checkAddress);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "POSTS.json"), JSON.stringify({ posts: cleaned }, null, 2) + "\n");
