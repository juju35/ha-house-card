// ── Where the openings of a room go ──
// Its walls have places for them. An opening takes the place of what hung there (`drop`: the pieces of the drawing left
// out, by their rank in it), behind the furniture; without any opening known, the drawing stays as it is.
import { haOpening, haTall } from "./openings.js";
import { hrR, hrT } from "./house-kit.js";

const haTo = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const haWin = (x, y, w, h, drop = []) => ({ x, y, w, h, drop });
/** A place on the floor, by its middle. `extra`: how much wider the picture gets for it, in a room without a free wall. */
const haWay = (x, w, drop = [], more = {}) => ({ x, w, drop, ...more });
// `windows` and `doors`: in the order they are taken; `pair`: the windows of a room with several, instead; `behind`: the first pieces of the
// drawing, which are its wall
export const HA_WALLS_OF = {
  living: { windows: [haWin(88, 20, 196, 96, haTo(0, 3))], pair: [haWin(30, 28, 76, 88, haTo(0, 3)), haWin(158, 28, 76, 88, haTo(0, 3))], doors: [haWay(404, 96), haWay(508, 60, [34, 35])] },
  lounge: { windows: [haWin(19, 70, 74, 74, [0]), haWin(362, 78, 84, 78, [8, 9]), haWin(136, 70, 74, 74)], doors: [haWay(256, 74)] },
  open_plan: { behind: 1, windows: [haWin(284, 62, 84, 84, [1]), haWin(572, 60, 96, 84, [2, 3]), haWin(412, 66, 74, 80)], doors: [haWay(452, 84)] },
  kitchen: { behind: 1, windows: [haWin(40, 24, 110, 86, haTo(46, 53)), haWin(222, 24, 66, 86, haTo(46, 53))], doors: [haWay(656, 92, [], { extra: 104 })] },
  dining: { windows: [haWin(37, 74, 68, 86, haTo(0, 3)), haWin(206, 70, 78, 82, [13])], doors: [haWay(402, 92, [14])] },
  office: { windows: [haWin(376, 58, 86, 82, haTo(1, 9)), haWin(560, 58, 82, 82)], doors: [haWay(736, 72)] },
  games: { behind: 1, windows: [haWin(212, 66, 84, 82), haWin(374, 52, 78, 78, haTo(25, 32))], doors: [haWay(146, 68)] },
  cinema: { windows: [haWin(474, 48, 58, 84)], doors: [haWay(44, 60)] },
  gym: { windows: [haWin(212, 58, 78, 84), haWin(406, 48, 78, 78)], doors: [haWay(512, 60, haTo(28, 31))] },
  bedroom: { windows: [haWin(36, 34, 84, 110, haTo(0, 3)), haWin(282, 18, 96, 78, [4, 5])], doors: [haWay(562, 84)] },
  baby: { windows: [haWin(43, 76, 66, 82, haTo(0, 3)), haWin(366, 66, 74, 82, [6, 7])], doors: [haWay(500, 72, [8])] },
  kids: { windows: [haWin(486, 44, 92, 106, haTo(44, 47)), haWin(150, 40, 84, 78, [0, 1, 2])], doors: [haWay(398, 74)] },
  teen: { windows: [haWin(34, 44, 84, 82, haTo(0, 5)), haWin(404, 68, 84, 84, haTo(19, 23))], doors: [haWay(232, 70)] },
  guest: { windows: [haWin(45, 74, 68, 90, haTo(0, 3)), haWin(270, 68, 80, 82, [14]), haWin(382, 68, 70, 82, [15])], doors: [haWay(186, 72)] },
  bathroom: { behind: 2, windows: [haWin(200, 46, 66, 86), haWin(406, 40, 74, 66)], doors: [haWay(508, 64)] },
  toilet: { behind: 2, windows: [haWin(26, 58, 68, 78, [2]), haWin(124, 58, 74, 76, haTo(3, 6))], doors: [haWay(427, 84, [29])] },
  laundry: { behind: 1, windows: [haWin(428, 40, 82, 82, [11, 12, 13]), haWin(72, 38, 92, 78, haTo(1, 10))], doors: [haWay(322, 78, [11, 12, 13])] },
  hall: { windows: [haWin(186, 94, 62, 78, haTo(18, 21)), haWin(456, 62, 74, 84, haTo(44, 46))], doors: [haWay(331, 98, haTo(26, 35)), haWay(94, 84, haTo(0, 10))] },
  corridor: { windows: [haWin(146, 68, 70, 82, [3, 4]), haWin(244, 68, 66, 82, [4, 5])], doors: [haWay(434, 84, [2]), haWay(66, 78, [1])] },
  garage: { garage: haWin(655, 63, 290, 212, [0, 1, 2, 4]), windows: [haWin(1026, 36, 54, 60, haTo(13, 23))], doors: [haWay(984, 54, haTo(13, 23))] },
  workshop: { windows: [haWin(70, 62, 116, 96, haTo(0, 10)), haWin(414, 42, 86, 88, haTo(42, 46))], doors: [haWay(252, 58)] },
  cellar: { windows: [haWin(600, 46, 72, 66), haWin(716, 46, 78, 74)], doors: [haWay(838, 58)] },
  attic: { windows: [haWin(118, 36, 84, 82, [25]), haWin(330, 32, 92, 82), haWin(520, 22, 86, 62)], doors: [haWay(410, 66)] },
};

