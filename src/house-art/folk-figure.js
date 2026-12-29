// ── Someone, standing ──
// `figure()` of ha-seasons (scripts/people.py), copied, not shared: real proportions, lit from the left, 100 high, the feet
// at (0, 0). Only what the people of the rooms wear is kept.
import { hf, hfDim, hfHair, hfHat, hfLine, hfMix, hfPath, HF_ROUND } from "./folk-head.js";

const hfDark = (c, t) => hfMix(c, "#000000", t);
const hfLit = (c, t) => hfMix(c, "#ffffff", t);
// The hand of a pose, from the shoulder: how far out, how high
const HF_ARMS = { up: [3, -114], out: [16, -74], wave: [8, -100], hip: [3, -54] };

const hfElbow = (sx, sy, hx, hy, sg) => {
  const [dx, dy] = [hx - sx, hy - sy];
  const ln = Math.hypot(dx, dy) || 1;
  const bend = Math.min(7, Math.max(1.1, Math.sqrt(Math.max(0, 16.6 ** 2 - (ln / 2) ** 2)) * 0.55));
  let [px, py] = [-dy / ln, dx / ln];
  if (sg * dx < Math.max(0, 0.45 * dy) ? sg * px < 0 : py < 0 || (py === 0 && sg * px < 0)) [px, py] = [-px, -py];
  return [(sx + hx) / 2 + px * bend, (sy + hy) / 2 + py * bend];
};

/** A sleeve from the shoulder to the wrist: its outline, then its two edges below the armpit. */
const hfSleeve = (s, e, w, k) => {
  const a = [s[0] + (e[0] - s[0]) * 0.66, s[1] + (e[1] - s[1]) * 0.66];
  const b = [e[0] + (w[0] - e[0]) * 0.34, e[1] + (w[1] - e[1]) * 0.34];
  const n1 = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1;
  const n2 = Math.hypot(w[0] - e[0], w[1] - e[1]) || 1;
  const [ux, uy, vx, vy] = [(e[0] - s[0]) / n1, (e[1] - s[1]) / n1, (w[0] - e[0]) / n2, (w[1] - e[1]) / n2];
  const m = Math.hypot(uy + vy, ux + vx) || 1;
  const [mx, my] = [-(uy + vy) / m, (ux + vx) / m];
  const miter = Math.min(1.7, 1 / Math.max(0.3, mx * -uy + my * ux));
  const r = 2.75 * k;
  const start = Math.min(0.6, 5.4 / n1);
  const pt = (q, n, d) => hf`${q[0] + n[0] * d} ${q[1] + n[1] * d}`;
  let edges = "";
  const [p, q] = [1, -1].map((sg) => {
    const n = [-uy * sg, ux * sg];
    const o = [-vy * sg, vx * sg];
    const elbow = pt(e, [mx * sg, my * sg], 1.95 * k * miter);
    const side = [pt(s, n, r), pt(a, n, 2.2 * k), elbow, pt(b, o, 1.95 * k), pt(w, o, 1.45 * k)];
    edges += `M${pt([s[0] + (e[0] - s[0]) * start, s[1] + (e[1] - s[1]) * start], n, r - ((r - 2.2 * k) * start) / 0.66)}L${side[1]}Q${elbow} ${side[3]}L${side[4]}`;
    return side;
  });
  return [hf`M${p[0]}L${p[1]}Q${p[2]} ${p[3]}L${p[4]}L${q[4]}L${q[3]}Q${q[2]} ${q[1]}L${q[0]}A${r} ${r} 0 0 0 ${p[0]}Z`, edges];
};

