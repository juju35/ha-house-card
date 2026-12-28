// ── The decorations of the season ──
// Over the house, in the measures of its plan: garlands and a fir tree at Christmas, pumpkins and bats at Halloween, tulips in
// spring. By the date (`season: auto`), the other way round in the southern hemisphere for the spring.
import { haLookOutline } from "../house-art/looks.js";

export const HC_SEASONS = ["auto", "none", "christmas", "halloween", "spring"];
/** The decoration of a day, or null. */
export const hcSeason = (wanted, now, latitude) => {
  if (wanted && wanted !== "auto") return HC_SEASONS.includes(wanted) && wanted !== "none" ? wanted : null;
  const at = new Date(now);
  const day = (at.getMonth() + 1) * 100 + at.getDate();
  if (day >= 1201 || day <= 106) return "christmas";
  if (day >= 1015 && day <= 1102) return "halloween";
  return latitude < 0 ? (day >= 921 && day <= 1130 ? "spring" : null) : day >= 320 && day <= 531 ? "spring" : null;
};

const HC_BULBS = ["#ff4d4d", "#ffd23f", "#3ddc84", "#4aa8ff", "#ff8ad8"];
const hcRound = (v) => Number(v.toFixed(1));
// A wire that hangs between the points of a line, a bulb at each of its steps
const hcGarland = (points, k) => {
  const bulbs = [];
  let d = "";
  let n = 0;
  points.slice(1).forEach(([x2, y2], i) => {
    const [x1, y1] = points[i];
    const parts = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / (58 * k)));
    for (let p = 0; p < parts; p++) {
      const at = (q) => [x1 + ((x2 - x1) * q) / parts, y1 + ((y2 - y1) * q) / parts];
      const [ax, ay] = at(p);
      const [bx, by] = at(p + 1);
      const sag = 9 * k;
      d += `${d ? "" : `M${hcRound(ax)} ${hcRound(ay)}`}Q${hcRound((ax + bx) / 2)} ${hcRound((ay + by) / 2 + sag * 2)} ${hcRound(bx)} ${hcRound(by)}`;
      for (const q of [0, 0.25, 0.5, 0.75]) bulbs.push([ax + (bx - ax) * q, ay + (by - ay) * q + sag * 4 * q * (1 - q), n++]);
    }
  });
  return `<path d="${d}" fill="none" stroke="#1d3a26" stroke-width="${hcRound(1.6 * k)}"/>${bulbs.map(([x, y, i]) => `<circle class="bulb b${i % 3}" cx="${hcRound(x)}" cy="${hcRound(y + 2.4 * k)}" r="${hcRound(3 * k)}" fill="${HC_BULBS[i % 5]}"/>`).join("")}`;
};
const hcFir = (x, y, k) => {
  const balls = [[-9, -26, 0], [7, -30, 1], [-3, -44, 2], [12, -16, 3], [-15, -12, 4], [1, -17, 1], [5, -56, 0], [-6, -62, 3]];
  return `<g transform="translate(${hcRound(x)} ${hcRound(y)}) scale(${k})"><ellipse cx="0" cy="1" rx="24" ry="3" opacity=".28"/><rect x="-4" y="-9" width="8" height="10" fill="#6b4423"/><path d="M-26 -7L0 -46L26 -7z" fill="#1f6b3a"/><path d="M-21 -26L0 -62L21 -26z" fill="#267a44"/><path d="M-15 -46L0 -78L15 -46z" fill="#2e8b50"/>${balls.map(([bx, by, i]) => `<circle class="bulb b${i % 3}" cx="${bx}" cy="${by}" r="2.600" fill="${HC_BULBS[i]}"/>`).join("")}<path d="M0 -90l3 7.500l8 .6l-6.200 5l2 7.900l-6.800 -4.300l-6.800 4.300l2 -7.900l-6.200 -5l8 -.6z" fill="#ffd23f"/></g>`;
};
const hcPumpkin = (x, y, k, lit) => `<g transform="translate(${hcRound(x)} ${hcRound(y)}) scale(${k})"><ellipse cx="0" cy="0" rx="19" ry="2.600" opacity=".3"/><path d="M-1 -25q-1 -6 4 -8l2 2q-3 2 -2 6z" fill="#4c7a34"/><ellipse cx="-9" cy="-12" rx="9" ry="12" fill="#e0701a"/><ellipse cx="9" cy="-12" rx="9" ry="12" fill="#e0701a"/><ellipse cx="0" cy="-12.500" rx="9.500" ry="13" fill="#f5892b"/>${lit ? '<g class="bulb b1" fill="#ffe98a"><path d="M-9 -15l4 -5l3 5zM3 -15l4 -5l3 5zM-10 -9l3 2l3 -2l3 2.500l3 -2.500l3 2l4 -2q-3 7 -9 7t-10 -7z"/></g>' : ""}</g>`;
const hcBat = (x, y, k, night) => `<path transform="translate(${hcRound(x)} ${hcRound(y)}) scale(${k})" d="M0 0q-3 -4 -3 -7l3 2.500l3 -2.500q0 3 -3 7zM-2 -2q-7 -7 -17 -5q5 2 5 7q4 -2 6 1q3 -2 6 2zM2 -2q7 -7 17 -5q-5 2 -5 7q-4 -2 -6 1q-3 -2 -6 2z" fill="${night ? "#9a8ad0" : "#2a2140"}"/>`;
const HC_PETALS = ["#e8456b", "#ffc93c", "#c06be8", "#ff8a5c", "#ffffff"];
const hcTulip = (x, y, k, i) => `<g transform="translate(${hcRound(x)} ${hcRound(y)}) scale(${k})"><path d="M0 0V-15M0 -3q-6 -2 -7 -9q6 1 7 9M0 -2q6 -2 7 -8q-6 0 -7 8" fill="#3f9140" stroke="#3f9140" stroke-width="1.600"/><path d="M-5 -21q0 7 5 7t5 -7l-2.500 2.500l-2.500 -4.500l-2.500 4.500z" fill="${HC_PETALS[i % 5]}" stroke="#000" stroke-opacity=".12" stroke-width=".6"/></g>`;

