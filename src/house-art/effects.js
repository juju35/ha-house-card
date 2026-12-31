// ── What is wrong, or going on, in a room ──
// One of them at a time over the picture of the room. They are drawn 118 high, whatever the room, the top third calm: the
// name of the room is written there.
import { hfFolk } from "./folk.js";
import { haR, haRng } from "./scenery.js";

const HA_H = 118;
const haLine = (d, c, w, e = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${e ? ` ${e}` : ""}/>`;
const haFill = (d, c, e = "") => `<path d="${d}" fill="${c}"${e ? ` ${e}` : ""}/>`;
const haDot = (x, y, r, c, o = 1) => `<circle cx="${haR(x)}" cy="${haR(y)}" r="${haR(r)}" fill="${c}" opacity="${haR(o)}"/>`;
const haWide = (w, c, o) => `<rect width="${haR(w)}" height="${HA_H}" fill="${c}" opacity="${o}"/>`;
const haAlarm = (x, c) => `<g transform="translate(${haR(x)} 16)"><circle r="17" fill="${c}" opacity=".3"/><rect x="-11" y="-5" width="22" height="9" rx="4" fill="#fff" stroke="#b9c0c9"/><circle r="3" fill="${c}"/>${haLine("M-16 9q-4 4 -4 9M16 9q4 4 4 9M-10 10q-2 3 -2 6M10 10q2 3 2 6", c, 2)}</g>`;

const haClouds = (w, [far, mid, near]) => {
  const n = Math.max(6, Math.round(w / 15));
  const row = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join("");
  return row(n, (i) => haDot((w * (i + 0.3)) / (n - 0.4), 14 + (i % 3) * 7, 21 + ((i * 5) % 9), far, 0.82)) + row(n - 1, (i) => haDot((w * (i + 0.8)) / (n - 0.6), 32 + (i % 2) * 8, 15 + ((i * 4) % 8), mid, 0.72)) + row(n - 3, (i) => haDot((w * (i + 0.7)) / (n - 2.6), 50 + (i % 3) * 5, 10 + ((i * 3) % 6), near, 0.5));
};
const haDrop = (x, y, k, c) => `<g transform="translate(${haR(x)} ${haR(y)}) scale(${haR(k)})">${haFill("M0 -9C4 -3 5.500 0 5.500 3A5.500 5.500 0 0 1 -5.500 3C-5.500 0 -4 -3 0 -9Z", c, 'stroke="#fff" stroke-width=".8"')}${haLine("M-2.500 3q.4 2.200 2.400 2.600", "#fff", 1.2)}</g>`;
const haWave = (w, y) => `M0 ${y}${`q${haR(w / 8)} -5 ${haR(w / 4)} 0`}${`t${haR(w / 4)} 0`.repeat(3)}`;
// A door in the room: near the wall on the right, or in the middle of a hall
const haDoorway = (w, type) => (type === "hall" || type === "corridor" ? w * 0.36 : w - 46);

const HA_EFFECTS = {
  smoke: (w, night) => haWide(w, night ? "#343a45" : "#6a6f78", 0.3) + haClouds(w, night ? ["#20242c", "#343a45", "#4a515e"] : ["#4b4f57", "#6a6f78", "#8b9099"]) + haAlarm(22, "#ff3b2f"),
  // Invisible in life: a tinted air, and the detector that rings
  gas: (w, night) => haWide(w, "#b8c22e", night ? 0.22 : 0.3) + haClouds(w, night ? ["#5c6124", "#737a2c", "#8c9438"] : ["#b9c155", "#c9d06d", "#d9df8d"]).replace(/opacity="\.?[\d.]+"/g, 'opacity=".34"') + haAlarm(22, "#ff3b2f"),
  leak: (w) => {
    const x = w * 0.62;
    return haFill(`${haWave(w, 98)}V${HA_H}H0Z`, "#2f8fe6", 'opacity=".62"') + haLine(haWave(w, 98), "#d6efff", 2.2) + haLine(`M${haR(w * 0.12)} 109h18M${haR(w * 0.5)} 111h24M${haR(w * 0.78)} 107h14`, "#d6efff", 1.6, 'opacity=".8"') + [[0, 0.36, 1], [0, 0.52, 0.8], [0, 0.68, 1.1], [11, 0.44, 0.7], [11, 0.62, 0.9]].map(([dx, y, k]) => haDrop(x + dx, HA_H * y, k, "#2f8fe6")).join("") + `<g fill="none" stroke="#d6efff" stroke-width="1.6"><ellipse cx="${haR(x)}" cy="102" rx="13" ry="3.500"/><ellipse cx="${haR(x)}" cy="102" rx="24" ry="6" opacity=".6"/></g>`;
  },
  // A lock: `c` its colour, open or stuck
  lock: (w, night, { type, stuck }) => {
    const x = haDoorway(w, type) - 24;
    const c = stuck ? (night ? "#ff8f86" : "#d3302f") : night ? "#ffb454" : "#d9820f";
    const paper = night ? "#1b2130" : "#fff";
    const badge = stuck ? haFill("M-1.800 -1h3.600l-.7 7h-2.200Z", paper) + `<circle cy="8.200" r="1.500" fill="${paper}"/>` : `<circle cy="4.500" r="2" fill="${paper}"/>`;
    return haFill(`M${haR(x - 5)} 22h64v97h-64Z`, "#fff", 'stroke="#b8c2cd"') + haFill(`M${haR(x)} 27h54v92h-54Z`, "#2f6f8f", 'stroke="#1d4b63"') + haFill(`M${haR(x + 7)} 35h40v30h-40ZM${haR(x + 7)} 73h40v38h-40Z`, "#285f7b", 'stroke="#1d4b63"') + `<g transform="translate(${haR(x + 27)} 74) scale(1.05)"><circle r="21" fill="${paper}" stroke="${c}" stroke-width="2.500"/>${haLine(stuck ? "M-5.500 -2V-6.500a5.500 5.500 0 0 1 11 0V-2" : "M-5.500 -2V-7.500a5.500 5.500 0 0 1 10.600 -2", c, 3)}<rect x="-8.500" y="-2" width="17" height="14" rx="2.500" fill="${c}"/>${badge}</g>`;
  },
  panel: (w) => {
    const x = w * 0.5 - 22;
    const rows = [0, 1, 2].map((r) => `<rect x="${haR(x + 5)}" y="${49 + r * 18}" width="60" height="14" fill="#dfe5ec" stroke="#aeb8c4" stroke-width=".7"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${haR(x + 8 + i * 11)}" y="${51 + r * 18}" width="8.500" height="10" rx="1" fill="#fff" stroke="#8b97a3" stroke-width=".7"/><rect x="${haR(x + 10.2 + i * 11)}" y="${r === 1 && i === 3 ? 56 : 53}" width="4" height="4" fill="${r === 1 && i === 3 ? "#e0301e" : "#2f6fd0"}"/>`).join("")}`).join("");
    return `<rect x="${haR(x - 3)}" y="42" width="76" height="66" rx="3" fill="#8f9baa"/><rect x="${haR(x)}" y="45" width="70" height="60" fill="#f4f6f9"/>${rows}${haFill(`M${haR(x - 3)} 42L${haR(x - 32)} 35V117L${haR(x - 3)} 108Z`, "#c5ced8", 'stroke="#76828f" stroke-width="1.2"')}<g transform="translate(${haR(x - 17)} 76)">${haFill("M0 -11L11 8H-11Z", "#ffc021", 'stroke="#7a5200" stroke-width="1.3" stroke-linejoin="round"')}${haFill("M1.500 -6L-3 2H0L-1.500 6.500L3.500 -.5H.5Z", "#3b2a00")}</g>`;
  },
  door: (w, night, { type }) => {
    const W = 42;
    const x = haDoorway(w, type) - W / 2 + (type === "hall" || type === "corridor" ? 0 : 14);
    const y = 33;
    const H = 84;
    return haFill(`M${haR(x - 5)} ${y - 5}h${W + 10}v${H + 5}h-5v${-H}h${-W}v${H}h-5Z`, "#fff", 'stroke="#b8c2cd"') + `<rect x="${haR(x)}" y="${y}" width="${W}" height="${H}" fill="${night ? "#14224a" : "#aedafe"}"/>` + haFill(`M${haR(x)} ${y + H}v-26q${W * 0.3} -14 ${W * 0.6} -4t${W * 0.4} -4V${y + H}Z`, night ? "#1f4040" : "#7cc45a") + haDot(x + W * 0.72, y + 16, 5, night ? "#fff4c9" : "#ffc02e") + haFill(`M${haR(x)} ${y}l-26 -7v98l26 -7Z`, "#a9683a", 'stroke="#6b3c1c" stroke-width="1.5"') + haFill(`M${haR(x - 5)} ${y + 10}l-16 -4v30h16ZM${haR(x - 5)} ${y + 46}h-16v35l16 -5Z`, "#8c5526") + haDot(x - 23, y + 42, 2.2, "#ffd257");
  },
  // The door of a garage, up: the garden over the car
  garage: (w, night) => {
    const [x, W] = [w * 0.09, w * 0.56];
    return `<rect x="${haR(x)}" y="28" width="${haR(W)}" height="38" fill="${night ? "#14224a" : "#aedafe"}"/>` + haFill(`M${haR(x)} 66v-12q${haR(W * 0.25)} -16 ${haR(W * 0.5)} -4t${haR(W * 0.5)} -5v21Z`, night ? "#1f4040" : "#7cc45a") + haDot(x + W * 0.8, 38, 5, night ? "#fff4c9" : "#ffc02e") + `<rect x="${haR(x - 2)}" y="22" width="${haR(W + 4)}" height="8" rx="2" fill="#d5dbe2" stroke="#8b97a3"/>` + haLine(`M${haR(x)} 34h${haR(W)}`, "#8b97a3", 1.5);
  },
  window: (w, night) => haLine(`M${haR(w * 0.3)} 56h${haR(w * 0.2)}q12 0 12 -8t-8 -7q-7 0 -6 6M${haR(w * 0.26)} 68h${haR(w * 0.42)}q13 0 13 9t-9 7q-7 -1 -5 -7M${haR(w * 0.32)} 79h${haR(w * 0.18)}`, night ? "#dfeaff" : "#fff", 3) + [[0.58, 0.4, 20], [0.76, 0.52, -30], [0.5, 0.76, 60]].map(([x, y, r]) => `<g transform="translate(${haR(w * x)} ${haR(HA_H * y)}) rotate(${r})">${haFill("M-7 0Q0 -7 7 0Q0 6 -7 0Z", "#5fae3c")}${haLine("M-7 0H7", "#2a6a22", 0.9)}</g>`).join(""),
  // Air that wants changing: ochre when it is stale (CO₂), brown when it is dusty, thicker at level 2
  haze: (w, _, { tint, level }) => {
    const c = tint === "stale" ? "#b98a2c" : "#7d6a55";
    const o = level > 1 ? 1.1 : 0.8;
    const wave = (y, a, t, op) => haFill(`M-10 ${y}q${haR(w * 0.14)} ${-a} ${haR(w * 0.28)} 0${`t${haR(w * 0.28)} 0`.repeat(3)}v${t}q${haR(-w * 0.14)} ${a} ${haR(-w * 0.28)} 0${`t${haR(-w * 0.28)} 0`.repeat(3)}Z`, c, `opacity="${(op * o).toFixed(2)}"`);
    const stop = (at, op) => `<stop offset="${at}" stop-color="${c}" stop-opacity="${(op * o).toFixed(2)}"/>`;
    return `<defs><linearGradient id="haze" x2="0" y2="1">${stop(0, 0.62)}${stop(0.55, 0.34)}${stop(1, 0.08)}</linearGradient><filter id="soft"><feGaussianBlur stdDeviation="1.6"/></filter></defs><rect width="${haR(w)}" height="${HA_H}" fill="url(#haze)"/><g filter="url(#soft)">${wave(43, 7, 9, 0.4)}${wave(62, -6, 7, 0.34)}${wave(79, 6, 6, 0.26)}</g>`;
  },
  cold: (w) => {
    const flake = (x, y, k) => `<g transform="translate(${haR(x)} ${haR(y)}) scale(${k})">${haLine("M0 -8V8M-7 -4L7 4M-7 4L7 -4M-2.500 -7L0 -4.500L2.500 -7M-2.500 7L0 4.500L2.500 7", "#fff", 1.5)}</g>`;
    const teeth = Math.max(8, Math.round(w / 10));
    const ice = Array.from({ length: teeth }, (_, i) => `l${haR(-w / teeth / 2)} ${6 + ((i * 5) % 4) * 4}l${haR(-w / teeth / 2)} ${-6 - ((i * 5) % 4) * 4}`).join("");
    return haWide(w, "#4aa3f0", 0.26) + [[0.13, 0.46, 1.1], [0.32, 0.6, 0.7], [0.52, 0.5, 0.9], [0.68, 0.66, 0.65], [0.22, 0.74, 0.6], [0.9, 0.5, 0.8]].map(([x, y, k]) => flake(w * x, HA_H * y, k)).join("") + haFill(`M0 0H${haR(w)}V5${ice}Z`, "#e8f6ff", 'opacity=".95" stroke="#9fd0f2" stroke-width=".8"') + haFill(`M0 ${HA_H}v-26Q8 109 34 ${HA_H}ZM${haR(w)} ${HA_H}v-26Q${haR(w - 8)} 109 ${haR(w - 34)} ${HA_H}Z`, "#e8f6ff", 'opacity=".85"');
  },
  hot: (w) => `<defs><linearGradient id="heat" x2="0" y2="1"><stop stop-color="#ff8a2a" stop-opacity=".5"/><stop offset="1" stop-color="#ff4a1c" stop-opacity=".28"/></linearGradient></defs><rect width="${haR(w)}" height="${HA_H}" fill="url(#heat)"/>${[0.1, 0.26, 0.42, 0.58, 0.74].map((x, i) => haLine(`M${haR(w * x)} 108q-8 -11 0 -22t0 -22t0 -${i % 2 ? 20 : 12}`, "#fff", 2.6, 'opacity=".6"')).join("")}<g transform="translate(${haR(w - 15)} 66)">${haFill("M-5 -20a5 5 0 0 1 10 0V8a9 9 0 1 1 -10 0Z", "#fff", 'stroke="#8f1d12" stroke-width="1.4"')}${haFill("M-2 -16h4V10h-4Z", "#e0301e")}<circle cy="15" r="6" fill="#e0301e"/></g>`,
  humid: (w, night) => {
    const next = haRng(11);
    const n = Math.max(8, Math.round(w / 11));
    const c = night ? "#7cc4ff" : "#4aa3f0";
    const drops = Array.from({ length: n }, (_, i) => {
      const [x, y, k] = [w * (0.05 + (0.9 * (i + next() * 0.6)) / n), HA_H * (0.44 + next() * 0.4), 0.5 + next() * 0.45];
      return haLine(`M${haR(x)} ${haR(y - 10 * k - next() * 14)}V${haR(y - 9 * k)}`, "#fff", 1.3, 'opacity=".55"') + haDrop(x, y, k, c);
    }).join("");
    return `<defs><linearGradient id="damp" x2="0" y2="1"><stop stop-color="#3aa6c9" stop-opacity=".12"/><stop offset="1" stop-color="#3aa6c9" stop-opacity=".42"/></linearGradient><filter id="steam"><feGaussianBlur stdDeviation="5"/></filter></defs><rect width="${haR(w)}" height="${HA_H}" fill="url(#damp)"/><g filter="url(#steam)" fill="#fff" opacity="${night ? 0.35 : 0.7}"><ellipse cx="${haR(w * 0.25)}" cy="101" rx="${haR(w * 0.3)}" ry="10"/><ellipse cx="${haR(w * 0.75)}" cy="95" rx="${haR(w * 0.32)}" ry="11"/></g>${drops}`;
  },
  dry: (w, night) => {
    const c = night ? "#d9b27a" : "#a8713a";
    const next = haRng(23);
    const dust = Array.from({ length: Math.round(w / 5) }, () => haDot(next() * w, HA_H * (0.4 + next() * 0.54), 0.8 + next() * 1.2, night ? "#ffe2b0" : "#8a5a28", 0.35 + next() * 0.4)).join("");
    return haWide(w, "#e0a040", night ? 0.16 : 0.24) + haLine(`M0 50l10 6l4 11l11 3l6 12l7 2M10 56l9 -10l12 1M20 70l-6 12M${haR(w)} 42l-11 8l-3 12l-10 5l-5 11M${haR(w - 11)} 50l-10 -8l-9 3M${haR(w - 20)} 67l8 11`, c, 1.8) + dust + `<g transform="translate(${haR(w / 2)} 62) scale(1.2)">${haFill("M0 -12C5 -5 8 0 8 4.500A8 8 0 0 1 -8 4.500C-8 0 -5 -5 0 -12Z", night ? "#1b2130" : "#fff", `fill-opacity=".9" stroke="${c}" stroke-width="1.8" stroke-dasharray="3 2.200"`)}${haLine("M-10 -10L10 12", night ? "#ffb454" : "#d9820f", 2.4)}</g>`;
  },
  noise: (w, night) => {
    const x = Math.max(36, w * 0.3);
    const y = 78;
    const c = night ? "#ffb454" : "#d97700";
    const arc = (r, o) => haLine([1, -1].map((d) => `M${haR(x + d * (16 + r) * 0.72)} ${haR(y - (16 + r) * 0.62)}Q${haR(x + d * (20 + r * 1.25))} ${y} ${haR(x + d * (16 + r) * 0.72)} ${haR(y + (16 + r) * 0.62)}`).join(""), c, 3.4, `opacity="${o}"`);
    const note = (nx, ny, k, f) => `<g transform="translate(${haR(nx)} ${ny}) scale(${k})">${haFill("M-2 6a4.500 3.500 -20 1 1 -2 -3V-10L9 -13V2a4.500 3.500 -20 1 1 -2 -3V-8L-2 -5Z", f, 'stroke="#fff" stroke-width=".8"')}</g>`;
    return arc(6, 1) + arc(17, 0.75) + arc(28, 0.45) + `<rect x="${haR(x - 14)}" y="${y - 23}" width="28" height="46" rx="4" fill="#2b3342" stroke="#fff" stroke-width="1.2"/>` + haDot(x, y + 8, 9.5, "#4d5a70") + haDot(x, y + 8, 4, "#1a212c") + haDot(x, y - 12, 5, "#4d5a70") + haDot(x, y - 12, 2, "#1a212c") + note(x + w * 0.3, 56, 1.05, "#8a4fe0") + note(x + w * 0.45, 68, 0.85, c);
  },
  // A baby cries: its face in a bubble, and its voice
  cry: (w, night) => {
    const [x, y] = [w * 0.62, 80];
    const arc = (r, o) => haLine([1, -1].map((d) => `M${haR(x + d * r)} ${haR(y - r * 0.55)}Q${haR(x + d * r * 1.28)} ${y} ${haR(x + d * r)} ${haR(y + r * 0.55)}`).join(""), night ? "#ff9db0" : "#e5486a", 3, `opacity="${o}"`);
    return haWide(w, "#ff5a7a", night ? 0.16 : 0.12) + arc(27, 1) + arc(37, 0.7) + arc(47, 0.4) + `<circle cx="${haR(x)}" cy="${y}" r="21" fill="#fff"/>` + haFill(`M${haR(x - 7)} ${y + 18}L${haR(x - 14)} ${y + 34}L${haR(x + 4)} ${y + 20}Z`, "#fff") + `<g transform="translate(${haR(x)} ${y})"><circle r="16" fill="#ffd9b8"/>${haLine("M-3 -15q3 -5 6 -1q1 3 -3 3", "#8a5a34", 2)}${haLine("M-10 -4q3 -3 6 0M4 -4q3 -3 6 0", "#5a3a2a", 1.8)}<path d="M-6 3Q0 0 6 3Q6 12 0 12T-6 3Z" fill="#a8324a"/><path d="M-3 10q3 -3 6 0q-3 3 -6 0Z" fill="#ff8a9a"/>${haFill("M-9 0q-4 6 0 8q4 -2 0 -8M9 0q-4 6 0 8q4 -2 0 -8", "#4aa3f0")}</g>`;
  },
  // A pane broken: its cracks, and what fell
  glass: (w, night) => {
    const [x, y] = [w * 0.56, 76];
    const next = haRng(29);
    const rays = Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * 2 * Math.PI + next() * 0.3;
      const [r1, r2] = [8 + next() * 6, 18 + next() * 12];
      return `M${haR(x)} ${y}L${haR(x + Math.cos(a) * r1)} ${haR(y + Math.sin(a) * r1 * 0.9)}L${haR(x + Math.cos(a + 0.16) * r2)} ${haR(y + Math.sin(a + 0.16) * r2 * 0.9)}`;
    }).join("");
    const ring = (r) => `M${Array.from({ length: 9 }, (_, i) => `${haR(x + Math.cos((i / 9) * 6.283) * r * (0.8 + next() * 0.4))} ${haR(y + Math.sin((i / 9) * 6.283) * r * (0.7 + next() * 0.4))}`).join("L")}Z`;
    const shard = (sx, s, t) => `<path d="M0 -10L6 5L-5 7Z" transform="translate(${haR(sx)} ${haR(106 + (s % 3))}) rotate(${t}) scale(${haR(0.6 + (s % 4) * 0.2)})" fill="#d6efff" stroke="#fff" stroke-width="1"/>`;
    return haWide(w, "#ff3b2f", night ? 0.2 : 0.14) + haLine(rays, "#fff", 2.2) + haLine(ring(10) + ring(18), "#fff", 1.5, 'opacity=".8"') + Array.from({ length: 9 }, (_, i) => shard(w * (0.24 + i * 0.065), i, i * 67)).join("") + haAlarm(22, "#ff3b2f");
  },
  // Someone at the door
  ring: (w, night, { type }) => {
    const c = night ? "#ffd66b" : "#d98a00";
    const bell = `<g transform="translate(${haR(w * 0.24)} 82) scale(.86)">${haLine("M-24 -10q-6 10 0 20M24 -10q6 10 0 20", c, 3)}${haLine("M-32 -15q-9 15 0 30M32 -15q9 15 0 30", c, 3, 'opacity=".55"')}<g transform="rotate(14)">${haFill("M0 -19q4 0 4 4q10 4 10 17q0 9 5 13H-19q5 -4 5 -13q0 -13 10 -17q0 -4 4 -4Z", "#ffc83c", 'stroke="#fff" stroke-width="1.6"')}${haDot(3, 20, 4, "#ffc83c")}</g></g>`;
    return haWide(w, "#ffc83c", night ? 0.12 : 0.14) + hfFolk("facade", w, { night }) + bell;
  },
  // Someone, doing what is done there
  motion: (w, night, { type, ...who }) => hfFolk(type, w, { night, ...who }),
};
export const HA_EFFECT_KINDS = Object.keys(HA_EFFECTS);

/** `fx`: `{ kind, … }`, over a room `w` by `h`; `lit`: a lamp is on. */
export const haEffect = (fx, { type, w, h, night, lit = false }) => (HA_EFFECTS[fx?.kind] ? `<g transform="scale(${(h / HA_H).toFixed(4)})">${HA_EFFECTS[fx.kind]((w * HA_H) / h, night, { lit, ...fx, type })}</g>` : "");
