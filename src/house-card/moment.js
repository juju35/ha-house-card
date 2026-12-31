// ── The moment: the sun, the moon, the season of the trees ──
// Dawn and dusk from the height of the sun, the moon from the date. Whether it is day or night is said by the theme, not here.
const HC_HIGH = 5;
const HC_LOW = -7;
/** "dawn", "dusk" or null, by the sun of Home Assistant. */
export const hcHour = (hass) => {
  const { elevation, rising } = hass.states["sun.sun"]?.attributes || {};
  return Number.isFinite(elevation) && elevation < HC_HIGH && elevation > HC_LOW ? (rising ? "dawn" : "dusk") : null;
};
// The new moon of 6 January 2000 at 18:14, and the days from one to the next
const HC_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const HC_LUNATION = 29.530588853 * 86400000;
/** The age of the moon, from 0 (new) to 1, by thirtieths: a picture a day. */
export const hcMoon = (now) => Math.round(((((now - HC_NEW_MOON) / HC_LUNATION) % 1) + 1) * 30 % 30) / 30 % 1;
const HC_TREES = { christmas: "winter", halloween: "autumn", spring: "spring" };
const HC_TROPIC = 23.4;
/** The season of the trees: the one of the decorations when they are chosen, else that of the date. Always green in the tropics. */
export const hcTrees = (wanted, now, latitude) => {
  if (HC_TREES[wanted]) return HC_TREES[wanted];
  if (Math.abs(latitude) < HC_TROPIC && latitude !== 0) return "summer";
  const month = (new Date(now).getMonth() + (latitude < 0 ? 6 : 0)) % 12;
  return ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"][month];
};
