// ── Drawing in place ──
// Home Assistant sets `hass` several times a second. The nodes stay from one update to the next: only the texts and the
// attributes that changed are written, so nothing flickers, the page keeps its scroll position and a press its target. A
// node is matched by its key (data-id), the others by their position.
const hcKeyOf = (n) => (n.nodeType === 1 ? n.getAttribute("data-id") : null);

const hcPatch = (a, b) => {
  if (a.nodeType !== 1) {
    if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue;
    return;
  }
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  // What is in there was put by the card, not written: another card, for one
  if (!a.hasAttribute("data-keep")) hcPatchChildren(a, b);
};

const hcPatchChildren = (from, to) => {
  const old = [...from.childNodes];
  const keyed = new Map();
  for (const n of old) if (hcKeyOf(n) != null) keyed.set(hcKeyOf(n), n);
  const free = old.filter((n) => hcKeyOf(n) == null);
  const used = new Set();
  let cursor = 0;
  let next = from.firstChild;
  for (const n of [...to.childNodes]) {
    const key = hcKeyOf(n);
    const match = key != null ? keyed.get(key) : free[cursor++];
    let node = n;
    if (match && match.nodeName === n.nodeName && !used.has(match)) {
      used.add(match);
      hcPatch(match, n);
      node = match;
    }
    if (node === next) next = next.nextSibling;
    else from.insertBefore(node, next);
  }
  for (const n of old) if (!used.has(n)) n.remove();
};

/** The content of `el` brought in line with `html`; false when it already was. */
export const hcFill = (el, html) => {
  if (el.hcHtml === html) return false;
  el.hcHtml = html;
  const t = document.createElement("template");
  t.innerHTML = html;
  hcPatchChildren(el, t.content);
  return true;
};

/**
 * The same for a long row of elements, one html each (`parts`): only those that changed are read again. The house has some
 * twenty rooms, and a light changes one.
 */
export const hcFillParts = (el, parts) => {
  const last = el.hcParts;
  el.hcParts = parts;
  if (last?.length !== parts.length) {
    hcFill(el, parts.join(""));
    return;
  }
  parts.forEach((html, i) => {
    if (html === last[i]) return;
    const t = document.createElement("template");
    t.innerHTML = html;
    hcPatch(el.children[i], t.content.firstChild);
  });
};
