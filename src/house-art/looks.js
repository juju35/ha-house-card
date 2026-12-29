// ── A house of another kind ──
// The levels from top to bottom, each split evenly between its rooms, inside the walls, the roof and the landscape of its
// style. The walls are left plain: the rooms laid over them bring their own. From the house of ha-starter's panel, copied;
// here it follows the weather, and the chalet is white only when it snows.
import { haPuff, haR, haRng } from "./scenery.js";
import { HA_SHELL, HA_STYLE, haFir, haLawn, haMountains, haN } from "./look-shells.js";
import { hrPaint } from "./house-kit.js";
import { hrSun } from "./rooms-outdoors.js";
import { haLg, haRad } from "./rooms.js";
import { haAir, haHeavens, haSkyOf } from "./weather.js";

/** The kinds of houses; the first is the one of shell.js, with its loft. */
export const HA_LOOKS = ["juju35", "country", "modern", "apartment", "chalet", "coastal", "cabin"];
const HA_LEVEL_SLAB = 11;
const haLookOf = (look) => ({ ...HA_STYLE.chalet, ...HA_STYLE[look] });
/** Nothing is dug under a pool, a shop or wheels: the basement is then the lowest level. */
export const haDug = (look) => !["modern", "apartment", "cabin"].includes(look);

// A short building: the roof on the flat, the flat on the shops, without the floors of the neighbours
const HA_SHORT = { top: 62, foot: 104 };

/** Where the levels and the rooms are, in the measures of the drawing. `short`: a building without its other floors; `air`: more sky over it. */
export const haLookPlan = ({ look, floors, x0, x1, rh, short = false, air = 0 }) => {
  const cut = short && look === "apartment";
  const { top, wall, sky, foot } = { ...haLookOf(look), ...(cut && HA_SHORT) };
  const levels = [];
  const boxes = [];
  let y = top + sky + air;
  let ground = 0;
  for (const { under = false, rooms } of floors) {
    const dug = under && haDug(look);
    if (dug && !ground) ground = y + 2;
    const h = dug ? rh - 14 : rh;
    const width = (x1 - x0 - wall * 2 - 7 * (rooms.length - 1)) / rooms.length;
    levels.push({ y, h, under: dug, n: rooms.length });
    rooms.forEach((id, k) => {
      boxes.push({ id, x: x0 + wall + k * (width + 7), y: y + HA_LEVEL_SLAB, w: width, h: h - HA_LEVEL_SLAB });
    });
    y += h;
  }
  return { short: cut, air, top: top + sky + air, levels, boxes, bottom: y, ground, grass: ground || y + HA_LEVEL_SLAB, height: y + HA_LEVEL_SLAB + (ground ? 22 : foot) };
};

