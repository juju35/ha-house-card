// ── The weather around the house ──
// The sky, the clouds, what falls from them, and the same weather in the windows of the rooms.
import { HA_NOW, HA_SEASONS, haCumulus, haGull } from "./seasons-art.js";
import { haPuff, haR, haRng } from "./scenery.js";

export const HA_WEATHER = ["cloudy", "rain", "storm", "snow", "fog"];
// By day, by night: the sky from top to bottom, then in the windows
const HA_AIR = {
  cloudy: [["#a5c3d8", "#dbe8f0"], ["#17203a", "#364566"]],
  rain: [["#7c92a5", "#b7c5d0"], ["#121a2e", "#2f3b55"]],
  storm: [["#4a566b", "#8b97a8"], ["#0e1428", "#2d3752"]],
  snow: [["#b9cbd9", "#e6eef4"], ["#182443", "#3d4c74"]],
  fog: [["#c5d0d6", "#e6ebed"], ["#232c42", "#4c5870"]],
};
const HA_GLASS = { cloudy: ["#b9cfde", "#26304c"], rain: ["#8fa4b5", "#1c2438"], storm: ["#5d6a80", "#171d30"], snow: ["#cfdce8", "#2a3659"], fog: ["#d5dde2", "#3a4358"] };
const HA_LAND = {
  snow: { "h-hill": ["#eaf2f9", "#8494b8"], "h-hill2": ["#ffffff", "#a3b2d2"] },
  fog: { "h-hill": ["#c3d0cc", "#39464f"], "h-hill2": ["#aebfb4", "#323f45"] },
};
// The far clouds, then the near ones: their body and their underside
const HA_TONES = {
  cloudy: [["#e4edf4", "#c4d3df"], ["#ffffff", "#d3e0ea"]],
  rain: [["#9aa9b7", "#7f8fa0"], ["#c0cad5", "#98a6b5"]],
  storm: [["#4b566c", "#384156"], ["#6b7690", "#4c566e"]],
  snow: [["#dbe6ef", "#c3d2df"], ["#ffffff", "#d9e5ef"]],
};
// From the top of the sky to the horizon: the warm light holds low, the blue stays above
const HA_CLEAR = {
  day: [[0, "#6fb2ea"], [0.45, "#a3d0f3"], [0.8, "#d3e9f8"], [1, "#eef6fa"]],
  dawn: [[0, "#7ea6d4"], [0.4, "#a8c1dd"], [0.62, "#d3cbd6"], [0.78, "#f0cfbd"], [0.91, "#fbd09a"], [1, "#ffdf9e"]],
  dusk: [[0, "#6590c6"], [0.36, "#86a0c8"], [0.58, "#bba8bd"], [0.74, "#e0a894"], [0.88, "#f3a064"], [1, "#fbb860"]],
  night: [[0, "#060d24"], [0.45, "#0c1839"], [0.8, "#182951"], [1, "#253a66"]],
  dawnNight: [[0, "#0a1331"], [0.42, "#16264f"], [0.68, "#33487a"], [0.83, "#6d7195"], [0.93, "#b99591"], [1, "#e6b98a"]],
  duskNight: [[0, "#0a1230"], [0.42, "#15234b"], [0.66, "#2f3a67"], [0.81, "#5f4f70"], [0.91, "#a5695f"], [1, "#dc9254"]],
};
const haClearOf = (night, at) => HA_CLEAR[at ? (night ? `${at}Night` : at) : night ? "night" : "day"];
/** The stops of the sky: `end` where the horizon is in the picture, `from` the part of the sky the picture begins at. */
export const haSkyStops = (weather, night, end = 0.92, from = 0) => {
  const list = HA_AIR[weather] ? HA_AIR[weather][night ? 1 : 0].map((c, i) => [i, c]) : haClearOf(night, HA_NOW.at);
  return list.map(([o, c]) => `<stop offset="${haR(((o - from) / (1 - from)) * end)}" stop-color="${c}"/>`).join("");
};
/** The top of the sky, for the header above it. `at`: dawn, dusk or null. */
export const haTop = (weather, night, at = null) => (HA_AIR[weather] ? HA_AIR[weather][night ? 1 : 0][0] : haClearOf(night, at)[0][1]);

