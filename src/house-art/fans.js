// ── What stirs, cools, cleans, dampens or dries the air ──
// At rest or at work: their blades then turn, unless the device asks for fewer animations.
import { hrC, hrE, hrL, hrN, hrP, hrR, hrSh, hrU } from "./house-kit.js";

/** Those that cool, those that stand in the wind of the others, and all of them. */
export const HA_COOLERS = ["split", "portable"];
export const HA_BLOWERS = ["ceiling", "stand", "tower", "purifier", "humidifier", "dehumidifier"];
export const HA_FANS = [...HA_BLOWERS, ...HA_COOLERS];
/** Those with something that turns. */
export const HA_TURNING = new Set(["ceiling", "stand"]);
// `on` tells the air of an air conditioner: "cool", "heat", or true, as it is
const HA_AIRS = { cool: "#5ec8ff", heat: "#ff8f45" };
const haBlades = hrN(3).map((i) => `<path transform="rotate(${i * 120})" d="M0 -5q11 -7 10 -24q-2 -7 -9 -5q-7 13 -1 29z" fill="#5ec8ff"/>`).join("");
const haWind = (x, y) => hrL(`M${x} ${y}q14 -9 28 0t28 0M${x + 6} ${y + 16}q14 -9 28 0t24 0M${x} ${y + 32}q14 -9 28 0t28 0`, "#fff", 4, 'opacity=".9"');

/** In a picture that shows one at work, unless it has to stay still: a picture does not know what the device asks for. */
export const HA_FAN_STYLE = `<style>.ha-turn{animation:ha-turn 1.2s linear infinite}.ha-spin{animation:ha-spin .6s ease-in-out infinite alternate}@keyframes ha-turn{to{transform:rotate(360deg)}}@keyframes ha-spin{to{transform:scaleX(.35)}}</style>`;

