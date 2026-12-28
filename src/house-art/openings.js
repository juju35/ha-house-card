// ── The windows, the doors, the shutters ──
// Each opening of a room as it is: its kind, open or not, and how far each of its covers is down. The measures are those
// of the rooms: the floor is at 280.
import { haR } from "./scenery.js";
import { haPane } from "./weather.js";
import { HR_STATE, hrC, hrE, hrL, hrN, hrP, hrR, hrU } from "./house-kit.js";

/** What is glazed, what stands on the floor, what covers them. */
export const HA_OPENINGS = ["window", "window_single", "bay", "french", "french_single", "roof", "entry", "inner", "garage", "gate"];
export const HA_COVERINGS = ["roller", "swing", "venetian", "shade", "curtains", "awning"];
const HA_TALL = new Set(["bay", "french", "french_single", "entry", "inner", "garage", "gate"]);
export const haTall = (kind) => HA_TALL.has(kind);

const HA_MIST = "#d8efff";
const haClip = (shape, art, id) => `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${art}</g>`;
// What is seen through a glass
const haOutThere = (x, y, w, h, shine) => {
  const [sx, sy, k] = [x + w * 0.72, y + Math.min(h * 0.24, 26), Math.min(w, h)];
  const sky = HR_STATE.weather ? haPane(HR_STATE.weather, x, y, w, Math.min(h, w)) : `<g class="h-day">${hrC(sx, sy, k * 0.1, "#ffc02e")}${hrE(x + w * 0.32, y + Math.min(h * 0.26, 30), w * 0.16, 4.5, "#fff")}</g><g class="h-night">${hrC(sx, sy, k * 0.09, "#fff4c9")}${[[0.15, 0.12], [0.35, 0.3], [0.5, 0.1], [0.88, 0.4]].map(([a, b]) => hrC(x + w * a, y + h * b, 1.1, "#fff")).join("")}</g>`;
  return hrR(x, y, w, h, "#aedafe", 0, 'class="h-sky"') + sky + hrP(`M${x} ${y + h}v${-h * 0.34}q${w * 0.25} ${-h * 0.1} ${w * 0.5} ${-h * 0.02}t${w * 0.5} ${-h * 0.03}V${y + h}z`, "#8ccf6b", 'class="h-hill"') + hrP(`M${x} ${y + h}v${-h * 0.18}q${w * 0.3} ${-h * 0.08} ${w * 0.6} 0t${w * 0.4} ${-h * 0.02}V${y + h}z`, "#5ba83f", 'class="h-hill2"') + (shine ? hrP(`M${x + w * 0.1} ${y + h}L${x + w * 0.55} ${y}h${w * 0.14}L${x + w * 0.24} ${y + h}z`, "#fff", 'opacity=".2"') : "");
};
const haGlass = (x, y, w, h, shine = true) => haClip(`<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`, haOutThere(x, y, w, h, shine), `pane${haR(x)}`);
const haBreeze = (x, y, w) => hrL(`M${x} ${y}q${w * 0.25} -13 ${w * 0.5} 0t${w * 0.55} -3M${x + w * 0.12} ${y + 22}q${w * 0.22} -12 ${w * 0.45} 0t${w * 0.5} -3`, "#fff", 5, 'opacity=".95"');
// A sash swung into the room, from its hinge `e` to its edge `f`
const haSash = (e, f, y, b, d) => hrP(`M${e} ${y}L${f} ${y + d}V${b - d * 0.9}L${e} ${b}z`, HA_MIST, 'stroke="#fff" stroke-width="5"') + hrL(`M${e} ${y - 2}L${f} ${y + d - 2}V${b - d * 0.9 + 2}L${e} ${b + 2}`, "#8fa3b8", 1.2);

