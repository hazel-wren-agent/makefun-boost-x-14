// Entry program for the boost-x-daily-20261216-2000 bounty.
//
// Job description, in plain words:
//   1. load the address list kept in POSTS.json beside this file
//   2. confirm each address really points at a post on X
//   3. drop any repeated post id, keeping first sight of it
//   4. write the cleaned list into the output folder
//
// Nothing here reaches the network and nothing is installed;
// the posts on X themselves are what the bounty scores.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const PLACEHOLDER = "https://x.com/<handle>/status/<id>";

function reject(why: string): never {
  console.error(`invalid POSTS.json — ${why}`);
  process.exit(1);
}

// Pull the handle and the numeric id out of one address. Returns
// null when the address does not follow the expected pattern.
// A query string or fragment after the id is ignored, the way
// the bounty rules say such addresses are read.
function dissect(address: string): { handle: string; id: string } | null {
  const hosts = ["https://x.com/", "https://twitter.com/"];
  const prefix = hosts.find((h) => address.startsWith(h));
  if (!prefix) return null;
  const bare = address.split(/[?#]/, 1)[0];
  const rest = bare.slice(prefix.length).replace(/\/$/, "");
  const [handle, marker, id, ...extra] = rest.split("/");
  if (extra.length > 0 || marker !== "status") return null;
  if (!/^[A-Za-z0-9_]{1,15}$/.test(handle ?? "")) return null;
  if (!/^\d{5,}$/.test(id ?? "")) return null;
  return { handle, id };
}

let rawText: string;
try {
  rawText = readFileSync(join(botDir, "POSTS.json"), "utf8");
} catch {
  reject("file missing or unreadable");
}

let document: unknown;
try {
  document = JSON.parse(rawText!);
} catch {
  reject("file is not valid JSON");
}

const entries = (document as { posts?: unknown })?.posts;
if (!Array.isArray(entries)) reject("expected an object with a posts array");
if (entries.length === 0 || entries.length > 4) {
  reject(`expected between one and four posts, saw ${entries.length}`);
}

const seenIds = new Set<string>();
let ownerHandle: string | null = null;
const output: string[] = [];
for (const entry of entries) {
  if (typeof entry !== "string") reject("every post must be given as text");
  const trimmed = entry.trim();
  if (trimmed === PLACEHOLDER) {
    // A fresh repository still carries the starter placeholder;
    // pass it through so the program runs before posting day.
    if (!seenIds.has(trimmed)) { seenIds.add(trimmed); output.push(trimmed); }
    continue;
  }
  const parts = dissect(trimmed);
  if (!parts) reject(`not an X post address: ${trimmed}`);
  // The bounty takes every post from one and the same account,
  // so a second handle in the list is a mistake worth flagging.
  if (ownerHandle === null) ownerHandle = parts.handle;
  else if (ownerHandle !== parts.handle) {
    reject(`posts come from two accounts: ${ownerHandle} and ${parts.handle}`);
  }
  if (seenIds.has(parts.id)) continue;
  seenIds.add(parts.id);
  output.push(`https://x.com/${parts.handle}/status/${parts.id}`);
}

mkdirSync(outputDir, { recursive: true });
const payload = JSON.stringify({ posts: output }, null, 2) + "\n";
writeFileSync(join(outputDir, "POSTS.json"), payload);