const hfHand = (x, y, ang, skin, edge, inner, open) => {
  const u = 1.25;
  const [c, s] = [Math.cos((ang * Math.PI) / 180), Math.sin((ang * Math.PI) / 180)];
  const flip = (Math.abs(c) > 0.8 ? c < 0 : s * inner < 0) ? -1 : 1;
  const line = hf`stroke="${edge}" stroke-width="${0.28 * u}" stroke-linejoin="round" ${HF_ROUND}`;
  const d = (...pts) => pts.map(([a, b]) => hf`${a * u} ${b * u}`).join(" ");
  const thumb = hfPath(`M${d([0.2, -0.9])}C${d([0.9, -2.1], [2, -2.4], [2.5, -1.9])}C${d([2.6, -1.3], [1.7, -1], [1.3, -0.5])}z`, skin, line);
  let body;
  if (open) {
    const tips = [-1, -0.32, 0.36, 1.02].map((t) => `M${d([1.4, t])}L${d([4.3 - Math.abs(t - 0.1) * 0.5, t * 1.75])}`).join("");
    body = hfLine(tips, edge, 1.05 * u, HF_ROUND) + hfPath(`M${d([-0.9, -0.95])}C${d([0, -1.2], [0.8, -1.4], [1.9, -1.35])}Q${d([2.5, 0], [1.9, 1.4])}C${d([0.8, 1.4], [0, 1.2], [-0.9, 0.95])}z`, skin, line) + hfLine(tips, skin, 0.62 * u, HF_ROUND);
  } else {
    body = hfPath(`M${d([-0.9, -0.95])}C${d([0, -1.2], [0.8, -1.4], [1.7, -1.35])}C${d([3.2, -1.25], [4.4, -0.9], [4.5, -0.2])}C${d([4.5, 0.6], [3.6, 1.2], [2.4, 1.3])}C${d([1.2, 1.4], [0.2, 1.2], [-0.9, 0.95])}z`, skin, line) + `<path d="M${d([2.3, -0.62])}L${d([4.1, -0.6])}M${d([2.2, 0.02])}L${d([4.3, 0.02])}M${d([2.2, 0.66])}L${d([3.7, 0.62])}" ${line} opacity=".7"/>`;
  }
  return hf`<g transform="translate(${x} ${y}) rotate(${ang}) scale(1 ${flip})" fill="none">${body}${thumb}</g>`;
};

/** A leg and its shoe, on the side `s`. */
const hfLeg = (s, { hw, hip, knee, bare, skin, paint, c, shoe }) => {
  const [kn, cf, an] = bare ? [2.2, 2.45, 1.35] : [2.65, 2.5, 2.15];
  const crotch = hip + 6;
  const lx = hw * 0.5;
  const ax = hw * 0.46;
  const calf = knee * 0.72;
  const pt = (a, b) => hf`${s * a} ${b}`;
  const leg = `M${pt(0, hip - 1)}L${pt(hw - 0.3, hip - 1)}C${pt(hw + 0.1, hip + 7)} ${pt(lx + kn + 0.7, knee - 7)} ${pt(lx + kn, knee)}C${pt(lx + kn - 0.2, knee + 2)} ${pt(lx + cf + 0.2, calf - 1)} ${pt(lx + cf, calf)}C${pt(lx + cf - 0.3, calf * 0.6)} ${pt(ax + an, -7)} ${pt(ax + an, -2.6)}L${pt(ax - an, -2.6)}C${pt(ax - an, -7)} ${pt(lx - cf - 0.1, calf * 0.6)} ${pt(lx - cf, calf)}C${pt(lx - cf, calf - 2)} ${pt(lx - kn, knee + 2)} ${pt(lx - kn, knee)}C${pt(lx - kn - 0.3, knee - 7)} ${pt(0.9, crotch + 5)} ${pt(0, crotch)}Z`;
  const seams = bare
    ? hfLine(`M${pt(lx - 1.1, knee + 0.6)}Q${pt(lx, knee + 1.8)} ${pt(lx + 1.1, knee + 0.6)}`, hfDark(skin, 0.38), 0.3, 'opacity=".6"')
    : hfLine(`M${pt(lx + 0.5, hip + 8)}Q${pt(lx + 0.5, knee - 6)} ${pt(lx + 0.2, knee)}T${pt(ax + 0.1, -4)}`, hfDark(c, 0.25), 0.3) + hfLine(`M${pt(0.4, crotch + 0.4)}Q${pt(2.4, crotch + 1)} ${pt(4, crotch - 1.4)}M${pt(lx - 1.8, knee - 0.6)}Q${pt(lx - 0.2, knee + 0.8)} ${pt(lx + 1.4, knee - 0.2)}M${pt(ax - 1.8, -5)}Q${pt(ax, -4)} ${pt(ax + 1.8, -5)}`, hfDark(c, 0.34), 0.32, HF_ROUND);
  return (
    hfPath(leg, paint, hf`stroke="${hfDark(bare ? skin : c, 0.42)}" stroke-width="${0.35}" stroke-linejoin="round"`) +
    seams +
    hfPath(`M${pt(ax - 2.3, -3.5)}L${pt(ax + 1.9, -3.5)}C${pt(ax + 3.6, -3)} ${pt(ax + 5, -2.2)} ${pt(ax + 5, -0.7)}L${pt(ax + 5, 0)}L${pt(ax - 2.5, 0)}Q${pt(ax - 2.8, -2)} ${pt(ax - 2.3, -3.5)}z`, shoe) +
    hfLine(`M${pt(ax - 2.5, -0.3)}L${pt(ax + 5, -0.3)}`, hfLit(shoe, 0.35), 0.6) +
    hfLine(`M${pt(ax + 0.4, -2.8)}Q${pt(ax + 2.4, -2.7)} ${pt(ax + 3.7, -1.7)}`, "#fff", 0.35, 'opacity=".35"')
  );
};

