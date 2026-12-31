// ── "I'm leaving" ──
// What is still on, open or unlocked, then a button that turns off, closes and locks what is ticked. A window or a door has to
// be closed by hand: it is said first. A garage door and a gate are never moved, and a door open is never locked.
import { hcGlassed } from "./opening-kinds.js";
import { hcAsleep, hcNightAlarm } from "./night.js";
import { hcCall, hcEsc, hcName, hcStateText } from "./helpers.js";

const HC_LEFT = new Set(["unavailable", "unknown"]);
const HC_PLAYS = new Set(["on", "playing", "paused", "buffering", "idle"]);
const HC_TURN_OFF = 256;
const hcOpened = (id, st) => (id.startsWith("cover.") ? st.state !== "closed" : st.state === "on");

/** `night`: before going to bed (night.js), and `kept`, what is then left alone. `tasks`: what the button does, `{ id, icon, ids }`; `hand`: what is left to the one who leaves, as lines of a list. */
export const hcLeaving = (hass, inventory, m, { t, night = false }) => {
  const live = (ids) => ids.map((id) => [id, hass.states[id]]).filter(([, st]) => st && !HC_LEFT.has(st.state));
  const asleep = night ? hcAsleep(hass, inventory) : { left: new Set(), names: [] };
  const awake = (ids) => ids.filter((id) => !asleep.left.has(id));
  const hand = [];
  const locks = [];
  const media = [];
  for (const room of inventory.rooms) {
    const open = live([...room.openings, ...room.doors]).filter(([id, st]) => hcOpened(id, st));
    for (const [id, st] of open) hand.push({ id, room: room.id, level: "amber", icon: hcGlassed(room.kinds[id]) ? "mdi:window-open-variant" : room.kinds[id] === "garage" ? "mdi:garage-open-variant" : "mdi:door-open", title: hcName(st, id), state: hcStateText(hass, st), sub: room.name });
    const door = open.some(([id]) => ["entry", "inner", "french", "french_single", "bay"].includes(room.kinds[id]));
    for (const [id, st] of live(room.locks)) {
      if (st.state === "locked" || st.state === "locking") continue;
      if (door || st.state === "jammed") hand.push({ id, room: room.id, level: "amber", icon: "mdi:lock-open-variant", title: hcName(st, id), state: hcStateText(hass, st), sub: room.name });
      else locks.push(id);
    }
    // Only a player that can be turned off: the others are paused by the one who listens
    media.push(...live(awake(room.players)).filter(([, st]) => HC_PLAYS.has(st.state) && (st.attributes.supported_features & HC_TURN_OFF) !== 0).map(([id]) => id));
  }
  const { alarm } = m.signs;
  const armed = night && alarm ? hcNightAlarm(hass, alarm.id) : null;
  if (alarm?.level === "grey" && !armed) hand.push({ id: alarm.id, level: "grey", icon: "mdi:shield-off-outline", title: alarm.title, state: alarm.text, sub: "" });
  const shades = live(awake(m.shades)).filter(([, st]) => st.state !== "closed" && st.state !== "closing").map(([id]) => id);
  return {
    hand,
    night,
    kept: asleep.names,
    tasks: [
      { id: "lights", icon: "mdi:lightbulb-off-outline", ids: awake(m.lit) },
      { id: "shades", icon: "mdi:window-shutter", ids: shades },
      { id: "locks", icon: "mdi:lock", ids: locks },
      { id: "media", icon: "mdi:television-off", ids: media },
      { id: "alarm", icon: "mdi:shield-moon", ids: armed ? [armed] : [] },
    ].filter((x) => x.ids.length).map((x) => ({ ...x, text: t(`leave_${x.id}`, { n: x.ids.length }) })),
  };
};

const HC_LEAVE_CALLS = { lights: ["homeassistant", "turn_off"], shades: ["cover", "close_cover"], locks: ["lock", "lock"], media: ["media_player", "turn_off"], alarm: ["alarm_control_panel", "alarm_arm_night"] };
export const hcLeave = (hass, leaving, spared) => {
  for (const { id, ids } of leaving.tasks) if (!spared.has(id)) hcCall(hass, ...HC_LEAVE_CALLS[id], { entity_id: ids });
};

/** The list, in place of the others. `row`: how the card writes a line. */
export const hcLeavingList = ({ hand, tasks, night, kept }, { t, row, spared, lang }) => {
  const icon = (name) => `<ha-icon icon="${name}"></ha-icon>`;
  const ticks = tasks.map(({ id, icon: name, text }) => `<button class="row tick" role="checkbox" data-id="t-${id}" data-act="spare" aria-checked="${!spared.has(id)}"><span class="ball">${icon(name)}</span><span class="words"><span class="name">${hcEsc(text)}</span></span>${icon(spared.has(id) ? "mdi:checkbox-blank-outline" : "mdi:checkbox-marked")}</button>`);
  const done = hand.length || tasks.length ? "" : `<div class="row green"><span class="ball">${icon("mdi:check")}</span><span class="words"><span class="name">${hcEsc(t("leave_ready"))}</span></span></div>`;
  return `<section class="list" data-id="leaving"><div class="line"><h2>${hcEsc(t(night ? "night_title" : "leave_title"))}</h2></div>${kept.length ? `<p class="kept">${hcEsc(t("night_kept", { names: new Intl.ListFormat(lang).format(kept) }))}</p>` : ""}<div class="rows">${hand.map((r) => row(r)).join("")}${ticks.join("")}${done}</div><div class="choice"><button class="action ghost" data-act="stay">${hcEsc(t(tasks.length ? "ed_cancel" : "ed_close"))}</button>${tasks.length ? `<button class="action go" data-act="leave"${tasks.every((x) => spared.has(x.id)) ? " disabled" : ""}>${icon(night ? "mdi:weather-night" : "mdi:exit-run")}<span>${hcEsc(t("leave_do"))}</span></button>` : ""}</div></section>`;
};
