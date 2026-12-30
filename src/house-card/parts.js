// ── The parts of the card loaded on demand ──
// What few pages need is a file of its own next to the card, as the translations are: the visual editor
// (ha-house-card.editor.js), the kinds of houses but the first (ha-house-card.houses.js) and the Christmas tree
// (ha-house-card.tree.js), see scripts/build.mjs.
import { HA_OTHERS } from "../house-art/kinds.js";
import { HC_VERSION } from "./core.js";

/** What the parts take from the card, by name: filled at the end of the bundle by scripts/build.mjs. */
export const HC_SCOPE = {};
// The address of this very script, at the top of the stack while it is read: Home Assistant imports it as a module, where
// `document.currentScript` is null. None when the card is written in the page.
const HC_FILE = new Error().stack?.match(/https?:\/\/[^\s()@]+?\.js[^\s():]*/)?.[0];
const HC_RETRIES = 5;
// How long a card may stay empty for its drawings, and the longest pause between two tries
const HC_PATIENCE = 1000;
const HC_LONGEST = 256000;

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
      if (part.version !== HC_VERSION) throw Object.assign(new Error(`ha-house-card.${name}.js is ${part.version}, the card ${HC_VERSION}: reload the page`), { stale: true });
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

// The drawings loaded as parts: null until they are in
const HC_ART = { tree: null, houses: null };
const HC_LATE_ART = new Set();
const HC_ART_WAITS = new Set();
const hcTell = (name) => {
  for (const tell of [...HC_ART_WAITS]) tell(name);
};
/** A part of the drawings is in: the cards are drawn again. */
export const hcArtIn = (name, part) => {
  HC_ART[name] = part;
  if (name === "houses") Object.assign(HA_OTHERS, part);
  hcTell(name);
};
// Not in, and no longer waited for: the cards are drawn without
const hcLate = (name) => {
  if (HC_ART[name] || HC_LATE_ART.has(name)) return;
  HC_LATE_ART.add(name);
  hcTell(name);
};
const hcAsked = new Set();
/** The drawings `name`, or null until they are in: asked for the first time they are wanted. */
export const hcArt = (name) => {
  if (HC_ART[name] || hcAsked.has(name)) return HC_ART[name];
  hcAsked.add(name);
  const ask = (n) =>
    hcPart(name).then(
      (part) => hcArtIn(name, part),
      (err) => {
        hcLate(name);
        // A screen on a wall is never reloaded: it goes on asking, less and less. Of another version, it will not get better
        const again = HC_FILE && !(err?.stale && n >= HC_RETRIES);
        if (again) setTimeout(ask, Math.min(1000 * 2 ** n, HC_LONGEST), n + 1);
        if (!again || n === HC_RETRIES) console.warn(`ha-house-card: ha-house-card.${name}.js not loaded (${err?.message ?? err})`);
      },
    );
  setTimeout(hcLate, HC_PATIENCE, name);
  ask(0);
  return null;
};
/** Is it worth waiting for them? Not after a second or a failure: the card is drawn without them, then again when they come. */
export const hcArtComing = (name) => !hcArt(name) && !HC_LATE_ART.has(name);
/** Calls `tell` with the name of the drawings that come in, or are no longer waited for; the function returned gives up. */
export const hcAwaitArt = (tell) => {
  HC_ART_WAITS.add(tell);
  return () => HC_ART_WAITS.delete(tell);
};
