// ── Clean this room ──
// A robot whose map is matched with the areas of Home Assistant cleans one of them on demand (`vacuum.clean_area`). Which areas it
// knows is in the registry of its entity, asked for once a room is open.
import { hcList, hcName, hcStateText } from "./helpers.js";
import { hcMapped, hcRobotDrawn } from "./robots.js";

const HC_CLEAN_AREA = 16384;
// How long a robot has to start before it is asked again
const HC_START = 60000;
const HC_ERRAND = 7200000;
export const hcCleans = (hass, id) => id.startsWith("vacuum.") && (hass.states[id]?.attributes.supported_features & HC_CLEAN_AREA) !== 0;
/** The sensors of a robot that say what it has cleaned, the surface then the time. */
export const hcCleanedFound = (hass, id) => {
  const { entities = {} } = hass;
  const device = entities[id]?.device_id;
  return device ? ["cleaning_area", "cleaning_time"].map((key) => Object.keys(entities).find((x) => entities[x].device_id === device && entities[x].translation_key === key)).filter(Boolean) : [];
};

export class HcCleaning {
  // The areas each robot knows, and the room each was sent to
  _areas = new Map();
  _sent = new Map();

  constructor(redraw) {
    this._redraw = redraw;
  }

  /** Asked before a room is open, or its button would come late and push the cards down; again when the registry changes, as the map may have been matched. */
  know(hass, inventory) {
    if (this._registry === hass.entities || !hass.callWS || !hass.services?.vacuum?.clean_area) return;
    const ids = [...inventory.cleaned.keys()];
    this._registry = hass.entities;
    for (const id of ids) {
      Promise.resolve(hass.callWS({ type: "config/entity_registry/get", entity_id: id })).then((entry) => {
        this._areas.set(id, new Set(Object.entries(entry?.options?.vacuum?.area_mapping || {}).filter(([, segments]) => hcList(segments).length).map(([area]) => area)));
        this._redraw();
      }, () => {});
    }
  }

  /** What a robot can do or does in the room: `{ id, how }`, `how` "ready", "sent", or as it is drawn when it is there; else null. */
  read(hass, inventory, config, room, now) {
    const robots = [...inventory.cleaned.keys()].filter((id) => hass.states[id]);
    if (!robots.length || !hass.services?.vacuum?.clean_area || room.place === "outside") return null;
    // The one that says where it is speaks first: the same robot may come from two integrations
    robots.sort((a, b) => (inventory.where?.has(b) ?? false) - (inventory.where?.has(a) ?? false));
    let ready = null;
    for (const id of robots) {
      const { how } = hcRobotDrawn(id, hass.states[id]) || {};
      const sent = this._sent.get(id);
      if (sent && how && how !== "base") sent.left = true;
      // Back on its base, or never gone: it can be asked again
      if (sent && ((how === "base" && sent.left) || now - sent.at > (how === "base" ? HC_START : HC_ERRAND))) this._sent.delete(id);
      const at = hcMapped(inventory.rooms, hass.states[inventory.where?.get(id)]?.state, config, hass.areas)?.id;
      // Sent here, it is on its way
      if (how && how !== "base" && [at, sent?.room].includes(room.id)) return { id, how, name: hcName(hass.states[id], id), state: hcStateText(hass, hass.states[id]), done: (inventory.cleaned?.get(id) || []).map((x) => hass.states[x]).filter((st) => Number.parseFloat(st?.state) > 0).map((st) => hcStateText(hass, st)) };
      if (how === "base" && this._areas.get(id)?.has(room.id)) ready ??= { id, how: this._sent.get(id)?.room === room.id ? "sent" : "ready", name: hcName(hass.states[id], id), state: hcStateText(hass, hass.states[id]) };
    }
    return ready;
  }

  forget(id) {
    this._sent.delete(id);
  }

  send(id, room, now) {
    this._sent.set(id, { room, at: now });
  }
}
