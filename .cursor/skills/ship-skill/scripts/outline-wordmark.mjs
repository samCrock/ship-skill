#!/usr/bin/env node
// Optional: turn a text wordmark into outlined SVG paths so it renders identically everywhere
// (GitHub does not load web fonts inside SVG). The one script here that needs a dependency:
//   npm install opentype.js     (run next to this script or in your repo)
// usage: node outline-wordmark.mjs <font.ttf> <out.svg> <name> [size=96]
// Colors the part before the first hyphen #2563EB and the rest #60A5FA. Check your font's license
// allows outlining (SIL OFL fonts such as Google Fonts do).
import fs from "node:fs";
import opentype from "opentype.js";

const [fontPath, outPath, name, size = "96"] = process.argv.slice(2);
if (!fontPath || !outPath || !name) {
  console.error("usage: node outline-wordmark.mjs <font.ttf> <out.svg> <name> [size]");
  process.exit(1);
}
const buf = fs.readFileSync(fontPath);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const S = Number(size), PAD = 14, k = { kerning: true };
const [A, B = ""] = name.split(/(?=-)/, 2);

const wA = font.getAdvanceWidth(A, S, k);
const pa = font.getPath(A, 0, 0, S, k), pb = font.getPath(B, wA, 0, S, k);
const [ba, bb] = [pa.getBoundingBox(), pb.getBoundingBox()];
const x1 = Math.min(ba.x1, bb.x1), x2 = Math.max(ba.x2, bb.x2);
const y1 = Math.min(ba.y1, bb.y1), y2 = Math.max(ba.y2, bb.y2);
const dx = PAD - x1, dy = PAD - y1;
const W = Math.ceil(x2 - x1 + 2 * PAD), H = Math.ceil(y2 - y1 + 2 * PAD);
const d = (t, x) => font.getPath(t, x + dx, dy, S, k).toPathData(2);

fs.writeFileSync(
  outPath,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${name}">
  <title>${name}</title>
  <path d="${d(A, 0)}" fill="#2563EB"/>${B ? `\n  <path d="${d(B, wA)}" fill="#60A5FA"/>` : ""}
</svg>
`,
);
console.log(`wrote ${outPath} (${W}x${H})`);