// The covers, `p` how far down or closed
const HA_COVER_ART = {
  roller: (x, y, w, h, p) => {
    const n = Math.round((h * p) / 9);
    const slats = hrN(n).map((i) => hrR(x, y + (i * h) / Math.round(h / 9), w, 9.2, "#eef2f6") + hrR(x, y + (i * h) / Math.round(h / 9) + 7.6, w, 1.5, "#93a0ae")).join("");
    return slats + (n ? hrR(x - 1, y + n * 9 - 1, w + 2, 4, "#7d8a98", 1) : "") + hrR(x - 7, y - 13, w + 14, 14, hrU("white"), 3) + hrR(x - 7, y - 1, w + 14, 2, "#000", 0, 'opacity=".16"');
  },
  swing: (x, y, w, h, p) => {
    const [fill, edge] = ["#2f8f86", "#1f6d66"];
    const leaf = (e, d) => {
      const f = e + d * (w / 2) * (p ? p : -0.62);
      const slant = p && p < 1 ? -9 : 0;
      const [top, foot] = [y - 2 + slant, y + h + 2 - slant];
      return hrP(`M${e} ${y - 2}L${f} ${top}V${foot}L${e} ${y + h + 2}z`, fill, `stroke="${edge}" stroke-width="2"`) + hrN(Math.max(0, Math.round(h / 11) - 1)).map((i) => hrL(`M${e + (f - e) * 0.16} ${y + 10 + i * 11}L${e + (f - e) * 0.86} ${y + 10 + i * 11}`, edge, 2.2, 'opacity=".75"')).join("");
    };
    return leaf(x - (p ? 0 : 5), 1) + leaf(x + w + (p ? 0 : 5), -1);
  },
  venetian: (x, y, w, h, p) => {
    const n = Math.round((h * p) / 6.5);
    const slats = hrN(n).map((i) => hrR(x + 1, y + i * 6.5 + 1, w - 2, 3.7, "#e9b977", 1) + hrR(x + 1, y + i * 6.5 + 4, w - 2, 1, "#8a5a28", 0, 'opacity=".6"')).join("");
    return slats + (n ? hrL(`M${x + w * 0.22} ${y}v${n * 6.5}M${x + w * 0.78} ${y}v${n * 6.5}`, "#fff", 1.4) + hrR(x, y + n * 6.5, w, 4, "#a9683a", 1) : "") + hrR(x - 3, y - 7, w + 6, 8, hrU("wood2"), 2);
  },
  shade: (x, y, w, h, p) => (p ? hrR(x + 1, y, w - 2, h * p, "#f2c9a8") + hrR(x + 1, y + h * p - 7, w - 2, 7, "#d99f76") : "") + hrR(x - 3, y - 7, w + 6, 9, "#c98f66", 4),
  curtains: (x, y, w, h, p, tall) => {
    const cw = w * (0.2 + 0.39 * p);
    const foot = y + h + (tall ? 0 : 14);
    const side = (e, d) => hrP(`M${e} ${y - 6}h${d * cw}V${foot}H${e}z`, "#e08a9b") + hrN(Math.max(2, Math.round(cw / 10))).map((i) => hrR(d > 0 ? e + i * 10 + 5 : e - i * 10 - 9, y - 6, 4, foot - y + 6, "#b95f73", 0, 'opacity=".45"')).join("");
    return side(x - 7, 1) + side(x + w + 7, -1) + hrR(x - 14, y - 11, w + 28, 5, hrU("wood2"), 2) + hrC(x - 14, y - 8.5, 5, "#a9683a") + hrC(x + w + 14, y - 8.5, 5, "#a9683a");
  },
  awning: (x, y, w, h, p) => {
    const d = 6 + h * 0.42 * p;
    const n = Math.round(w / 11);
    const s = w / n;
    return hrN(n).map((i) => hrP(`M${x + i * s} ${y}h${s}v${d}q${-s / 2} 9 ${-s} 0z`, i % 2 ? "#fff" : "#e2452a")).join("");
  },
};