// Snow on a roof: along its edge, with its icicles
const haCap = (points, thick) => `<path d="M${points.map((p) => p.map(haR).join(" ")).join("L")}" fill="none" stroke="#c3d6ea" stroke-width="${thick + 3}" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 2)"/><path d="M${points.map((p) => p.map(haR).join(" ")).join("L")}" fill="none" stroke="#fff" stroke-width="${thick}" stroke-linecap="round" stroke-linejoin="round"/>`;
const HA_ROOFS = {
  country: ({ x0, X1, c, top }) => haCap([[x0 - 42, top + 4], [c, 50], [X1 + 42, top + 4]], 13),
  coastal: ({ x0, X1 }) => haCap([[x0 - 22, 62], [X1 + 22, 62]], 12) + `<path d="M${x0 - 20} 62H${X1 + 20}L${X1 + 30} 104Q${X1 - 20} 90 ${haR(X1 - (X1 - x0) * 0.2)} 102T${haR((x0 + X1) / 2)} 98T${haR(x0 + (X1 - x0) * 0.2)} 104T${x0 - 30} 100Z" fill="#fff"/>`,
  modern: ({ x0, X1, top }) => haCap([[x0 - 28, top - 14], [X1 + 28, top - 14]], 11),
  apartment: ({ x0, X1 }) => haCap([[x0 - 14, 42], [X1 + 14, 42]], 8),
  cabin: ({ x0, X1, c, top }) => haCap([[x0 - 14, top - 6], [c, top - 36], [X1 + 14, top - 6]], 10),
};
/** The line of the roof, in the measures of the plan, for what is hung from it. */
export const haLookOutline = ({ look, x0, x1, top: topAt, short = false, air = 0 }) => {
  const c = (x0 + x1) / 2;
  if (!look) return [[x0 - 34, topAt + 2], [c, 34 + air], [x1 + 34, topAt + 2]];
  const sky = haLookOf(look).sky + air;
  const top = topAt - sky;
  const lines = {
    country: [[x0 - 40, top + 8], [c, 56], [x1 + 40, top + 8]],
    coastal: [[x0 - 48, top - 8], [x1 + 48, top - 8]],
    modern: [[x0 - 28, top - 6], [x1 + 28, top - 6]],
    apartment: short ? [[x0 - 12, top - 14], [x1 + 12, top - 14]] : [[x0 - 14, 46], [x1 + 14, 46]],
    chalet: [[x0 - 54, top + 10], [c, 44], [x1 + 54, top + 10]],
    cabin: [[x0 - 14, top], [c, top - 30], [x1 + 14, top]],
  };
  return lines[look].map(([x, y]) => [x, y + sky]);
};
// Solar panels down a slope, from (x, y) at the top
const haSlope = (x, y, dx, dy, n) => `<g transform="translate(${haR(x)} ${haR(y)}) rotate(${haR((Math.atan2(dy, dx) * 180) / Math.PI)})">${haN(n, (k) => `<g transform="translate(${k * 45} 0)"><rect y="-9" width="42" height="9" rx="1.500" fill="#1c3f78" stroke="#c6d2e2" stroke-width="1.500"/><path d="M10.500 -8v7M21 -8v7M31.500 -8v7" stroke="#7ea0d0" stroke-width="1.200"/><path d="M6 0v5M36 0v5" stroke="#6b7685" stroke-width="2.500"/></g>`)}</g>`;
const HA_WHITE = Object.fromEntries(["#b9d3a6", "#9cc083", "#c2dab2", "#a5c890"].map((c, i) => [c, i % 2 ? "#f3f8fc" : "#e3edf6"]));