const HA_FAN_ART = {
  // `top`: the ceiling, `y`: where it hangs
  ceiling: (x, v, top, y) => {
    const blade = (d, i) => hrP(`M${d * 8} 3L${d * (i ? 52 : 70)} ${i ? 2 : -6}q${d * 8} 5 0 9L${d * 8} 10z`, hrU(i ? "wood2" : "wood"), v ? 'opacity=".75"' : "");
    const air = v ? hrE(x, y + 5, 76, 11, "#c98a4b", 'opacity=".28"') + hrL(`M${x - 46} ${y + 26}q-6 12 0 24M${x} ${y + 30}q-6 12 0 24M${x + 46} ${y + 26}q-6 12 0 24`, "#fff", 4, 'opacity=".85"') : "";
    return hrR(x - 2.5, top, 5, y - top + 2, "#6b4a34") + air + `<g transform="translate(${x} ${y})"><g${v ? ' class="ha-spin"' : ""}>${[-1, 1].map((d) => blade(d, 0) + blade(d, 1)).join("")}</g></g>` + hrE(x, y + 6, 14, 9, "#e9edf1", 'stroke="#8b97a3"') + hrE(x, y + 13, 8, 5, "#cfd6dd");
  },
  stand: (x, v) => hrSh(x, 26) + hrE(x, 276, 22, 5, "#465365") + hrR(x - 2.5, 176, 5, 100, "#66737f") + hrC(x, 152, 36, v ? "#e6f6ff" : "#f2f5f8", 'stroke="#66737f" stroke-width="3.5"') + `<g transform="translate(${x} 152)"><g${v ? ' class="ha-turn"' : ""}>${haBlades}</g>${hrC(0, 0, 6, "#40597c")}</g>` + [12, 24].map((r) => hrC(x, 152, r, "none", 'stroke="#8b97a3" stroke-width="1" opacity=".7"')).join("") + (v ? haWind(x + 44, 138) : ""),
  tower: (x, v) => hrSh(x, 20) + hrE(x, 275, 19, 5, "#2a323d") + hrR(x - 14, 128, 28, 146, hrU("white"), 12, 'stroke="#aab4be"') + hrR(x - 8, 142, 16, 96, "#2c3f52", 6) + hrN(11).map((i) => hrR(x - 6, 147 + i * 8, 12, 2.6, v ? "#5ec8ff" : "#7d8a98", 1)).join("") + hrC(x, 254, 5, v ? "#3ddc84" : "#aab4be") + (v ? haWind(x + 22, 160) : ""),
  purifier: (x, v) => hrSh(x, 24) + hrR(x - 22, 196, 44, 82, hrU("white"), 8, 'stroke="#aab4be"') + hrN(5).map((i) => hrR(x - 15, 240 + i * 6, 30, 2.6, "#aab4be", 1)).join("") + hrC(x, 216, 10, "#2c3f52") + hrC(x, 216, 6, v ? "#3ddc84" : "#66737f") + (v ? hrL(`M${x - 12} 188q-7 -11 0 -22M${x} 188q-7 -11 0 -22M${x + 12} 188q-7 -11 0 -22`, "#fff", 4, 'opacity=".9"') : ""),
  humidifier: (x, v) => hrSh(x, 22) + hrP(`M${x - 20} 276V236q0 -14 8 -20h24q8 6 8 20v40z`, hrU("white"), 'stroke="#aab4be"') + hrP(`M${x - 15} 262V240q0 -9 5 -13h20q5 4 5 13v22z`, "#a9dcf6") + hrP(`M${x - 15} 262V246q8 -5 15 0t15 0v16z`, "#4fb4e6") + hrR(x - 7, 208, 14, 9, "#66737f", 3) + hrC(x, 269, 3, v ? "#3ddc84" : "#aab4be") + (v ? [[0, 196, 9], [-11, 182, 11], [10, 176, 12], [-2, 158, 13]].map(([dx, y, r], i) => hrC(x + dx, y, r, "#fff", `opacity="${[0.95, 0.85, 0.7, 0.5][i]}"`)).join("") : ""),
  dehumidifier: (x, v) => hrSh(x, 28) + hrR(x - 26, 194, 52, 82, hrU("white"), 7, 'stroke="#aab4be"') + hrN(4).map((i) => hrR(x - 18, 204 + i * 6, 36, 2.6, v ? "#5ec8ff" : "#aab4be", 1)).join("") + hrR(x - 18, 236, 36, 32, "#dfeaf1", 3, 'stroke="#aab4be"') + hrP(`M${x - 16} ${v ? 248 : 259}q8 -4 16 0t16 0V266h-32z`, "#4fb4e6") + hrC(x + 19, 200, 2.6, v ? "#3ddc84" : "#aab4be") + (v ? [[-52, 206], [-42, 226], [-60, 236], [52, 206], [42, 226], [60, 236]].map(([dx, y]) => hrP(`M${x + dx} ${y - 9}q8 9 0 14q-8 -5 0 -14z`, "#4fb4e6", 'opacity=".85"')).join("") : ""),
  // On the wall, by its top
  split: (x, v, _top, y) => hrR(x - 44, y + 3, 88, 27, "#000", 7, 'opacity=".14"') + hrR(x - 44, y, 88, 27, hrU("white"), 7, 'stroke="#aab4be"') + hrL(`M${x - 38} ${y + 18}h76`, "#aab4be", 1.6) + (v ? hrP(`M${x - 36} ${y + 20}h72l5 9h-82z`, "#dfe7ec", 'stroke="#aab4be"') + hrN(4).map((i) => hrL(`M${x - 30 + i * 20} ${y + 36}q7 9 0 18t0 18`, HA_AIRS[v] || "#fff", 4, 'opacity=".9"')).join("") : hrR(x - 36, y + 21, 72, 3, "#8b97a3", 1.5)) + hrC(x + 34, y + 9, 3, v ? HA_AIRS[v] || "#3ddc84" : "#aab4be"),
  portable: (x, v) => hrSh(x, 28) + hrL(`M${x + 20} 200q22 -4 22 -28v-20`, "#cfd6dd", 13) + hrL(`M${x + 20} 200q22 -4 22 -28v-20`, "#aab4be", 13, 'stroke-dasharray="1.500 5" stroke-linecap="butt"') + hrR(x - 26, 176, 52, 98, hrU("white"), 9, 'stroke="#aab4be"') + hrR(x - 19, 184, 38, 22, "#2c3f52", 4) + hrN(3).map((i) => hrR(x - 16, 188 + i * 5.5, 32, 2.6, v ? HA_AIRS[v] || "#fff" : "#7d8a98", 1)).join("") + hrC(x, 218, 4, v ? HA_AIRS[v] || "#3ddc84" : "#aab4be") + hrE(x - 17, 277, 5, 3, "#465365") + hrE(x + 17, 277, 5, 3, "#465365") + (v ? [0, 14, 28].map((d) => hrL(`M${x - 32} ${184 + d}q-9 -7 -18 0t-18 0`, HA_AIRS[v] || "#fff", 4, 'opacity=".9"')).join("") : ""),
};
/** A device `k`, on or off, on the floor at `x`, on the wall, or hung from the ceiling. */
export const haFan = (k, x, on, top, y) => HA_FAN_ART[k](x, on, top, y);