// The place of a door on the floor, by its kind: how wide it can be, and its top
const HA_WAYS = { bay: [100, 60], french: [78, 82], french_single: [50, 82], entry: [62, 96], inner: [62, 96], garage: [120, 92], gate: [120, 136] };
const haStand = (t, { x, w, ...place }) => {
  const [most, y] = HA_WAYS[t];
  const width = Math.min(w, most);
  return { ...place, x: x - width / 2, y, w: width, h: 275 - y };
};

// A window with one sash is narrow: in the middle of its place
const haInPlace = (spot, o) => {
  const w = o.t === "window_single" ? Math.min(spot.w, 60) : spot.w;
  return { ...spot, x: spot.x + (spot.w - w) / 2, w, ...o };
};

/** Each opening and its place, and how many have none. */
export const haPlaced = (type, openings) => {
  const wall = HA_WALLS_OF[type];
  if (!wall || !openings.length) return { placed: [], more: 0 };
  // The open ones first, when there is not room for all
  const free = { windows: [...wall.windows], doors: [...wall.doors] };
  const own = wall.garage ? openings.find((o) => o.t === "garage") : null;
  const rest = openings.filter((o) => o !== own);
  if (wall.pair && rest.filter((o) => !haTall(o.t)).length > 1) free.windows = [...wall.pair];
  const taken = { windows: [], doors: [] };
  let more = 0;
  for (const o of [...rest.filter((r) => r.open), ...rest.filter((r) => !r.open)]) {
    // A window can go where a door would, and a glazed door too many is seen as a window
    const kind = [haTall(o.t) ? "doors" : "windows", ...(haTall(o.t) ? (["bay", "french", "french_single"].includes(o.t) ? ["windows"] : []) : ["doors"])].find((k) => free[k].length > taken[k].length);
    if (kind) taken[kind].push(o);
    else more++;
  }
  const placed = own ? [{ ...wall.garage, ...own }] : [];
  for (const kind of ["windows", "doors"]) {
    // Drawn from left to right in the order they were given
    const spots = free[kind].slice(0, taken[kind].length).sort((a, b) => a.x - b.x);
    rest.filter((o) => taken[kind].includes(o)).forEach((o, i) => {
      const spot = spots[i];
      if (kind === "windows") placed.push(haInPlace(spot, { ...o, t: o.t === "french_single" ? "window_single" : haTall(o.t) ? "window" : o.t }));
      else placed.push(haTall(o.t) ? { ...haStand(o.t, spot), ...o } : { ...spot, x: spot.x - Math.min(spot.w, 74) / 2, y: 74, w: Math.min(spot.w, 74), h: 84, ...o });
    });
  }
  return { placed, more };
};

/** How much wider the picture of a room gets for its openings. */
export const haWider = (type, openings) => haPlaced(type, openings).placed.find((o) => o.extra)?.extra || 0;

/** The drawing of a room with its own openings, and without the pieces of `drop`. */
export const haDressed = (type, draw, openings, drop = []) => {
  const { placed, more } = haPlaced(type, openings);
  if (!placed.length && !drop.length) return draw;
  return (a, l, look) => {
    const art = [];
    draw((...x) => art.push(...x), l, look);
    const out = new Set([...drop, ...placed.flatMap((o) => o.drop)]);
    const keep = (from, to) => art.slice(from, to).filter((_, i) => !out.has(from + i));
    const behind = HA_WALLS_OF[type]?.behind || 0;
    a(...keep(0, behind), ...placed.flatMap(haOpening), ...keep(behind));
    const last = placed.at(-1);
    if (more) a(hrR(last.x + last.w - 14, last.y - 4, 44, 26, "#1c2636", 13, 'opacity=".88"') + hrT(last.x + last.w + 8, last.y + 15, `+${more}`, 17, "#fff"));
  };
};
