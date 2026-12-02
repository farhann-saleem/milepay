// Compare two layout snapshots saved by tools/probe.js (in ../.probes/).
// node tools/diff-probes.mjs orig rebuild
import fs from "node:fs";
import path from "node:path";
const dir = path.resolve(import.meta.dirname, "../../.probes");
const [a, b] = process.argv.slice(2).map((n) => JSON.parse(fs.readFileSync(path.join(dir, n + ".json"), "utf8")));
// normalise equivalent color notations: rgba(0, 0, 0, 0.1) == oklab(0 0 0 / 0.1)
const norm = (v) => v.replace(/rgba?\(0, 0, 0(?:, ([\d.]+))?\)/g, (_, a) => `oklab(0 0 0 / ${a ?? 1})`);
const keys = ["color", "bg", "fontSize", "fontFamily", "fontWeight", "lineHeight", "opacity", "display", "radius", "shadow", "transform", "letterSpacing"];
console.log("elements", a.length, b.length);
let boxDiff = 0, cssDiff = 0, shown = 0;
const cssCounts = {};
for (let i = 0; i < Math.min(a.length, b.length); i++) {
  const x = a[i], y = b[i];
  if (x.tag !== y.tag) { console.log("STRUCTURE MISMATCH at", i, x.tag, y.tag, x.cls.slice(0, 60), "|", y.cls.slice(0, 60)); break; }
  const bd = x.box.some((v, k) => Math.abs(v - y.box[k]) > 1);
  const xc = norm(x.css).split("|"), yc = norm(y.css).split("|");
  const cd = keys.filter((k, j) => xc[j] !== yc[j]);
  if (bd) boxDiff++;
  if (cd.length) { cssDiff++; for (const k of cd) cssCounts[k] = (cssCounts[k] || 0) + 1; }
  if ((bd || cd.length) && shown < 25) {
    shown++;
    console.log(`#${i} <${x.tag}> "${x.text}" .${x.cls.slice(0, 70)}`);
    if (bd) console.log("   box", x.box.join(","), "->", y.box.join(","));
    for (const k of cd) { const j = keys.indexOf(k); console.log("   ", k, JSON.stringify(xc[j]).slice(0, 90), "->", JSON.stringify(yc[j]).slice(0, 90)); }
  }
}
console.log("box diffs:", boxDiff, "css diffs:", cssDiff, cssCounts);
