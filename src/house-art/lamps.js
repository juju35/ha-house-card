// ── The lamps of a room ──
// As many as there are, each of its kind and in its own light. They are drawn in the measures of the room (its floor at 280),
// on the furniture that can hold them.
import { haR } from "./scenery.js";

export const HA_LAMPS = ["ceiling", "pendant", "spot", "floor", "table", "desk", "wall", "strip", "string", "outdoor"];
// Where each kind of room can hold them: on the floor `[x]`, on a table or a desk `[x, y]`, on a wall `[x, y]`, along a piece
// of furniture `[x, y, width]`. Without a place, a table lamp comes with its own stand.
const HA_SPOTS = {
  living: { floor: [388, 330], wall: [[335, 110], [530, 60]], strip: [[42, 262, 290], [60, 14, 260]] },
  lounge: { floor: [259], wall: [[318, 110], [490, 110]], strip: [[300, 268, 230], [20, 208, 170]], table: [[105, 208]] },
  open_plan: { floor: [774, 446], wall: [[260, 110], [710, 100]], strip: [[508, 268, 230], [72, 262, 164]], table: [[304, 210]] },
  kitchen: { table: [[300, 184]], wall: [[285, 120], [420, 120]], strip: [[24, 98, 180], [20, 270, 440]], floor: [470] },
  dining: { table: [[110, 211]], wall: [[185, 130], [460, 130]], strip: [[205, 266, 230], [20, 218, 110]], floor: [168] },
  office: { desk: [[746, 203], [360, 203]], table: [[700, 203], [372, 203]], floor: [792, 340], wall: [[720, 90], [360, 60]], strip: [[380, 207, 330], [390, 98, 280]] },
  games: { wall: [[140, 100], [375, 110]], floor: [150], table: [[400, 233]], strip: [[150, 262, 210], [400, 238, 130]] },
  cinema: { wall: [[52, 120], [500, 120]], strip: [[150, 208, 250], [90, 45, 370]], floor: [70, 480] },
  gym: { wall: [[215, 120], [425, 120]], strip: [[14, 72, 160], [330, 266, 140]], floor: [245] },
  bedroom: { table: [[172, 215], [488, 215]], wall: [[172, 140], [488, 140]], strip: [[215, 118, 230], [214, 270, 230]], floor: [132, 530] },
  baby: { table: [[388, 214]], wall: [[340, 110], [500, 120]], strip: [[172, 262, 165], [364, 268, 92]], floor: [150, 350] },
  kids: { table: [[402, 213]], wall: [[320, 120], [430, 120]], strip: [[76, 270, 250], [70, 200, 250]], floor: [355] },
  teen: { desk: [[215, 220]], table: [[215, 220]], wall: [[330, 110], [500, 60]], strip: [[-8, 52, 560], [36, 226, 190]], floor: [300] },
  guest: { table: [[189, 227]], wall: [[180, 130], [440, 120]], strip: [[238, 270, 230]], floor: [145] },
  bathroom: { wall: [[268, 104], [384, 104]], strip: [[266, 214, 122], [2, 160, 545]], table: [[270, 206]], floor: [215] },
  toilet: { wall: [[165, 100], [292, 90]], strip: [[2, 172, 360]], table: [[165, 256]], floor: [150] },
  laundry: { wall: [[230, 110], [330, 120]], strip: [[20, 131, 200]], table: [[190, 168]], floor: [285] },
  hall: { wall: [[162, 110], [265, 110]], table: [[238, 205]], strip: [[14, 238, 145]], floor: [262] },
  corridor: { table: [[162, 214]], wall: [[118, 110], [378, 110]], strip: [[145, 272, 150]], floor: [372, 118] },
  garage: { wall: [[985, 60], [1075, 110]], strip: [[692, 40, 290]], floor: [1070], table: [[1060, 236]] },
  workshop: { wall: [[250, 110], [380, 110]], strip: [[20, 164, 210], [395, 150, 120]], desk: [[215, 217]], table: [[215, 217]], floor: [250] },
  cellar: { wall: [[700, 110], [960, 60]], strip: [[592, 44, 480]], floor: [705], table: [[630, 160]] },
  attic: { wall: [[262, 90], [560, 90]], strip: [[20, 92, 640]], floor: [255], table: [[210, 262]] },
  loft: { wall: [[410, 215], [800, 215]], strip: [[339, 140, 530]], floor: [560, 780], table: [[706, 222]] },
  facade: { outdoor: [[187, 166], [339, 166], [94, 166], [432, 166]], wall: [[187, 166], [339, 166]], strip: [[190, 134, 146]] },
  garden: { outdoor: [[236], [318], [480], [150]] },
  pool: { outdoor: [[250], [470], [180]] },
  terrace: { outdoor: [[112], [430], [230]] },
  balcony: { outdoor: [[105], [440], [235]], strip: [[-40, 52, 630]] },
  veranda: { outdoor: [[120], [440]], floor: [170, 345] },
};
const haBlend = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(Number.parseInt(a.slice(i, i + 2), 16) * (1 - t) + Number.parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;
export const HA_WARM = "#ffd76a";
const HA_OFF = "#d9d2c0";
const HA_METAL = "#6a7480";

// One drawing's lamps: a gradient each, numbered so that no two share one.
const haLampArt = () => {
  let n = 0;
  const fade = (attrs, c, b) => {
    const id = `lamp${n++}`;
    return [id, `<defs><${attrs[0]}Gradient id="${id}"${attrs[1]}><stop stop-color="${c}" stop-opacity="${(0.25 + 0.55 * b).toFixed(2)}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></${attrs[0]}Gradient></defs>`];
  };
  const halo = (x, y, r, { b, c }) => {
    if (!b) return "";
    const [id, def] = fade(["radial", ""], c, b);
    return `${def}<circle cx="${haR(x)}" cy="${haR(y)}" r="${r}" fill="url(#${id})"/>`;
  };
  const beam = (x, y, w, h, dx, { b, c }) => {
    if (!b) return "";
    const [id, def] = fade(["linear", ' x2="0" y2="1"'], c, b * 0.8);
    return `${def}<path d="M${haR(x - 6)} ${haR(y)}h12L${haR(x + dx + w)} ${haR(y + h)}H${haR(x + dx - w)}Z" fill="url(#${id})"/>`;
  };
  const shade = ({ b, c }) => (b ? haBlend(c, "#ffffff", 0.45) : HA_OFF);
  const edge = 'stroke="#b9a98a" stroke-width="1"';
  // From the ceiling: `y` the ceiling, `low` how far under it they hang (the name of the room is written there)
  const rod = (x, y, to) => (to > y ? `<path d="M${haR(x)} ${haR(y)}V${haR(to)}" stroke="#3d4854" stroke-width="2.4"/>` : "");
  return {
    ceiling: (x, y, l) => `${halo(x, y + 14, 104, l)}${rod(x, l.top, y)}<path d="M${haR(x - 33)} ${haR(y)}h66q-4 17 -33 17t-33 -17Z" fill="${shade(l)}" ${edge}/><rect x="${haR(x - 9)}" y="${haR(y - 4)}" width="18" height="5" fill="#8b97a3"/>`,
    pendant: (x, y, l) => `${halo(x, y + 40, 72, l)}${rod(x, l.top, y + 14)}<path d="M${haR(x - 20)} ${haR(y + 36)}q1 -21 20 -22q19 1 20 22Z" fill="${l.b ? "#e07b2f" : "#8f6a50"}"/><ellipse cx="${haR(x)}" cy="${haR(y + 36)}" rx="20" ry="4.5" fill="${shade(l)}"/>`,
    spot: (x, y, l) => `${beam(x, y + 11, 32, 138, 0, l)}<path d="M${haR(x - 9)} ${haR(y)}h18l-2.500 11h-13Z" fill="#cfd6de" stroke="#8b97a3"/><ellipse cx="${haR(x)}" cy="${haR(y + 11)}" rx="6.500" ry="2.500" fill="${shade(l)}"/>`,
    floor: (x, _, l) => `${halo(x, 146, 86, l)}<path d="M${haR(x)} 158V274" stroke="${HA_METAL}" stroke-width="4"/><ellipse cx="${haR(x)}" cy="275" rx="18" ry="4" fill="${HA_METAL}"/><path d="M${haR(x - 16)} 122h32l14 39h-60Z" fill="${shade(l)}" ${edge}/>`,
    table: (x, y, l) => `${halo(x, y - 40, 56, l)}<path d="M${haR(x - 8)} ${y}q-4 -11 8 -18q12 7 8 18Z" fill="#2aa79a"/><path d="M${haR(x)} ${y - 16}v-6" stroke="${HA_METAL}" stroke-width="4"/><path d="M${haR(x - 10)} ${y - 44}h20l8 23h-36Z" fill="${shade(l)}" ${edge}/>`,
    desk: (x, y, l) => `${beam(x - 34, y - 42, 30, 42, 0, l)}<path d="M${haR(x - 11)} ${y - 1}h22M${haR(x)} ${y - 1}l11 -30l-38 -19" fill="none" stroke="${HA_METAL}" stroke-width="3.600" stroke-linejoin="round" stroke-linecap="round"/><path d="M${haR(x - 22)} ${y - 55}l-20 8l7 12q12 -1 20 -11Z" fill="${l.b ? "#e07b2f" : "#8f6a50"}"/>`,
    wall: (x, y, l) => `${halo(x, y - 6, 50, l)}<rect x="${haR(x - 3.500)}" y="${y - 6}" width="7" height="17" rx="3" fill="#8b97a3"/><path d="M${haR(x - 12)} ${y - 17}h24l-5 16h-14Z" fill="${shade(l)}" ${edge}/>`,
    outdoor: (x, y, l) => (y == null ? `${halo(x, 210, 46, l)}<path d="M${haR(x)} 276V222" stroke="#2a323d" stroke-width="4.500"/><path d="M${haR(x - 10)} 201h20l-4 20h-12Z" fill="${shade(l)}" stroke="#2a323d" stroke-width="2"/><path d="M${haR(x - 13)} 202L${haR(x)} 192L${haR(x + 13)} 202Z" fill="#2a323d"/>` : `${halo(x, y, 44, l)}<path d="M${haR(x - 7)} ${y - 8}h14l-3 17h-8Z" fill="${shade(l)}" stroke="#2a323d" stroke-width="1.600"/><path d="M${haR(x - 9)} ${y - 8}L${haR(x)} ${y - 15}L${haR(x + 9)} ${y - 8}Z" fill="#2a323d"/>`),
    strip: (x, y, l) => {
      const id = `lamp${n++}`;
      const glow = l.b ? `<defs><filter id="${id}" x="-20%" y="-900%" width="140%" height="1900%"><feGaussianBlur stdDeviation="9"/></filter></defs><rect x="${haR(x)}" y="${y - 6}" width="${haR(l.w)}" height="16" fill="${l.c}" opacity="${(0.35 + 0.5 * l.b).toFixed(2)}" filter="url(#${id})"/>` : "";
      return `${glow}<rect x="${haR(x)}" y="${y}" width="${haR(l.w)}" height="4" rx="2" fill="${l.b ? haBlend(l.c, "#ffffff", 0.5) : "#a9b0b8"}"/>`;
    },
    string: (x, y, l) => {
      const step = l.w / 3;
      const bulbs = Array.from({ length: 12 }, (_, i) => {
        const at = (i + 0.5) / 4;
        return [x + at * step, y + 88 * (at % 1) * (1 - (at % 1))];
      });
      return `<path d="M${haR(x)} ${haR(y)}${`q${haR(step / 2)} 44 ${haR(step)} 0`.repeat(3)}" fill="none" stroke="#3b4a3a" stroke-width="1.800"/>${bulbs.map(([bx, by]) => `${l.b ? `<circle cx="${haR(bx)}" cy="${haR(by + 6)}" r="13" fill="${l.c}" opacity="${(0.12 + 0.2 * l.b).toFixed(2)}"/>` : ""}<ellipse cx="${haR(bx)}" cy="${haR(by + 6)}" rx="4.500" ry="6.500" fill="${shade(l)}"/>`).join("")}`;
    },
  };
};

/**
 * The lamps of a room, each `{ k, b, c }`: its kind, its light (0 off, to 1) and its colour. `view`: the part of the room
 * seen, `{ x, w, top }`, its ceiling at `top`; `low`: how far under it the lamps of the ceiling hang.
 */
export const haLamps = (type, lamps, view, low = 0) => {
  const art = haLampArt();
  const places = HA_SPOTS[type] || {};
  const count = {};
  const total = (kinds) => lamps.filter((l) => kinds.includes(l.k)).length;
  const above = ["ceiling", "pendant", "spot"];
  const over = total(above);
  let hung = 0;
  const y = view.top + low;
  // Several spots hang from one rail when the ceiling itself is hidden
  const rail = low && total(["spot"]) ? `<path d="M${haR(view.x + view.w * 0.04)} ${haR(y)}h${haR(view.w * 0.92)}" stroke="#8b97a3" stroke-width="4"/>` : "";
  const drawn = lamps.map((lamp) => {
    const { k } = lamp;
    const l = { ...lamp, c: lamp.c || HA_WARM, top: view.top };
    const i = (count[k] = (count[k] ?? -1) + 1);
    if (above.includes(k)) return art[k](view.x + (view.w * (hung++ + 0.5)) / over, y, l);
    if (k === "string") return art.string(view.x, y + 6 + i * 26, { ...l, w: view.w });
    const own = places[k === "desk" && !places.desk ? "table" : k];
    const at = own?.[i];
    if (k === "strip") {
      const [x, sy, w] = at || [view.x + view.w * 0.06, view.top + low + 6 + i * 14, view.w * 0.88];
      return art.strip(x, sy, { ...l, w });
    }
    if (at != null) return Array.isArray(at) ? art[k](at[0], at[1], l) : art[k](at, 0, l);
    // More of them than the furniture holds: along the room
    const x = view.x + view.w * [0.5, 0.2, 0.8, 0.35, 0.65, 0.08, 0.92][(i - (own?.length || 0)) % 7];
    if (k === "wall") return art.wall(x, 120, l);
    if (k === "table" || k === "desk") return `<path d="M${haR(x - 20)} 236h40M${haR(x - 14)} 238v40M${haR(x + 14)} 238v40" stroke="#8c5526" stroke-width="5" stroke-linecap="round"/>${art[k](x, 234, l)}`;
    return art[k](x, k === "outdoor" ? null : 0, l);
  });
  return rail + drawn.join("");
};

/** The light the lamps leave in the room: what is dimmed, and the colour on the walls. */
export const haLight = (lamps, w, h, night) => {
  const on = lamps.filter((l) => l.b);
  const most = on.reduce((a, l) => Math.max(a, l.b), 0);
  const veil = on.length ? (night ? 0.24 : 0.08) * (1 - most) : night ? 0.3 : 0.1;
  const main = on.filter((l) => l.c && l.c !== HA_WARM).sort((a, b) => b.b - a.b)[0];
  const cold = main?.c === "#cfe4ff";
  const wash = main ? (cold ? 0.1 : night ? 0.3 : 0.17) * (0.35 + 0.65 * main.b) * (0.4 + (0.6 * on.filter((l) => l.c === main.c).length) / on.length) : 0;
  const rect = (c, o) => (o > 0.005 ? `<rect width="${haR(w)}" height="${haR(h)}" fill="${c}" opacity="${o.toFixed(2)}"/>` : "");
  return rect("#1b3358", veil) + (main ? rect(main.c, wash) : "");
};