/** The moon at its age, `r` its radius: only what the sun lights shows, the rest is barely guessed in its own light. */
const haMoon = (r) => {
  const a = HA_NOW.moon % 1;
  const cos = Math.cos(a * 2 * Math.PI);
  const lit = (1 - cos) / 2;
  const right = a < 0.5;
  const rx = haR(Math.abs(cos) * r);
  const shape = lit > 0.985 ? `<circle r="${r}"/>` : `<path d="M0 ${-r}A${r} ${r} 0 0 ${right ? 1 : 0} 0 ${r}A${rx} ${r} 0 0 ${cos > 0 === right ? 0 : 1} 0 ${-r}Z"/>`;
  return `<defs><radialGradient id="mglow"><stop offset="0" stop-color="#e8edff" stop-opacity="${haR(0.1 + lit * 0.3)}"/><stop offset=".25" stop-color="#cfdaff" stop-opacity="${haR(0.05 + lit * 0.13)}"/><stop offset="1" stop-color="#cfdaff" stop-opacity="0"/></radialGradient><filter id="mblur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${haR(r * 0.055)}"/></filter><clipPath id="mdisc"><circle r="${r}"/></clipPath><mask id="mlit" maskUnits="userSpaceOnUse" x="${-r * 1.2}" y="${-r * 1.2}" width="${r * 2.4}" height="${r * 2.4}"><g fill="#fff"${lit > 0.985 ? "" : ' filter="url(#mblur)"'}>${shape}</g></mask></defs><circle r="${r * 4.2}" fill="url(#mglow)"/><g transform="rotate(${(lit > 0.985 ? 0 : right ? 26 : -26) + (HA_NOW.south ? 180 : 0)})"><circle r="${haR(r * 0.985)}" fill="#7f92c4" opacity="${haR(0.03 + 0.06 * (1 - lit))}"/><g mask="url(#mlit)"><g transform="scale(${haR(r / 30)})">${HA_SEASONS.moon}</g></g></g>`;
};
// A long thin cloud near the horizon, lit from under
const haStreak = (x, y, l, c, o) => `<path d="M${haR(x - l)} ${haR(y)}Q${haR(x - l * 0.4)} ${haR(y - l * 0.055)} ${haR(x + l * 0.1)} ${haR(y - l * 0.03)}T${haR(x + l)} ${haR(y - l * 0.01)}Q${haR(x + l * 0.45)} ${haR(y + l * 0.05)} ${haR(x - l * 0.1)} ${haR(y + l * 0.035)}T${haR(x - l)} ${haR(y)}Z" fill="${c}" opacity="${o}"/>`;
/** A clear sky from `top` to the ground: the sun low or high, the moon, the stars, thin clouds. `x`: where the sun or the moon is. */
export const haClear = ({ w, top = 0, ground, night, z = 1, x = w * 0.075 }) => {
  const { at } = HA_NOW;
  const deep = ground - top;
  const next = haRng(43);
  let art = "";
  if (at) {
    const [sx, sy] = [x, ground - Math.max(46 * z, Math.min(deep * 0.34, 205 * z))];
    const warm = at === "dusk" ? "#ff9a3c" : "#ffc46a";
    art += `<defs><radialGradient id="slow"><stop stop-color="#fff3d0" stop-opacity="${night ? 0.4 : 0.95}"/><stop offset=".12" stop-color="#ffdf9e" stop-opacity="${night ? 0.3 : 0.7}"/><stop offset=".4" stop-color="${warm}" stop-opacity="${night ? 0.16 : 0.3}"/><stop offset="1" stop-color="${warm}" stop-opacity="0"/></radialGradient></defs><ellipse cx="${haR(sx)}" cy="${haR(night ? ground - 20 * z : sy)}" rx="${haR(w * 0.55)}" ry="${haR(Math.min(deep * 0.42, 260 * z))}" fill="url(#slow)"/>`;
    const tint = night ? ["#54496e", "#7d566a", "#3a4270"] : at === "dusk" ? ["#e79a7c", "#c98f9c", "#f6c08c"] : ["#f6cdb0", "#e2c3cb", "#fde2bd"];
    art += [[0.2, 0.52, 0.2], [0.72, 0.44, 0.17], [0.92, 0.6, 0.16], [0.05, 0.66, 0.13], [0.55, 0.3, 0.13], [0.86, 0.73, 0.2], [0.3, 0.36, 0.1]].map(([px, py, l], i) => haStreak(w * px, top + deep * py, w * l, tint[i % 3], night ? 0.55 : 0.6)).join("");
    if (!night) art += `<circle cx="${haR(sx)}" cy="${haR(sy)}" r="${haR(15 * z)}" fill="${at === "dusk" ? "#fff0c4" : "#fffbe8"}"/>`;
  } else if (!night) {
    const y = top + Math.min(deep * 0.17, 84 * z);
    art += `<defs><radialGradient id="shigh"><stop stop-color="#fff3c0" stop-opacity=".75"/><stop offset=".3" stop-color="#ffe28a" stop-opacity=".4"/><stop offset=".6" stop-color="#ffe9b0" stop-opacity=".12"/><stop offset="1" stop-color="#fff3d0" stop-opacity="0"/></radialGradient><radialGradient id="sdisc" cx=".38" cy=".35"><stop stop-color="#fffbe0"/><stop offset="1" stop-color="#ffc83c"/></radialGradient></defs><circle cx="${haR(x)}" cy="${haR(y)}" r="${haR(82 * z)}" fill="url(#shigh)"/><circle cx="${haR(x)}" cy="${haR(y)}" r="${haR(20 * z)}" fill="url(#sdisc)"/>`;
  }
  if (!night) return art;
  const [mx, my] = [x, top + (at ? Math.min(deep * 0.2, 96 * z) : Math.min(deep * 0.18, 84 * z))];
  // Many faint stars, few bright, none in the haze of the horizon nor behind the moon
  let stars = "";
  const count = Math.min(420, Math.round((deep * w) / (at ? 4200 : 1500)));
  for (let i = 0; i < count; i++) {
    const [px, py, m] = [next() * w, next() ** 1.25, next()];
    if (py > (at ? 0.5 : 0.86) || Math.hypot(px - mx, top + py * deep - my) < 30 * z) continue;
    const size = m > 0.985 ? 1.5 : m > 0.9 ? 1.05 : 0.6;
    stars += `<circle cx="${haR(px)}" cy="${haR(top + py * deep)}" r="${haR(size * z ** 0.5)}" opacity="${haR((0.3 + m * 0.6) * (1 - py * (at ? 1.7 : 0.9)))}"${m > 0.95 ? ` fill="${i % 2 ? "#ffe9cf" : "#cfe0ff"}"` : ""}/>`;
  }
  // It comes out of the header, which has no stars. Wide strokes one over the other fade its edges: a blur of that size is painted four times slower
  const way = `M${haR(w * 0.38)} ${haR(top - 20)}Q${haR(w * 0.62)} ${haR(top + deep * 0.2)} ${haR(w * 1.02)} ${haR(top + deep * 0.62)}`;
  const milky = at ? "" : `<defs><linearGradient id="milk" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${haR(top)}" y2="${haR(top + deep * 0.3)}"><stop stop-color="#8fa6dd" stop-opacity="0"/><stop offset="1" stop-color="#8fa6dd"/></linearGradient></defs><g stroke="url(#milk)" fill="none">${Array.from({ length: 9 }, (_, i) => `<path d="${way}" stroke-width="${haR((112 - i * 12) * z)}" opacity=".018"/>`).join("")}</g>`;
  return `${art}${milky}<g fill="#fff">${stars}</g><g transform="translate(${haR(mx)} ${haR(my)})">${haMoon(haR(19 * z))}</g>`;
};
/** The colour of the sky or of the hills of a drawing, null for their own. */
export const haOutside = (what, weather, night) => (what === "h-sky" ? HA_GLASS[weather] : HA_LAND[weather]?.[what])?.[night ? 1 : 0] ?? null;

