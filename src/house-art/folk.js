// ── Who is in a room ──
// Someone where a sensor sees motion, or where someone known is: a cook in the kitchen, a gardener in the garden… The figures
// are those of ha-seasons (folk-figure.js).
import { hf } from "./folk-head.js";
import { hfFigure } from "./folk-figure.js";
import { HF_THINGS } from "./folk-things.js";
import { haR } from "./scenery.js";

const hfAt = (x, y, art, turn = 0, size = 1) => hf`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${String(size)})">${art}</g>`;
// In the hand at the right, in the one at the left, between the two: the thing, how far from it, turned, its size
const hfR = (thing, dx = 0, dy = 0, turn, size) => (r) => hfAt(r[0] + dx, r[1] + dy, HF_THINGS[thing], turn, size);
const hfL = (thing, dx = 0, dy = 0, turn, size) => (_, l) => hfAt(l[0] + dx, l[1] + dy, HF_THINGS[thing], turn, size);
const hfB = (thing, dy = 0, turn, size) => (r, l) => hfAt((r[0] + l[0]) / 2, (r[1] + l[1]) / 2 + dy, HF_THINGS[thing], turn, size);
const hfAll = (...list) => (...hands) => list.map((f) => f(...hands)).join("");

const HF_FRONT = [[-6, -60], [-6, -60]];
const HF_SKINS = ["#f3d0ae", "#e0ae84", "#c4875a", "#9a6038", "#6e4226"];
const HF_HAIR = ["#1a1410", "#3a2416", "#6a3a1a", "#b0702a", "#d8b060", "#2a2a2a", "#8a8a8a"];
const hfRole = (top, bottom, skin, hair, more) => ({ top, bottom, skin: HF_SKINS[skin], hair: HF_HAIR[hair], ...more });
// What someone does in each kind of room, and who does it when nobody known is there. `x`: where, in parts of the width.
const HF_ROLES = {
  living: hfRole("#2aa79a", "#3a4a6a", 1, 2, { x: 0.57, style: "long", pose: HF_FRONT, hold: hfB("book") }),
  lounge: hfRole("#7a4a9a", "#3a3a4a", 0, 6, { style: "bald", beard: "#d8d8d8", collar: "#f2f0ea", pose: [[-4, -64], [-7, -52]], hold: hfR("mug") }),
  open_plan: hfRole("#e0703a", "#3a4a6a", 1, 1, { x: 0.32, style: "ponytail", apron: "#f4f2ee", pose: HF_FRONT, hold: hfB("dish", -1) }),
  kitchen: hfRole("#f4f2ee", "#3a4456", 1, 1, { hat: "chef", apron: "#e5484d", pose: [[8, -60], [6, -74]], hold: hfAll(hfR("pan", 4, -1), hfL("spoon", 0, 0, -14)) }),
  dining: hfRole("#c83a5a", "#2a2a3a", 2, 0, { x: 0.7, style: "bun", dress: -20, pose: HF_FRONT, hold: hfB("dish", -1) }),
  office: hfRole("#5b8fd0", "#2a3040", 3, 0, { x: 0.33, beard: "#1a1410", collar: "shirt", pose: HF_FRONT, hold: hfB("laptop") }),
  games: hfRole("#f2802a", "#2a3a5a", 0, 3, { x: 0.6, kind: "child", pose: [[-5, -56], [-5, -56]], hold: hfB("pad") }),
  cinema: hfRole("#7a3fb8", "#2a2a3a", 3, 0, { x: 0.74, kind: "child", style: "curly", pose: [[-7, -54], [-2, -52]], hold: hfB("popcorn", -3, 0, 1.15) }),
  gym: hfRole("#e5484d", "#23272e", 2, 1, { sleeves: "bare", shoes: "#f2f5fb", pose: [[6, -106], [3, -54]], hold: hfAll(hfR("dumbbell"), hfL("dumbbell")) }),
  bedroom: hfRole("#8fb4e8", "#8fb4e8", 0, 4, { style: "wavy", collar: "shirt", shoes: "#f2a5b8", pose: HF_FRONT, hold: hfB("pillow", 0, -8, 1.15) }),
  baby: hfRole("#e8a0b8", "#4a5a7a", 1, 2, { style: "ponytail", pose: [[6, -72], [-4, -58]], hold: hfAll(hfR("bottle", 0, 0, 24, 1.2), hfL("teddy")) }),
  kids: hfRole("#ffc83c", "#e5484d", 0, 4, { kind: "child", style: "braids", dress: -22, pose: [[-5, -54], [-5, -54]], hold: hfB("teddy") }),
  teen: hfRole("#2b3342", "#4a6a9a", 2, 1, { size: 0.92, style: "wavy", shoes: "#e5484d", pose: [[9, -66], [-12, -52]], hold: (_, __, head) => hfAt(4, -56, HF_THINGS.guitar) + hfAt(0, head.y, HF_THINGS.headphones, 0, haR((head.rx / 5.3) * 8) / 10) }),
  guest: hfRole("#c8a05a", "#3a4a5a", 4, 0, { coat: -34, scarf: "#2f80ed", pose: ["wave", [4, -42]], hold: hfL("suitcase", 0, 1) }),
  bathroom: hfRole("#f4f6fb", "#f4f6fb", 1, 2, { style: "covered", hat: "towel", coat: -22, belt: "#9fd6ff", shoes: "#f2a5b8", pose: [[-3, -66], [-1, -56]], hold: hfAll(hfR("toothbrush", 0, 0, -24), hfL("duck", 0, 0, 0, 1.1)) }),
  toilet: hfRole("#6a8a5a", "#5a4a3a", 0, 2, { beard: "#6a3a1a", pose: [[-3, -62], [5, -44]], hold: hfAll(hfR("newspaper", -4, -2), hfL("paper", 0, -2)) }),
  laundry: hfRole("#f2b12a", "#3a5a8a", 3, 0, { style: "curly", pose: [[0, -56], [0, -56]], hold: hfB("basket", 0, 0, 1.1) }),
  hall: hfRole("#2f5a8a", "#2a2a3a", 1, 2, { style: "long", coat: -26, hat: "beret", scarf: "#e5484d", pose: [[5, -66], [4, -46]], hold: hfAll(hfR("keys", 0, 1, 0, 1.2), hfL("umbrella")) }),
  corridor: hfRole("#43a047", "#2a3a5a", 2, 1, { kind: "child", pose: ["up", "out"], hold: hfR("plane", 2, -2, -14) }),
  garage: hfRole("#2f6fb0", "#2f6fb0", 1, 1, { x: 0.8, hat: "cap", hatColor: "#e5484d", belt: "#23272e", collar: "#e8edf4", pose: [[7, -70], "hip"], hold: hfR("wrench", 0, 0, 14, 1.2) }),
  workshop: hfRole("#c8503a", "#3a4a6a", 0, 3, { beard: "#b0702a", apron: "#8a5a30", pose: [[7, -72], [5, -52]], hold: hfAll(hfR("hammer", 0, 0, 14, 1.2), hfL("plank", 0, 0, 4)) }),
  cellar: hfRole("#23272e", "#23272e", 2, 0, { x: 0.52, style: "bun", collar: "#f4f2ee", apron: "#7a1f34", pose: [[6, -68], [4, -58]], hold: hfAll(hfR("glass", 0, -6, 0, 1.25), hfL("wine", 0, 0, 0, 1.1)) }),
  // Under the slope of the roof
  attic: hfRole("#8a9a4a", "#4a3a2a", 4, 0, { x: 0.645, size: 0.68, pose: [[0, -58], [0, -58]], hold: hfB("box", 0, 0, 1.1) }),
  facade: hfRole("#2f80ed", "#23324a", 3, 0, { hat: "cap", hatColor: "#1a4c94", pose: [[-3, -58], "wave"], hold: hfR("parcel", -4) }),
  garden: hfRole("#5fae5c", "#5a7096", 1, 2, { x: 0.56, hat: "straw", style: "braids", shoes: "#2f6a3a", pose: [[7, -52], [5, -60]], hold: hfAll(hfR("can", 2, 4, 6), hfL("flower", 0, -2, -8, 1.2)) }),
  pool: hfRole("#43c0d8", "#f2802a", 0, 3, { kind: "child", sleeves: "bare", shoes: "#ffd23c", pose: ["wave", "up"], hold: () => HF_THINGS.buoy }),
  terrace: hfRole("#e8edf4", "#4a5a7a", 2, 1, { apron: "#23272e", beard: "#3a2416", pose: [[8, -72], "hip"], hold: hfR("tongs", 0, 0, 14, 1.25) }),
  balcony: hfRole("#e0703a", "#3a4a6a", 0, 4, { style: "ponytail", pose: [[-9, -87], [-9, -87]], hold: (r, l, head) => hfAt((r[0] + l[0]) / 2, head.y, HF_THINGS.binoculars, 0, haR((head.rx / 5.3) * 8.5) / 10) }),
  veranda: hfRole("#9a6ab8", "#5a4a6a", 1, 6, { style: "bun", dress: -14, scarf: "#f2d27a", pose: [[-3, -54], [-3, -54]], hold: hfB("pot", 0, 0, 1.15) }),
};