/** The drawing of `haLookPlan`: `lit` its lamps outside, `solar` its panels, `beside` a place at its right. */
export const haLookPicture = ({ look, levels, w, x0, x1: X1, top: topAt, bottom, ground: dug, grass, height, night, solar, weather, beside, short, air: over = 0 }) => {
  const ST = haLookOf(look);
  const { wall } = ST;
  const sky = ST.sky + over;
  // The shells are drawn with their roof from 0, the sky above it
  const [top, y, ground, G, H] = [topAt, bottom, dug, grass, height].map((v) => v && v - sky);
  const on = night;
  const white = weather === "snow";
  const u = "k";
  const bw = X1 - x0;
  const c = (x0 + X1) / 2;
  const puff = (...p) => (weather ? "" : haPuff(...p));
  let g = "";
  for (const { y: at, h, under, n } of levels) {
    const ly = at - sky;
    const width = (bw - wall * 2 - 7 * (n - 1)) / n;
    g += `<rect x="${x0}" y="${ly}" width="${bw}" height="${h + HA_LEVEL_SLAB}" fill="${under ? "#4e4945" : ST.beam || "url(#kb)"}"/>${haN(n, (k) => `<rect x="${haR(x0 + wall + k * (width + 7))}" y="${ly + HA_LEVEL_SLAB}" width="${haR(width)}" height="${h - HA_LEVEL_SLAB + 1}" fill="url(#kw)"/>`)}`;
    // Beam ends and the slab's grain
    if (!under && ST.boards) g += `<path d="M${x0} ${ly + 3.5}H${X1}M${x0} ${ly + 7.5}H${X1}" stroke="#5b3a22" stroke-opacity=".45" stroke-width=".9"/>${haN(9, (a) => `<rect x="${haR(x0 + 12 + (a * (bw - 34)) / 8)}" y="${ly + 1.5}" width="9" height="8" rx="1" fill="#7a4c29"/><path d="M${haR(x0 + 14 + (a * (bw - 34)) / 8)} ${ly + 5.5}h5" stroke="#b98253" stroke-width=".9"/>`)}`;
  }
  g += `<rect x="${x0}" y="${y}" width="${bw}" height="${HA_LEVEL_SLAB}" fill="${ground ? "#4e4945" : ST.beam || "#6b4226"}"/>`;
  const sr = haRng(91);
  const soil = ground ? `<rect y="${G}" width="${w}" height="${H - G}" fill="url(#${u}e)"/>${Array.from({ length: 26 }, (_, _n) => { const q = sr, xx = q() * w; q(); q(); return xx > x0 - 12 && xx < X1 + 12 ? "" : `<ellipse cx="${haR(xx)}" cy="${haR(G + 22 + q() * (H - G - 32))}" rx="${haR(4 + q() * 8)}" ry="${haR(2.5 + q() * 3.500)}" fill="${q() > 0.5 ? "#6d543f" : "#a08a72"}"/>`; }).join("")}<path d="M0 ${G + 46}Q${w * 0.06} ${G + 40} ${x0} ${G + 48}M${X1} ${G + 48}Q${w * 0.95} ${G + 40} ${w} ${G + 47}" stroke="#6d543f" stroke-width="2" fill="none"/>` : "";
  const drifts = !white ? "" : `<path d="M0 ${G - 12}Q${x0 * 0.5} ${G - 24} ${x0 - 4} ${G - 7}V${G + 8}H0ZM${X1 + 4} ${G - 7}Q${w - x0 * 0.45} ${G - 24} ${w} ${G - 12}V${G + 8}H${X1 + 4}Z" fill="#fff"/><path d="M0 ${G + 6}Q${x0 * 0.5} ${G + 2} ${x0} ${G + 7}M${X1} ${G + 7}Q${w - x0 * 0.5} ${G + 2} ${w} ${G + 6}" stroke="#c3d6ea" stroke-width="3" fill="none"/>${ground ? "" : `<path d="M0 ${G - 4}H${w}V${H}H0Z" fill="#fff"/>`}`;
  // The sky of the header above; its end is that of the style
  const air = haAir(weather, night);
  const town = look === "apartment";
  // What it holds stays at its top, whatever the sky the house leaves over it
  const up = (art) => (over && art ? `<g transform="translate(0 ${-over})">${art}</g>` : art);
  const held = haSkyOf(weather, { w, ground: (town ? H - 20 : G) + over, night: false, z: w > 500 ? 1 : 0.62, drops: Math.min(1100, w * 0.6 * (1 + over / 400)) });
  const clouds = up(haHeavens({ w, over, night, weather }) + held.clouds);
  const fall = up(held.fall);
  const orb = weather || (town && !over) ? "" : `<g transform="translate(${haR(w * 0.075)} ${haR((w > 500 ? 40 : 28) - over * 0.7)}) scale(${w > 500 ? 1.1 : 0.7})">${hrPaint(hrSun(0, 0), "", { on: false, night })}</g>`;
  const veil = night ? `<rect y="${-sky}" width="${w}" height="${(town ? H : G) + sky}" fill="#101a3a" opacity=".62"/>` : "";
  let art;
  if (look === "chalet") art = haChalet({ w, x0, X1, c, top, G, H, on, u, white, solar, levels: g, back: orb, clouds, veil, fall, soil, drifts });
  else {
    const at = { w, x0, X1, c, top, G, H, on, u, ground, solar, beside, puff, short };
    const sh = HA_SHELL[look](at);
    const roof = white ? HA_ROOFS[look](at) : "";
    const slope = solar && look === "country" ? haSlope(c + 40, 62 + (40 * (top - 50)) / (bw / 2 + 42) - 12, bw / 2 + 42, top - 50, bw > 420 ? 4 : 2) : "";
    const cover = !white ? "" : town ? `<rect y="${H - 36}" width="${w}" height="8" fill="#fff"/>` : drifts;
    art = `${clouds}${night ? "" : orb}${sh.back}${veil}${night ? orb : ""}${soil}${sh.behind}${cover}${g}${sh.front}${slope}${roof}${fall ? `<g opacity="${night ? 0.6 : 1}">${fall}</g>` : ""}`;
  }
  let svg = `<g transform="translate(0 ${sky})">${art}</g>`;
  if (white) for (const [from, to] of Object.entries(HA_WHITE)) svg = svg.replaceAll(from, to);
  for (const [from, to] of ST.map || []) svg = svg.replaceAll(from, to);
  return {
    defs: `${haLg("ks", air[0], weather || night ? air[1] : ST.air[1])}${haLg("kb", "#a06b3e", "#7a4c29", 1)}${haLg("kr", "#8d5a32", "#5b3a22")}${haLg("ke", "#8d755d", "#6f5a46")}${haLg("kw", ...ST.paper)}${haRad("GLOW", "#ffd56b", "#ffd56b", 0.62)}`,
    art: `<rect width="${w}" height="${height}" fill="url(#ks)"/>${svg}`,
  };
};

