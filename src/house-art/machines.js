// ── The screens and the appliances of a room ──
// A television as it is, on or off, and the appliances at work. Those the room already has are lit in place; a washing
// machine in a bathroom or a garage is stood there.
import { haR } from "./scenery.js";

export const HA_MACHINES = ["washer", "dryer", "dishwasher", "oven", "hob", "microwave", "coffee"];
// The screens that are part of a drawing: `[x, y, width, height]`
const HA_SCREENS = { games: [408, 146, 104, 66], cinema: [148, 68, 252, 133], teen: [45, 140, 112, 63] };
// Where a television stands: its middle, its foot; without a place, at the right of what is seen
const HA_TV_AT = { living: 440, lounge: 262, kitchen: 262, dining: 176, bedroom: 566, baby: 330, kids: 366, guest: 420, office: 60, gym: 268 };
// The drums and the doors that are part of a drawing
const HA_IN_PLACE = {
  kitchen: { dishwasher: [76, 239, 48], oven: [368, 243, 46] },
  cellar: { washer: [630, 241, 34] },
  laundry: { washer: [63.5, 235, 40], dryer: [153.5, 235, 40] },
};

const haShow = (x, y, w, h, id) => {
  const k = w / 100;
  const at = (px, py) => `${haR(x + px * k)} ${haR(y + (py * h) / 60)}`;
  return `<clipPath id="${id}"><rect x="${haR(x)}" y="${haR(y)}" width="${haR(w)}" height="${haR(h)}"/></clipPath><g clip-path="url(#${id})"><rect x="${haR(x)}" y="${haR(y)}" width="${haR(w)}" height="${haR(h)}" fill="#58b7f5"/><circle cx="${haR(x + 76 * k)}" cy="${haR(y + h * 0.27)}" r="${haR(8 * k)}" fill="#ffd34d"/><path d="M${at(-4, 60)}L${at(24, 24)}L${at(42, 44)}L${at(60, 20)}L${at(104, 60)}Z" fill="#7a5bd0"/><path d="M${at(0, 60)}V${haR(y + h * 0.78)}Q${at(30, 36)} ${at(58, 48)}T${at(100, 42)}V${haR(y + h)}Z" fill="#3fae6a"/></g>`;
};

/** `tv`: null without one, else on or off. `run`: the appliances at work. `view`: what is seen of the room. */
export const haMachines = (type, { tv = null, run = [] }, view, night) => {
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
  let extra = 0;
  for (const kind of run) {
    const at = HA_IN_PLACE[type]?.[kind];
    if (at) {
      o += `<circle cx="${at[0]}" cy="${at[1]}" r="${at[2]}" fill="${kind === "oven" ? "#ff9a3d" : "#35c5f0"}" opacity=".22"/>`;
      if (kind === "washer" || kind === "dryer") o += haTurn(at[0], at[1], at[2] - 13);
    } else if (["washer", "dryer", "dishwasher"].includes(kind)) {
      const x = view.x + view.w * (type === "bathroom" ? 0.72 : 0.62) - extra++ * 74;
      o += `<ellipse cx="${haR(x)}" cy="279" rx="38" ry="4" fill="#000" opacity=".2"/><rect x="${haR(x - 33)}" y="202" width="66" height="75" rx="5" fill="#f4f6f9" stroke="#b9c4ce"/><path d="M${haR(x - 33)} 217h66" stroke="#b9c4ce"/><rect x="${haR(x + 5)}" y="206" width="20" height="7" rx="1.500" fill="#1a212c"/><path d="M${haR(x + 8)} 209.500h9" stroke="#35c5f0" stroke-width="2"/><circle cx="${haR(x - 22)}" cy="209.500" r="3.500" fill="#8b97a3"/>`;
      o += kind === "dishwasher" ? `<rect x="${haR(x - 25)}" y="223" width="50" height="44" rx="4" fill="#2c3f52"/><rect x="${haR(x - 22)}" y="226" width="44" height="38" rx="3" fill="#bfe3f7"/><path d="M${haR(x - 14)} 260v-18M${haR(x - 5)} 260v-18M${haR(x + 4)} 260v-18M${haR(x + 13)} 260v-18" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M${haR(x - 18)} 231l5 7M${haR(x - 5)} 230l5 7M${haR(x + 9)} 231l5 7" stroke="#4aa3e0" stroke-width="2" stroke-linecap="round"/>` : `<circle cx="${haR(x)}" cy="246" r="24" fill="#4d5a66"/><circle cx="${haR(x)}" cy="246" r="19" fill="${kind === "dryer" ? "#ffe0b0" : "#8fd3f7"}"/><path d="M${haR(x - 14)} 252q7 -13 15 -5t12 -4q1 14 -13 17q-10 0 -14 -8Z" fill="#e0503a"/>${haTurn(x, 246, 21)}`;
    }
  }
  return o;
};
// Turning: two arrows around a drum
const haTurn = (x, y, r) => `<g fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M${haR(x - r * 0.75)} ${haR(y - r * 0.35)}A${haR(r * 0.83)} ${haR(r * 0.83)} 0 0 1 ${haR(x + r * 0.6)} ${haR(y - r * 0.57)}l-1 -7m1 7l-7 0"/><path d="M${haR(x + r * 0.75)} ${haR(y + r * 0.35)}A${haR(r * 0.83)} ${haR(r * 0.83)} 0 0 1 ${haR(x - r * 0.6)} ${haR(y + r * 0.57)}l1 7m-1 -7l7 0"/></g>`;
