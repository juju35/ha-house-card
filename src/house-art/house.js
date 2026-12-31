// ── The house, cut open ──
// Drawn in pieces, each a picture of its own: the shell (the sky, the garden, the walls, the roof and its loft) with the
// rooms left empty, then every room alone, laid over it in percents. A light turned on draws one room again, not the house.
import { haR, haRng } from "./scenery.js";
import { haMoment } from "./seasons-art.js";
import { haEffect } from "./effects.js";
import { haLamps, haLight } from "./lamps.js";
import { HA_GEAR_DROP, haMachines } from "./machines.js";
import { HA_FAN_STYLE, HA_TURNING } from "./fans.js";
import { haOutside, haSkyOf, haSkyStops } from "./weather.js";
import { HR_STATE, hrDefs, hrPaint } from "./house-kit.js";
import { haLg, haRad, haRoom, haView } from "./rooms.js";
import { hrTree } from "./rooms-outdoors.js";
import { HA_OTHERS } from "./kinds.js";
import { haShell } from "./shell.js";

const HA_WALL = 13;
const HA_SLAB = 11;
const HA_GAP = 7;
const HA_FOOT = 40;

const haPicture = (w, h, defs, art) => `<svg xmlns="http://www.w3.org/2000/svg" width="${haR(w)}" height="${haR(h)}" preserveAspectRatio="none" viewBox="0 0 ${haR(w)} ${haR(h)}"><defs>${defs}</defs>${art}</svg>`;
// The gradients a drawing uses
const haDefs = (svg, night) => `${haRad("GLOW", "#ffd56b", "#ffd56b", 0.62)}${haRad("FIRE", "#ff9a3c", "#ff9a3c", 0.55)}${hrDefs(svg)}`;
// A floor of planks, wider than the walls
const haSlab = (x, y, w, c) => `<rect x="${x - 3}" y="${y}" width="${w + 6}" height="${HA_SLAB}" fill="${c}"/><path d="M${x - 3} ${y + 1.5}h${w + 6}" stroke="#fff" stroke-opacity=".28" stroke-width="2.5"/><path d="M${x - 3} ${y + HA_SLAB - 1.5}h${w + 6}" stroke="#000" stroke-opacity=".18" stroke-width="2.5"/>`;
/**
 * One room alone. `lamps`: each `{ k, b, c }`, its kind, its light and its colour; `low`: how far under the ceiling they
 * hang, in parts of the height; `openings`: its windows and doors (openings.js), those of the drawing without any; `heat` its radiator on;
 * `tv`: its television, on or off, null without one; `gear`, `fans`: its appliances and what stirs its air (fans.js), `{ k, on }`; `still`: without animation; `fx`: what is wrong in it (effects.js); `weather`: through its windows.
 */
export const hmRoomPicture = ({ type, w, h, lamps = [], low = 0, night = false, heat = false, openings = [], tv = null, gear = [], fans = [], still = false, fx = null, weather = null, car }) => {
  haMoment({ night });
  Object.assign(HR_STATE, { weather, run: gear.filter((g) => g.on).map((g) => g.k) });
  const room = haRoom({ type, w, h, on: lamps.some((l) => l.b), night, heat, openings, drop: gear.flatMap((g) => HA_GEAR_DROP[type]?.[g.k] || []), car });
  Object.assign(HR_STATE, { weather: null, run: [] });
  const view = haView(type, w, h, openings);
  const things = haSet(type, { tv, gear, fans, openings }, view, h, night, low);
  const shade = `<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1a0e" stop-opacity=".38"/><stop offset="1" stop-color="#2b1a0e" stop-opacity="0"/></linearGradient>`;
  return haPicture(w, h, `${!still && fans.some((f) => f.on && HA_TURNING.has(f.k)) ? HA_FAN_STYLE : ""}${shade}${haDefs(room + things, night)}`, `${room}<rect width="${haR(w)}" height="10" fill="url(#shade)"/>${things}${haLight(lamps, w, h, night)}${haHung(type, lamps, view, h, low)}${haEffect(fx, { type, w, h, night, lit: lamps.some((l) => l.b) })}`);
};

// The screen, the appliances and the fans, in the measures of the room
const haSet = (type, things, view, h, night, low) => {
  if (things.tv == null && !things.gear.length && !things.fans.length) return "";
  return `<g transform="scale(${view.s.toFixed(4)}) translate(${haR(-view.x)} ${haR(-view.top)})">${haMachines(type, things, view, night, (low * h) / view.s)}</g>`;
};
// The lamps, in the measures of the room
const haHung = (type, lamps, view, h, low) => {
  if (!lamps.length) return "";
  return `<g transform="scale(${view.s.toFixed(4)}) translate(${haR(-view.x)} ${haR(-view.top)})">${haLamps(type, lamps, view, (low * h) / view.s)}</g>`;
};

/** One place outside, without its ground nor its sky: it stands on those of the shell or of the yard. */
export const hmOutsidePicture = ({ type, w, h, lamps = [], low = 0, night = false, fx = null, weather = null, car, season }) => {
  haMoment({ night, season });
  HR_STATE.weather = weather;
  const art = haRoom({ type, w, h, on: lamps.some((l) => l.b), night, open: true, car });
  HR_STATE.weather = null;
  return haPicture(w, h, haDefs(art, night), `${art}${haHung(type, lamps, haView(type, w, h), h, low)}${haEffect(fx, { type, w, h, night, lit: lamps.some((l) => l.b) })}`);
};

