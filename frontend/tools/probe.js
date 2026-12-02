// Paste into a page (or run via the browser tool) to POST a layout snapshot to the mirror server.
// Usage: await probe("name")
window.probe = async function (name) {
  await document.fonts.ready;
  const body = document.body;
  const roots = [
    body.querySelector(":scope > aside"),
    body.querySelector(":scope > .contents"),
    body.querySelector(":scope > main"),
    body.querySelector(":scope > footer"),
  ].filter(Boolean);
  const keys = ["color", "backgroundColor", "fontSize", "fontFamily", "fontWeight", "lineHeight", "opacity", "display", "borderRadius", "boxShadow", "transform", "letterSpacing"];
  const out = [];
  const sy = window.scrollY;
  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    for (let el = walker.currentNode; el; el = walker.nextNode()) {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").slice(0, 60);
      out.push({
        tag: el.tagName.toLowerCase(),
        cls: (el.getAttribute("class") || "").slice(0, 120),
        box: [r.x, r.y + sy, r.width, r.height].map((v) => Math.round(v)),
        css: keys.map((k) => cs[k]).join("|"),
        text: own,
      });
    }
  }
  await fetch("http://localhost:4321/__probe?name=" + name, { method: "POST", mode: "no-cors", body: JSON.stringify(out) });
  return out.length;
};
