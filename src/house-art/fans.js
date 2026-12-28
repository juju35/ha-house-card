// ── The fans and the purifiers ──
// At rest or at work: their blades then turn, unless the device asks for fewer animations.
import { hrC, hrE, hrL, hrN, hrP, hrR, hrSh, hrU } from "./house-kit.js";

export const HA_FANS = ["ceiling", "stand", "tower", "purifier"];
const haBlades = hrN(3).map((i) => `<path transform="rotate(${i * 120})" d="M0 -5q11 -7 10 -24q-2 -7 -9 -5q-7 13 -1 29z" fill="#5ec8ff"/>`).join("");
const haWind = (x, y) => hrL(`M${x} ${y}q14 -9 28 0t28 0M${x + 6} ${y + 16}q14 -9 28 0t24 0M${x} ${y + 32}q14 -9 28 0t28 0`, "#fff", 4, 'opacity=".9"');

/** In a picture that shows one at work, unless it has to stay still: a picture does not know what the device asks for. */
export const HA_FAN_STYLE = `<style>.ha-turn{animation:ha-turn 1.1s linear infinite}.ha-spin{animation:ha-spin .9s ease-in-out infinite alternate}@keyframes ha-turn{to{transform:rotate(360deg)}}@keyframes ha-spin{to{transform:scaleX(.35)}}</style>`;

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
};
/** A fan `k`, on or off, on the floor at `x`, or hung from the ceiling. */
export const haFan = (k, x, on, top, y) => HA_FAN_ART[k](x, on, top, y);
