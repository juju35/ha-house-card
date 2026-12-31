// ── Where the rooms stand ──
import { hmPlan } from "../house-art/house.js";
import { HC_UPSTAIRS } from "./room-types.js";

// The width of the picture and of its walls, the height of a level, how many rooms side by side.
const HC_SIZES = {
  wide: { w: 800, x0: 96, x1: 704, rh: 136, per: 5 },
  terrace: { w: 800, x0: 96, x1: 566, rh: 136, per: 3 },
  narrow: { w: 390, x0: 22, x1: 368, rh: 112, per: 3 },
  // A phone: see hcLow
  phone: { w: 390, x0: 22, x1: 368, rh: 112, per: 3, sky: 12 },
  mini: { w: 4800, x0: 4090, x1: 4510, rh: 128, per: 4 },
};
const HC_YARDS = { wide: { w: 800, h: 120, per: 4 }, narrow: { w: 390, h: 104, per: 2 }, phone: { w: 390, h: 104, per: 2 } };
// On a phone the floors share this height, within these two: the house of one or two floors keeps its own, a taller one leaves
// room under it for what is read there.
// Beside the lists of a phone on its side, as much more as the screen has, up to `tall`.
const HC_FLOORS = { all: 312, least: 78, most: 112, tall: 140 };
const hcLow = (rows) => Math.max(HC_FLOORS.least, Math.min(HC_FLOORS.most, Math.floor(HC_FLOORS.all / rows))) - HC_FLOORS.most;

// `list` in rows of `per` at most, as even as possible.
const hcRows = (list, per) => {
  const rows = Math.ceil(list.length / per);
  return Array.from({ length: rows }, (_, r) => list.slice(Math.round((r * list.length) / rows), Math.round(((r + 1) * list.length) / rows)));
};

// The rooms of the house by floor, the highest first. Without any floor in Home Assistant, the bedrooms go upstairs when
// one level would not do.
const hcFloors = (rooms, per) => {
  const known = rooms.some((r) => r.level != null);
  const split = !known && rooms.length > per;
  const levels = new Map();
  for (const room of rooms) {
    const level = known ? (room.level ?? 0) : split && HC_UPSTAIRS.has(room.type) ? 1 : 0;
    if (!levels.has(level)) levels.set(level, []);
    levels.get(level).push(room.id);
  }
  return [...levels.entries()].sort((a, b) => b[0] - a[0]).map(([, ids]) => ids);
};

/** The plan of the house (null without a room), and the rows of places outside, under it. `short`: a building without its other floors;
 * `rise`: for the house to fill the screen, the sky it has more over it, or what each floor and row outside is lower by. */
export const hcLayout = (rooms, mode, look = "juju35", short = false, rise = 0) => {
  const at = (place) => rooms.filter((r) => r.place === place);
  const outside = at("outside");
  // A building stands in a street: the garden goes under it
  const beside = mode === "wide" && outside.length === 1 && look !== "apartment";
  const size = HC_SIZES[beside ? "terrace" : mode];
  // One attic under the roof, the others on the top floor; only the first kind of house has its roof open
  const attics = at("attic");
  const [loft, ...more] = look === "juju35" ? attics : [null, ...attics];
  const house = hcFloors([...more.map((r) => ({ ...r, level: 99 })), ...at("house")], size.per);
  const floors = [...house.flatMap((ids) => hcRows(ids, size.per).map((row) => ({ rooms: row }))), ...hcFloors(at("basement"), size.per).flatMap((ids) => hcRows(ids, size.per).map((row) => ({ under: true, rooms: row })))];
  const open = HC_YARDS[mode];
  const rows = open && !beside ? hcRows(outside, open.per) : [];
  const count = floors.length + rows.length || 1;
  const least = hcLow(count);
  const grown = Math.min(Math.floor(Math.max(0, rise) / count), HC_FLOORS.tall - HC_FLOORS.most - least);
  const low = mode === "phone" ? least + grown : Math.min(0, rise);
  const air = Math.max(0, rise) - (mode === "phone" ? grown * count : 0);
  const yards = rows.map((row) => ({ w: open.w, h: open.h + low, ids: row.map((r) => r.id) }));
  if (!floors.length) {
    // Only an attic: it is then a room like another
    if (!loft) return { plan: null, yards };
    floors.push({ rooms: [loft.id] });
  }
  const plan = hmPlan({ ...size, rh: size.rh + low, air, look, short, floors, loft: floors[0].rooms[0] === loft?.id ? null : loft?.id, yard: beside ? { id: outside[0].id, x: 580, w: 212, h: 128 } : null });
  return { tall: size.rh + low, plan: { ...plan, key: JSON.stringify([look, mode, short, rise, beside, floors.map((f) => [f.under, f.rooms.length])]) }, yards };
};
