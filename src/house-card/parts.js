// ── The parts of the card loaded on demand ──
// What few pages need is a file of its own next to the card, as the translations are: the visual editor
// (ha-house-card.editor.js) and the Christmas tree (ha-house-card.tree.js), see scripts/build.mjs.
import { HC_VERSION } from "./core.js";

/** What the parts take from the card, by name: filled at the end of the bundle by scripts/build.mjs. */
export const HC_SCOPE = {};
// The address of this very script, at the top of the stack while it is read: Home Assistant imports it as a module, where
// `document.currentScript` is null. None when the card is written in the page.
const HC_FILE = new Error().stack?.match(/https?:\/\/[^\s()@]+?\.js[^\s():]*/)?.[0];
const HC_RETRIES = 5;

const hcParts = new Map();
const hcFails = {};
/** The part `name`, fetched once. A failure is forgotten: the next call asks again. */
export const hcPart = (name) => {
  if (!hcParts.has(name)) {
    const fetched = (async () => {
      if (!HC_FILE) throw new Error("the address of ha-house-card.js is unknown");
      // Another address for another try: a browser may keep a module that failed
      const n = hcFails[name] || 0;
      const part = await import(new URL(`ha-house-card.${name}.js?v=${HC_VERSION}${n ? `&retry=${n}` : ""}`, HC_FILE).href);
      // Updated while the page was open: the file is the one of another card
      if (part.version !== HC_VERSION) throw new Error(`ha-house-card.${name}.js is ${part.version}, the card ${HC_VERSION}: reload the page`);
      return part.default(HC_SCOPE);
    })();
    hcParts.set(name, fetched);
    fetched.catch(() => {
      hcFails[name] = (hcFails[name] || 0) + 1;
      hcParts.delete(name);
    });
  }
  return hcParts.get(name);
};

/** Defines an element of a part, as the card defines its own: drawn again once its language is in. */
export const hcDefine = (tag, Element) => {
  if (!customElements.get(tag)) customElements.define(tag, Element);
};

let hcTree = null;
let hcTreeAsked = false;
const HC_TREE_WAITS = new Set();
/** The tree has come: the cards that show it are drawn again. */
export const hcPlant = (draw) => {
  hcTree = draw;
  for (const tell of HC_TREE_WAITS) tell();
  HC_TREE_WAITS.clear();
};
/** The drawing of the tree, or null until its file is in: asked for the first time it is wanted. */
export const hcTreeDrawing = () => {
  if (hcTree || hcTreeAsked) return hcTree;
  hcTreeAsked = true;
  const ask = (n) =>
    hcPart("tree").then(
      (part) => hcPlant(part.haChristmasTree),
      (err) => {
        if (HC_FILE && n < HC_RETRIES) setTimeout(ask, 1000 * 2 ** n, n + 1);
        else console.warn(`ha-house-card: no Christmas tree (${err?.message ?? err})`);
      },
    );
  ask(0);
  return null;
};
/** Calls `tell` once the tree is there; the function returned gives up. */
export const hcAwaitTree = (tell) => {
  if (!hcTree) HC_TREE_WAITS.add(tell);
  return () => HC_TREE_WAITS.delete(tell);
};
