#!/usr/bin/env node
// Mirror skills/ship-skill/ -> .cursor/skills/ship-skill/ as REAL files (no symlinks: Windows + ZIP downloads break them).
// --check: exit 1 on drift instead of writing.
import fs from "node:fs";
import path from "node:path";
const src = "skills/ship-skill", dst = ".cursor/skills/ship-skill";
const walk = (d, b = d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(path.join(d, e.name), b) : [path.relative(b, path.join(d, e.name))]);
const rel = fs.existsSync(dst) ? new Set([...walk(src), ...walk(dst)]) : new Set(walk(src));
const norm = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n") : null);
const drift = [...rel].filter((f) => norm(path.join(src, f)) !== norm(path.join(dst, f)));
if (process.argv.includes("--check")) {
  if (drift.length) { console.error("out of sync:\n " + drift.join("\n ") + "\nrun: node scripts/sync.mjs"); process.exit(1); }
  console.log("in sync"); process.exit(0);
}
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });
console.log("synced " + walk(src).length + " files");
