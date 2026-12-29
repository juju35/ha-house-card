// ── Hair and hats of the people ──
// From ha-seasons (scripts/people.py), copied, not shared: a figure is 100 high, its feet at (0, 0).
const hfN = (v) => v.toFixed(1).replace(/\.0$/, "").replace(/^-0$/, "0");
/** A piece of drawing: its numbers are written with one decimal. */
export const hf = (parts, ...values) => parts.reduce((s, p, i) => s + (typeof values[i - 1] === "number" ? hfN(values[i - 1]) : values[i - 1]) + p);
export const hfMix = (a, b, t) => {
  const at = (c, i) => Number.parseInt(c.length === 4 ? c[(i + 1) / 2] + c[(i + 1) / 2] : c.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(at(a, i) + (at(b, i) - at(a, i)) * t).toString(16).padStart(2, "0")).join("")}`;
};
/** A colour in a room whose light is off, at night. */
export const hfDim = (c, dark, t = 0.28) => (dark ? hfMix(c, "#141a40", t) : c);
export const hfPath = (d, fill, e = "") => `<path d="${d}" fill="${fill}"${e && ` ${e}`}/>`;
export const hfLine = (d, c, w, e = "") => hf`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"${e && ` ${e}`}/>`;
export const HF_ROUND = 'stroke-linecap="round"';
const hfSides = (draw) => draw(-1) + draw(1);

/** `x` and `y` in heads: from the middle of the head, half its width and half its height. */
const hfPoint = ({ y, rx, ry }) => (dx, dy) => hf`${rx * dx} ${y + ry * dy}`;

