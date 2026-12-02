// One-time generator: turns cal.com's server-rendered homepage HTML into JSX component files.
// Run: node tools/html2jsx.mjs   (reads ../site/index.orig.html)
// After generation the components are hand-edited; re-running overwrites files in src/components/generated.
import fs from "node:fs";
import path from "node:path";
import { fromHtml } from "hast-util-from-html";
import { toEstree } from "hast-util-to-estree";
import { toJs, jsx as jsxHandler } from "estree-util-to-js";
import { visit, SKIP } from "unist-util-visit";
import prettier from "prettier";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC_HTML = path.resolve(ROOT, "../site/index.orig.html");
const OUT = path.join(ROOT, "../reference-jsx"); // pristine reference; sections live in src/components/sections

const tree = fromHtml(fs.readFileSync(SRC_HTML, "utf8"));

// ---------- clean-up of the HAST tree ----------
function assetUrl(u) {
  if (typeof u !== "string") return u;
  // Next image optimizer -> original file
  const m = u.match(/\/_next\/image\?url=([^&\s]+)/);
  if (m) u = decodeURIComponent(m[1]);
  u = u.replace(/^https:\/\/(app\.)?cal\.com(?=\/api\/avatar\/)/, "");
  u = u.replace(/^\/api\/avatar\//, "/avatars/");
  // drop the Vercel deployment id
  u = u.replace(/[?&]dpl=dpl_[A-Za-z0-9]+/, "").replace(/\?$/, "");
  u = u.replace(/^\/_site\/_next\/static\/media\//, "/fonts/");
  return u;
}

function clean(node) {
  visit(node, (n, i, parent) => {
    if (n.type === "comment" || n.type === "doctype") {
      parent.children.splice(i, 1);
      return [SKIP, i];
    }
    if (n.type !== "element") return;
    if (["script", "template", "link", "meta"].includes(n.tagName)) {
      parent.children.splice(i, 1);
      return [SKIP, i];
    }
    const p = n.properties;
    for (const k of ["src", "href", "poster", "xLinkHref", "data"]) if (p[k]) p[k] = assetUrl(p[k]);
    if (p.srcSet) {
      // keep the first candidate only, as a plain src
      const first = String(Array.isArray(p.srcSet) ? p.srcSet.join(",") : p.srcSet).split(/\s*,\s*(?=\/|https?:)/)[0];
      if (!p.src) p.src = assetUrl(first.split(/\s+/)[0]);
      delete p.srcSet;
      delete p.sizes;
    }
    if (n.tagName === "img" && p.src) p.src = assetUrl(p.src);
    if (typeof p.style === "string") {
      p.style = p.style.replace(/url\(([^)]+)\)/g, (_, u) => `url(${assetUrl(u.replace(/^["']|["']$/g, ""))})`);
    }
  });
  return node;
}

// ---------- locate page parts ----------
const htmlEl = tree.children.find((c) => c.tagName === "html");
const body = htmlEl.children.find((c) => c.tagName === "body");
const els = (n) => (n.children || []).filter((c) => c.type === "element");
const hasClass = (n, c) => (n.properties?.className || []).includes(c);

const contents = els(body).find((c) => hasClass(c, "contents"));
const aside = els(body).find((c) => c.tagName === "aside");
const main = els(body).find((c) => c.tagName === "main");
const footer = els(body).find((c) => c.tagName === "footer");
const hp = els(main)[0];
const sections = els(hp);

const SECTION_NAMES = [
  "Hero", "ProductTour", "OneLink", "CalAi", "Product", "Apps", "Agents",
  "Customers", "Love", "Events", "Discover", "Enterprise", "Faq", "GetStarted",
];

const parts = [
  { name: "AndroidBanner", node: aside },
  { name: "Nav", node: els(contents).find((c) => c.tagName === "nav") },
  { name: "AskCorner", node: els(contents).find((c) => c.tagName === "div") },
  ...sections.map((node, i) => ({ name: SECTION_NAMES[i] ?? `Section${i}`, node })),
  { name: "Footer", node: footer },
];

// ---------- emit ----------
async function emit({ name, node }) {
  const root = { type: "root", children: [clean(structuredClone(node))] };
  const estree = toEstree(root, { elementAttributeNameCase: "react", stylePropertyNameCase: "dom" });
  let code = toJs(estree, { handlers: jsxHandler }).value.trim();
  code = code.replace(/;\s*$/, "");
  // numeric React props
  code = code.replace(/\b(tabIndex|colSpan|rowSpan|maxLength|minLength|cols|rows|size|span|start)="(-?\d+)"/g, "$1={$2}");
  // {"plain text"} -> plain text (only when it has no edge whitespace or JSX-special characters)
  code = code.replace(/(?<![=\w])\{"([^"{}<>\\\s](?:[^"{}<>\\]*[^"{}<>\\\s])?)"\}/g, "$1");
  const src = `// Generated from cal.com's homepage markup by tools/html2jsx.mjs, then edited by hand.\n` +
    `export function ${name}() {\n  return (\n${code}\n  );\n}\n`;
  const pretty = await prettier.format(src, { parser: "babel-ts", printWidth: 110 });
  fs.writeFileSync(path.join(OUT, `${name}.tsx`), pretty);
  return { name, bytes: pretty.length };
}

fs.mkdirSync(OUT, { recursive: true });
for (const p of parts) {
  if (!p.node) { console.log("missing", p.name); continue; }
  const r = await emit(p);
  console.log(r.name.padEnd(14), r.bytes);
}

// html/body attributes for the layout
console.log("html attrs", JSON.stringify(htmlEl.properties));
console.log("body attrs", JSON.stringify(body.properties));
