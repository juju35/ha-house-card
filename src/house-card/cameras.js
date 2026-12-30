// ── The cameras ──
// One a device: the other streams of a camera (light, second lens) are its own, and the card of the cameras finds them.
import { hcPlain } from "./helpers.js";

// The map of a robot is a camera for Home Assistant
const HC_NO_CAMERA = /\b(map|carte|karte|mapa|mappa|kaart|harta|terkep)\b/;
const HC_LESS = /[_ ](sd|sub|substream|low|lowres|fluent|minor\w*|tele\w*|snapshots?|thumbnail|[2-9])(_|\b|$)/;
const HC_ROBOT = /^(vacuum|lawn_mower)\./;
/** The cameras among `ids`, one a device, its main stream; `named`: is it named in the config, thus kept whatever it is? */
export const hcCameras = (hass, ids, named) => {
  const { entities = {}, states } = hass;
  const robots = new Set(Object.keys(entities).filter((id) => HC_ROBOT.test(id)).map((id) => entities[id].device_id).filter(Boolean));
  const plain = (id) => hcPlain(`${id.replace(/_/g, " ")} ${states[id].attributes.friendly_name || ""}`);
  const byDevice = new Map();
  for (const id of ids) {
    const device = entities[id]?.device_id;
    if (named(id)) byDevice.set(id, id);
    else if (!robots.has(device) && !HC_NO_CAMERA.test(plain(id))) {
      const key = device || id;
      const first = byDevice.get(key);
      if (!first || (HC_LESS.test(first) && !HC_LESS.test(id))) byDevice.set(key, id);
    }
  }
  return ids.filter((id) => [...byDevice.values()].includes(id));
};

/** The switch that hides each camera, by camera: known by its translation key, as its ID is in the language of the home, else `switch.…_privacy` or `…_privacy_mode`. */
export const hcPrivacyFound = (hass, ids) => {
  const { entities = {}, states } = hass;
  const cameras = new Map(ids.filter((id) => entities[id]?.device_id).map((id) => [entities[id].device_id, id]));
  if (!cameras.size) return new Map();
  return new Map(Object.keys(entities).filter((id) => id.startsWith("switch.") && (/^privacy(_mode)?$/.test(entities[id].translation_key) || /_privacy(_mode)?$/.test(id)) && states[id] && cameras.has(entities[id].device_id)).map((id) => [cameras.get(entities[id].device_id), id]));
};

/** What a camera does: "on" (it films for someone), "hidden", "lost" or "idle". */
export const hcCameraState = (hass, id, privacy) => {
  const { state, attributes } = hass.states[id];
  if (state === "unavailable" || state === "unknown") return "lost";
  if (attributes.privacy_mode === true || state === "off" || hass.states[privacy?.get(id)]?.state === "on") return "hidden";
  return state === "streaming" || state === "recording" ? "on" : "idle";
};

export const HC_CAMERA_KINDS = ["home", "baby"];
const HC_BABY = /\b(baby\w*|bebes?|babyfon|babyalarm|babymonitor|nursery|berceau|crib|neonato|bebek|beba|bebica|nanit|owlet|cubo ai|niania|chuva|бебе\w*|беба|радионяня|радіоняня|няня|μωρο\w*)\b/u;
const HC_BABY_MAKERS = new Set(["nanit", "owlet", "cubo_ai", "babybuddy"]);
/** "baby" or "home": the one chosen (`entities.<id>.camera`), else told by its names, its integration or the room of a baby. */
export const hcCameraKind = (hass, id, { type, wanted }) => {
  if (HC_CAMERA_KINDS.includes(wanted)) return wanted;
  const { device_id: device, platform } = hass.entities?.[id] || {};
  const { name, name_by_user: own, model } = hass.devices?.[device] || {};
  const said = hcPlain([id.replace(/[._]/g, " "), hass.states[id]?.attributes.friendly_name, own, name, model].filter(Boolean).join(" "));
  return type === "baby" || HC_BABY_MAKERS.has(platform) || HC_BABY.test(said) ? "baby" : "home";
};
