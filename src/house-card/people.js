// ── The drawn faces ──
// For someone without a picture in Home Assistant (`look`): head and shoulders, from ha-presence-card, copied, not shared.
const hcDot = (x, y, r, f, e = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
const hcShape = (d, f = "none", s = null, w = 2, e = "") => `<path d="${d}" fill="${f}"${s ? ` stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` : ""} ${e}/>`;
const hcSeq = (n) => Array.from({ length: n }, (_, i) => i);
const hcMix = (a, b, t) => {
  const at = (c, i) => Number.parseInt(c.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(at(a, i) + (at(b, i) - at(a, i)) * t).toString(16).padStart(2, "0")).join("")}`;
};
const HC_EYES = "#3b2720";
const hcOval = (x, y, rx, ry, f, e = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${e}/>`;
const hcLine = (d, c, w, e) => hcShape(d, "none", c, w, e);
const hcBoth = (draw) => draw(-1) + draw(1);

// Who is who. The head is a circle of 14 at (0, 0); `behind` is drawn before it, `over` over it, `wear` over the clothes
// (`top`).
const HC_FIGURES = {
  man: {
    hair: "#573622", skin: "#f6c9a4", top: "#2f80ed",
    behind: () => "",
    over: (c, hi) => hcShape("M-13.800 1Q-13.400 15.400 0 15.600Q13.400 15.400 13.800 1Q11.400 5 7 4.200Q0 2.400 -7 4.200Q-11.400 5 -13.800 1Z", c) + hcShape("M-4.400 5.800q4.400 5.200 8.800 0Z", "#ffffff") + hcLine("M-9 9.500l1 2.400M-4 12l.5 2M4 12l-.5 2M9 9.500l-1 2.400", hi, 0.8) +
      hcShape("M-14.600 0C-17 -14 -8 -19.500 2 -18.500C13 -18.500 17 -9 14.600 0Q13.400 -6 9 -8.500Q-1 -6 -8 -10Q-13 -6 -14.600 0Z", c) + hcLine("M-9 -13.500q6 -3.500 13 -2M-3 -10.500q6 1 11 -.5", hi, 1.1),
    wear: (t) => hcShape("M-7 15l7 7l-5 5.500l-5.500 -10ZM7 15l-7 7l5 5.500l5.500 -10Z", hcMix(t, "#ffffff", 0.22)) + hcLine("M0 23v12", hcMix(t, "#000000", 0.25), 1) + hcDot(1.8, 27, 0.8, "#ffffff"),
  },
  woman: {
    hair: "#a4502a", skin: "#f3bd97", top: "#e5484d",
    behind: (c, hi) => hcShape("M-15.500 -2C-17.500 -21 17.500 -21 15.500 -2C15 8 18.500 14 15.500 21C8 24 -8 24 -15.500 21C-18.500 14 -15 8 -15.500 -2Z", c) + hcLine("M-14.500 6q-.5 7 -1 12M14.500 6q.5 7 1 12", hi, 1.2),
    over: (c, hi) => hcShape("M-14.800 3C-16.500 -13 -8 -17.500 0 -17.500C8 -17.500 16.500 -13 14.800 3Q13.400 -5 4 -10.500Q-4 -4 -14.800 3Z", c) + hcLine("M4 -11q-5 5.500 -12 7.500M6 -14q5 3 7 8", hi, 1.1) + hcBoth((s) => hcDot(s * 14, 5.6, 1.3, "#ffd257")),
    wear: (t) => hcShape("M-7.500 15.500Q0 27 7.500 15.500Z", "#f3bd97") + hcLine("M-6.500 17.500Q0 25 6.500 17.500", "#ffd257", 0.8) + hcDot(0, 22.4, 1.2, "#ffd257") + hcLine("M-8.500 15Q0 29 8.500 15", hcMix(t, "#ffffff", 0.35), 1.4),
    lashes: true,
  },
  boy: {
    hair: "#2b2320", skin: "#c98d62", top: "#43a047",
    behind: () => "",
    over: (c, hi) => [[-12.5, -5, 4.8], [-10, -10.5, 5.6], [-4, -14.5, 6], [3.5, -14.8, 6], [9.5, -11, 5.6], [12.7, -5.5, 4.6]].map(([x, y, r]) => hcDot(x, y, r, c)).join("") + hcLine("M-11 -12q1 -2.500 3.500 -2.500M-4 -17q2 -1.500 4 -.5M5 -17q2.500 -.5 4 1.500M-7 -9q1.500 -1.500 3 -.5M4 -10q1.500 -1 3 .5", hi, 1),
    wear: (t) => hcShape("M-10.500 15Q0 23 10.500 15L8 20.500Q0 26.500 -8 20.500Z", hcMix(t, "#000000", 0.18)) + hcLine("M-3.500 22v6M3.500 22v5", "#ffffff", 1.2) + hcDot(-3.5, 28.6, 0.9, "#ffffff") + hcDot(3.5, 27.6, 0.9, "#ffffff"),
  },
  girl: {
    hair: "#e0a83e", skin: "#fbd7b8", top: "#f5a623",
    behind: (c, hi) => hcBoth((s) => hcShape(`M${s * 12} -5q${s * 13} -4 ${s * 11.500} 8q${s} 9 ${s * -5.500} 11q${s * 1.500} -8 ${s * -6} -12Z`, c) + hcLine(`M${s * 17} -2q${s * 4.500} 5 ${s * 2.500} 11`, hi, 1)),
    over: (c, hi) => hcShape("M-14.600 0C-15.400 -13 -8 -17 0 -17C8 -17 15.400 -13 14.600 0Q11 -8.500 5 -9L3 -6L0 -9.400L-4 -6L-6 -9Q-11.400 -8 -14.600 0Z", c) + hcLine("M0 -16.500v5M-8 -13q-3.500 2.500 -4.500 6M8 -13q3.500 2.500 4.500 6", hi, 1) +
      hcBoth((s) => hcShape(`M${s * 13.500} -5l${s * 5} -4v7ZM${s * 13.500} -5l${s * -3} -4.500l${s * -1} 5.500Z`, "#e5484d") + hcDot(s * 13.2, -5.2, 1.5, "#ff8086")),
    wear: () => hcShape("M-7.500 24h15v12h-15Z", "#4f7fc4") + hcLine("M-7 24.500L-9 16M7 24.500L9 16", "#4f7fc4", 2.8) + hcDot(-6, 25.6, 1.1, "#ffd257") + hcDot(6, 25.6, 1.1, "#ffd257"),
    freckles: true,
  },
  grandfather: {
    hair: "#b4bac4", skin: "#f0c5a0", top: "#7f77dd",
    behind: () => "",
    over: (c, hi) => hcBoth((s) => hcShape(`M${s * 14.400} 2q${s * 3.600} -9 ${s * -1.800} -12.500q${s * -2.400} 6 ${s * -0.400} 12.500Z`, c) + hcLine(`M${s * 14.500} -6v4`, hi, 0.9)) + hcLine("M-6 -11q6 -3 12 0", "#ffffff", 1.6, 'opacity=".55"') +
      hcLine("M-7 -7.500q3 -1 5.500 0M1.500 -7.500q3 -1 5.500 0", hcMix(c, "#000000", 0.25), 0.7) + hcShape("M0 5.200q-3 -2 -7.400 1.600q4 2.200 7.400 .4q3.400 1.800 7.400 -.4q-4.400 -3.600 -7.400 -1.600Z", c) + hcLine("M-5 6.200q2 -.8 4 -.2M5 6.200q-2 -.8 -4 -.2", hi, 0.6),
    wear: (t) => hcShape("M-6 15l6 14l6 -14Z", "#ffffff") + hcShape("M-7.500 15L0 32L7.500 15l3 1.500L2 36h-4L-10.500 16.500Z", hcMix(t, "#000000", 0.18)) + hcShape("M0 19.500l-4.500 -2.600v5.200ZM0 19.500l4.500 -2.600v5.200Z", "#d9534f") + hcDot(0, 19.5, 1.2, "#b43c39"),
    glasses: "#5b6472",
  },
  grandmother: {
    hair: "#d3d7df", skin: "#dba67c", top: "#00a3a3",
    behind: (c, hi) => hcDot(0, -17, 6.6, c) + hcLine("M-4 -18.500q4 -4 8 0M-3 -15.500q3 -2.500 6 0", hi, 1) + hcShape("M-15.200 0C-16.400 -20 16.400 -20 15.200 0Q15 6 12 9H-12Q-15 6 -15.200 0Z", c),
    over: (c, hi) => hcShape("M-14.900 1C-15.400 -12 -8 -16.500 0 -16.500C8 -16.500 15.400 -12 14.900 1Q11.500 -8 0 -10.500Q-11.500 -8 -14.900 1Z", c) + hcLine("M0 -16v5M-5 -15q-5 2.500 -7 7.500M5 -15q5 2.500 7 7.500", hi, 1) + hcBoth((s) => hcDot(s * 13.8, 5.4, 1.4, "#ffffff")),
    wear: (t) => hcShape("M-19 34Q-17 19 -8 15.500L0 27L8 15.500Q17 19 19 34H9L0 27L-9 34Z", hcMix(t, "#ffffff", 0.3)) + hcSeq(7).map((i) => hcDot(-6 + i * 2, 17.2 + 3.4 * (1 - ((i - 3) / 3) ** 2), 1, "#ffffff")).join("") + hcDot(0, 27, 1.8, "#ffd257"),
    glasses: "#8a4f6b",
    lashes: true,
  },
};

const hcHead = (p) => {
  const dark = hcMix(p.skin, "#8a3d22", 0.22);
  const ears = hcBoth((s) => hcDot(s * 13.6, 1.2, 3.1, p.skin) + hcDot(s * 13.9, 1.2, 1.5, dark));
  const face = hcDot(0, 0, 14, p.skin) + hcBoth((s) => hcOval(s * 8.6, 4.2, 2.7, 1.8, "#ef7f6b", 'opacity=".42"'));
  const eyes = hcBoth((s) => hcOval(s * 5, 0, 1.7, 2, HC_EYES) + hcDot(s * 5 + 0.6, -0.7, 0.6, "#ffffff") + (p.lashes ? hcLine(`M${s * 6.400} -1.300l${s * 1.500} -1`, HC_EYES, 0.8) : ""));
  const brows = p.glasses ? "" : hcBoth((s) => hcLine(`M${s * 3.200} -4.200q${s * 2} -1.300 ${s * 4} -.2`, hcMix(p.hair, "#000000", 0.2), 1.1));
  const nose = hcLine("M-.8 2.600q.8 .9 1.600 0", dark, 1);
  const smile = hcShape("M-3.600 5.800q3.600 4.600 7.200 0Z", "#a63f38") + hcLine("M-2 6.300h4", "#ffffff", 0.9);
  const freckles = p.freckles ? [[-8.5, 2.6], [-6.6, 3.4], [6.6, 3.4], [8.5, 2.6]].map(([x, y]) => hcDot(x, y, 0.45, "#c98a5e")).join("") : "";
  const glasses = p.glasses ? hcBoth((s) => hcDot(s * 5, 0.2, 4.2, "#ffffff", `fill-opacity=".28" stroke="${p.glasses}" stroke-width="1.1"`) + hcLine(`M${s * 9.200} -.4l${s * 4} -.8`, p.glasses, 1)) + hcLine("M-.8 -.2q.8 -.9 1.600 0", p.glasses, 1.1) : "";
  return ears + face + eyes + brows + nose + smile + freckles + glasses;
};

export const HC_LOOKS = Object.keys(HC_FIGURES);
export const hcFace = (look) => {
  const p = HC_FIGURES[look];
  const hi = hcMix(p.hair, "#ffffff", 0.28);
  return `<svg viewBox="-23 -23 46 46" aria-hidden="true"><rect x="-23" y="-23" width="46" height="46" fill="#dbe8f7"/>${p.behind(p.hair, hi)}${hcShape("M-20 38C-20 21 -12 16 0 16S20 21 20 38Z", p.top)}<rect x="-4.6" y="10" width="9.2" height="8" rx="3.4" fill="${hcMix(p.skin, "#8a3d22", 0.25)}"/>${p.wear(p.top)}${hcHead(p)}${p.over(p.hair, hi)}</svg>`;
};
