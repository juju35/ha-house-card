// ── What is drawn over the house ──
// The alarm, the bins, the wires of the energy: one drawing laid over the rooms, in the measures of the plan, which takes no
// press. The cable of the car is laid over its garage.
import { haView } from "../house-art/rooms.js";

const HC_SIRENS = { red: "#ff3b30", amber: "#ffa726", green: "#35d07f", grey: "#8b97a3" };
const hcSiren = (x, y, k, level) => {
  const c = HC_SIRENS[level];
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})">${level === "grey" ? "" : `<circle class="${level === "red" ? "blink" : "pulse"}" cx="20" cy="9" r="17" fill="${c}" opacity=".4"/>`}<path d="M12 12a8 8 0 0 1 16 0z" fill="${c}"/><path d="M15 10a5 5 0 0 1 4-4" stroke="#fff" stroke-width="1.500" fill="none" opacity=".8"/><rect x="4" y="12" width="32" height="20" rx="3" fill="#fff" stroke="#b8c2cc"/><path d="M20 15l7 2.500v4.500q0 5-7 8q-7-3-7-8v-4.500z" fill="${c}"/></g>`;
};
const hcBin = (x, lid, body) => `<g transform="translate(${x} 0)"><path d="M3 12h28l-3 33H6z" fill="${body}"/><path d="M9 16l1.500 25M17 16v25M25 16l-1.500 25" stroke="#000" stroke-opacity=".18" stroke-width="2"/><path d="M0 7q17-7 34 0v5H0z" fill="${lid}"/><path d="M2 7.500q15-5 30 0" stroke="#fff" stroke-opacity=".5" stroke-width="1.500" fill="none"/><circle cx="8" cy="45" r="4" fill="#1c242e"/><circle cx="26" cy="45" r="4" fill="#1c242e"/></g>`;
const hcBins = (x, foot, k) => `<g transform="translate(${x} ${(foot - 48 * k).toFixed(1)}) scale(${k})"><ellipse cx="37" cy="48" rx="36" ry="2.600" opacity=".28"/>${hcBin(2, "#2e9a57", "#1f7a42")}${hcBin(38, "#f2c230", "#4b5563")}</g>`;
const hcOver = (w, h, art) => `<svg class="over" aria-hidden="true" data-id="over" viewBox="0 0 ${w} ${h.toFixed(1)}" preserveAspectRatio="none">${art}</svg>`;

// The wires: from the panels of the roof, or from the ground, along the right wall, to the rooms that draw something
const hcWires = (plan, says, solar) => {
  const { w, height, x1, top, grass } = plan;
  const used = plan.places.filter((p) => !p.yard && !p.loft && says[p.id]?.flow);
  if (!used.length) return "";
  const x = x1 - 6;
  const foot = (p) => ((p.top + p.height) / 100) * height + 5;
  const low = Math.max(...used.map(foot));
  const main = solar ? `M${plan.look ? `${x} ${top - 6}` : `${x1 - 70} ${top - 24}H${x}`}V${low}` : `M${x} ${Math.max(grass, low)}V${Math.min(...used.map(foot))}`;
  const branches = used.map((p) => [`M${x} ${foot(p)}H${(((p.left + p.width / 2) / 100) * w).toFixed(1)}v-14`, says[p.id].flow]);
  return [[main, 2], ...branches].map(([d, n]) => `<path class="rail" d="${d}" stroke-width="${3 + n * 2}"/><path class="wire" d="${d}" stroke-width="${1 + n * 0.8}"/><path class="flow" d="${d}" stroke-width="${2 + n * 1.5}"/>`).join("");
};
// The battery of the house against its wall, where there is room for it
const hcBattery = (plan, soc) => {
  if (soc == null || plan.w - plan.x1 < 60) return "";
  const full = Math.round((soc / 100) * 38);
  return `<g transform="translate(${plan.x1 + 10} ${(plan.grass - 58).toFixed(1)}) scale(.84)"><rect x="1" y="1" width="44" height="66" rx="5" fill="#f3f6f8" stroke="#9aa6b2" stroke-width="1.500"/><rect x="10" y="10" width="26" height="42" rx="3" fill="#1c242e"/><rect x="12" y="${50 - full}" width="22" height="${full}" rx="1.500" fill="${soc <= 20 ? "#ffa726" : "#35d07f"}" class="pulse"/><path d="M24 14l-7 13h6l-2 11 9-14h-6z" fill="#fff"/><path d="M8 67h30v3H8z" fill="#5a6673"/></g>`;
};
// Around the house while the alarm rings, or is set in the view of the security
const hcDome = ({ look, x0, x1, top, grass }, rings) => {
  const c = rings ? HC_SIRENS.red : HC_SIRENS.green;
  const [a, b, mid] = [Math.max(4, x0 - 26), x1 + Math.min(x0 - 4, 26), Math.max(top - 10, 60)];
  // Over the roof; around the flat alone in a building
  const up = (look === "apartment" ? 90 : mid - 8) / 0.75;
  return `<path${rings ? ' class="blink"' : ""} d="M${a} ${grass}V${mid}C${a} ${(mid - up).toFixed(1)} ${b} ${(mid - up).toFixed(1)} ${b} ${mid}V${grass}" fill="${c}" fill-opacity=".07" stroke="${c}" stroke-opacity=".75" stroke-width="3"/>`;
};

