// ── The screens and the appliances of a room ──
// A television as it is, on or off, the appliances and the fans, at rest or at work. Those the room already has are lit in
// place; a washing machine in a bathroom or a garage is stood there.
import { haFan } from "./fans.js";
import { hrC, hrE, hrL, hrN, hrP, hrR, hrSh, hrU } from "./house-kit.js";
import { haR } from "./scenery.js";
import { HA_WALLS_OF, haPlaced } from "./walls.js";

export const HA_MACHINES = ["washer", "dryer", "dishwasher", "oven", "hob", "microwave", "coffee", "fridge"];
// The screens that are part of a drawing: `[x, y, width, height]`
const HA_SCREENS = { games: [408, 146, 104, 66], cinema: [148, 68, 252, 133], teen: [45, 140, 112, 63] };
// Where a television stands: its middle, its foot; without a place, at the right of what is seen
const HA_TV_AT = { living: 440, lounge: 262, open_plan: 450, kitchen: 262, dining: 176, bedroom: 566, baby: 330, kids: 366, guest: 420, office: 60, gym: 268 };
// The drums and the doors that are part of a drawing
const HA_IN_PLACE = {
  kitchen: { dishwasher: [76, 239, 48], oven: [368, 243, 46], hob: [366, 160, 30], coffee: [60, 160, 30], fridge: [549, 200, 60] },
  open_plan: { dishwasher: [99, 244, 26], oven: [154, 249, 26], hob: [154, 196, 22], coffee: [96, 190, 20], fridge: [35, 200, 40] },
  cellar: { washer: [630, 241, 34] },
  laundry: { washer: [63.5, 235, 40], dryer: [153.5, 235, 40] },
};

const haShow = (x, y, w, h, id) => {
  const k = w / 100;
  const at = (px, py) => `${haR(x + px * k)} ${haR(y + (py * h) / 60)}`;
  return `<clipPath id="${id}"><rect x="${haR(x)}" y="${haR(y)}" width="${haR(w)}" height="${haR(h)}"/></clipPath><g clip-path="url(#${id})"><rect x="${haR(x)}" y="${haR(y)}" width="${haR(w)}" height="${haR(h)}" fill="#58b7f5"/><circle cx="${haR(x + 76 * k)}" cy="${haR(y + h * 0.27)}" r="${haR(8 * k)}" fill="#ffd34d"/><path d="M${at(-4, 60)}L${at(24, 24)}L${at(42, 44)}L${at(60, 20)}L${at(104, 60)}Z" fill="#7a5bd0"/><path d="M${at(0, 60)}V${haR(y + h * 0.78)}Q${at(30, 36)} ${at(58, 48)}T${at(100, 42)}V${haR(y + h)}Z" fill="#3fae6a"/></g>`;
};

/**
 * `tv`: null without one, else on or off; `gear`: the appliances, `{ k, on }`; `fans`: `{ k, on }`; `view`: what is seen of the room;
 * `openings`: those an air conditioner is hung away from; `low`: how far under the ceiling a fan hangs.
 */
