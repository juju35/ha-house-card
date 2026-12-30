// ── The rooms of the house: what each kind draws, its wall and its floor, scaled into the box of the plan ──
import { haR } from "./scenery.js";
import { hrPaint } from "./house-kit.js";
import { HR_INDOORS } from "./rooms-indoors.js";
import { HR_OUTDOORS } from "./rooms-outdoors.js";
import { HR_SITE, hrPanels, hrPipes } from "./rooms-site.js";
import { haDressed, haWider } from "./walls.js";

export const haRad = (id, a, b, o = 1) => `<radialGradient id="${id}"><stop offset="0" stop-color="${a}" stop-opacity="${o}"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>`;
export const haLg = (id, a, b, h) => `<linearGradient id="${id}" x1="0" y1="0" x2="${h ? 1 : 0}" y2="${h ? 0 : 1}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

// By day, by night, and what covers it
const HA_WALLS = {
  boards: ["#f3dfc3", "#5a4335", "boards"], blue: ["#d9e6f7", "#32457a", "dots"], warm: ["#f6e6d8", "#573a4c", "stripes"], green: ["#dcefe6", "#23514c", "tiles"], stone: ["#d5d8de", "#38415a", "bricks"],
  peach: ["#fbe3d0", "#573f38", "stripes"], mint: ["#dcefe0", "#274a45", "dots"], lilac: ["#e6defa", "#3a2f66", "stripes"], sage: ["#e4ecd9", "#384a3c", "stripes"], aqua: ["#d8eef3", "#234a5c", "dots"], sand: ["#f6e9d2", "#54422f", "stripes"],
  plum: ["#e9d5e2", "#33203f", "stripes"], cool: ["#dfe7ee", "#2c3950", "stripes"], paper: ["#f4efe4", "#344063", ""], sky: ["#a8d8fb", "#16244f", ""],
};
const haEvery = (from, step, end, draw) => Array.from({ length: Math.max(0, Math.ceil((end - from) / step)) }, (_, i) => draw(haR(from + i * step))).join("");
// What covers a wall, line by line. Never an SVG <pattern>: a browser can lose it as it paints a picture again, and the wall is
// then black
const HA_COVERS = {
  stripes: (w, h) => `fill="#fff" d="${haEvery(0, 22, w, (x) => `M${x} 0h11V${h}h-11z`)}"`,
  // Dots: strokes without a length, their ends round
  dots: (w, h) => `stroke="#fff" stroke-width="3.4" stroke-linecap="round" d="${haEvery(8, 16, h + 2, (y) => `M8 ${y}h0${"m16 0h0".repeat(Math.max(0, Math.ceil((w - 6) / 16) - 1))}`)}"`,
  tiles: (w, h) => `fill="none" stroke="#fff" stroke-width="1.2" d="${haEvery(0.6, 22, h, (y) => `M0 ${y}H${w}`)}${haEvery(0.6, 22, w, (x) => `M${x} 0V${h}`)}"`,
  bricks: (w, h) => `fill="none" stroke="#000" stroke-width="1.1" d="${haEvery(0, 12, h, (y) => `M0 ${haR(y + 0.6)}H${w}${haEvery((y / 12) % 2 ? 21 : 7, 28, w, (x) => `M${x} ${y}v12`)}`)}"`,
  boards: (w, h) => `fill="none" stroke="#784614" stroke-width="1.1" d="${haEvery(0.6, 30, w, (x) => `M${x} 0V${h}`)}"`,
};
const haStrength = (cover, night) => (cover === "bricks" ? (night ? 0.16 : 0.09) : cover === "boards" ? (night ? 0.5 : 0.18) : night ? 0.06 : 0.38);
export const haWall = (wall, w, h, night) => {
  const [day, dark, cover] = HA_WALLS[wall];
  return `<rect width="${w}" height="${h}" fill="${night ? dark : day}"/>${cover ? `<path opacity="${haStrength(cover, night)}" ${HA_COVERS[cover](w, h)}/>` : ""}`;
};

const HA_BOARD = ["#ffffff", "#8791ab"], HA_CONCRETE = ["#a9b1bd", "#5b6377"], HA_TILED = ["#c3d0d7", "#8d9ba6"];
// The picture's left edge and width, the height it needs, its wall and floor. `more`: the other parts of it a wide room can
// show, each cut between two pieces of furniture (left edge, width); `back`: what runs along the whole wall behind them
const haKind = (draw, wall, floor = HA_BOARD, x = 0, w = 548, h = 256, more = null, back = null) => ({ draw, wall, floor, x, w, h, more, back });
export const HA_KINDS = {
  living: haKind(HR_SITE.living, "warm", HA_BOARD, 0, 545, 280, [[0, 802], [0, 890], [0, 1092]]),
  lounge: haKind(HR_INDOORS.lounge, "warm"),
  open_plan: haKind(HR_INDOORS.open_plan, "warm", HA_BOARD, 0, 794, 280),
  kitchen: haKind(HR_SITE.kitchen, "green", HA_TILED, 6, 602, 280),
  dining: haKind(HR_INDOORS.dining, "peach"),
  office: haKind(HR_SITE.office, "boards", ["#8c9cb5", "#66779a"], 344, 456, 280),
  games: haKind(HR_INDOORS.games, "peach"),
  cinema: haKind(HR_INDOORS.cinema, "plum", ["#7a2c50", "#4e1c35"]),
  gym: haKind(HR_INDOORS.gym, "cool", ["#4b5866", "#333d49"]),
  bedroom: haKind(HR_INDOORS.bedroom, "blue", HA_BOARD, 0, 618, 280),
  baby: haKind(HR_INDOORS.baby, "mint"),
  kids: haKind(HR_SITE.kids, "blue", HA_BOARD, 0, 628, 280, [[0, 628], [0, 802], [0, 1072]], hrPanels),
  teen: haKind(HR_INDOORS.teen, "lilac"),
  guest: haKind(HR_INDOORS.guest, "sage"),
  bathroom: haKind(HR_INDOORS.bathroom, "aqua", HA_TILED),
  toilet: haKind(HR_INDOORS.toilet, "mint", HA_TILED),
  laundry: haKind(HR_INDOORS.laundry, "aqua", HA_TILED),
  hall: haKind(HR_INDOORS.hall, "sand", HA_CONCRETE),
  corridor: haKind(HR_INDOORS.corridor, "sage"),
  garage: haKind(HR_SITE.garage, "green", HA_CONCRETE, 640, 452, 280),
  workshop: haKind(HR_INDOORS.workshop, "paper", HA_CONCRETE),
  cellar: haKind(HR_SITE.cellar, "stone", HA_CONCRETE, 575, 517, 280, [[256, 836], [0, 1092]], hrPipes),
  attic: haKind(HR_SITE.attic, "boards", ["#8c5526", "#6b3c1c"], 0, 682, 280),
  facade: haKind(HR_OUTDOORS.facade, "sky", null, 0, 548, 270),
  garden: haKind(HR_OUTDOORS.garden, "sky", null),
  pool: haKind(HR_OUTDOORS.pool, "sky", null),
  terrace: haKind(HR_OUTDOORS.terrace, "sky", null),
  balcony: haKind(HR_OUTDOORS.balcony, "sky", null),
  veranda: haKind(HR_OUTDOORS.veranda, "sky", null),
};
// The sun and the hills an outdoor picture brings: the yard has its own (hmYardSvg)
const HA_SKY = /<g class="h-day"><circle [^>]*r="31"[^>]*\/>.*?<\/g><g class="h-night">.*?<\/g>|<path d="M-540 [^>]*class="h-hill2?"[^>]*\/>/g;
/** A drawing given to a() and l(), painted for the hour and the light. */
export const haDraw = (draw, look) => {
  const art = [], lit = [];
  draw((...x) => art.push(...x), (...x) => lit.push(...x), look);
  return hrPaint(look.open ? art.join("").replace(HA_SKY, "") : art.join(""), lit.join(""), look);
};
// How a picture fits its box: its scale, the part of it seen and where. The whole of it, never cut: a narrow room shows
// more of its wall, a wide one another part of the picture when it has one, else its picture in the middle
const haFit = (k, w, h, extra = 0) => {
  const s = Math.min(h / (k.h + 4), w / (k.w + extra));
  const seen = w / s;
  const [from, wide] = (k.more || []).findLast((part) => part[1] <= seen) || [k.x, k.w + extra];
  return { s, from, left: (seen - wide) / 2, wide };
};
/** A room in a box of w × h: the whole of its picture. `openings`: its own; `drop`: the pieces of the drawing left out. */
export const haRoom = ({ type, w, h, on, night, heat, open = false, openings = [], drop = [], car }) => {
  const k = HA_KINDS[type] || HA_KINDS.living;
  const { s, from, left, wide } = haFit(k, w, h, haWider(type, openings));
  const look = { on, night, heat, open, car };
  const floor = k.floor && !open ? `<rect y="${haR(h - 12 * s)}" width="${w}" height="${haR(12 * s)}" fill="${k.floor[night ? 1 : 0]}"/><rect y="${haR(h - 14 * s)}" width="${w}" height="${haR(2 * s)}" fill="#000" opacity=".12"/>` : "";
  const dressed = haDressed(type, k.draw, openings, drop);
  const layer = (draw, x) => `<g transform="scale(${s.toFixed(4)}) translate(${haR(x)} ${haR(h / s - 280)})">${haDraw(draw, look)}</g>`;
  // Cut to its part: the furniture of the others stays out
  const art = k.more ? `<svg x="${haR(left * s)}" width="${haR(wide * s)}" height="${h}" viewBox="0 0 ${haR(wide * s)} ${h}" overflow="hidden">${layer(dressed, -from)}</svg>` : layer(dressed, left - from);
  if (open) return art;
  return `${haWall(k.wall, w, h, night)}${floor}${k.back ? layer(k.back, left - from) : ""}${art}`;
};
/** What is seen of a room in a box of w × h, in its own measures: its scale, its left edge, its width, its ceiling. */
export const haView = (type, w, h, openings = []) => {
  const { s, from, left } = haFit(HA_KINDS[type] || HA_KINDS.living, w, h, haWider(type, openings));
  return { s, x: from - left, w: w / s, top: 280 - h / s };
};