const hfCurls = ({ y, rx, ry }, c, hi, lo, P) => {
  const arc = (n, from, to, far, high, r) => Array.from({ length: n }, (_, k) => Math.PI * (from + (to * k) / (n - 1))).map((a) => hf`<circle cx="${rx * far * Math.cos(a)}" cy="${y - ry * 0.36 + ry * high * Math.sin(a)}" r="${rx * r}"/>`).join("");
  const coils = [[1.08, 9, 0.02], [0.8, 7, 0.07]].flatMap(([d, n, o]) => Array.from({ length: n }, (_, k) => Math.PI * (1 + o + ((1 - 2 * o) * k) / (n - 1))).map((a) => hf`M${rx * d * Math.cos(a) - rx * 0.11} ${y - ry * 0.36 + ry * d * 0.88 * Math.sin(a)}a${rx * 0.11} ${rx * 0.11} 0 1 1 ${rx * 0.17} ${rx * 0.08}`));
  const some = (odd) => coils.filter((_, k) => k % 2 === odd).join("");
  return hfPath(`M${P(-1.02, -0.1)}C${P(-1.2, -1)} ${P(-0.7, -1.3)} ${P(0, -1.3)}S${P(1.2, -1)} ${P(1.02, -0.1)}Q${P(0.8, -0.72)} ${P(0, -0.78)}T${P(-1.02, -0.1)}z`, c) + `<g fill="${c}">${arc(14, 0.93, 1.14, 1.02, 0.92, 0.3)}${arc(9, 1, 1, 0.82, 0.42, 0.17)}</g>` + hfLine(some(1), lo, 0.3) + hfLine(some(0), hi, 0.3, 'opacity=".75"');
};
const hfLocks = {
  bun: ({ y, rx, ry }, c, hi, _, P) => [hf`<circle cx="${rx * 0.05}" cy="${y - ry * 1.46}" r="${rx * 0.44}" fill="${c}"/>` + hfLine(`M${P(-0.24, -1.5)}Q${P(0.05, -1.86)} ${P(0.36, -1.52)}M${P(-0.16, -1.38)}Q${P(0.1, -1.62)} ${P(0.34, -1.36)}`, hi, 0.3, `${HF_ROUND} opacity=".7"`), ""],
  ponytail: (_, c, __, lo, P) => [hfPath(`M${P(0.8, -0.95)}C${P(1.75, -0.95)} ${P(1.9, 0.3)} ${P(1.5, 1.75)}C${P(1.42, 1.3)} ${P(1.3, 0.9)} ${P(1.2, 0.5)}C${P(1.3, 0)} ${P(1.1, -0.4)} ${P(0.8, -0.6)}z`, c) + hfLine(`M${P(1.15, -0.72)}C${P(1.6, -0.4)} ${P(1.65, 0.5)} ${P(1.48, 1.3)}`, lo, 0.3), ""],
  long: (_, c, hi, lo, P, w = 0) => ["", hfSides((s) => hfPath(`M${P(s * 0.98, -0.62)}C${P(s * 1.36, -0.1)} ${P(s * (1.16 - w), 0.9)} ${P(s * (1.3 + w / 2), 2.05)}Q${P(s * 1.12, 2.28)} ${P(s * 0.86, 2.1)}C${P(s * (0.98 + w), 1.4)} ${P(s * (0.98 - w / 2), 0.5)} ${P(s * 0.86, -0.3)}z`, c) + hfLine(`M${P(s * 1.08, -0.1)}C${P(s * (1.16 - w), 0.6)} ${P(s * 1.04, 1.2)} ${P(s * 1.12, 2)}`, s > 0 ? lo : hi, 0.3, `${HF_ROUND} opacity=".8"`))],
  wavy: (...a) => hfLocks.long(...a, 0.16),
  braids: ({ rx, ry }, c, _, lo, P) => [
    "",
    hfSides(
      (s) =>
        hfPath(`M${P(s * 0.98, -0.5)}C${P(s * 1.24, -0.2)} ${P(s * 1.24, 0.2)} ${P(s * 1.2, 0.5)}L${P(s * 0.98, 0.5)}C${P(s, 0.1)} ${P(s * 0.94, -0.1)} ${P(s * 0.9, -0.3)}z`, c) +
        [0, 1, 2, 3, 4, 5, 6].map((k) => hf`<ellipse transform="translate(${P(s * (k % 2 ? 1.15 : 1.03), 0.52 + k * 0.2)}) rotate(${k % 2 ? 38 : -38})" rx="${rx * 0.2}" ry="${ry * 0.13}" fill="${c}" stroke="${lo}" stroke-width="${0.2}"/>`).join("") +
        hfPath(`M${P(s, 1.86)}L${P(s * 1.18, 1.86)}L${P(s * 1.22, 2.2)}Q${P(s * 1.09, 2.3)} ${P(s * 0.97, 2.2)}z`, c) +
        hfLine(`M${P(s * 0.98, 1.86)}L${P(s * 1.2, 1.86)}`, "#d83a5a", 0.9, HF_ROUND),
    ),
  ],
};