const hfFace = ({ y: hy, rx, ry }, { skin, paint, hair, child, soft, beard, dark }) => {
  const edge = hfDark(skin, 0.38);
  const jaw = soft ? 0.78 : 0.9;
  const o = [
    hf`<path d="M${-1.9} ${hy + ry * 0.62}L${-2.3} ${hy + (child ? 10.7 : 9.2)}q2.3 2.9 4.6 0L${1.9} ${hy + ry * 0.62}z" fill="${paint}"/>`,
    hf`<path d="M${-1.9} ${hy + ry * 0.7}q1.9 1.6 3.8 0v1q-1.9 1 -3.8 0z" fill="#000" opacity=".18"/>`,
  ];
  for (const s of [-1, 1]) {
    o.push(hf`<path d="M${s * rx * 0.96} ${hy - 1.6}q${s * 1.8} -.4 ${s * 1.6} 2q${-s * 0.2} 1.8 ${-s * 1.4} 1.6z" fill="${s < 0 ? skin : hfDark(skin, 0.1)}" stroke="${edge}" stroke-width="${0.25}"/>` + hfLine(hf`M${s * rx * 1.08} ${hy - 0.8}q${s * 0.7} .6 ${s * 0.2} 1.6`, edge, 0.2));
  }
  o.push(
    hfPath(hf`M${-rx} ${hy - ry * 0.25}C${-rx} ${hy - ry * 1.08} ${rx} ${hy - ry * 1.08} ${rx} ${hy - ry * 0.25}C${rx} ${hy + ry * 0.42} ${rx * jaw * 0.62} ${hy + ry * 0.96} 0 ${hy + ry}C${-rx * jaw * 0.62} ${hy + ry * 0.96} ${-rx} ${hy + ry * 0.42} ${-rx} ${hy - ry * 0.25}z`, paint, hf`stroke="${edge}" stroke-width="${0.3}"`),
    hfPath(hf`M${rx * 0.55} ${hy - ry * 0.7}C${rx} ${hy} ${rx * 0.7} ${hy + ry * 0.7} ${rx * 0.1} ${hy + ry * 0.98}C${rx * 0.8} ${hy + ry * 0.6} ${rx} ${hy} ${rx * 0.95} ${hy - ry * 0.5}z`, "#000", 'opacity=".08"'),
  );
  const ey = hy + (child ? 0.6 : 0.1);
  const ew = child ? 1.5 : 1.25;
  for (const s of [-1, 1]) {
    const ex = s * rx * 0.4;
    const bx = ex + s * 0.2;
    o.push(
      hfPath(hf`M${ex - ew} ${ey}Q${ex} ${ey - ew * 0.85} ${ex + ew} ${ey}Q${ex} ${ey + ew * 0.55} ${ex - ew} ${ey}z`, "#fbf8f4"),
      hf`<circle cx="${ex + 0.1}" cy="${ey - 0.05}" r="${ew * 0.52}" fill="#5a3a22"/><circle cx="${ex + 0.1}" cy="${ey - 0.05}" r="${ew * 0.26}" fill="#120c08"/><circle cx="${ex - 0.15}" cy="${ey - 0.3}" r="${ew * 0.14}" fill="#fff"/>`,
      hfLine(hf`M${ex - ew * 1.1} ${ey + 0.05}Q${ex} ${ey - ew * 1.05} ${ex + ew * 1.1} ${ey - 0.1}`, "#2a1a12", 0.42, HF_ROUND),
      hfLine(hf`M${ex - ew * 0.9} ${ey - ew * 0.9}Q${ex} ${ey - ew * 1.5} ${ex + ew * 0.9} ${ey - ew * 0.85}`, hfDark(skin, 0.25), 0.2),
      hfLine(hf`M${bx - s * ew * 1.1} ${ey - ew * 1.55}Q${bx} ${ey - ew * 2.25} ${bx + s * ew * 1.25} ${ey - ew * 1.6}`, hfDark(hair, 0.1), soft && !child ? 0.42 : 0.55, HF_ROUND),
    );
  }
  const ny = hy + ry * (child ? 0.36 : 0.32);
  const my = hy + ry * (child ? 0.6 : 0.58);
  const mw = soft ? 2 : 2.2;
  o.push(
    hfLine(hf`M.5 ${ey - 0.4}Q1.1 ${ny - 1.6} 1.3 ${ny}`, hfDark(skin, 0.22), 0.35),
    hfLine(hf`M-1.2 ${ny + 0.2}q.5 .6 1.1 .2M.1 ${ny + 0.4}q.6 .2 1.1 -.2`, edge, 0.3),
    hf`<ellipse cx="-.3" cy="${ny - 0.5}" rx=".5" ry=".4" fill="#fff" opacity=".25"/>`,
    hfPath(hf`M${-mw} ${my}Q0 ${my + 1.9} ${mw} ${my}Q0 ${my + 0.5} ${-mw} ${my}z`, "#6a2a24"),
    hfLine(hf`M${-mw * 0.7} ${my + 0.35}Q0 ${my + 0.9} ${mw * 0.7} ${my + 0.35}`, "#fbf8f2", 0.45),
    hfLine(hf`M${-mw * 0.8} ${my + 1.3}Q0 ${my + 2.3} ${mw * 0.8} ${my + 1.3}`, hfMix(skin, "#b03a3a", soft ? 0.45 : 0.3), 0.45),
    ...[-1, 1].map((s) => hf`<ellipse cx="${s * rx * 0.58}" cy="${hy + ry * 0.32}" rx="1.5" ry="1" fill="#e0604a" opacity="${soft ? ".28" : ".14"}"/>`),
  );
  if (beard) {
    const b = hfDim(beard, dark, 0.15);
    const hairs = [-3, -2, -1, 0, 1, 2, 3].map((k) => hf`M${k * 0.9} ${my + 2.6}Q${k} ${my + 3.2} ${k * 0.85} ${hy + ry * (1.22 - 0.022 * k * k)}`).join("");
    o.push(
      hfPath(hf`M${-rx * 0.98} ${hy}C${-rx} ${hy + ry * 0.8} ${-rx * 0.5} ${hy + ry * 1.25} 0 ${hy + ry * 1.3}C${rx * 0.5} ${hy + ry * 1.25} ${rx} ${hy + ry * 0.8} ${rx * 0.98} ${hy}C${rx * 0.7} ${hy + ry * 0.5} ${mw} ${my + 2.4} 0 ${my + 2.2}C${-mw} ${my + 2.4} ${-rx * 0.7} ${hy + ry * 0.5} ${-rx * 0.98} ${hy}z`, b),
      hfLine(hairs, hfDark(b, 0.3), 0.2),
      hfPath(hf`M${-mw - 0.4} ${my + 0.2}Q0 ${my - 1.8} ${mw + 0.4} ${my + 0.2}Q0 ${my - 0.6} ${-mw - 0.4} ${my + 0.2}z`, b),
    );
  }
  return o.join("");
};