/** Over the house: `signs` the alarm and the bins, `view` the one shown, `yard`: the bins go there. */
export const hcHouseOver = (plan, { signs, view, solar, yard }) => {
  const { w, height, x0, x1, top, grass } = plan;
  const art = [];
  if (view?.id === "energy") art.push(hcWires(plan, view.says, solar), hcBattery(plan, view.battery));
  if (signs.alarm) {
    // On the chimney of the first house, on the wall of the others
    const k = (x1 - x0 + 76) / 1208;
    const size = w > 500 ? 0.6 : 0.56;
    const [x, y] = plan.look ? [x1 - 13, top + 16] : [x0 - 38 + 822 * k - 20 * size, top - 226 * k];
    if (signs.alarm.state === "triggered" || view?.guarded) art.push(hcDome(plan, signs.alarm.state === "triggered"));
    art.push(hcSiren(x, y, size, signs.alarm.level));
  }
  if (signs.bins.length && !yard) art.push(w > 500 ? hcBins(x0 - 74, grass + 3, 0.86) : hcBins(2, grass + 3, 0.6));
  return hcOver(w, height, art.join(""));
};
/** Over the first row outside, on a phone. */
export const hcYardOver = ({ w, h }, signs) => hcOver(w, h, signs.bins.length ? hcBins(10, h - 6, 0.78) : "");

/** Over a garage: the car charges. */
export const hcCable = (type, w, h, openings) => {
  const v = haView(type, w, h, openings);
  return `<svg class="over" aria-hidden="true" viewBox="${v.x.toFixed(1)} ${v.top.toFixed(1)} ${v.w.toFixed(1)} ${(h / v.s).toFixed(1)}" preserveAspectRatio="none"><path class="charge" d="M1035 208q6 58 -20 58q-16 0 -20 -18q-2 -9 -8 -9"/><rect x="1015" y="135" width="38" height="24" rx="4" fill="#0f2a1c"/><rect x="1019" y="140" width="30" height="14" rx="3" fill="none" stroke="#3ddc84" stroke-width="2"/><rect x="1021" y="142" width="17" height="10" fill="#3ddc84" class="pulse"/></svg>`;
};

/** Over a room: a camera on its left wall, `state` that of hcCameraState, looking at the floor when hidden; `beam`: with what it sees while it films. */
export const hcCamera = (w, h, state, beam) => {
  const on = state === "on";
  const off = state === "hidden" || state === "lost";
  // Under the name of the room, which takes the width of a small one
  const y = beam || w > 190 ? 0 : Math.min(26, h * 0.26);
  return `<svg class="over" aria-hidden="true" viewBox="0 0 ${w} ${h}">${on && beam ? `<defs><linearGradient id="hc-beam"><stop stop-color="#ff5a4f" stop-opacity=".5"/><stop offset="1" stop-color="#ff5a4f" stop-opacity=".06"/></linearGradient></defs><path class="pulse" d="M24 20L${w} ${(h * 0.42).toFixed(0)}V${h - 4}H${(w * 0.42).toFixed(0)}z" fill="url(#hc-beam)"/>` : ""}<g transform="translate(0 ${y.toFixed(1)})"><path d="M4 6h5v14H4z" fill="#5a6673"/><g${off ? ' transform="rotate(48 9 13)" opacity=".75"' : ""}><path d="M9 10l17 3-2 9-16-5z" fill="#f3f6f8" stroke="#8b97a3"/><circle cx="24" cy="17.500" r="3" fill="${off ? "#8b97a3" : "#1c242e"}"/><circle${on ? ' class="blink"' : ""} cx="12" cy="13.500" r="1.500" fill="${on ? "#ff3b30" : off ? "#c3cbd2" : "#3ddc84"}"/></g></g></svg>`;
};