export const haMachines = (type, { tv = null, gear = [], fans = [], openings = [] }, view, night, low = 0) => {
  let o = "";
  if (tv != null) {
    const own = HA_SCREENS[type];
    const x0 = own ? 0 : Math.min(Math.max(HA_TV_AT[type] ?? view.x + view.w * 0.74, view.x + 56), view.x + view.w - 56);
    const [x, y, w, h] = own || [x0 - 47, 172, 94, 54];
    if (tv) o += `<defs><radialGradient id="tvglow"><stop stop-color="#7cc4ff" stop-opacity="${night ? 0.6 : 0.35}"/><stop offset="1" stop-color="#7cc4ff" stop-opacity="0"/></radialGradient></defs><ellipse cx="${haR(x + w / 2)}" cy="${haR(y + h / 2)}" rx="${haR(w * 0.95)}" ry="${haR(h * 1.1)}" fill="url(#tvglow)"/>`;
    if (!own) o += `<path d="M${haR(x0 - 54)} 242h108v32h-108Z" fill="#a9683a"/><path d="M${haR(x0 - 54)} 242h108v4h-108Z" fill="#c98a4b"/><path d="M${haR(x0 - 46)} 252h42v16h-42ZM${haR(x0 + 4)} 252h42v16h-42Z" fill="#8c5526"/><path d="M${haR(x0 - 46)} 274h7v5h-7ZM${haR(x0 + 39)} 274h7v5h-7Z" fill="#4a2a14"/><path d="M${haR(x0 - 5)} 228h10v11h-10ZM${haR(x0 - 20)} 238h40v4h-40Z" fill="#2a323d"/><rect x="${haR(x - 4)}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="4" fill="#1a212c"/>`;
    // The screens of the drawings show something by themselves: only off are they covered
    if (tv ? !own : true) o += tv ? haShow(x, y, w, h, "tvshow") : `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#10161f"/><path d="M${haR(x + w * 0.58)} ${y}h${haR(w * 0.2)}L${haR(x + w * 0.42)} ${y + h}h${haR(-w * 0.2)}Z" fill="#fff" opacity=".07"/>`;
  }
  // The free places on the floor, those before the television left out
  const right = view.x + view.w;
  const screen = tv != null && !HA_SCREENS[type] ? Math.min(Math.max(HA_TV_AT[type] ?? view.x + view.w * 0.74, view.x + 56), right - 56) : null;
  const free = (HA_FREE[type] || [0.62, 0.3, 0.86].map((k) => view.x + view.w * k)).map((x) => Math.min(Math.max(x, view.x + 36), right - 36)).filter((x) => screen == null || Math.abs(x - screen) >= 65);
  for (const { k, on } of gear) {
    const at = HA_IN_PLACE[type]?.[k];
    if (at) o += on ? haOwnGear(type, k, at) : "";
    else if (HA_GEAR_AT[type]?.[k]) o += HA_GEAR_ART[k](...HA_GEAR_AT[type][k], on);
    else if (HA_GEAR_ART[k] && free.length) {
      const x = free.shift();
      const onTable = k === "microwave" || k === "coffee";
      o += (onTable ? hrSh(x, 34) + hrR(x - 32, 214, 64, 7, hrU("wood"), 2) + hrR(x - 26, 221, 7, 57, hrU("wood2")) + hrR(x + 19, 221, 7, 57, hrU("wood2")) : "") + HA_GEAR_ART[k](x, onTable ? 214 : 278, on);
    }
  }
  let hung = 0;
  const walls = haBare(type, openings, view);
  for (const { k, on } of fans) {
    if (k === "ceiling") {
      if (hung < 2) o += haFan(k, haR(view.x + view.w * [0.74, 0.26][hung++]), on, haR(view.top), haR(view.top + low + 36));
    } else if (k === "split") {
      if (walls.length) o += haFan(k, haR(walls.shift()), on, 0, haR(Math.max(view.top + low + 6, 24)));
    } else if (free.length) o += haFan(k, haR(free.shift()), on);
  }
  return o;
};
// Where an air conditioner hangs: by its middle, the farthest from the windows, the doors and the lamp of the ceiling first
const haBare = (type, openings, view) => {
  const wall = HA_WALLS_OF[type];
  const { placed } = haPlaced(type, openings);
  // The first window of the room, drawn when it has none
  const spots = [...placed, ...(wall?.windows.slice(0, 1) || [])];
  const middle = view.x + view.w / 2;
  const away = (x) => Math.min(...spots.map((p) => Math.max(p.x - x, x - p.x - p.w)), 160) - (Math.abs(x - middle) < 92 ? 70 : 0);
  return [0.82, 0.18, 0.66, 0.34, 0.5].map((k) => view.x + Math.min(Math.max(view.w * k, 52), view.w - 52)).sort((x, y) => away(y) - away(x)).filter((x, i, all) => !i || Math.abs(x - all[0]) >= 100);
};
// What the drawing of the room has already, at work. The kitchen lights its own (rooms-site.js).
const haOwnGear = (type, k, [x, y, r]) => {
  if (k === "fridge") {
    const open = hrR(502, 132, 94, 142, "#fff6cf", 4) + [168, 204, 240].map((v) => hrR(502, v, 94, 3, "#c3ccd6")).join("") + hrC(520, 161, 6, "#d9534f") + hrR(540, 147, 10, 21, "#5fae3c", 2) + hrR(566, 188, 16, 16, "#f0c24b", 2) + hrR(514, 186, 18, 18, "#5b98f7", 2) + hrR(544, 224, 22, 16, "#8bc34a", 6) + hrP("M596 132L640 142V286L596 274z", "#eef4f8", 'stroke="#aeb9c4"');
    // The one of the room for all is smaller
    return type === "open_plan" ? `<g transform="translate(-327.300 92.500) scale(.66)">${open}</g>` : open;
  }
  const glow = `<circle cx="${x}" cy="${y}" r="${r}" fill="${k === "oven" ? "#ff9a3d" : "#35c5f0"}" opacity=".22"/>`;
  return (type === "kitchen" && (k === "hob" || k === "coffee") ? "" : glow) + (k === "washer" || k === "dryer" ? haTurn(x, y, r - 13) : "");
};
// Turning: two arrows around a drum
const haTurn = (x, y, r) => `<g fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M${haR(x - r * 0.75)} ${haR(y - r * 0.35)}A${haR(r * 0.83)} ${haR(r * 0.83)} 0 0 1 ${haR(x + r * 0.6)} ${haR(y - r * 0.57)}l-1 -7m1 7l-7 0"/><path d="M${haR(x + r * 0.75)} ${haR(y + r * 0.35)}A${haR(r * 0.83)} ${haR(r * 0.83)} 0 0 1 ${haR(x - r * 0.6)} ${haR(y + r * 0.57)}l1 7m-1 -7l7 0"/></g>`;