/**
 * Where everything stands, without drawing it: `look` the kind of house; `floors` from top to bottom, `{ under, rooms: [id] }`; `loft` the id of the
 * attic, under the roof; `w`, `x0`, `x1` the width of the picture and the outside of the walls, `rh` the height of a level;
 * `yard` the place beside the house, `{ id, x, w, h }`; `short` a building without its other floors; `air` more sky over the house. The places are in percents of the picture, `pw` and `ph` their size in it.
 */
export const hmPlan = ({ look = "juju35", floors, loft = null, yard = null, w, x0, x1, rh, short = false, air = 0, sky = 30 }) => {
  const placed = (boxes, height) => boxes.map((b) => ({ id: b.id, loft: !!b.loft, yard: !!b.yard, pw: haR(b.w), ph: haR(b.h), left: (b.x / w) * 100, top: (b.y / height) * 100, width: (b.w / w) * 100, height: (b.h / height) * 100 }));
  const beside = (grass) => (yard ? [{ id: yard.id, yard: true, x: yard.x, y: grass - yard.h + 6, w: yard.w, h: yard.h }] : []);
  if (look !== "juju35") {
    const { boxes, ...rest } = HA_OTHERS.haLookPlan({ look, floors, x0, x1, rh, short, air });
    return { ...rest, look, w, x0, x1, beside: !!yard, ratio: w / rest.height, places: placed([...boxes, ...beside(rest.grass)], rest.height) };
  }
  const bw = x1 - x0;
  const top = Math.round(sky + (bw + 76) * 0.232) + air;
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
  boxes.push(...beside(grass));
  return {
    air,
    w,
    x0,
    x1,
    top,
    levels,
    bottom: y,
    ground,
    grass,
    height,
    beside: !!yard,
    ratio: w / height,
    places: placed(boxes, height),
  };
};

/**
 * The shell of a plan: everything but the rooms. `loft`: its lamps and what is wrong in it, `{ lamps, fx }`; `solar`: panels on the roof;
 * `weather`: null for a clear sky, else one of HA_WEATHER; `at`, `moon`, `south`, `season`: see haMoment. */
export const hmShellPicture = (plan, { loft = null, night = false, solar = false, weather = null, at, moon, south, season }) => {
  haMoment({ night, at, moon, south, season });
  const { w, x0, x1, top, levels, bottom, ground, grass, height } = plan;
  if (plan.look) {
    const { defs, art } = HA_OTHERS.haLookPicture({ ...plan, night, solar, weather });
    return haPicture(w, height, defs, art);
  }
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
  HR_STATE.weather = weather;
  const out = haShell({ w, x0, X1: x1, top, G: grass, H: height, loft, ground, night, solar, weather, over: plan.air });
  HR_STATE.weather = null;
  const art = `<rect width="${w}" height="${height}" fill="url(#air)"/>${out.back}${soil}${out.behind}${walls}<rect x="${x0}" y="${bottom}" width="${bw}" height="${HA_SLAB}" fill="${beam}"/>${haSlab(x0, bottom, bw, slab)}${out.front}`;
  return haPicture(w, height, `<linearGradient id="air" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="${grass}">${haSkyStops(weather, night, 1)}</linearGradient>${haLg("soil", "#8d755d", "#6f5a46")}${haDefs(art, night)}`, art);
};

/** The grass under the places outside, `count` of them side by side, a tree where two meet; `sun`: in its sky, when
 * the house is not beside it. */
export const hmYardPicture = ({ count, w, h, night = false, sun = false, weather = null, at, season }) => {
  haMoment({ night, at, season });
  const s = h / 284;
  const grass = haR(h - 14 * s);
  const [far, near] = ["h-hill", "h-hill2"].map((k, i) => haOutside(k, weather, night) ?? (night ? ["#1f4040", "#173230"] : ["#a5dc85", "#7cc45a"])[i]);
  const { clouds, fall } = haSkyOf(weather, { w, ground: grass, night, z: 0.4 });
  const trees = Array.from({ length: count - 1 }, (_, k) => hrPaint(hrTree(haR(((k + 1) * w) / count), haR(h - 5 * s), haR(s)), "", { on: true, night })).join("");
  const light = !sun || weather ? "" : night ? `<circle cx="${w - 24}" cy="22" r="9" fill="#e9e2c4"/>` : `<circle cx="${w - 24}" cy="22" r="18" fill="#ffc83c" opacity=".28"/><circle cx="${w - 24}" cy="22" r="11" fill="#ffc83c"/>`;
  const art = `<rect width="${w}" height="${h}" fill="url(#air)"/>${light}${sun ? clouds : ""}<path d="M0 ${haR(h * 0.6)}Q${haR(w * 0.16)} ${haR(h * 0.42)} ${haR(w * 0.36)} ${haR(h * 0.56)}T${haR(w * 0.7)} ${haR(h * 0.5)}T${w} ${haR(h * 0.54)}V${h}H0Z" fill="${far}"/><path d="M0 ${haR(h * 0.76)}Q${haR(w * 0.22)} ${haR(h * 0.62)} ${haR(w * 0.46)} ${haR(h * 0.74)}T${w} ${haR(h * 0.7)}V${h}H0Z" fill="${near}"/><rect y="${grass}" width="${w}" height="${haR(h - grass)}" fill="${weather === "snow" ? (night ? "#dfe8fb" : "#fff") : night ? "#357028" : "#6bb548"}"/>${trees}${fall}`;
  return haPicture(w, h, `<linearGradient id="air" x2="0" y2="1">${haSkyStops(weather, night, 0.62, weather ? 0 : 0.4)}</linearGradient>` + haDefs(art, night), art);
};
