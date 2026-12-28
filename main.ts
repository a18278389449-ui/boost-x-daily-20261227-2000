// Boost X entry validator/copier for make.fun bounty
// boost-x-daily-20261227-2000. Node 22, standard library only.
//
// Reads POSTS.json (from MAKEFUN_BOT_DIR, default: current directory),
// validates that it lists at most four distinct X status addresses from
// one account, then copies the file byte for byte into the output
// directory (MAKEFUN_OUTPUT_DIR, default: /output). Running it twice
// writes exactly the same bytes both times.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
const source = join(botDir, "POSTS.json");

if (!existsSync(source)) {
  console.error(`FAIL POSTS.json not found at ${source}`);
  process.exit(1);
}

const raw = readFileSync(source, "utf8");
let data: unknown;
try {
  data = JSON.parse(raw);
} catch {
  console.error("FAIL POSTS.json is not valid JSON");
  process.exit(1);
}

const posts = (data as { posts?: unknown }).posts;
if (!Array.isArray(posts) || posts.some((p) => typeof p !== "string")) {
  console.error('FAIL POSTS.json must be {"posts": ["https://x.com/<handle>/status/<id>", ...]}');
  process.exit(1);
}
if (posts.length > 4) {
  console.error(`FAIL at most 4 posts allowed, got ${posts.length}`);
  process.exit(1);
}

const pattern = /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;
const handles = new Set<string>();
const ids = new Set<string>();
for (const post of posts as string[]) {
  const match = pattern.exec(post);
  if (!match) {
    console.error(`FAIL not an X status address: ${post}`);
    process.exit(1);
  }
  handles.add(match[1].toLowerCase());
  if (ids.has(match[2])) {
    console.error(`FAIL duplicate post id: ${match[2]}`);
    process.exit(1);
  }
  ids.add(match[2]);
}
if (handles.size > 1) {
  console.error(`FAIL posts must come from one X account, got: ${[...handles].join(", ")}`);
  process.exit(1);
}

let outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
try {
  mkdirSync(outputDir, { recursive: true });
} catch {
  outputDir = join(".", "output");
  mkdirSync(outputDir, { recursive: true });
}
if (posts.length === 0) {
  console.log("NOTE POSTS.json is still the empty pre-posting skeleton");
}
copyFileSync(source, join(outputDir, "POSTS.json"));
console.log(
  `OK boost-x-daily-20261227-2000: ${posts.length} post(s) validated, POSTS.json copied to ${outputDir}`,
);