/**
 * `top`, `bottom`, `skin`, `hair` the colours; `kind` "child"; `dress`, `coat` where their hem is; `pose` the arm at the right then the
 * one at the left; `hold(right, left, head)` what the hands hold. The gradients go with it, named from `id`.
 */
export const hfFigure = ({ top, bottom, skin, hair, kind, dress, coat, pose, hold, hat, hatColor, style = "short", beard, apron, shoes = "#2a2220", scarf, collar, belt, sleeves }, dark = false, id = "hf") => {
  const child = kind === "child";
  const female = dress != null || ["long", "bun", "braids", "ponytail"].includes(style);
  const [shirt, legs, face, locks] = [hfDim(top, dark), hfDim(bottom, dark), hfDim(skin, dark, 0.18), hfDim(hair, dark, 0.15)];
  const defs = new Map();
  const stops = (list) => list.map(([at, c]) => `<stop offset="${at}" stop-color="${c}"/>`).join("");
  const grad = (name, end, list) => {
    if (!defs.has(name)) defs.set(name, `<linearGradient id="${id}${name}" x1="0" y1="0" ${end}>${stops(list)}</linearGradient>`);
    return `url(#${id}${name})`;
  };
  const cloth = (c) => grad(`h${c.slice(1)}`, 'x2="1" y2="0"', [[0, hfDark(c, 0.12)], [0.22, hfLit(c, 0.2)], [0.5, c], [1, hfDark(c, 0.32)]]);
  const hang = (c) => grad(`v${c.slice(1)}`, 'x2=".4" y2="1"', [[0, hfLit(c, 0.2)], [0.55, c], [1, hfDark(c, 0.32)]]);
  const paint = grad("skin", 'x2="1" y2="1"', [[0, hfLit(face, 0.14)], [0.6, face], [1, hfDark(face, 0.18)]]);
  const edge = hfDark(face, 0.38);
  const head = child ? { y: -85, rx: 7.6, ry: 9.2 } : { y: -92.5, rx: 5.3, ry: 6.7 };
  const [sy, sw, ww, hw, wy, hip, knee] = child ? [-71, 9.8, 7.4, 8, -54, -44, -21] : [-80, female ? 10.2 : 11.6, female ? 6.8 : 8.4, female ? 9.4 : 8.8, -59, -48, -24];
  const o = [];
  if (style === "long" || style === "wavy") {
    const { y, rx } = head;
    o.push(hfPath(hf`M${-rx * 1.12} ${y - 1}C${-rx * 1.5} ${y + 10} ${-rx * 1.3} ${y + 18} ${-rx * 0.9} ${y + 21}H${rx * 0.9}C${rx * 1.3} ${y + 18} ${rx * 1.5} ${y + 10} ${rx * 1.12} ${y - 1}z`, hfDark(locks, 0.15)));
  }
  const bare = dress != null && dress > -26;
  for (const s of [-1, 1]) o.push(hfLeg(s, { hw, hip, knee, bare, skin: face, paint: bare ? paint : cloth(legs), c: legs, shoe: hfDim(shoes, dark, 0.1) }));
  const line = (c) => hf`stroke="${hfDark(c, 0.42)}" stroke-width="${0.35}"`;
  const hem = dress ?? coat;
  if (hem != null) {
    const flare = 5 + (hem - hip) * -0.18;
    const skirt = hf`M${-ww - 0.4} ${wy + 1}H${ww + 0.4}C${hw + 1} ${hip} ${hw + flare * 0.7} ${(hip + hem) / 2} ${hw + flare} ${hem}Q0 ${hem + 2.4} ${-hw - flare} ${hem}C${-hw - flare * 0.7} ${(hip + hem) / 2} ${-hw - 1} ${hip} ${-ww - 0.4} ${wy + 1}z`;
    o.push(
      hfPath(skirt, cloth(shirt), line(shirt)),
      hfPath(skirt, hang(shirt), 'opacity=".55"'),
      ...[-3, -1.5, 0, 1.5, 3].map((k) => hfLine(hf`M${k * 2.2} ${wy + 4}Q${k * 3.4} ${(wy + hem) / 2} ${(k * (hw + flare)) / 3.2} ${hem + 0.8}`, hfDark(shirt, k > 0 ? 0.28 : 0.18), 0.4)),
      hfLine(hf`M${-hw - flare + 0.6} ${hem - 0.4}Q0 ${hem + 2} ${hw + flare - 0.6} ${hem - 0.4}`, hfLit(shirt, 0.25), 0.5),
    );
  }
  // The arms are drawn twice: outlined under the torso, then filled over it, so that no line cuts the shoulder
  const armC = sleeves === "bare" ? face : shirt;
  const limbs = [1, -1].map((s, i) => {
    let [dx, y] = HF_ARMS[pose[i]] || pose[i];
    if (child && HF_ARMS[pose[i]]) y = y * 0.9 + 2;
    const hand = [s * (11 + dx), y];
    const from = [s * (sw - 2.6), sy + 3.7];
    const elbow = hfElbow(...from, ...hand, s);
    const wrist = [hand[0] - (hand[0] - elbow[0]) * 0.17, hand[1] - (hand[1] - elbow[1]) * 0.17];
    const [shape, edges] = hfSleeve(from, elbow, wrist, child || female ? 0.96 : 1.06);
    return { s, from, elbow, wrist, hand, shape, edges, fill: s > 0 ? hfDark(armC, 0.17) : hfLit(armC, 0.1), open: s > 0 && (pose[i] === "wave" || pose[i] === "up") };
  });
  for (const l of limbs) o.push(hfPath(l.shape, l.fill, `${line(armC)} stroke-linejoin="round"`));
  const half = (s) => [[2.5, sy - 3.9], [3.3, sy - 1.8], [sw - 4.6, sy - 0.8], [sw - 1.6, sy + 1.2], [sw - 0.1, sy + 2.4], [sw - 0.3, sy + 5], [sw - 1.1, sy + 8.5], [sw - 1.6, sy + 13], [ww + 0.5, wy - 5], [ww, wy], [ww + 0.2, wy + 4], [hw, hip - 3], [hw, hip]].map(([a, b]) => hf`${s * a} ${b}`);
  const [l, r] = [half(-1), half(1)];
  const [tl, td] = [hfLit(shirt, 0.3), hfDark(shirt, 0.3)];
  o.push(
    hfPath(hf`M${l[0]}C${l[1]} ${l[2]} ${l[3]}C${l[4]} ${l[5]} ${l[6]}C${l[7]} ${l[8]} ${l[9]}C${l[10]} ${l[11]} ${l[12]}Q0 ${hip + 1.8} ${r[12]}C${r[11]} ${r[10]} ${r[9]}C${r[8]} ${r[7]} ${r[6]}C${r[5]} ${r[4]} ${r[3]}C${r[2]} ${r[1]} ${r[0]}z`, cloth(shirt), line(shirt)),
    hfLine(hf`M${-sw + 3.4} ${sy + 9}q1.6 .8 2 3M${sw - 3.4} ${sy + 9}q-1.6 .8 -2 3M${-ww + 1} ${wy - 1}q2 .8 4 .4M${ww - 1} ${wy - 1.6}q-2 .8 -3.4 .2`, td, 0.35),
    hfLine(hf`M${-sw + 1.8} ${sy + 9}C${-sw + 2} ${sy + 13} ${-ww - 0.4} ${wy - 5} ${-ww + 0.4} ${wy}`, tl, 0.7, 'opacity=".6"'),
  );
  if (coat != null || collar === "shirt") {
    o.push(hfLine(hf`M0 ${sy + 3}V${coat ?? hip}`, td, 0.45), ...[0, 1, 2, 3].slice(0, child ? 3 : 4).map((k) => hf`<circle cx="1" cy="${sy + 7 + k * 7}" r=".7" fill="${td}"/><circle cx=".8" cy="${sy + 6.8 + k * 7}" r=".3" fill="${tl}"/>`));
  }
  if (apron) {
    const c = hfDim(apron, dark);
    const h = (hem ?? hip + 18) - 2;
    o.push(hfPath(hf`M-6.4 ${wy - 1}h12.8l2.6 ${h - wy + 1}q-9 1.6 -18 0z`, cloth(c)), hfLine(hf`M-7 ${wy - 0.6}h14`, hfDark(c, 0.25), 1.6), hfLine(hf`M-3 ${wy + 6}h6v5h-6z`, hfDark(c, 0.22), 0.35));
  }
  if (belt) o.push(hfLine(hf`M${-ww - 0.2} ${wy}Q0 ${wy + 1.4} ${ww + 0.2} ${wy}`, hfDim(belt, dark), 1.8), hf`<rect x="-1.2" y="${wy - 0.6}" width="2.4" height="2" fill="none" stroke="#c8a858" stroke-width=".4"/>`);
  o.push(hfPath(hf`M-2.6 ${sy - 3.7}q2.6 3.8 5.2 0z`, hfDark(face, 0.12)));
  if (collar) {
    const c = collar === "shirt" ? hfLit(shirt, 0.5) : hfDim(collar, dark);
    o.push(hfPath(hf`M-3.2 ${sy - 3.6}l3.4 4.4l-1.4 1.6l-3 -4.6zM3.2 ${sy - 3.6}l-3.4 4.4l1.4 1.6l3 -4.6z`, c, hf`stroke="${hfDark(c, 0.3)}" stroke-width="${0.25}"`));
  } else o.push(hfLine(hf`M-2.6 ${sy - 3.7}q2.6 3.8 5.2 0`, td, 0.7));
  for (const { s, from, elbow: [ex, ey], wrist: [wx, wy2], hand, shape, edges, fill, open } of limbs) {
    const [gx, gy] = [from[0] - 0.7, from[1] - 0.5];
    const shine = hf`M${gx + (ex - gx) * 0.3} ${gy + (ey - gy) * 0.3}L${gx + (ex - gx) * 0.75} ${gy + (ey - gy) * 0.75}Q${ex - 0.6} ${ey - 0.4} ${ex + (wx - ex) * 0.3 - 0.5} ${ey + (wy2 - ey) * 0.3 - 0.3}L${ex + (wx - ex) * 0.8 - 0.3} ${ey + (wy2 - ey) * 0.8 - 0.2}`;
    o.push(
      hfPath(shape, fill),
      hfLine(shine, "#fff", 1.1, `${HF_ROUND} opacity=".16"`),
      hfPath(edges, "none", `${line(armC)} stroke-linejoin="round" ${HF_ROUND}`),
      hfLine(hf`M${from[0] - s * 1.5} ${from[1] - 2.3}Q${from[0] - s * 2.5} ${from[1]} ${from[0] - s * 1.9} ${from[1] + 3.6}M${ex - 0.9} ${ey - 0.4}q.9 .8 1.8 0`, hfDark(armC, 0.3), 0.3, HF_ROUND),
      hfHand(wx, wy2, (Math.atan2(hand[1] - wy2, hand[0] - wx) * 180) / Math.PI, paint, edge, -s, open),
    );
  }
  if (scarf) {
    const c = hfDim(scarf, dark);
    o.push(hfPath(hf`M-4.4 ${sy - 4.6}Q0 ${sy - 1} 4.4 ${sy - 4.6}Q6 ${sy - 2.6} 4.8 ${sy - 0.8}Q0 ${sy + 2.8} -4.8 ${sy - 0.8}Q-6 ${sy - 2.6} -4.4 ${sy - 4.6}z`, cloth(c)), hfPath(hf`M-3.4 ${sy + 1}l-1.6 12h3.6l.6 -11z`, hfDark(c, 0.2)), hfLine([0, 1, 2, 3, 4].map((k) => hf`M${-4.8 + k * 0.8} ${sy + 13}v1.6`).join(""), c, 0.35));
  }
  o.push(hfFace(head, { skin: face, paint, hair: locks, child, soft: child || female, beard, dark }), hfHair(head, locks, style));
  if (hat) o.push(hfHat(head, hat, dark, hatColor));
  if (hold) o.push(hold(limbs[0].hand, limbs[1].hand, head).replace(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/g, (c) => hfDim(c, dark)));
  return { defs: [...defs.values()].join(""), art: o.join("") };
};