// Where the others go: in the place of the drawers, of the toaster (HA_GEAR_DROP)
const HA_GEAR_AT = { kitchen: { washer: [172, 278], microwave: [183, 184] }, open_plan: { microwave: [212, 209] } };
export const HA_GEAR_DROP = { kitchen: { microwave: [70, 71, 72, 73, 74, 75] }, open_plan: { microwave: [19] } };
// The free places on the floor, by their middle, in the order they are taken
const HA_FREE = {
  living: [520, 372, 580], lounge: [225, 335, 150], open_plan: [450, 758], kitchen: [458, 232, 100], dining: [165, 490, 440], office: [830, 470, 640], games: [385, 125, 520], cinema: [115, 440, 280], gym: [310, 200, 440], bedroom: [548, 145, 330],
  baby: [136, 350, 505], kids: [440, 352, 200], teen: [218, 520, 60], guest: [140, 510, 250], bathroom: [394, 250, 520], toilet: [105, 358, 510], laundry: [322, 440, 245], hall: [215, 415, 100], corridor: [300, 200, 355],
  garage: [1000, 926, 1060], workshop: [252, 380, 120], cellar: [836, 690, 1030], attic: [430, 270, 600],
};
const haSteam = (x, y) => hrL(`M${x - 6} ${y}q-6 -8 0 -16M${x + 6} ${y}q-6 -8 0 -16`, "#fff", 3.5);
const haDrum = (k) => (x, y, on) => {
  const t = y - 78;
  const inside = k === "washer" ? hrP(`M${x - 18} ${t + 50}q9 -8 18 0t18 0a18 18 0 0 1 -36 0z`, "#2f9fd6") + hrC(x - 5, t + 52, 6, "#e2452a") + hrC(x + 7, t + 47, 5, "#ffd34d") : hrE(x - 3, t + 49, 10, 6, "#b98af0") + hrC(x + 7, t + 42, 5, "#ffd34d");
  return hrSh(x, 38) + hrR(x - 34, t, 68, 78, "#f4f6f9", 5, 'stroke="#aeb9c4"') + hrR(x - 34, t, 68, 16, "#e3e9ee", 5) + hrR(x + 4, t + 4, 24, 8, on ? "#0f2a3a" : "#c3ccd6", 2) + (on ? hrR(x + 7, t + 7, 12, 2.4, "#35c5f0", 1) : "") + hrC(x - 23, t + 8, 4, "#8b97a3") + hrC(x, t + 47, 24, "#aab4be") + hrC(x, t + 47, 19, on ? "#8fdcf5" : "#3a4a5a") + (on ? inside + haTurn(x, t + 47, 21) : hrL(`M${x - 13} ${t + 40}q6 -9 14 -9`, "#8fa3b8", 3)) + (on && k === "dryer" ? haSteam(x, t - 6) : "");
};
// By its middle and its foot, on or off (a fridge: open or not)
const HA_GEAR_ART = {
  washer: haDrum("washer"),
  dryer: haDrum("dryer"),
  dishwasher: (x, y, on) => {
    const t = y - 78;
    const door = on ? hrR(x - 25, t + 20, 50, 46, "#2f6f94", 4) + hrN(4).map((i) => hrE(x - 16 + i * 11, t + 50, 3.4, 10, "#fff")).join("") + hrL(`M${x - 18} ${t + 26}l5 8M${x - 4} ${t + 25}l5 8M${x + 10} ${t + 26}l5 8`, "#aee6ff", 2.6) : hrR(x - 25, t + 20, 50, 46, "#dfe5ea", 4, 'stroke="#c3ccd6"') + hrR(x - 14, t + 26, 28, 4, "#8b97a3", 2);
    return hrSh(x, 38) + hrR(x - 34, t, 68, 78, "#e9eef2", 4, 'stroke="#aeb9c4"') + hrR(x - 34, t, 68, 13, hrU("steel"), 4) + hrC(x + 24, t + 6.5, 2.6, on ? "#3ddc84" : "#66737f") + door;
  },
  fridge: (x, y, on) => hrSh(x, 38) + hrR(x - 34, 96, 68, 180, hrU("white"), 7, 'stroke="#aeb9c4"') + hrL(`M${x - 34} 158h68`, "#9aa7b3", 2.4) + hrR(x - 27, 116, 4.5, 30, "#8b97a3", 2) + hrR(x - 27, 172, 4.5, 50, "#8b97a3", 2) + (on ? hrP(`M${x + 34} 158L${x + 62} 166V${y + 4}L${x + 34} 276z`, "#eef4f8", 'stroke="#aeb9c4"') + hrR(x - 31, 161, 62, 112, "#fff6cf") + hrN(3).map((i) => hrR(x - 31, 190 + i * 28, 62, 2.5, "#c3ccd6")).join("") + hrC(x - 14, 184, 5, "#d9534f") + hrR(x - 2, 172, 9, 18, "#5fae3c", 2) + hrR(x + 12, 205, 12, 13, "#f0c24b", 2) + hrR(x - 20, 202, 14, 16, "#5b98f7", 2) : ""),
  microwave: (x, y, on) => hrR(x - 30, y - 32, 60, 32, hrU("dark"), 4) + hrR(x - 25, y - 27, 37, 22, on ? "#ffcf6b" : "#10161d", 2) + (on ? hrE(x - 7, y - 9, 12, 3, "#fff") + hrP(`M${x - 14} ${y - 11}q7 -9 14 0z`, "#d9742a") : "") + hrR(x + 16, y - 27, 10, 6, on ? "#3ddc84" : "#465365", 1) + hrC(x + 21, y - 14, 2, "#8b97a3") + hrC(x + 21, y - 8, 2, "#8b97a3"),
  coffee: (x, y, on) => hrR(x - 20, y - 44, 40, 44, hrU("dark"), 5) + hrR(x - 15, y - 40, 30, 9, on ? "#5ec8ff" : "#10161d", 2) + hrR(x - 9, y - 30, 18, 6, "#66737f", 2) + hrR(x - 7, y - 13, 14, 11, "#fff", 2) + (on ? hrR(x - 1, y - 24, 2.4, 11, "#8c5526") + haSteam(x, y - 48) : ""),
};
