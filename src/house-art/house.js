// ── The house, cut open ──
// Drawn in pieces, each a picture of its own: the shell (the sky, the garden, the walls, the roof and its loft) with the
// rooms left empty, then every room alone, laid over it in percents. A light turned on draws one room again, not the house.
import { haR, haRng } from "./scenery.js";
import { HR_STATE, hrDefs, hrPaint } from "./house-kit.js";
import { haLg, haPapers, haRad, haRoom } from "./rooms.js";
import { hrTree } from "./rooms-outdoors.js";
import { haShell } from "./shell.js";

const HA_WALL = 13;
const HA_SLAB = 11;
const HA_GAP = 7;
const HA_FOOT = 40;
const HA_NIGHT = "#1b3358";

const haPicture = (w, h, defs, art) => `<svg xmlns="http://www.w3.org/2000/svg" width="${haR(w)}" height="${haR(h)}" preserveAspectRatio="none" viewBox="0 0 ${haR(w)} ${haR(h)}"><defs>${defs}</defs>${art}</svg>`;
// The gradients and the wallpapers a drawing uses
const haDefs = (svg, night) => `${haRad("GLOW", "#ffd56b", "#ffd56b", 0.62)}${haRad("FIRE", "#ff9a3c", "#ff9a3c", 0.55)}${hrDefs(svg)}${haPapers(svg, night)}`;
// A floor of planks, wider than the walls
const haSlab = (x, y, w, c) => `<rect x="${x - 3}" y="${y}" width="${w + 6}" height="${HA_SLAB}" fill="${c}"/><path d="M${x - 3} ${y + 1.5}h${w + 6}" stroke="#fff" stroke-opacity=".28" stroke-width="2.5"/><path d="M${x - 3} ${y + HA_SLAB - 1.5}h${w + 6}" stroke="#000" stroke-opacity=".18" stroke-width="2.5"/>`;
// Dimmed while its light is off
const haVeil = (w, h, on, night) => (on ? "" : `<rect width="${haR(w)}" height="${haR(h)}" fill="${HA_NIGHT}" opacity="${night ? 0.3 : 0.1}"/>`);

// Air that wants changing: a haze under the ceiling, ochre when it is stale (CO₂), brown when it is dusty, thicker at level 2
const HA_HAZE = { stale: "#b98a2c", dusty: "#7d6a55" };
const haHaze = (w, h, { kind, level }) => {
  const c = HA_HAZE[kind];
  const o = level > 1 ? 1.1 : 0.8;
  const q = haR(w * 0.28);
  const wave = (y, a, t, op) => {
    const back = `t${-q} 0`.repeat(3);
    return `<path d="M-10 ${haR(h * y)}q${haR(q / 2)} ${-a} ${q} 0${`t${q} 0`.repeat(3)}v${t}q${haR(-q / 2)} ${a} ${-q} 0${back}Z" fill="${c}" opacity="${(op * o).toFixed(2)}"/>`;
  };
  const stop = (at, op) => `<stop offset="${at}" stop-color="${c}" stop-opacity="${(op * o).toFixed(2)}"/>`;
  return `<defs><linearGradient id="haze" x2="0" y2="1">${stop(0, 0.62)}${stop(0.55, 0.34)}${stop(1, 0.08)}</linearGradient><filter id="soft"><feGaussianBlur stdDeviation="1.6"/></filter></defs><rect width="${haR(w)}" height="${haR(h)}" fill="url(#haze)"/><g filter="url(#soft)">${wave(0.36, 7, 9, 0.4)}${wave(0.52, -6, 7, 0.34)}${wave(0.67, 6, 6, 0.26)}</g>`;
};

/** One room alone: `haze` its air, `{ kind, level }`; `shut` how far its shutter is down (0 to 1), `win` its window open, `heat` its radiator on. */
export const hmRoomPicture = ({ type, w, h, on = false, night = false, heat = false, shut = 0, win = false, haze = null }) => {
  HR_STATE.shut = shut;
  HR_STATE.open = win;
  const room = haRoom({ type, w, h, on, night, heat });
  HR_STATE.shut = 0;
  HR_STATE.open = false;
  const shade = `<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1a0e" stop-opacity=".38"/><stop offset="1" stop-color="#2b1a0e" stop-opacity="0"/></linearGradient>`;
  return haPicture(w, h, shade + haDefs(room, night), `${room}<rect width="${haR(w)}" height="10" fill="url(#shade)"/>${haVeil(w, h, on, night)}${haze ? haHaze(w, h, haze) : ""}`);
};

/** One place outside, without its ground nor its sky: it stands on those of the shell or of the yard. */
export const hmOutsidePicture = ({ type, w, h, on = false, night = false }) => {
  const art = haRoom({ type, w, h, on, night, open: true });
  return haPicture(w, h, haDefs(art, night), art);
};

/**
 * Where everything stands, without drawing it: `floors` from top to bottom, `{ under, rooms: [id] }`; `loft` the id of the
 * attic, under the roof; `w`, `x0`, `x1` the width of the picture and the outside of the walls, `rh` the height of a level;
 * `yard` the place beside the house, `{ id, x, w, h }`. The places are in percents of the picture, `pw` and `ph` their size in it.
 */