// The chalet: its frame, its attic, the mountains and the firs
const haChalet = ({ w, x0, X1, c, top, G, H, on, u, white, solar, levels, back, clouds, veil, fall, soil, drifts }) => {
  // Attic: the frame, the insulation and what is stored there.
  const a0 = top + 2, ap = 74, slope = (a0 - ap) / (c - x0);
  const attic = `<path d="M${x0 + 6} ${a0}L${c} ${ap}L${X1 - 6} ${a0}Z" fill="url(#${u}w)"/><path d="M${x0 + 30} ${a0}L${c} ${ap + 14}L${X1 - 30} ${a0}" fill="none" stroke="#e8c26a" stroke-width="9"/><path d="M${x0 + 30} ${a0}L${c} ${ap + 14}L${X1 - 30} ${a0}" fill="none" stroke="#f6dd97" stroke-width="9" stroke-dasharray="3 5"/>
<circle cx="${c}" cy="${ap + 55}" r="17" fill="#6b4226"/><circle cx="${c}" cy="${ap + 55}" r="13" fill="${on ? "#5f7fb0" : "#cfe3f2"}"/><path d="M${c - 13} ${ap + 55}H${c + 13}M${c} ${ap + 42}V${ap + 68}" stroke="#6b4226" stroke-width="2"/>
<path d="M${c - 74} ${a0}V${a0 - 66 * slope * 1.35}M${c + 74} ${a0}V${a0 - 66 * slope * 1.35}" stroke="#7a4c29" stroke-width="7"/><path d="M${c - 102} ${a0 - 54}H${c + 102}" stroke="#8d5a32" stroke-width="7"/><path d="M${c - 74} ${a0 - 20}L${c - 44} ${a0 - 52}M${c + 74} ${a0 - 20}L${c + 44} ${a0 - 52}" stroke="#7a4c29" stroke-width="5"/>
<g transform="translate(${c - 136} ${a0})"><rect x="0" y="-22" width="34" height="22" fill="#c69a64"/><path d="M0 -14H34M17 -22V-14" stroke="#93683a"/><rect x="6" y="-36" width="24" height="14" fill="#d9b07c"/><path d="M18 -36V-28" stroke="#93683a" stroke-width="3"/></g>
<g transform="translate(${c - 52} ${a0})"><path d="M0 0V-14Q0 -22 9 -22H31Q40 -22 40 -14V0Z" fill="#7d3f2a"/><path d="M0 -12H40M10 -22V0M30 -22V0" stroke="#c9a24a" stroke-width="2"/><rect x="17" y="-14" width="6" height="6" fill="#e6c25a"/></g>
<g transform="translate(${c + 22} ${a0})"><path d="M0 0L7 -46Q9 -51 11 -46L5 0ZM10 0L20 -46Q23 -50 24 -45L15 0Z" fill="#c8483c"/><path d="M4 -20L8 -20M14 -20L19 -20" stroke="#20262f" stroke-width="4"/><path d="M29 0L34 -42M36 0L38 -42" stroke="#59616c" stroke-width="1.800"/><circle cx="29.500" cy="-5" r="3.500" fill="none" stroke="#59616c"/><circle cx="36.300" cy="-5" r="3.500" fill="none" stroke="#59616c"/></g>
<g transform="translate(${c + 92} ${a0})"><path d="M0 -4H44Q52 -4 52 -12" stroke="#8d5a32" stroke-width="3.500" fill="none"/><path d="M2 -14H42" stroke="#b98253" stroke-width="4.500"/><path d="M8 -4V-13M34 -4V-13" stroke="#8d5a32" stroke-width="3"/></g>${on ? "" : `<path d="M${x0 + 6} ${a0}L${c} ${ap}L${X1 - 6} ${a0}Z" fill="#27466f" opacity=".12"/>`}`;
  // The roof
  const L = [x0 - 54, top + 14], Rr = [X1 + 54, top + 14], A = [c, 44];
  const roof = `<path d="M${L[0]} ${L[1]}L${A[0]} ${A[1]}L${Rr[0]} ${Rr[1]}L${Rr[0] - 12} ${Rr[1] + 15}L${A[0]} ${A[1] + 27}L${L[0] + 12} ${L[1] + 15}Z" fill="url(#${u}r)"/><path d="M${L[0] + 6} ${L[1] + 7}L${A[0]} ${A[1] + 12}L${Rr[0] - 6} ${Rr[1] + 7}" fill="none" stroke="#3f2816" stroke-width="1.300"/><path d="M${L[0] + 9} ${L[1] + 11}L${A[0]} ${A[1] + 19}L${Rr[0] - 9} ${Rr[1] + 11}" fill="none" stroke="#a06b3e" stroke-width="1.200"/>
${Array.from({ length: 13 }, (_, n) => { const t = (n + 0.5) / 13; return [t, -t].map((s) => { const x = c + s * (c - L[0] - 16), yy = A[1] + 27 + Math.abs(s) * (L[1] + 15 - A[1] - 27); return `<path d="M${haR(x - 7)} ${haR(yy + Math.sign(s) * -3.500)}Q${haR(x)} ${haR(yy + 9)} ${haR(x + 7)} ${haR(yy + Math.sign(s) * 3.500)}Z" fill="#5b3a22"/>`; }).join(""); }).join("")}
<path d="M${A[0]} ${A[1] + 15}l9 12l-9 16l-9 -16Z" fill="#6b4226" stroke="#a06b3e"/><circle cx="${A[0]}" cy="${A[1] + 28}" r="2.600" fill="#f3e3c2"/>`;
  const drift = `<path d="M${L[0] - 7} ${L[1] + 4}Q${L[0] - 9} ${L[1] - 13} ${L[0] + 12} ${L[1] - 21}L${A[0] - 20} ${A[1] - 14}Q${A[0]} ${A[1] - 25} ${A[0] + 20} ${A[1] - 14}L${Rr[0] - 12} ${Rr[1] - 21}Q${Rr[0] + 9} ${Rr[1] - 13} ${Rr[0] + 7} ${Rr[1] + 4}Q${Rr[0] - 2} ${Rr[1] + 9} ${Rr[0] - 12} ${Rr[1] - 2}L${A[0]} ${A[1] + 5}L${L[0] + 12} ${L[1] - 2}Q${L[0] + 2} ${L[1] + 9} ${L[0] - 7} ${L[1] + 4}Z" fill="#fff"/><path d="M${L[0] - 5} ${L[1] + 3}Q${L[0] + 2} ${L[1] + 7} ${L[0] + 12} ${L[1] - 3}L${A[0]} ${A[1] + 4}L${Rr[0] - 12} ${Rr[1] - 3}Q${Rr[0] - 2} ${Rr[1] + 7} ${Rr[0] + 5} ${Rr[1] + 3}" fill="none" stroke="#c3d6ea" stroke-width="4"/>${[[6, 17], [15, 11], [25, 20], [36, 9], [47, 14]].map(([d, k]) => [[L[0] + d, 1], [Rr[0] - d, -1]].map(([x]) => { const yy = L[1] + 9 - d * 0.42; return `<path d="M${x - 2.400} ${haR(yy)}L${x} ${haR(yy + k)}L${x + 2.400} ${haR(yy)}Z" fill="#dcedfa" stroke="#b5d0e8" stroke-width=".6"/>`; }).join("")).join("")}`;
  const cr = haRng(11); let cs = ""; for (let yy = 0; yy < 94; yy += 9) for (let xx = (yy / 9) % 2 ? -7 : 0; xx < 40; xx += 14) { const a = Math.max(0, xx), b = Math.min(40, xx + 13); if (b - a > 2) cs += `<rect x="${472 + a}" y="${26 + yy}" width="${b - a}" height="8" rx="2" fill="${["#a59c93", "#b5ada4", "#8f867d"][Math.floor(cr() * 3)]}"/>`; }
  // On the right slope, whatever the width
  const chim = `<g transform="translate(${haR(c + 0.49 * (Rr[0] - c) - 492)} ${haR(44 + 0.49 * (Rr[1] - 44) - 131)})"><rect x="472" y="26" width="40" height="96" fill="#756d65"/>${cs}<rect x="466" y="18" width="52" height="9" rx="2" fill="#8f867d"/>${white ? '<path d="M464 19Q464 7 478 7H506Q520 7 520 19Z" fill="#fff"/><path d="M466 18H518" stroke="#c3d6ea" stroke-width="2.500"/>' : ""}${on ? '<g fill="#fff" opacity=".8"><circle cx="496" cy="-2" r="7"/><circle cx="505" cy="-12" r="9"/><circle cx="518" cy="-24" r="11"/></g>' : ""}</g>`;
  const out = `<g transform="translate(${x0 - 46} ${G})"><path d="M-2 -52H44L46 -58H-4Z" fill="#6b4226"/>${white ? '<path d="M-6 -58Q-4 -67 6 -67H38Q48 -66 48 -58Z" fill="#fff"/>' : ""}<path d="M1 -52V0M41 -52V0" stroke="#7a4c29" stroke-width="3"/>${[0, 1, 2, 3, 4].map((a) => [0, 1, 2].map((b) => `<circle cx="${9 + b * 12 + (a % 2) * 3}" cy="${-5 - a * 9.500}" r="4.900" fill="${(a + b) % 2 ? "#d9ae7c" : "#c99762"}" stroke="#7a4c29" stroke-width="1.200"/><circle cx="${9 + b * 12 + (a % 2) * 3}" cy="${-5 - a * 9.500}" r="2" fill="none" stroke="#a9753f" stroke-width=".8"/>`).join("")).join("")}</g>
<g transform="translate(${X1 + 10} ${G})"><path d="M8 0L20 -58" stroke="#8d5a32" stroke-width="3"/><path d="M20 0L30 -56" stroke="#8d5a32" stroke-width="3"/>${[12, 24, 36, 48].map((a) => `<path d="M${8 + a * 0.2} ${-a}L${20 + a * 0.18} ${-a}" stroke="#b98253" stroke-width="3"/>`).join("")}<path d="M20 -58Q22 -66 29 -64T30 -56" stroke="#8d5a32" stroke-width="3" fill="none"/></g>`;
  const lamp = `<g transform="translate(${X1 - 2} ${G - 78})">${on ? `<circle cx="12" cy="6" r="42" fill="url(#GLOW)"/>` : ""}<path d="M0 -8H12V-3" stroke="#2b313c" stroke-width="2.500" fill="none"/><path d="M6 -3H18L16 12H8Z" fill="${on ? "#ffe39a" : "#dfe6ee"}" stroke="#2b313c" stroke-width="1.800"/><path d="M4 -3L12 -9L20 -3Z" fill="#2b313c"/></g>`;
  const meadow = white ? `<path d="M0 ${G - 30}Q${w * 0.25} ${G - 48} ${w * 0.5} ${G - 34}T${w} ${G - 36}V${G + 8}H0Z" fill="#eef4fa"/>` : haLawn(w, G - 26, H, 31, "#a6cf7e", "#76ad55");
  const firs = [[22, G - 18, 1.35], [w - 22, G - 20, 1.5], [66, G - 26, 0.9], [w - 68, G - 26, 0.85], [4, G - 4, 1]].map(([x, y, s]) => haFir(x, y, s, white)).join("");
  const sun = solar ? haSlope(c - 40 - (c - L[0]) * 0.72, 44 + (0.72 + 40 / (c - L[0])) * (L[1] - 44) - (white ? 20 : 6), c - L[0], 44 - L[1], X1 - x0 > 420 ? 4 : 2) : "";
  return `${clouds}${on ? "" : back}${haN(Math.ceil(w / 1400), (k) => `<g transform="translate(${k * 1400} 0)">${haMountains(G, Math.min(w, 1400))}</g>`)}${meadow}${firs}${veil}${on ? back : ""}${soil}${chim}${attic}${levels}${roof}${white ? drift : ""}${sun}${drifts}${out}${lamp}${fall}`;
};
