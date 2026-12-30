// ── The day again ──
// The last 24 hours of what the drawing shows: the lights, the openings, the shutters, the locks, the screens, the robots, the
// machines and the people. Asked once from the history of Home Assistant; then each moment is a home like the one of now, read
// the same way. What has no use in the past (the views, the bins, the weather) is left out.
import { hcClock, hcEsc } from "./helpers.js";

export const HC_STEP = 300000;
export const HC_STEPS = 288;
const HC_MOST = 400;
const HC_KEPT_ROLES = ["lights", "shades", "awnings", "doors", "openings", "panels", "dangers", "motion", "temperatures", "players", "robots", "locks"];

/** What is asked for: the entities of the drawing, those of the people and of the alarm, and the sun. */
export const hcReplayed = (inventory) => {
  const ids = new Set(["sun.sun"]);
  for (const p of inventory.people) for (const id of [p.entity, p.room]) if (id) ids.add(id);
  if (typeof inventory.signs.alarm === "string") ids.add(inventory.signs.alarm);
  for (const room of inventory.rooms) {
    for (const role of HC_KEPT_ROLES) for (const id of role === "temperatures" ? room[role].slice(0, 1) : room[role]) ids.add(id);
    for (const { id } of [...room.lamps, ...room.appliances]) ids.add(id);
  }
  for (const id of inventory.where?.values() || []) ids.add(id);
  return [...ids].slice(0, HC_MOST);
};

export class HcReplay {
  constructor(hass, inventory, now, redraw) {
    this.end = now;
    this.start = now - HC_STEP * HC_STEPS;
    this.step = HC_STEPS;
    this._redraw = redraw;
    // Its own memory: the machines and the limits of the past must not change what is known now
    this.inventory = { ...inventory, past: true, levels: new Map(), marks: new Map(), done: new Map(), views: { found: {} }, signs: { car: null, bins: [], alarm: inventory.signs.alarm }, weather: null, loose: [] };
    const ids = hcReplayed(inventory).filter((id) => hass.states[id]);
    Promise.resolve(hass.callWS?.({ type: "history/history_during_period", start_time: new Date(this.start).toISOString(), end_time: new Date(now).toISOString(), entity_ids: ids, minimal_response: true, no_attributes: true, significant_changes_only: false })).then((found) => {
      this._past = new Map(Object.entries(found || {}).map(([id, list]) => [id, list.map((e) => ({ s: e.s, at: (e.lc ?? e.lu) * 1000 })).filter((e) => e.s != null && Number.isFinite(e.at))]).filter(([, list]) => list.length));
      this.empty = !this._past.size;
      this._redraw();
    }, () => {
      this.empty = true;
      this._redraw();
    });
  }

  get at() {
    return this.start + this.step * HC_STEP;
  }

  get ready() {
    return !!this._past?.size;
  }

  /** The home at this moment, null while its history is on its way. */
  hass(hass) {
    if (!this.ready) return null;
    const { at } = this;
    const states = {};
    for (const [id, list] of this._past) {
      const now = hass.states[id];
      // The last one before this moment, by halves: a plug that measures writes thousands of them a day
      let [low, high] = [0, list.length];
      while (low < high) {
        const middle = (low + high) >> 1;
        if (list[middle].at > at) high = middle;
        else low = middle + 1;
      }
      const last = list[low - 1];
      if (!last || !now) continue;
      states[id] = { ...now, state: last.s, attributes: this._attributes(id, now, last.s), last_changed: new Date(last.at).toISOString(), last_updated: new Date(last.at).toISOString() };
    }
    return { ...hass, states };
  }

  // The history is asked without the attributes, which weigh ten times the rest: a lamp keeps its colour of now, a cover is up or down
  _attributes(id, now, state) {
    const { current_position: position, brightness, rgb_color: rgb, media_title: _, ...rest } = now.attributes;
    if (id.startsWith("cover.")) return now.state === state && position != null ? { ...rest, current_position: position } : rest;
    return id.startsWith("light.") && now.state === "on" && state === "on" ? { ...rest, brightness, ...(rgb ? { rgb_color: rgb } : {}) } : rest;
  }

  /** Was it night? Null when the sun is not in the history. */
  night(hass) {
    const sun = hass?.states["sun.sun"];
    return sun ? sun.state === "below_horizon" : null;
  }

  move(step) {
    this.step = Math.min(HC_STEPS, Math.max(0, Math.round(step)));
  }

  /** Plays on from here, from the start when it is at its end. */
  play(on) {
    clearInterval(this._timer);
    this._timer = null;
    if (!on) return;
    if (this.step >= HC_STEPS) this.step = 0;
    this._timer = setInterval(() => {
      this.move(this.step + 1);
      if (this.step >= HC_STEPS) this.play(false);
      this._redraw();
    }, 140);
  }

  get playing() {
    return !!this._timer;
  }
}

/** The bar under the house. The slider itself is moved by the card: its value is not in the text. */
export const hcReplayBar = (replay, { t, hass, lang }) => {
  const icon = (name) => `<ha-icon icon="${name}"></ha-icon>`;
  const text = replay.empty ? t("replay_none") : replay.ready ? new Date(replay.at).toLocaleString(lang, { weekday: "short" }) : t("loading");
  const hours = [0, 1, 2, 3, 4].map((i) => `<i>${hcEsc(hcClock(replay.start + (i * HC_STEPS * HC_STEP) / 4, hass, lang))}</i>`).join("");
  return `<div class="replay"><button class="round ghost" data-act="play"${replay.ready ? "" : " disabled"} aria-label="${hcEsc(t(replay.playing ? "pause" : "play"))}">${icon(replay.playing ? "mdi:pause" : "mdi:play")}</button><div class="when"><b>${replay.ready ? hcEsc(hcClock(replay.at, hass, lang)) : ""}</b><span>${hcEsc(text)}</span></div><div class="slide"><input type="range" min="0" max="${HC_STEPS}" step="1" aria-label="${hcEsc(t("replay_time"))}"${replay.ready ? "" : " disabled"}><div class="hours">${hours}</div></div><button class="round ghost" data-act="now" aria-label="${hcEsc(t("replay_off"))}">${icon("mdi:close")}</button></div>`;
};