export const hmPlan = ({ floors, loft = null, yard = null, w, x0, x1, rh }) => {
  const bw = x1 - x0;
  const top = Math.round(30 + (bw + 76) * 0.232);
  const levels = [];
  const boxes = [];
  let y = top;
  let ground = 0;
  for (const { under = false, rooms } of floors) {
    if (under && !ground) ground = y + 2;
    const h = under ? rh - 14 : rh;
    const width = (bw - HA_WALL * 2 - HA_GAP * (rooms.length - 1)) / rooms.length;
    levels.push({ y, h, under });
    rooms.forEach((id, k) => {
      boxes.push({ id, x: x0 + HA_WALL + k * (width + HA_GAP), y: y + HA_SLAB, w: width, h: h - HA_SLAB + 1 });
    });
    y += h;
  }
  const height = y + HA_SLAB + (ground ? 22 : HA_FOOT);
  const grass = ground || y + HA_SLAB;
  if (loft) {
    const k = (bw + 76) / 1208;
    boxes.unshift({ id: loft, loft: true, x: (x0 + x1) / 2 - 516 * k, y: top - 238 * k, w: 1032 * k, h: 238 * k });
  }
  if (yard) boxes.push({ id: yard.id, yard: true, x: yard.x, y: grass - yard.h + 6, w: yard.w, h: yard.h });
  return {
    w,
    x0,
    x1,
    top,
    levels,
    bottom: y,
    ground,
    grass,
    height,
    ratio: w / height,
    places: boxes.map((b) => ({ id: b.id, loft: !!b.loft, yard: !!b.yard, pw: haR(b.w), ph: haR(b.h), left: (b.x / w) * 100, top: (b.y / height) * 100, width: (b.w / w) * 100, height: (b.h / height) * 100 })),
  };
};

/** The shell of a plan: everything but the rooms. `on`: the light of the loft; `solar`: panels on the roof. */
export const hmShellPicture = (plan, { on = false, night = false, solar = false }) => {
  const { w, x0, x1, top, levels, bottom, ground, grass, height } = plan;
  const bw = x1 - x0;
  const beam = night ? "#3a5080" : "#40597c";
  const slab = night ? "#a06c3a" : "#c98a4c";
  const walls = levels.map(({ y, h }) => `<rect x="${x0}" y="${y}" width="${bw}" height="${h + HA_SLAB}" fill="${beam}"/>${haSlab(x0, y, bw, slab)}`).join("");
  const next = haRng(91);
  const stone = () => {
    const x = next() * w;
    const y = grass + 22 + next() * (height - grass - 32);
    const size = next();
    return x > x0 - 12 && x < x1 + 12 ? "" : `<ellipse cx="${haR(x)}" cy="${haR(y)}" rx="${haR(4 + size * 8)}" ry="${haR(2.5 + size * 3.5)}" fill="${size > 0.5 ? "#6d543f" : "#a08a72"}"/>`;
  };
  const soil = ground ? `<rect y="${grass}" width="${w}" height="${height - grass}" fill="url(#soil)"/>${Array.from({ length: 26 }, stone).join("")}` : "";
  const out = haShell({ w, x0, X1: x1, top, G: grass, H: height, on, ground, night, solar });
  const art = `<rect width="${w}" height="${height}" fill="url(#air)"/>${out.back}${soil}${out.behind}${walls}<rect x="${x0}" y="${bottom}" width="${bw}" height="${HA_SLAB}" fill="${beam}"/>${haSlab(x0, bottom, bw, slab)}${out.front}`;
  return haPicture(w, height, `${haLg("air", ...(night ? ["#0b1a44", "#2a3d78"] : ["#8ecbfb", "#d2ecff"]))}${haLg("soil", "#8d755d", "#6f5a46")}${haDefs(art, night)}`, art);
};

/** The grass under the places outside, `count` of them side by side, a tree where two meet; `sun`: in its sky, when
 * the house is not beside it. */
export const hmYardPicture = ({ count, w, h, night = false, sun = false }) => {
  const s = h / 284;
  const grass = haR(h - 14 * s);
  const [far, near] = night ? ["#1f4040", "#173230"] : ["#a5dc85", "#7cc45a"];
  const trees = Array.from({ length: count - 1 }, (_, k) => hrPaint(hrTree(haR(((k + 1) * w) / count), haR(h - 5 * s), haR(s)), "", { on: true, night })).join("");
  const light = !sun ? "" : night ? `<circle cx="${w - 24}" cy="22" r="9" fill="#e9e2c4"/>` : `<circle cx="${w - 24}" cy="22" r="18" fill="#ffc83c" opacity=".28"/><circle cx="${w - 24}" cy="22" r="11" fill="#ffc83c"/>`;
  const art = `<rect width="${w}" height="${h}" fill="url(#air)"/>${light}<path d="M0 ${haR(h * 0.6)}Q${haR(w * 0.16)} ${haR(h * 0.42)} ${haR(w * 0.36)} ${haR(h * 0.56)}T${haR(w * 0.7)} ${haR(h * 0.5)}T${w} ${haR(h * 0.54)}V${h}H0Z" fill="${far}"/><path d="M0 ${haR(h * 0.76)}Q${haR(w * 0.22)} ${haR(h * 0.62)} ${haR(w * 0.46)} ${haR(h * 0.74)}T${w} ${haR(h * 0.7)}V${h}H0Z" fill="${near}"/><rect y="${grass}" width="${w}" height="${haR(h - grass)}" fill="${night ? "#357028" : "#6bb548"}"/>${trees}`;
  return haPicture(w, h, haLg("air", ...(night ? ["#0c1430", "#35466f"] : ["#a8d8fb", "#eef8fd"])) + haDefs(art, night), art);
};