/** The hair, one mass over the skull and its strands, all inside its outline. */
export const hfHair = (head, c, style) => {
  const { y, rx, ry } = head;
  const [hi, lo] = [hfMix(c, "#ffffff", 0.28), hfMix(c, "#000000", 0.25)];
  const P = hfPoint(head);
  if (style === "covered") return "";
  if (style === "bald") return hfSides((s) => hfPath(`M${P(s * 0.93, 0.1)}C${P(s * 1.14, 0.02)} ${P(s * 1.2, -0.42)} ${P(s * 0.95, -0.62)}C${P(s, -0.4)} ${P(s * 0.9, -0.2)} ${P(s * 0.93, 0.1)}z`, c)) + hf`<ellipse cx="${-rx * 0.3}" cy="${y - ry * 0.72}" rx="${rx * 0.38}" ry="${ry * 0.14}" fill="#fff" opacity=".22"/>`;
  if (style === "curly") return hfCurls(head, c, hi, lo, P);
  const [behind, front] = hfLocks[style]?.(head, c, hi, lo, P) || ["", ""];
  const mass = hfPath(`M${P(-1.07, 0.14)}C${P(-1.3, -0.85)} ${P(-0.78, -1.36)} ${P(0.05, -1.34)}C${P(0.88, -1.34)} ${P(1.3, -0.85)} ${P(1.07, 0.14)}C${P(1, -0.1)} ${P(0.98, -0.34)} ${P(0.8, -0.5)}C${P(0.45, -0.74)} ${P(-0.05, -0.6)} ${P(-0.45, -0.8)}C${P(-0.68, -0.64)} ${P(-0.96, -0.35)} ${P(-1.07, 0.14)}z`, c);
  const strands = [
    [hi, [[-0.72, -1, -0.8, -0.66], [-0.95, -1, -0.99, -0.32], [0.2, -1.04, 0.34, -0.72]]],
    [lo, [[0.45, -1.1, 0.68, -0.64], [0.72, -1.22, 0.97, -0.4], [0, -0.98, 0.02, -0.74]]],
  ].map(([k, d]) => hfLine(d.map(([cx, cy, ex, ey]) => `M${P(-0.4, -1.18)}Q${P(cx, cy)} ${P(ex, ey)}`).join(""), k, 0.28, `${HF_ROUND} opacity=".6"`)).join("");
  return behind + mass + front + strands + hfLine(`M${P(-0.05, -1.16)}Q${P(0.42, -1.2)} ${P(0.76, -0.88)}`, hi, 0.8, `${HF_ROUND} opacity=".45"`);
};

