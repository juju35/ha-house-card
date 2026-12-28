// ── Catalogue: the drawings of juju35/vehicle-images, served by jsDelivr ─────
// Nothing is asked to jsDelivr before a car is chosen, or the catalogue opened in the settings. The one drawing shown is loaded; the browser keeps it.
export const CC_CATALOGUE = "https://cdn.jsdelivr.net/gh/juju35/vehicle-images@1/";
// The lights and shades of a drawing, as tones of its paint: a * channel + b (README of vehicle-images).
const CC_TONES = [[1, 0], [0.98, 5.1], [0.93, 17.85], [0.89, 0], [0.75, 63.75], [0.7, 76.5], [0.64, 0], [0.53, 119.85], [0.51, 0]];
const ccTone = (paint, [a, b]) =>
  `#${[0, 2, 4].map((i) => Math.max(0, Math.min(255, Math.round(a * Number.parseInt(paint.slice(i, i + 2), 16) + b))).toString(16).padStart(2, "0")).join("")}`;

// The drawing in another paint (6 hex digits): each tone of its own paint becomes the same tone of the new one.
export const ccInPaint = (svg, paint) => {
  const from = /data-paint="([0-9a-f]{6})"/.exec(svg)?.[1];
  if (!from || from === paint) return svg;
  const own = /data-tones="([\d., ]+)"/.exec(svg)?.[1];
  const tones = own ? own.trim().split(/ +/).map((pair) => pair.split(",").map(Number)) : CC_TONES;
  const map = new Map(tones.map((tone) => [ccTone(from, tone), ccTone(paint, tone)]));
  return svg.replace(/#[0-9a-f]{6}\b/g, (c) => map.get(c) || c);
};

// `paint` as written in the YAML: "#1e3f6d", 1e3f6d, or a number when it only has digits (003000 loses its zeros).
export const ccPaint = (paint) => {
  const text = String(paint ?? "").trim().replace(/^#/, "").toLowerCase();
  const hex = typeof paint === "number" ? text.padStart(6, "0") : text;
  return /^[0-9a-f]{6}$/.test(hex) ? hex : null;
};

// The file of a car, null for anything but a plain id.
export const ccCarFile = (car) => (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(car ?? "")) ? `${CC_CATALOGUE}cars/${car}.svg` : null);

// By car and paint: { url } once the drawing is there, else { fails, waiters }.
export const ccDrawings = new Map();
const CC_RETRY = [2, 5, 15, 30, 60, 300];
// Asked again after 2 s, then less and less often.
const ccRetry = (key, file, hex, text) => {
  const hit = ccDrawings.get(key);
  setTimeout(() => ccDrawings.has(key) && ccAsk(key, file, hex, text), CC_RETRY[Math.min(hit.fails, CC_RETRY.length - 1)] * 1000);
  hit.fails += 1;
};
const ccAsk = (key, file, hex, text) => {
  const { waiters } = ccDrawings.get(key);
  const load = hex || text
    ? fetch(file)
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then((svg) => (hex ? ccInPaint(svg, hex) : svg))
        .then((svg) => (text ? svg : URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }))))
    : new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(file);
        img.onerror = reject;
        img.src = file;
      });
  load.then(
    (url) => {
      ccDrawings.set(key, { url });
      for (const redraw of waiters) redraw();
    },
    () => {
      if (!ccDrawings.has(key)) return;
      ccRetry(key, file, hex, text);
      if (ccDrawings.get(key).fails === 1) for (const redraw of waiters) redraw();
    },
  );
};

// The address of a car's drawing: null while it loads for the first time, undefined when there is none (no car chosen,
// unknown, no internet access), so that the car drawn here is shown, and stays until the drawing is really there.
// `redraw` is called once it is there: the same function at every call, kept once.
export const ccDrawing = (car, paint, redraw) => {
  const file = car ? ccCarFile(car) : null;
  const hex = ccPaint(paint);
  if (!file) return undefined;
  const key = `${car}/${hex || ""}`;
  let hit = ccDrawings.get(key);
  if (hit?.url) return hit.url;
  if (!hit) {
    // In its own paint, the browser loads the file itself (ccCarFailed is told when it cannot).
    if (!hex) return file;
    hit = { fails: 0, waiters: new Set() };
    ccDrawings.set(key, hit);
    ccAsk(key, file, hex);
  }
  if (redraw) hit.waiters.add(redraw);
  return hit.fails ? undefined : null;
};

// A picture that did not load: true for a drawing in its own paint, asked again here while the car drawn here is shown.
export const ccCarFailed = (url, redraw) => {
  if (!url?.startsWith(`${CC_CATALOGUE}cars/`)) return false;
  const key = `${url.slice(CC_CATALOGUE.length + 5, -4)}/`;
  if (!ccDrawings.get(key)?.waiters) {
    ccDrawings.set(key, { fails: 0, waiters: new Set() });
    ccRetry(key, url, null);
  }
  const { waiters } = ccDrawings.get(key);
  if (!waiters.has(redraw)) {
    waiters.add(redraw);
    redraw();
  }
  return true;
};
// A room is a picture of its own, where a browser loads no other file: the drawing of its car goes in it, as text.
// The answer goes in the measures of the room: undefined, the car drawn here; "" while the drawing loads; else its key.
export const ccCarKey = (o, redraw) => {
  const file = o?.car ? ccCarFile(o.car) : null;
  if (!file) return undefined;
  const hex = ccPaint(o.paint);
  const key = `${o.car}/${hex || ""}/text`;
  let hit = ccDrawings.get(key);
  if (hit?.url) return key;
  if (!hit) {
    hit = { fails: 0, waiters: new Set() };
    ccDrawings.set(key, hit);
    ccAsk(key, file, hex, true);
  }
  hit.waiters.add(redraw);
  return hit.fails ? undefined : "";
};
/** The drawing of a key in a box, its wheels at the bottom; its ids are its own in the picture of the room. */
export const ccCarIn = (key, x, y, w, h) =>
  (ccDrawings.get(key)?.url || "")
    .replace(/^[\s\S]*?<svg\b/, "<svg")
    .replace(/\b(id="|href="#|url\(#)/g, "$1car-")
    .replace(/^<svg\b[^>]*>/, (tag) => `<svg xmlns:xlink="http://www.w3.org/1999/xlink" x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${/viewBox="([^"]+)"/.exec(tag)?.[1]}" preserveAspectRatio="xMidYMax meet">`);

// What is written of a car, `model` and `paint`, as the value of the picker, and back.
export const ccCarOf = (o) => (o?.model ? { car: o.model, ...(o.paint != null && { paint: o.paint }) } : {});
export const ccWritten = ({ car, ...paint }) => (car ? { model: car, ...paint } : {});
