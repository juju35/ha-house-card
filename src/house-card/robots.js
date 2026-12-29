// ── The robots in the rooms ──
// A robot that cleans is drawn in the room it is in, then on its base in its own. Where it is, a sensor of its device says it,
// with the names of the robot's map: they are those of the rooms, or the one written in the config (`rooms.<id>.map_name`).
import { hcFolded, hcList, hcPlain } from "./helpers.js";

const HC_WHERE_ID = /(current ?(room|segment|area)|piece actuelle|aktueller raum|raum aktuell|stanza (corrente|attuale)|habitacion actual|huidige kamer|aktualny pokoj)$/;
/** The sensor that says where a robot is, or null. */
export const hcWhereabouts = (hass, id) => {
  const device = hass.entities?.[id]?.device_id;
  if (!device) return null;
  return Object.keys(hass.entities).find((s) => s.startsWith("sensor.") && hass.entities[s].device_id === device && (hass.entities[s].translation_key === "current_room" || HC_WHERE_ID.test(hcPlain(s)))) ?? null;
};
const hcSame = (a, b) => hcPlain(a).trim() === hcPlain(b).trim();
/** The room a robot's map names so: as the config says, else of the same name. */
export const hcMapped = (rooms, name, config, areas = {}) => {
  if (!name || ["unavailable", "unknown", "none"].includes(hcFolded(name))) return null;
  const told = rooms.find((r) => hcList(config.rooms?.[r.id]?.map_name).some((n) => hcSame(n, name)));
  return told ?? rooms.find((r) => [r.name, r.id, areas[r.id]?.name, ...hcList(areas[r.id]?.aliases)].some((n) => n && hcSame(n, name))) ?? null;
};

const HC_ON_BASE = new Set(["docked", "charging", "idle"]);
/** How a robot is drawn: at work, on its way back, on its base, or not at all (its state is unknown). */
export const hcRobotDrawn = (id, st) => {
  if (!/^(vacuum|lawn_mower)\./.test(id)) return null;
  const how = st.state === "error" ? "stuck" : st.state === "returning" ? "back" : st.state === "paused" ? "still" : ["cleaning", "mowing"].includes(st.state) ? "work" : HC_ON_BASE.has(st.state) ? "base" : null;
  return how && { k: id.startsWith("lawn_mower.") ? "mower" : "vacuum", how };
};

const HC_LED = { work: "#5ec8ff", back: "#5ec8ff", base: "#3ddc84", still: "#ffb21a", stuck: "#ff5a4f" };
const hcVacuumArt = (led) => `<ellipse cx="0" cy="1" rx="19" ry="2.4" opacity=".3"/><rect x="-18" y="-10" width="36" height="10" rx="5" fill="#2b3440"/><ellipse cx="0" cy="-10" rx="17" ry="3.400" fill="#56657a"/><rect x="-6" y="-15" width="12" height="5" rx="2.200" fill="#1a212c"/><rect x="-16" y="-5" width="32" height="1.400" rx=".7" fill="#9aa6b2"/><circle class="led" cx="13" cy="-6.600" r="1.800" fill="${led}"/>`;
const hcMowerArt = (led) => `<ellipse cx="0" cy="1" rx="21" ry="2.400" opacity=".3"/><path d="M-20 -3q1 -11 15 -12h9q14 2 16 12z" fill="#3d4854"/><path d="M-13 -6q3 -6 10 -6.500h6q7 1 9 6.500z" fill="#f08a24"/><circle cx="-11" cy="-4" r="5" fill="#1a212c"/><circle cx="-11" cy="-4" r="2" fill="#9aa6b2"/><circle cx="13" cy="-3" r="3.400" fill="#1a212c"/><circle class="led" cx="4" cy="-9" r="1.600" fill="${led}"/>`;
const HC_BASE = '<path d="M-13 1V-24q0 -4 4 -4H9q4 0 4 4V1z" fill="#e9edf1" stroke="#a9b4bf" stroke-width="1"/><path d="M-9 -23h18v9h-18z" fill="#c9d2db"/><rect x="-11" y="-11" width="22" height="12" rx="1.500" fill="#39434f"/>';

/** Over a room of `w` by `h`: its robots, on the floor. Two at most, one behind the other. */
export const hcRobotsOver = (robots, w, h) => {
  if (!robots?.length) return "";
  const k = Math.min(1.1, Math.max(0.62, w / 150));
  // Clear of the faces at the left and of the round of the corner at the right
  const from = 46 + 18 * k;
  const to = w - 34 - 18 * k;
  const art = robots.slice(0, 2).map((r, i) => {
    const y = h - 4 - i * 9;
    const draw = r.k === "mower" ? hcMowerArt(HC_LED[r.how]) : hcVacuumArt(HC_LED[r.how]);
    const home = to - i * 40 * k;
    if (r.how === "base") return `<g transform="translate(${home.toFixed(1)} ${y}) scale(${k.toFixed(2)})">${r.k === "vacuum" ? HC_BASE : ""}${draw}</g>`;
    const span = Math.max(0, to - from) / k;
    const moves = r.how === "work" || r.how === "back";
    return `<g transform="translate(${(moves ? from : (from + to) / 2).toFixed(1)} ${y}) scale(${k.toFixed(2)})"><g${moves ? ` class="roams" style="--far:${span.toFixed(0)}px${i ? ";animation-delay:-5s" : ""}"` : r.how === "stuck" ? ' class="blink"' : ""}>${draw}</g></g>`;
  });
  return `<svg class="over robots" aria-hidden="true" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${art.join("")}</svg>`;
};
