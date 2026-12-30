// ── The cameras ──
// One a device: the other streams of a camera (light, second lens) are its own, and the card of the cameras finds them.
import { hcList, hcPlain } from "./helpers.js";

// The map of a robot is a camera for Home Assistant
const HC_NO_CAMERA = /\b(map|carte|karte|mapa|mappa|kaart|harta|terkep)\b/;
// What is not the main stream, by its ID: a word says it, a number at the end may
const hcLess = (id) => (/_(sd|sub|substream|low|lowres|fluent|minor[a-z]*|tele[a-z]*|snapshots?|thumbnail)(_|$)/.test(id) ? 2 : /_[2-9]$/.test(id) ? 1 : 0);
const HC_ROBOT = /^(vacuum|lawn_mower)\./;
/** The cameras among `ids`, one a device, its main stream; `named`: is it named in the config, thus kept whatever it is? */
export const hcCameras = (hass, ids, named) => {
  if (!ids.length) return [];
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
      if (!first || hcLess(id) < hcLess(first)) byDevice.set(key, id);
    }
  }
  const kept = new Set(byDevice.values());
  return ids.filter((id) => kept.has(id));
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
// Not \b, which knows the Latin letters only
const HC_BABY = /(?<!\p{L})(baby\w*|bebes?|babyfon|babyalarm|babymonitor|nursery|berceau|crib|neonato|bebek|beba|bebica|nanit|owlet|cubo ai|niania|chuva|бебе\p{L}*|беба|беби|радионяня|радіоняня|няня|μωρο\p{L}*)(?!\p{L})/u;
const HC_BABY_MAKERS = new Set(["nanit", "owlet", "cubo_ai", "babybuddy"]);
/** "baby" or "home": the one chosen (`entities.<id>.camera`), else told by its names, its integration or the room of a baby. */
export const hcCameraKind = (hass, id, { type, wanted }) => {
  if (HC_CAMERA_KINDS.includes(wanted)) return wanted;
  const { device_id: device, platform } = hass.entities?.[id] || {};
  const { name, name_by_user: own, model } = hass.devices?.[device] || {};
  const said = hcPlain([id.replace(/[._]/g, " "), hass.states[id]?.attributes.friendly_name, own, name, model].filter(Boolean).join(" "));
  return type === "baby" || HC_BABY_MAKERS.has(platform) || HC_BABY.test(said) ? "baby" : "home";
};

// What the cards of the cameras can be told, for the house (`cameras`), for a room (`rooms.<id>.cameras`) and on the whole screen (`camera_wall`)
const HC_BOTH_SETS = ["fullscreen_quality", "overlay_timeout", "hide_overlay", "recordings", "frigate"];
const HC_CAMERA_SETS = { baby: HC_BOTH_SETS, home: [...HC_BOTH_SETS, "quality_entity", "hd_option", "sd_option", "columns", "aspect_ratio", "show_badges", "show_motion", "show_summary", "snapshot_interval"] };
/** The options of a card ("home" or "baby") in `sets`, the last one winning. */
export const hcCameraSets = (kind, ...sets) => {
  const all = Object.assign({}, ...sets.filter((s) => s && typeof s === "object" && !Array.isArray(s)));
  const own = Object.fromEntries(HC_CAMERA_SETS[kind].filter((k) => all[k] != null && all[k] !== "").map((k) => [k, all[k]]));
  // The badge of the live has another name there
  if (kind === "baby" && own.hide_overlay) own.hide_overlay = hcList(own.hide_overlay).map((k) => (k === "stream" ? "live" : k));
  return own;
};