/** Over the house, all in one drawing that takes no press. `bins`: they stand at the left of the door. */
export const hcSeasonOver = (plan, season, { bins, night }) => {
  const { w, height, x0, x1, look, beside } = plan;
  // A building stands on its street, not on its last level
  const grass = look === "apartment" ? height - 27 : plan.grass;
  const wide = w > 500;
  const k = wide ? 1 : 0.62;
  const art = [];
  if (season) {
    const left = x0;
    const right = beside ? 0 : w - x1;
    if (season === "christmas") {
      art.push(hcGarland(haLookOutline(plan), k));
      // Where there is room beside the walls, the side of the bins last
      const [side, room] = right >= left && !beside ? [x1 + right / 2, right] : [x0 / 2, left];
      if (room >= 18) art.push(hcFir(bins && side < x0 ? side - 8 : side, grass + 4, Math.min(1.15, room / 54)));
    } else if (season === "halloween") {
      const spots = [...(bins || left < 18 ? [] : [[left * 0.36, 1], ...(wide ? [[left * 0.72, 0.72]] : [])]), ...(right < 18 ? [] : [[x1 + right * 0.4, 0.86], ...(wide ? [[x1 + right * 0.74, 1.05]] : [])])];
      art.push(...spots.map(([x, s]) => hcPumpkin(x, grass + 5, s * (wide ? 0.95 : 0.46), true)));
      if (look !== "apartment") art.push(hcBat(w * 0.14, wide ? 60 : 34, k, night), hcBat(w * 0.86, wide ? 44 : 24, 1.2 * k, night), hcBat(w * 0.9, wide ? 84 : 48, 0.8 * k, night));
    } else {
      const row = (from, to) => Array.from({ length: Math.max(0, Math.floor((to - from) / (wide ? 13 : 7))) }, (_, i) => hcTulip(from + (i + 0.5) * (wide ? 13 : 7), grass + 5 + (i % 2) * 3, (i % 3 ? 0.92 : 1.1) * (wide ? 1 : 0.55), i * 3));
      if (!bins) art.push(...row(4, left - 8));
      if (right) art.push(...row(x1 + 10, w - 4));
    }
  }
  return `<svg class="over season" aria-hidden="true" data-id="season" viewBox="0 0 ${w} ${height.toFixed(1)}" preserveAspectRatio="none">${art.join("")}</svg>`;
};