// Someone known, with the hair, the skin and the clothes of their drawn face (house-card/people.js)
const HF_LOOKS = {
  man: { skin: "#f6c9a4", hair: "#573622", top: "#2f80ed", beard: "#573622" },
  woman: { skin: "#f3bd97", hair: "#a4502a", top: "#e5484d", style: "long" },
  boy: { skin: "#c98d62", hair: "#2b2320", top: "#43a047", style: "curly", kind: "child" },
  girl: { skin: "#fbd7b8", hair: "#e0a83e", top: "#f5a623", style: "braids", kind: "child" },
  grandfather: { skin: "#f0c5a0", hair: "#b4bac4", top: "#7f77dd", style: "bald", beard: "#d8dce4" },
  grandmother: { skin: "#dba67c", hair: "#d3d7df", top: "#00a3a3", style: "bun" },
};
const HF_SKIRTS = new Set(["woman", "girl", "grandmother"]);

const hfDressed = (role, look) => {
  if (!Object.hasOwn(HF_LOOKS, look ?? "")) return role;
  const own = HF_LOOKS[look];
  const { style, beard, kind, dress, ...rest } = role;
  return {
    ...rest,
    ...own,
    // A towel hides the hair; overalls, pyjamas and a bathrobe stay in one colour
    style: role.style === "covered" ? "covered" : own.style,
    top: role.top === role.bottom ? role.top : own.top,
    ...(dress != null && HF_SKIRTS.has(look) ? { dress } : {}),
  };
};

/** Someone in a room `w` wide and 118 high, smaller in a narrow one, as its furniture. `look`: who; `lit`: a lamp is on; `aside`: a robot is on its base at the right. */
export const hfFolk = (type, w, { look, night, lit, aside }) => {
  const role = HF_ROLES[type] || HF_ROLES.living;
  const who = hfDressed(role, look);
  const { defs, art } = hfFigure(who, night && !lit);
  // At least half their width from the wall, and clear of the base of a robot when they can be
  const x = Math.min(Math.max(w * Math.min(role.x ?? 0.72, aside ? 0.57 : 1), 24), w - 24);
  return `<defs>${defs}</defs><g transform="translate(${haR(x)} 114) scale(${((who.kind ? 0.64 : 0.8) * (role.size ?? 1) * Math.min(1, w / 130)).toFixed(3)})"><ellipse rx="17" ry="3.500" fill="#000" opacity=".25"/>${art}</g>`;
};
