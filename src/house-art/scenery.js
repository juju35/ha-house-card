import { haCumulus } from "./seasons-art.js";
// ── A cloud, a tree, and the numbers the drawings share ──
// The landscape of the house.
export const haRng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
export const haR = (n) => +n.toFixed(1);
// The colours of the clouds of a clear sky, by the hour
export const HA_PUFF = { tones: ["#ffffff", "#e2e9f1", "#c4d1e2"] };
export const haPuff = (x, y, s, o = 0.95) => haCumulus(+x, +y + 8 * s, s * 0.74, HA_PUFF.tones, Math.round(+x), Math.round(+y) % 2 ? 1 : -1, o);