const haNight = (hex, k) => `#${[1, 3, 5].map((i) => Math.round(Number.parseInt(hex.slice(i, i + 2), 16) * k + [10, 16, 34][(i - 1) / 2]).toString(16).padStart(2, "0")).join("")}`;
const haCloud = (x, y, s, [body, under], flip) => haCumulus(x, y + 12 * s, s * 0.92, [body, haMix(body, under, 0.4), under], Math.round(x), flip);
export const haMix = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(Number.parseInt(a.slice(i, i + 2), 16) * (1 - t) + Number.parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;
// Each cloud: where it is across the sky, how low, its size, far (0) or near (1), turned or not
const HA_SCATTERED = [[0.27, 0, 0.8, 0, 1], [0.73, 0.02, 0.8, 0, -1], [0.1, 0.24, 1.05, 1, 1], [0.9, 0.2, 1.1, 1, -1]];
const HA_OVERCAST = [[0.05, 0, 0.95, 0, 1], [0.24, -0.04, 1, 0, -1], [0.43, -0.02, 0.9, 0, 1], [0.62, -0.05, 0.95, 0, -1], [0.81, 0, 1, 0, 1], [0.97, -0.02, 0.95, 0, -1], [0.13, 0.34, 1.1, 1, 1], [0.34, 0.2, 0.9, 1, -1], [0.68, 0.2, 0.9, 1, 1], [0.88, 0.32, 1.15, 1, -1]];
const haBolt = (x, y, s) => `<path d="M6 -34L-13 4H1L-7 38L18 -5H4L17 -34Z" transform="translate(${haR(x)} ${haR(y)}) scale(${s})" fill="#ffe14a" stroke="#fff7c9" stroke-width="2" stroke-linejoin="round"/>`;

/**
 * What the sky holds, `w` wide above a ground at `ground`: the clouds, whole, behind the roof, and what falls from them,
 * drawn behind the house. `z`: the size of things; `drops`: how many of them.
 */
export const haSkyOf = (weather, { w, ground, night, z, drops = w * 0.6 }) => {
  if (!HA_WEATHER.includes(weather)) return { clouds: "", fall: "" };
  const next = haRng(17);
  const top = 53 * z;
  const base = top + 44 * z;
  const wet = weather === "rain" || weather === "storm";
  const tones = HA_TONES[weather]?.map((pair) => (night ? pair.map((c) => haNight(c, weather === "storm" ? 0.8 : 0.5)) : pair));
  let clouds = tones ? (wet ? HA_OVERCAST : HA_SCATTERED).map(([x, y, s, near, flip]) => haCloud(w * x, top + y * 90 * z, s * z, tones[near], flip, night ? 0.18 : 0.6)).join("") : "";
  if (weather === "storm") clouds += haBolt(w * 0.9, base + 34 * z, 0.95 * z) + haBolt(w * 0.11, base + 40 * z, 0.72 * z);
  let fall = "";
  if (wet) {
    const lines = [[], [], []];
    for (let i = 0; i < drops; i++) lines[i % 3].push(`M${haR(next() * (w + 30))} ${haR(base + next() * (ground - base - 16))}l${haR(-4 * z)} ${haR(17 * z)}`);
    fall = lines.map((l, i) => `<path d="${l.join("")}" stroke="${night ? "#a9c4f0" : "#eef7ff"}" stroke-width="${haR(1.9 * z + 0.3)}" stroke-linecap="round" opacity="${[0.5, 0.7, 0.9][i]}"/>`).join("");
  } else if (weather === "snow") {
    for (let i = 0; i < drops * 0.8; i++) fall += `<circle cx="${haR(next() * w)}" cy="${haR(base * 0.7 + next() * (ground - base * 0.7))}" r="${haR((1.4 + next() * 2.2) * z)}" fill="#fff" opacity="${haR(0.7 + next() * 0.3)}"/>`;
  } else if (weather === "fog") {
    const banks = [[0.2, 0.1, 0.34, 0.5], [0.85, 0.2, 0.3, 0.55], [0.05, 0.42, 0.3, 0.6], [0.98, 0.52, 0.28, 0.65], [0.02, 0.72, 0.26, 0.75], [0.99, 0.8, 0.28, 0.8], [0.5, 0.97, 0.7, 0.85]];
    fall = `<defs><filter id="mist" x="-20%" width="140%" y="-60%" height="220%"><feGaussianBlur stdDeviation="${haR(9 * z)}"/></filter></defs><g filter="url(#mist)" fill="${night ? "#8d9ab5" : "#fff"}">${banks.map(([x, y, rx, o]) => `<ellipse cx="${haR(w * x)}" cy="${haR(ground * y)}" rx="${haR(w * rx)}" ry="${haR(22 * z)}" opacity="${haR(night ? o * 0.45 : o)}"/>`).join("")}</g>`;
  }
  return { clouds, fall };
};

/**
 * A sky higher than usual (`over`), for a house that fills a screen: stars and a shooting one by night, a balloon, birds and more
 * clouds by day, far clouds when it is grey. From its top; nothing without that height.
 */
export const haHeavens = ({ w, over, night, weather }) => {
  if (over < 40) return "";
  const next = haRng(43);
  const z = w > 500 ? 1 : 0.62;
  const grey = HA_TONES[weather];
  if (weather) {
    if (!grey) return "";
    const far = grey[0].map((c) => (night ? haNight(c, 0.42) : c));
    // Smaller and smaller toward the horizon, none in line with another
    const count = Math.min(9, 2 + Math.round(over / 38));
    let art = "";
    for (let i = 0; i < count; i++) {
      const down = (i + 0.4 + next() * 0.5) / count;
      art += haCloud(w * ((i * 0.382 + 0.3 + next() * 0.08) % 1), 112 * z + down * over, (0.9 - down * 0.5) * (0.8 + next() * 0.4) * z, far, i % 2 ? -1 : 1, night ? 0.1 : 0.35);
    }
    return `<g opacity="${night ? 0.75 : 0.7}">${art}</g>`;
  }
  // At dawn and at dusk the sky has its own clouds; the stars are those of haClear
  if (HA_NOW.at) return "";
  if (night) {
    const [x, y] = [w * 0.7, over * 0.32];
    return `<path d="M${haR(x)} ${haR(y)}l${haR(-74 * z)} ${haR(26 * z)}" stroke="#fff" stroke-width="${haR(1.8 * z)}" stroke-linecap="round" opacity=".55"/><circle cx="${haR(x)}" cy="${haR(y)}" r="${haR(2.4 * z)}" fill="#fff"/>`;
  }
  const puffs = [[0.3, 0.1, 0.95], [0.7, 0.72, 0.72], [0.9, 0.34, 0.8], [0.12, 0.86, 0.6]].slice(0, over > 110 ? 4 : 2);
  const birds = over < 60 ? "" : haGull(w * 0.5, 46 * z + over * 0.18, 0.83 * z) + haGull(w * 0.585, 30 * z + over * 0.12, 0.61 * z) + (over > 90 ? haGull(w * 0.44, 74 * z + over * 0.12, 0.5 * z) : "");
  // The balloon needs the room to fly
  const balloon = over < 110 ? "" : `<g transform="translate(${haR(w * 0.78)} ${haR(over * 0.5)}) scale(${haR(Math.min(1, over / 190) * z)})"><path d="M-8 44L-5 58M8 44L5 58" stroke="#7a4c29" stroke-width="1.500"/><rect x="-7" y="57" width="14" height="10" rx="2" fill="#a5692f"/><path d="M0 -44C30 -44 42 -22 38 0C34 20 14 34 9 45H-9C-14 34 -34 20 -38 0C-42 -22 -30 -44 0 -44Z" fill="#f0531f"/><path d="M0 -44C15 -44 21 -22 19 0C17 20 7 34 5 45H-5C-7 34 -17 20 -19 0C-21 -22 -15 -44 0 -44Z" fill="#ffd56b"/><path d="M0 -44C5 -44 7 -22 6 0C5 20 2 34 2 45H-2C-2 34 -5 20 -6 0C-7 -22 -5 -44 0 -44Z" fill="#f0531f"/></g>`;
  return puffs.map(([x, y, s]) => haPuff(haR(w * x), haR(40 * z + y * over), haR(s * z), 0.85)).join("") + birds + balloon;
};

/** In a window, in place of its sun and its stars. */
export const haPane = (weather, x, y, w, h) => {
  if (!HA_WEATHER.includes(weather) || weather === "fog") return "";
  const [body, under] = { cloudy: ["#ffffff", "#c9d6e0"], rain: ["#c3cdd7", "#8b9aa9"], storm: ["#7f8ba1", "#4c566d"], snow: ["#ffffff", "#cddae6"] }[weather];
  const cloud = (px, py, s) => haCloud(x + w * px, y + h * py, (w * s) / 130, [body, under], 1, 0);
  const row = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
  let fall = "";
  if (weather === "rain" || weather === "storm") fall = `<path d="${row(9, (i) => `M${haR(x + w * (0.1 + i * 0.1))} ${haR(y + h * (0.42 + (i % 3) * 0.1))}l${haR(-w * 0.02)} ${haR(h * 0.12)}`)}" stroke="#e9f4ff" stroke-width="1.3" stroke-linecap="round"/>`;
  if (weather === "snow") fall = row(11, (i) => `<circle cx="${haR(x + w * (0.08 + i * 0.085))}" cy="${haR(y + h * (0.4 + ((i * 5) % 7) * 0.06))}" r="1.5" fill="#fff"/>`);
  return cloud(0.3, 0.27, 0.52) + cloud(0.74, 0.36, 0.42) + fall;
};