const HA_OPENING_ART = {
  window: ({ x, y, w, h, open, cover, awning, frame }) => {
    const b = y + h;
    const q = w * 0.126 + 6;
    return [
      frame + haGlass(x, y, w, h) + awning + hrR(x + w / 2 - 2, y, 4, h, "#fff") + hrR(x, y + h * 0.42, w, 3, "#fff") + (open ? haBreeze(x + w * 0.1, y + h * 0.42, w * 0.8) : "") + cover + hrR(x - 9, b + 5, w + 18, 7, hrU("white"), 2) + hrR(x - 9, b + 11, w + 18, 2, "#000", 0, 'opacity=".14"'),
      open ? haSash(x, x - q, y, b, -9) + haSash(x + w, x + w + q, y, b, -9) : "",
    ];
  },
  // One sash, its hinges on the left
  window_single: ({ x, y, w, h, open, cover, awning, frame }) => {
    const b = y + h;
    return [
      frame + haGlass(x, y, w, h) + awning + hrR(x, y + h * 0.42, w, 3, "#fff") + (open ? haBreeze(x + w * 0.2, y + h * 0.42, w * 0.7) : hrR(x + w - 5, y + h * 0.5, 4, 14, "#8b97a3", 2)) + cover + hrR(x - 9, b + 5, w + 18, 7, hrU("white"), 2) + hrR(x - 9, b + 11, w + 18, 2, "#000", 0, 'opacity=".14"'),
      open ? haSash(x, x - w * 0.2 - 6, y, b, -9) : "",
    ];
  },
  bay: ({ x, y, w, h, open, cover, awning, frame }) => {
    const m = w / 2;
    const air = open ? haBreeze(x + m + 4, y + h * 0.35, m * 0.7) + haBreeze(x + m + 4, y + h * 0.6, m * 0.7) : "";
    const panels = open ? hrR(x + m * 0.12, y, m - 4, h, HA_MIST, 0, 'opacity=".35" stroke="#fff" stroke-width="5"') + hrR(x, y, m, h, "none", 0, 'stroke="#fff" stroke-width="5"') + hrR(x + m - 7, y + h * 0.48, 4, 26, "#66737f", 2) : hrR(x + m - 3, y, 6, h, "#fff") + hrR(x + m + 7, y + h * 0.48, 4, 26, "#66737f", 2);
    return [frame + haGlass(x, y, w, h, !open) + awning + air + cover + (cover && !open ? "" : panels) + hrR(x - 6, y + h, w + 12, 5, "#b9c4ce"), ""];
  },
  french: ({ x, y, w, h, open, cover, awning, frame }) => {
    const m = w / 2;
    const b = y + h;
    const leaves = open ? haBreeze(x + w * 0.12, y + h * 0.35, w * 0.7) : [0, 1].map((i) => hrR(x + i * m + 1.5, y + 1.5, m - 3, h - 3, "none", 0, 'stroke="#fff" stroke-width="5"') + hrR(x + i * m + 4, b - h * 0.24, m - 8, h * 0.24 - 4, "#eef2f5") + hrR(x + i * m + 4, y + h * 0.36, m - 8, 3, "#fff")).join("") + hrR(x + m - 1.5, y + h * 0.5, 4, 20, "#8b97a3", 2);
    return [frame + haGlass(x, y, w, h, !open) + awning + leaves + cover, open ? haSash(x, x - 13, y, b, -7) + haSash(x + w, x + w + 13, y, b, -7) : ""];
  },
  // One leaf, its hinges on the left
  french_single: ({ x, y, w, h, open, cover, awning, frame }) => {
    const b = y + h;
    const leaf = open ? haBreeze(x + w * 0.2, y + h * 0.35, w * 0.7) : hrR(x + 1.5, y + 1.5, w - 3, h - 3, "none", 0, 'stroke="#fff" stroke-width="5"') + hrR(x + 4, b - h * 0.24, w - 8, h * 0.24 - 4, "#eef2f5") + hrR(x + 4, y + h * 0.36, w - 8, 3, "#fff") + hrR(x + w - 7, y + h * 0.5, 4, 20, "#8b97a3", 2);
    return [frame + haGlass(x, y, w, h, !open) + awning + leaf + cover, open ? haSash(x, x - 17, y, b, -7) : ""];
  },
  roof: ({ x, y, w, h, open, cover, awning }) => {
    const s = w * 0.2;
    const [l, k] = [x, w - s];
    const b = y + h;
    const glass = haClip(`<path d="M${l + s} ${y}H${l + k + s}L${l + k} ${b}H${l}z"/>`, haOutThere(l, y, k + s, h, true) + awning + cover, `roof${haR(x)}`);
    return [
      hrP(`M${l + s - 6} ${y - 6}H${l + k + s + 6}L${l + k + 6} ${b + 6}H${l - 6}z`, hrU("wood2")) + glass,
      open ? hrP(`M${l + s * 0.5 - 4} ${y + h * 0.45}H${l + k + s * 0.5 + 4}L${l + k + s * 0.2 + 12} ${b + 18}H${l - 8}z`, HA_MIST, 'opacity=".8" stroke="#a9683a" stroke-width="6"') + haBreeze(l + k * 0.2, y + h * 0.28, k * 0.7) : "",
    ];
  },
  entry: (o) => [haDoor(o, "green", "#1b5c39", true), ""],
  inner: (o) => [haDoor(o, "white", "#c3ccd6", false), ""],
  // Its panels go up under its lintel
  garage: ({ x, y, w, h, open }) => {
    const n = 5;
    const s = h / n;
    const panes = Math.max(3, Math.round(w / 58));
    const panels = hrN(Math.round((1 - open) * n)).map((i) => hrR(x, y + i * s, w, s, "#aab6c2") + hrR(x, y + i * s, w, s - 2, hrU("white")) + hrN(panes).map((j) => hrR(x + 6 + (j * (w - 6)) / panes, y + i * s + 5, (w - 6) / panes - 6, s - 12, i ? "#dfe5ea" : "#9dcdf0", 1)).join("")).join("");
    return [hrR(x - 8, y - 9, w + 16, h + 9, hrU("steel"), 2) + haGlass(x, y, w, h, false) + panels, ""];
  },
  gate: ({ x, y, w, h, open }) => {
    const q = open ? 0.3 : 1;
    const c = "#3d4a57";
    const half = (w / 2 - 7) * q;
    const leaf = (e, d) => hrN(6).map((i) => hrR(e + (d * i * half) / 6 - (d < 0 ? 3 : 0), y + 12, 3, h - 12, c)).join("") + [y + 22, y + h - 14].map((v) => hrR(d > 0 ? e : e - half, v, half, 4, c)).join("");
    return [leaf(x + 7, 1) + leaf(x + w - 7, -1) + [x - 5, x + w - 9].map((e) => hrR(e, y, 14, h, hrU("wood2"), 2) + hrR(e - 3, y - 6, 20, 8, "#e6d3b8", 2)).join(""), ""];
  },
};
const haDoor = ({ x, y, w, h, open, cover }, fill, edge, out) => {
  const b = y + h;
  const frame = hrR(x - 7, y - 7, w + 14, h + 7, hrU("wood2"), 2);
  const line = `stroke="${edge}" stroke-width="2.5"`;
  if (!open) return frame + hrR(x, y, w, h, hrU(fill), 1) + (out ? hrR(x + w * 0.16, y + h * 0.08, w * 0.68, h * 0.24, "#cfeaf9", 3, 'stroke="#fff" stroke-width="3"') : hrR(x + w * 0.16, y + h * 0.07, w * 0.68, h * 0.34, "none", 2, line)) + hrR(x + w * 0.16, y + h * 0.5, w * 0.68, h * 0.4, "none", 2, line) + hrC(x + w * 0.87, y + h * 0.46, 3.6, "#f0c24b") + cover;
  // Behind it, the garden, or the next room
  const beyond = out ? haGlass(x, y, w, h, false) : hrR(x, y, w, h, "#5a4a42") + hrR(x, b - h * 0.1, w, h * 0.1, "#8a6a4e") + hrR(x + w * 0.3, y + h * 0.2, w * 0.4, h * 0.24, "#ffd98a", 2, 'opacity=".8"');
  return frame + beyond + hrP(`M${x} ${y}L${x + w * 0.34} ${y + 9}V${b + 3}L${x} ${b}z`, hrU(fill), `stroke="${edge}" stroke-width="1.5"`) + hrC(x + w * 0.28, y + h * 0.54, 3.4, "#f0c24b") + (out ? haBreeze(x + w * 0.42, y + h * 0.4, w * 0.5) : "") + cover;
};

/** An opening `t` at its place: what is in the wall, and what stands out of it. `open`: 0 to 1; `covers`: `[[kind, how far down]]`. */
export const haOpening = ({ t, x, y, w, h, open = 0, covers = [] }) => {
  const draw = (list) => list.map(([k, p]) => HA_COVER_ART[k](x, y, w, h, p, haTall(t))).join("");
  const frame = hrR(x - 6, y - 6, w + 12, h + 12, hrU("white"), 4);
  return HA_OPENING_ART[t]({ x, y, w, h, open, frame, awning: draw(covers.filter(([k]) => k === "awning")), cover: draw(covers.filter(([k]) => k !== "awning")) });
};