const HF_HATS = {
  cap: (P, head, dark, color) => {
    const c = hfDim(color, dark);
    const [lo, hi] = [hfMix(c, "#000000", 0.3), hfMix(c, "#ffffff", 0.25)];
    return (
      hfPath(`M${P(-1.2, -0.3)}C${P(-1.32, -1.1)} ${P(-0.8, -1.6)} ${P(0, -1.6)}S${P(1.32, -1.1)} ${P(1.2, -0.3)}Q${P(0, -0.8)} ${P(-1.2, -0.3)}z`, c) +
      hfPath(`M${P(0.35, -1.55)}C${P(1, -1.45)} ${P(1.3, -0.95)} ${P(1.2, -0.3)}Q${P(0.9, -0.46)} ${P(0.6, -0.52)}Q${P(0.75, -1.1)} ${P(0.35, -1.55)}z`, lo, 'opacity=".45"') +
      hfLine(`M${P(0, -1.6)}L${P(0, -0.6)}M${P(0, -1.6)}Q${P(-0.75, -1.3)} ${P(-0.72, -0.5)}M${P(0, -1.6)}Q${P(0.75, -1.3)} ${P(0.72, -0.5)}`, lo, 0.25, 'opacity=".8"') +
      hfLine(`M${P(-0.85, -1.05)}Q${P(-0.65, -1.38)} ${P(-0.3, -1.46)}`, hi, 0.6, `${HF_ROUND} opacity=".7"`) +
      hf`<ellipse cx="0" cy="${head.y - head.ry * 1.6}" rx="${head.rx * 0.13}" ry="${head.ry * 0.06}" fill="${lo}"/>` +
      hfPath(`M${P(-1.02, -0.4)}Q${P(0, -0.2)} ${P(1.02, -0.4)}L${P(0.9, -0.26)}Q${P(0, -0.06)} ${P(-0.9, -0.26)}z`, "#000", 'opacity=".16"') +
      hfPath(`M${P(-1.08, -0.44)}Q${P(0, -0.98)} ${P(1.08, -0.44)}Q${P(1.1, -0.3)} ${P(0.86, -0.33)}Q${P(0, -0.2)} ${P(-0.86, -0.33)}Q${P(-1.1, -0.3)} ${P(-1.08, -0.44)}z`, lo) +
      hfLine(`M${P(-0.86, -0.36)}Q${P(0, -0.24)} ${P(0.86, -0.36)}`, c, 0.3)
    );
  },
  beret: (P, _, dark) => {
    const c = hfDim("#1e2028", dark);
    const hi = hfMix(c, "#ffffff", 0.22);
    return (
      hfPath(`M${P(-1.16, -0.42)}C${P(-1.5, -0.9)} ${P(-1.1, -1.5)} ${P(-0.1, -1.6)}C${P(1, -1.72)} ${P(2.05, -1.3)} ${P(1.9, -0.86)}C${P(1.8, -0.6)} ${P(1.4, -0.56)} ${P(1.16, -0.42)}Q${P(0, -0.86)} ${P(-1.16, -0.42)}z`, c) +
      hfLine(`M${P(-1.16, -0.5)}Q${P(0, -0.96)} ${P(1.2, -0.5)}`, hi, 0.35, 'opacity=".7"') +
      hfLine(`M${P(-0.9, -1.12)}Q${P(-0.4, -1.44)} ${P(0.5, -1.46)}`, hi, 0.6, `${HF_ROUND} opacity=".6"`) +
      hfLine(`M${P(0.15, -1.6)}l.3 -1.1`, c, 0.6, HF_ROUND)
    );
  },
  chef: (P) =>
    hfPath(`M${P(-1.1, -1.1)}C${P(-1.9, -1.5)} ${P(-1.4, -2.3)} ${P(-0.7, -2.1)}C${P(-0.4, -2.6)} ${P(0.5, -2.6)} ${P(0.7, -2.1)}C${P(1.5, -2.3)} ${P(1.9, -1.5)} ${P(1.1, -1.1)}z`, "#fbfbf8") +
    hfLine(`M${P(-0.45, -1.3)}Q${P(-0.6, -1.7)} ${P(-0.5, -2)}M${P(0.35, -1.3)}Q${P(0.5, -1.7)} ${P(0.4, -2)}`, "#d4d4cc", 0.4) +
    hfPath(`M${P(-1.17, -0.4)}L${P(-1.12, -1.2)}Q${P(0, -1.45)} ${P(1.12, -1.2)}L${P(1.17, -0.4)}Q${P(0, -0.82)} ${P(-1.17, -0.4)}z`, "#f0f0ea"),
  straw: (P) =>
    hfPath(`M${P(-2.1, -0.5)}Q${P(0, -1.15)} ${P(2.1, -0.5)}Q${P(1.3, -0.22)} ${P(0, -0.38)}Q${P(-1.3, -0.22)} ${P(-2.1, -0.5)}z`, "#e2c27a") +
    hfLine(`M${P(-1.9, -0.46)}Q${P(-1.2, -0.28)} ${P(0, -0.42)}Q${P(1.2, -0.28)} ${P(1.9, -0.46)}`, "#b8924a", 0.4) +
    hfPath(`M${P(-1.16, -0.6)}C${P(-1.2, -1.35)} ${P(-0.8, -1.72)} ${P(0, -1.72)}S${P(1.2, -1.35)} ${P(1.16, -0.6)}Q${P(0, -0.76)} ${P(-1.16, -0.6)}z`, "#d8b468") +
    hfLine(`M${P(-1.16, -0.74)}Q${P(0, -0.92)} ${P(1.16, -0.74)}`, "#2a4a8a", 1.1),
  // A towel around the head
  towel: (P, _, dark) => {
    const c = hfDim("#9fd6ff", dark);
    return hfPath(`M${P(-1.32, -0.22)}Q${P(-1.7, -1.87)} ${P(0, -2.01)}Q${P(1.7, -1.87)} ${P(1.32, -0.22)}Q${P(0, -0.82)} ${P(-1.32, -0.22)}Z`, c, 'stroke="#7fa9c8" stroke-width=".5"') + hfLine(`M${P(-1.13, -0.52)}Q${P(0.38, -1.27)} ${P(0.94, -1.72)}M${P(-0.57, -1.72)}Q${P(0.75, -1.12)} ${P(1.23, -0.52)}`, "#7fa9c8", 0.8);
  },
};
export const hfHat = (head, hat, dark, color) => HF_HATS[hat](hfPoint(head), head, dark, color);
