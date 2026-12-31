// ── An open room, by families ──
// What a room holds, sorted in families and in sections, and the card each family is shown with: the mini cards that are
// installed, else simple lines. `card`, `style` and `group` are set for the house, a room or a family of a room, the most precise winning.
import { HC_APPLIANCES, hcRobotIcon, hcRobotName, hcWetVacuum } from "./appliances.js";
import { hcCameraSets, hcCameraState } from "./cameras.js";
import { hcList, hcName, hcNumber, hcPlain, hcShortName, hcStateText } from "./helpers.js";
import { HC_NIGHT_LIGHT } from "./lamp-kinds.js";
import { HC_DANGERS, hcCardLimits, hcIsTv, hcMeasureLevel, hcMeasures } from "./model.js";
import { HA_COOLERS } from "../house-art/fans.js";
import { hcAirOn, hcCools } from "./opening-kinds.js";
import { HC_ROOM_TYPES } from "./room-types.js";

export const HC_STYLES_OF = ["none", "neutral", "scene"];
// The sections, and the families in each, with their roles in the inventory
export const HC_TABS = { environment: ["measures"], openings: ["openings", "covers", "locks"], lights: ["lights"], air: ["heating", "air"], devices: ["media", "cameras", "robots", "appliances", "plugs", "safety"] };
const HC_ROLES_OF = { cameras: ["cameras"], openings: ["openings", "doors", "panels"], covers: ["shades", "awnings"], locks: ["locks"], lights: ["lights"], heating: ["climates"], air: ["fans", "humids"], media: ["players"], robots: ["robots"], plugs: ["plugs"], safety: ["dangers"], measures: ["temperatures", "humidities", "airs", "noises", "lux"] };
const hcCameraLook = (hass, id, privacy) => {
  const how = hcCameraState(hass, id, privacy);
  return { on: how === "on", hidden: how === "hidden" };
};
export const HC_FAMILIES = Object.values(HC_TABS).flat();
/** The families whose entities can share one card. */
export const HC_GROUPED = ["lights", "covers"];

// The names of the rooms in the cards that draw one
const HC_SCENES = { toilet: "toilets", corridor: "hallway", hall: "entry", baby: "nursery", balcony: "loggia", lounge: "living", open_plan: "living", facade: "garden" };
const HC_MEDIA_SCENES = new Set(["living", "bedroom", "kids", "kitchen", "dining", "office", "loggia", "nursery", "teen", "guest", "cinema", "games", "veranda"]);
// The Home Camera card has its own names for the places, and `scene` for option
const HC_CAMERA_SCENES = { living: "living_room", lounge: "living_room", open_plan: "living_room", dining: "dining_room", baby: "nursery", kids: "kids_room", teen: "teen_room", guest: "guest_room", corridor: "hallway", hall: "entryway", entry: "entryway", balcony: "loggia", games: "game_room", cinema: "home_cinema", facade: "outdoor", bathroom: "indoor", toilet: "indoor" };
const hcCamerasCard = (list, title) => ({ title, cameras: list.map((c) => ({ camera: c.id, name: c.title })) });
const HC_VACUUMS = new Set(["roborock", "xiaomi_miio", "xiaomi_home", "dreame_vacuum", "ecovacs", "dyson_local", "roomba", "roomba_plus", "braava_240_ble", "switchbot", "switchbot_cloud", "narwal", "robovac_mqtt", "matter"]);
const HC_GEAR = new Set(["home_connect", "miele", "miele_lan", "smartthings", "lg_thinq", "electrolux", "whirlpool", "matter", "homeconnect_ws", "liebherr", "localthings", "hon", "ha_washdata"]);
const HC_COVER_CARD = { roller: "shutter", swing: "hinged", venetian: "blind", shade: "shade", curtains: "curtain", awning: "awning" };
const HC_OPENING_CARD = { window: "window_double", window_single: "window", bay: "sliding", french: "french", french_single: "french_single", roof: "window_tilt", entry: "entry", inner: "interior", garage: "garage", gate: "gate", panel: "electrical_panel" };
// An appliance known by the power of its plug, or by a contact on its door: the maker of the plug says nothing of it
const hcMetered = (c) => c.st?.attributes.device_class === "power";
const hcContact = (c) => c.platform === "matter" && c.id.startsWith("binary_sensor.");
const hcCooler = (c) => HA_COOLERS.includes(c.sort) || hcCools(c.st);
const hcGearCard = (c) => !!c.device && HC_GEAR.has(c.platform) && !hcMetered(c) && !hcContact(c);
const hcRobot = (c) => HC_VACUUMS.has(c.platform) || (c.platform === "mqtt" && c.device?.manufacturer === "Valetudo");
const hcVacuumCard = (c) => (c.id.startsWith("vacuum.") || hcWetVacuum(c.id, c.st)) && !!c.device && hcRobot(c);

// What Light calls the lamps the card knows by another name; it guesses the others by itself
const HC_LAMP_CARD = { ceiling: "ceiling", pendant: "pendant", spot: "spot", floor: "floor", table: "desk", desk: "desk", strip: "strip", string: "garland" };
// "ceiling" is also what a light that says nothing is taken for: said only when it was chosen
const hcLampCard = (c) => ({ entity: c.id, name: c.title, ...(HC_LAMP_CARD[c.sort] && (c.fixed || (c.sort !== "ceiling" && !HC_NIGHT_LIGHT.test(hcPlain(`${c.id} ${c.title}`)))) ? { kind: HC_LAMP_CARD[c.sort] } : {}) });
const hcMeterKind = (c) => (c.sort === "hob" ? "cooktop" : c.sort);
const hcCoverCard = (c) => ({ entity: c.id, name: c.title, device_class: HC_COVER_CARD[c.sort] });
/** Does this version of an overview take the list of a room? */
const hcTakes = (card) => customElements.get(`${card}-card`)?.takesEntities === true;
// An overview that is a header and a tile for each
const hcOverview = (card, name, item = (c) => ({ entity: c.id, name: c.title }), more = {}) => ({ card: `${card}-overview`, name: `${name} Overview`, plain: true, scenes: true, over: (list, title) => ({ title, entities: list.map(item) }), ...more });

// What Climate & Air calls the devices the card knows by another name
const HC_AIR_CARD = { purifier: "purifier", humidifier: "humidifier", dehumidifier: "humidifier", ceiling: "fan", stand: "fan", tower: "fan" };
const hcOpeningCard = (c) => ({ entity: c.id, name: c.title, ...(HC_OPENING_CARD[c.sort] ? { opening_type: HC_OPENING_CARD[c.sort] } : {}) });
const HC_CLIMATE_OVER = {
  card: "climate-air-overview",
  name: "Climate & Air Overview",
  plain: true,
  scenes: true,
  // Under its own title: it may hold what cools and the fans
  over: (list) => ({
    entities: list.map((c) => ({ entity: c.id, name: c.title, ...(c.id.startsWith("climate.") ? (c.sort === "portable" ? { illustration: "portable" } : {}) : { type: c.sort ? HC_AIR_CARD[c.sort] || "fan" : "ventilation" }) })),
    zoom: false,
    group_by: "none",
  }),
};

// What is on a plug, corrected: a kind of the Power Device card, with its model after a slash (`fridge/wine`)
const hcPlugged = ({ plug }) => {
  const [kind, model] = typeof plug === "string" ? plug.split("/") : [];
  return kind ? { kind, ...(model && { model }) } : {};
};
/** The pictures the installed Power Device card has for a plug, or null: `value` is what `entities.<id>.plug` takes. */
export const hcPlugPictures = (language, night) => customElements.get("power-device-overview-card")?.pictures?.({ language, night }).map(({ kind, model, label, art }) => ({ value: model ? `${kind}/${model}` : kind, label, art })) || null;
// The appliances on a plug that measures, and the plugs themselves: one card for both
const HC_PLUG_OVER = hcOverview("power-device", "Power Device", (c) => ({ entity: c.id, name: c.title, ...(c.sort && { kind: hcMeterKind(c) }), ...hcPlugged(c) }), { needs: (c) => !c.sort || hcMetered(c), scenes: false, titled: "plugs" });

// The mini cards of a family, the first that suits is taken. `plain`: it can go without its picture; `scenes`: it draws the
// room it is told; `all`: one card for all of them; `needs`: the devices it knows; `when`: what it is made for;
// `folds`: a mini card that folds on its header as the overviews do, or false for an overview that does not; `titled`: the family that names it, whichever comes first;
// `over`: an overview, one card for all those it suits, preferred to the mini cards; `older`: it can be used in the versions that
// do not say that they take the list of a room, where the others would show the whole home.
const HC_MINIS = {
  openings: [
    // What is open comes first there, unless told to keep the order it is given
    hcOverview("opening", "Opening", hcOpeningCard, { older: true, over: (list, title) => ({ title, entities: list.map(hcOpeningCard), ...(list.some((c) => c.order != null) ? { sort: "config" } : {}) }) }),
    { card: "opening", name: "Opening", plain: true, scenes: true, config: hcOpeningCard },
  ],
  covers: [
    hcOverview("cover", "Cover", hcCoverCard),
    { card: "cover", name: "Cover", plain: true, scenes: true, config: (c) => ({ entity: c.id, title: c.title, device_class: HC_COVER_CARD[c.sort] }), all: (list, title) => ({ title, entities: list.map(hcCoverCard) }) },
  ],
  locks: [
    hcOverview("smartlock", "Smart Lock"),
    { card: "smartlock", name: "Smart Lock", plain: true, scenes: true, config: (c) => ({ entity: c.id, title: c.title }) },
  ],
  lights: [
    hcOverview("light", "Light", hcLampCard),
    { card: "room-lights", name: "Room Lights", plain: true, scenes: true, only: true, all: (list, title, room) => ({ area: room, title, entities: list.map((c) => ({ entity: c.id, name: c.title })) }) },
    { card: "light", name: "Light", plain: true, scenes: true, config: (c) => ({ entity: c.id, title: c.title }), all: (list, title) => ({ title, entities: list.map((c) => ({ entity: c.id, name: c.title })) }) },
  ],
  heating: [
    { card: "heating-overview", name: "Heating Overview", plain: true, scenes: true, when: (c) => !hcCooler(c), older: true, over: (list) => {
      const own = list.map((c) => ({ entity: c.id, name: c.title }));
      // The versions before `entities` know only what `zones` says of a zone
      return hcTakes("heating-overview") ? { entities: own, group_by: "none", show_summary: false } : { zones: own, group_by: "none", show_summary: false, show_actions: false };
    } },
    { ...HC_CLIMATE_OVER, needs: hcCooler },
    { card: "heating", name: "Heating", plain: true, scenes: true, when: (c) => !hcCooler(c), config: (c) => ({ entity: c.id, name: c.title }) },
    { card: "climate-air-aircon", name: "Air Conditioner", plain: true, scenes: true, when: hcCooler, config: (c) => ({ entity: c.id, name: c.title, ...(c.sort === "portable" ? { illustration: "portable" } : {}) }) },
  ],
  air: [
    HC_CLIMATE_OVER,
    { card: "climate-air-humidifier", name: "Humidifier", plain: true, scenes: true, needs: (c) => c.id.startsWith("humidifier."), when: (c) => c.id.startsWith("humidifier."), config: (c) => ({ entity: c.id, name: c.title }) },
    { card: "climate-air-purifier", name: "Air Purifier", plain: true, scenes: true, when: (c) => c.sort === "purifier", config: (c) => ({ entity: c.id, name: c.title }) },
    { card: "climate-air-ventilation", name: "Ventilation", plain: true, scenes: true, when: (c) => c.sort === null, config: (c) => ({ entity: c.id, name: c.title }) },
    { card: "climate-air-fan", name: "Fan", plain: true, scenes: true, config: (c) => ({ entity: c.id, name: c.title }) },
  ],
  media: [
    hcOverview("media", "Media", undefined, { scenes: HC_MEDIA_SCENES }),
    { card: "media", name: "Media", plain: true, scenes: HC_MEDIA_SCENES, config: (c) => ({ entity: c.id, title: c.title }) },
  ],
  robots: [
    hcOverview("vacuum", "Vacuum", undefined, { needs: hcVacuumCard }),
    { card: "vacuum", name: "Vacuum", plain: true, scenes: true, needs: hcVacuumCard, config: (c) => ({ device: c.device.id, title: c.title }) },
    { card: "mower", name: "Mower", plain: true, needs: (c) => c.id.startsWith("lawn_mower.") && !!c.device, config: (c) => ({ device: c.device.id, title: c.title }) },
  ],
  appliances: [
    hcOverview("smart-appliance", "Smart Appliance", undefined, { needs: hcGearCard }),
    HC_PLUG_OVER,
    { card: "smart-appliance", name: "Smart Appliance", plain: true, scenes: true, needs: hcGearCard, config: (c) => ({ device_id: c.device.id, name: c.title }) },
    { card: "power-device", name: "Power Device", plain: true, needs: hcMetered, config: (c) => ({ entity: c.id, title: c.title, kind: hcMeterKind(c), ...hcPlugged(c) }) },
  ],
  // What is on a plug, the card tells it by its name
  plugs: [
    HC_PLUG_OVER,
    { card: "power-device", name: "Power Device", plain: true, config: (c) => ({ entity: c.id, title: c.title, ...hcPlugged(c) }) },
  ],
  // The parent's unit for the camera of a baby, one card for all the others
  cameras: [
    { card: "baby-monitor", name: "Baby Monitor", plain: true, folds: true, when: (c) => c.sort === "baby", config: (c) => ({ ...(c.device ? { device: c.device.id } : { entities: { camera: c.id } }), title: c.title }) },
    { card: "home-camera", name: "Home Camera", plain: true, scenes: true, older: true, places: HC_CAMERA_SCENES, folds: false, when: (c) => c.sort !== "baby" || !hcInstalled("baby-monitor"), over: hcCamerasCard },
    // Its still pictures, the live once pressed
    { card: "home-camera-mini", name: "Home Camera Mini", plain: true, scenes: true, older: true, places: HC_CAMERA_SCENES, folds: false, when: () => false, over: hcCamerasCard },
  ],
  // The whole card is the overview of a room: it finds the battery and the test button of each detector, and its name
  safety: [
    { card: "safety", name: "Safety", plain: true, scenes: true, older: true, needs: (c) => !!HC_DANGERS[c.st.attributes.device_class], over: (list, title, area) => ({ title, ...(area ? { area } : {}), entities: list.map((c) => (c.named ? { entity: c.id, name: c.named } : c.id)) }) },
  ],
  // The whole card too: a reading a kind, coloured by the limits of the room
  measures: [
    { card: "room-environment", name: "Room Environment", plain: true, scenes: true, older: true, needs: (c) => HC_SENSES.has(c.st.attributes.device_class), over: (list, title, area, limits) => ({ title, ...(area ? { area } : {}), entities: list.map((c) => (c.named ? { entity: c.id, name: c.named } : c.id)), show_history: false, ...(Object.keys(limits).length ? { thresholds: limits } : {}) }) },
  ],
};
// What the Environment card reads; the header of an open room already has the temperature and the humidity
const HC_SENSES = new Set(["temperature", "humidity", "carbon_dioxide", "pm25", "pm10", "volatile_organic_compounds", "volatile_organic_compounds_parts", "aqi", "sound_pressure", "illuminance"]);
/** Does a room measure more than what its header says? */
export const hcSenses = (room) => room.airs.length + room.noises.length + room.lux.length > 0;
/** The cards a family can be shown with, the overviews first. */
export const hcMinis = (family) => HC_MINIS[family];
// The cards without an overview nor a mini card used here
const HC_WHOLE = new Set(["safety", "room-environment", "home-camera", "home-camera-mini"]);
const hcTag = (card) => (card.endsWith("-overview") || HC_WHOLE.has(card) ? `${card}-card` : `${card}-mini-card`);
/** Is this card installed, in a version that can be used here? */
export const hcInstalled = (card) => {
  if (!globalThis.customElements?.get(hcTag(card))) return false;
  const mini = Object.values(HC_MINIS).flat().find((m) => m.card === card);
  return !mini?.over || !!mini.older || hcTakes(card);
};

const hcPlainObject = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
/** What is set for a family of a room: `card` ("auto", one of its cards, "lines" or "none"), `style`, `scene`, `group`. */
export const hcChoice = (config, room, family) => {
  const of = hcPlainObject(config.rooms?.[room.id]);
  const own = typeof of[family] === "string" ? { card: of[family] } : hcPlainObject(of[family]);
  const known = (v, list) => (list.includes(v) ? v : undefined);
  return {
    card: known(own.card, ["auto", "lines", "none", ...HC_MINIS[family].map((m) => m.card)]) ?? (config.use_cards === false ? "lines" : "auto"),
    style: known(own.style, HC_STYLES_OF) ?? known(of.style, HC_STYLES_OF) ?? known(config.card_style, HC_STYLES_OF) ?? "none",
    scene: known(own.scene, HC_ROOM_TYPES) ?? known(of.scene, HC_ROOM_TYPES) ?? room.type,
    group: own.group ?? config[`group_${family}`] ?? true,
    remote: own.show_remote ?? config.show_remote ?? true,
    admins: own.recordings_admin_only ?? config.recordings_admin_only ?? false,
    ...(family === "cameras" && { sets: [config.cameras, own] }),
  };
};
const hcStyled = (mini, { style, scene }) => {
  if (style === "none") return mini.plain ? { illustration: false } : {};
  if (!mini.scenes) return {};
  if (mini.places) return { scene: style === "neutral" ? "neutral" : mini.places[scene] || scene };
  if (style === "neutral") return { room_type: "none" };
  const name = HC_SCENES[scene] || scene;
  return mini.scenes === true || mini.scenes.has(name) ? { room_type: name } : {};
};
// The settings of the cameras (one alone: the card of a baby), their recordings for the administrators only when asked to; the remote of a television: its overview has it unless told otherwise, its mini card only when asked to
const hcExtras = (family, { remote, admins, sets }, c) => (family === "cameras" ? { ...hcCameraSets(c ? "baby" : "home", ...sets), ...(admins && { recordings_admin_only: true }) } : family !== "media" ? {} : !c ? (remote ? {} : { show_remote: false }) : c.sort === "tv" && remote ? { show_remote: true } : {});
/** Can a card be shown in this style? */
export const hcCan = (mini, style) => (style === "none" ? !!mini.plain : style === "neutral" ? !!mini.scenes : true);

/** The entities of a family of a room, as they are now, in the order set for them (`entities.<id>.order`), the others after. */
export const hcFamily = (hass, inventory, room, family) => {
  const rank = (c) => c.order ?? Number.POSITIVE_INFINITY;
  return hcHeld(hass, inventory, room, family).sort((a, b) => (rank(a) === rank(b) ? 0 : rank(a) - rank(b)));
};
const hcHeld = (hass, inventory, room, family) => {
  const { entities = {}, devices = {} } = hass;
  const about = (id, more = {}) => {
    const st = hass.states[id];
    const device = devices[entities[id]?.device_id];
    return { id, st, platform: entities[id]?.platform, device: device && { id: entities[id].device_id, manufacturer: device.manufacturer }, sort: room.kinds[id], fixed: !!inventory.fixes.get(id)?.lamp, named: inventory.fixes.get(id)?.name, plug: inventory.fixes.get(id)?.plug, picture: inventory.fixes.get(id)?.picture, finish: inventory.fixes.get(id)?.finish, order: inventory.fixes.get(id)?.order, title: inventory.fixes.get(id)?.name || hcShortName(hcRobotName(hass, id, st, hcName(st, id)), room.name), state: hcStateText(hass, st), on: st.state === "on", ...(family === "cameras" && hcCameraLook(hass, id, inventory.privacy)), ...more };
  };
  if (family === "appliances") return room.appliances.filter((g) => hass.states[g.id]).map((g) => about(g.id, { sort: g.kind, ...(!inventory.fixes.get(g.id)?.name && g.name ? { title: hcShortName(g.name, room.name) } : {}) }));
  const sorts = family === "air" || family === "heating" ? new Map(room.blowers.map((f) => [f.id, f.k])) : family === "lights" ? new Map(room.lamps.map((l) => [l.id, l.k])) : family === "openings" && room.panels.length ? new Map([...Object.entries(room.kinds), ...room.panels.map((id) => [id, "panel"])]) : null;
  const sort = (id) => (family === "media" ? { sort: hcIsTv(id, hass.states[id], inventory.fixes.get(id)) ? "tv" : "player" } : sorts ? { sort: sorts.get(id) } : {});
  // An outlet of a multi-outlet plug is a device of its own, which often has no name but "outlet"
  const outlet = (id) => (family === "plugs" && !inventory.fixes.get(id)?.name && devices[entities[id]?.device_id]?.parent_device_id && entities[id].name ? { title: hcShortName(entities[id].name, room.name) } : {});
  return HC_ROLES_OF[family].flatMap((role) => room[role]).filter((id) => hass.states[id]).map((id) => about(id, { ...sort(id), ...outlet(id), ...(family === "measures" && { level: hcMeasureLevel(inventory, room, hass.states[id]) }) }));
};

const HC_OPENING_ICONS = { window: "mdi:window-closed-variant", window_single: "mdi:window-closed", bay: "mdi:door-sliding", french: "mdi:door-closed", french_single: "mdi:door-closed", roof: "mdi:home-roof", entry: "mdi:door-closed", inner: "mdi:door-closed", garage: "mdi:garage", gate: "mdi:gate", panel: "mdi:fuse" };
const HC_COVER_ICONS = { roller: "mdi:window-shutter", swing: "mdi:window-shutter", venetian: "mdi:blinds-horizontal", shade: "mdi:roller-shade", curtains: "mdi:curtains", awning: "mdi:storefront-outline" };
const HC_FAN_ICONS = { ceiling: "mdi:ceiling-fan", stand: "mdi:fan", tower: "mdi:fan", purifier: "mdi:air-purifier", humidifier: "mdi:air-humidifier", dehumidifier: "mdi:water-minus" };
const HC_SENSE_ICONS = { temperature: "mdi:thermometer", humidity: "mdi:water-percent", carbon_dioxide: "mdi:molecule-co2", pm25: "mdi:blur", pm10: "mdi:blur-radial", aqi: "mdi:air-filter", sound_pressure: "mdi:volume-high", illuminance: "mdi:brightness-5" };
/** The icon and the colour of an entity of a family. */
export const hcLook = (family, { sort, id, st, on, level, hidden }) => {
  switch (family) {
    case "openings":
      return [HC_OPENING_ICONS[sort] || "mdi:door-closed", on || (id.startsWith("cover.") && st.state !== "closed") ? "amber" : "green"];
    case "covers":
      return [HC_COVER_ICONS[sort] || "mdi:window-shutter", "blue"];
    case "locks":
      return st.state === "locked" ? ["mdi:lock", "green"] : ["mdi:lock-open-variant", "amber"];
    case "lights":
      return ["mdi:lightbulb", on ? "amber" : "grey"];
    case "heating":
      return hcCooler({ sort, st }) ? ["mdi:air-conditioner", hcAirOn("climate.", st) === "heat" ? "amber" : hcAirOn("climate.", st) ? "cyan" : "grey"] : ["mdi:radiator", "amber"];
    case "air":
      return [HC_FAN_ICONS[sort] || "mdi:fan", on ? "cyan" : "grey"];
    case "media":
      return [sort === "tv" ? "mdi:television" : "mdi:speaker", "violet"];
    case "robots":
      return [hcRobotIcon(id), "cyan"];
    case "safety":
      return [{ moisture: "mdi:water-alert", smoke: "mdi:smoke-detector-variant" }[st.attributes.device_class] || "mdi:molecule-co", on ? "red" : "green"];
    case "cameras":
      return [hidden || hcDumb({ st }) ? "mdi:cctv-off" : sort === "baby" ? "mdi:baby-face-outline" : "mdi:cctv", on ? "red" : "grey"];
    case "measures":
      return [HC_SENSE_ICONS[st.attributes.device_class] || "mdi:scent", level];
    case "plugs":
      return ["mdi:power-plug", on ? "green" : "grey"];
    default:
      return [(HC_APPLIANCES[sort]?.icon || "mdi:power-plug").replace("-alert", ""), "cyan"];
  }
};

/** The card of each entity of a family, or null for a line. */
const hcSuits = (family, choice, c, one) => {
  // Asked for one by one
  if (one === "over" && choice.card === "auto" && !choice.group && HC_GROUPED.includes(family)) return null;
  const list = HC_MINIS[family].filter((m) => (one === "over" ? m.over : one ? m.all : m.config) && hcInstalled(m.card) && (!m.needs || m.needs(c)));
  return (choice.card === "auto" ? list.find((m) => !m.when || m.when(c)) : list.find((m) => m.card === choice.card)) || null;
};

/** The project to install to have a card in place of a line, by its name in the Marketplace, or undefined. */
const hcAdvised = (family, c) => {
  const { card, name } = HC_MINIS[family].find((m) => (m.config || HC_WHOLE.has(m.card)) && (!m.needs || m.needs(c)) && (!m.when || m.when(c))) || {};
  return card?.startsWith("climate-air") ? "Climate & Air" : name;
};

// How a device is told its model in the cards of each project, and its colour where they have one: `picture` and `finish` of `entities.<id>`
const HC_PICTURED = { opening: ["opening_type"], cover: ["device_class"], smartlock: ["image", "finish"], light: ["kind"], heating: ["illustration"], "climate-air": ["illustration"], media: ["picture"], vacuum: ["image", "color"], "smart-appliance": ["picture"] };
const hcProject = (card) => Object.keys(HC_PICTURED).find((p) => card === p || card.startsWith(`${p}-`));
/** The config of a card (`conf`) with the models chosen for its devices, over what the house guessed. */
const hcModelled = (card, conf, list) => {
  const [model, colour] = HC_PICTURED[hcProject(card)] || [];
  const own = (c) => ({ ...(c?.picture && { [model]: c.picture }), ...(colour && c?.finish && { [colour]: c.finish }) });
  if (!model || !list.some((c) => c.picture || c.finish)) return conf;
  const key = conf.entities ? "entities" : conf.zones ? "zones" : null;
  if (key) return { ...conf, [key]: conf[key].map((e) => ({ ...e, ...own(list.find((c) => c.id === e.entity)) })) };
  // The option of these two is that of their header as well, left out by the style: said beside it, or for the zone
  if (card.startsWith("climate-air")) return { ...conf, ...own(list[0]), picture: list[0].picture };
  if (card === "heating") return { zones: [{ ...conf, ...own(list[0]) }] };
  return { ...conf, ...own(list[0]) };
};
/**
 * The models a device can be given, those of the card it is shown with, or null: that card draws none, or is a version that does
 * not say them. `plug`: they are those of the plugs (hcPlugPictures); else `read(language)` gives `auto`, the name of the one it has
 * by itself, `models` and `colours` ({ value, label, art }), and `styles`, those of the drawings.
 */
export const hcModels = (hass, config, room, family, c) => {
  const choice = hcChoice(config, room, family);
  const { card } = hcSuits(family, choice, c, "over") || hcSuits(family, choice, c, false) || {};
  if (card?.startsWith("power-device")) return { plug: true };
  const project = card && hcProject(card);
  const drawn = project && customElements.get(`${project}-overview-card`);
  if (typeof drawn?.pictures !== "function") return null;
  const read = (language) => {
    const { over } = HC_MINIS[family].find((m) => m.over && hcProject(m.card) === project);
    const { entities, zones } = over([c], "");
    const [entry] = entities || zones;
    const { options, auto, styles, list } = drawn.pictures({ hass, entry, language });
    const of = (option) => list.filter((x) => option && x.option === option);
    const models = of(options[0]);
    return { styles, models, colours: of(options[1]), auto: models.find((x) => x.value === entry[options[0]])?.label || auto };
  };
  return { read, project };
};

// The cards of an open room, in the order they come: what the air and the detectors say, then what is open, lit, warm, and what runs.
const HC_CARD_ORDER = ["environment", "history", "safety", "cameras", "openings", "covers", "locks", "lights", "heating", "air", "media", "appliances", "robots", "plugs", "cards"];
const hcFamilyOf = (id) => (id === "environment" ? "measures" : id);
/** The family of a card of an open room, by its name in `card_order` and `unfold`. */
export const HC_CARD_FAMILY = Object.fromEntries(HC_CARD_ORDER.slice(0, -1).map((id) => [id, hcFamilyOf(id)]));
// The names of the sections there were up to 1.11, in `section_order` and `open_sections`
const hcOldNames = (list) => hcList(list).flatMap((id) => ({ openings: ["openings", "covers", "locks"], air: ["heating", "air"], devices: ["media", "appliances", "robots", "plugs", "safety"] })[id] || [id]);
const hcKnown = (list) => [...new Set(list)].filter((id) => HC_CARD_ORDER.includes(id));
const hcOwnOrder = (o) => (o?.card_order ? hcKnown(hcList(o.card_order)) : o?.section_order ? hcKnown(hcOldNames(o.section_order)) : null);
/** The cards of an open room in their order (`card_order`, the room's over the house's), and `cards`, those of the config. What it leaves out comes after. */
export const hcCardOrder = (config, roomId) => {
  const own = hcOwnOrder(config.rooms?.[roomId]) ?? hcOwnOrder(config) ?? [];
  return [...own, ...HC_CARD_ORDER.filter((id) => !own.includes(id))];
};
const hcOwnUnfold = (o) => (o?.unfold && typeof o.unfold === "object" ? o.unfold : o?.open_sections ? Object.fromEntries(hcOldNames(o.open_sections).map((id) => [id, true])) : {});
/** Whether a card is unfolded as its room opens (`unfold`, the room's over the house's): `true`, `false`, or `auto`, when something in it is on, open, running or wrong. */
export const hcUnfold = (config, roomId, id) => {
  const own = hcOwnUnfold(config.rooms?.[roomId])[id] ?? hcOwnUnfold(config)[id];
  return typeof own === "boolean" ? own : "auto";
};
/** The options of the two above, old names included. */
export const HC_ROOM_LAYOUT = ["card_order", "unfold", "section_order", "open_sections"];
/** The name of a card of an open room, by its key in the translations. */
export const hcCardName = (id) => (id === "cards" ? "ed_other_cards" : `fam_${hcFamilyOf(id)}`);
/** Its icon. */
export const HC_CARD_ICONS = { cards: "mdi:card-plus-outline", history: "mdi:chart-line", environment: "mdi:leaf", safety: "mdi:shield-check", cameras: "mdi:cctv", openings: "mdi:window-closed-variant", covers: "mdi:window-shutter", locks: "mdi:lock", lights: "mdi:lightbulb-group", heating: "mdi:radiator", air: "mdi:fan", media: "mdi:television", appliances: "mdi:washing-machine", robots: "mdi:robot-vacuum", plugs: "mdi:power-plug" };
const hcSum = (level, parts, awake) => ({ level, state: parts.filter(Boolean).join(" · "), awake });
const hcFirst = (list) => (list.length > 1 ? `${list[0]} +${list.length - 1}` : list[0]);
const hcDumb = (c) => ["unavailable", "unknown"].includes(c.st.state);
// What the lines of a family say while they are folded: a colour, a few words, and whether something there is on, open or wrong
const hcOpenSays = (list, { t }, family) => {
  const shut = (c) => (c.id.startsWith("cover.") ? "closed" : "off");
  // Never said closed without knowing it
  const odd = list.find(hcDumb);
  const open = list.filter((c) => !hcDumb(c) && c.st.state !== shut(c)).length;
  return hcSum(open ? (family === "covers" ? "blue" : "amber") : odd ? "grey" : "green", [open ? t("open_n", { n: open }) : odd ? odd.state : t("all_closed")], open > 0);
};
const hcBusySays = (list, { t }) => {
  const busy = list.filter((c) => c.on);
  return hcSum(busy.length ? "cyan" : "grey", [busy.length ? hcFirst(busy.map((c) => c.title)) : t("nothing_running")], busy.length > 0);
};
const HC_SAYS = {
  openings: hcOpenSays,
  covers: hcOpenSays,
  locks: (list) => {
    const loose = list.find((c) => c.st.state !== "locked");
    return hcSum(loose ? "amber" : "green", [(loose || list[0]).state], !!loose);
  },
  lights: (list, { t, tn }) => {
    const lit = list.filter((c) => c.on).length;
    return hcSum(lit ? "amber" : "grey", [lit ? tn("lights_on", lit) : t("lights_none")], lit > 0);
  },
  heating: (list, { t, lang }) => {
    const warm = list.find((c) => c.st.attributes.hvac_action === "heating");
    const target = warm?.st.attributes.temperature;
    const cool = list.filter((c) => c !== warm && hcAirOn("climate.", c.st) === "cool");
    return hcSum(warm ? "amber" : cool.length ? "cyan" : "grey", [warm ? (Number.isFinite(target) ? t("heating_to", { t: `${hcNumber(target, lang)}°` }) : warm.state) : cool.length ? hcFirst(cool.map((c) => c.title)) : list[0].state], !!warm || cool.length > 0);
  },
  media: (list, tools) => hcBusySays(list.map((c) => ({ ...c, on: c.st.state === "playing" })), tools),
  robots: (list, tools) => hcBusySays(list.map((c) => ({ ...c, on: !["docked", "idle", "off"].includes(c.st.state) && !hcDumb(c) })), tools),
  appliances: (list, { running, t }) => {
    const busy = running.filter((r) => list.some((c) => c.id === r.id));
    return hcSum(busy.length ? "cyan" : "grey", [busy.length ? hcFirst(busy.map((r) => `${r.title} · ${r.state}`)) : t("nothing_running")], busy.length > 0);
  },
  safety: (list, { t }) => {
    const rings = list.find((c) => c.on);
    return hcSum(rings ? "red" : list.some(hcDumb) ? "amber" : "green", [rings ? t(HC_DANGERS[rings.st.attributes.device_class]) : list.find(hcDumb)?.state || list[0].state], !!rings || list.some(hcDumb));
  },
  measures: (_, { measures }) => {
    const level = ["red", "amber"].find((l) => measures().some((x) => x.level === l)) || "green";
    return hcSum(level, measures().map((x) => x.text), level !== "green");
  },
};

/**
 * An open room: its `blocks`, one a family in the order of `card_order`, each with the `cards` to mount and the `lines` of what no
 * card shows, folded under one when there are several. `rich`: a card of another project than Room Cards is installed, and the
 * room has something to show: every room is then shown the same way; `missing`: the cards that could take the place of the
 * lines. `folds`: the lines folded or unfolded by hand; `running`: what runs in the room.
 */
export const hcDetail = (hass, inventory, config, roomId, { t, tn, lang, folds, running }) => {
  const room = inventory.rooms.find((r) => r.id === roomId);
  const language = config.language ? { language: config.language } : {};
  const blocks = [];
  const order = hcCardOrder(config, roomId);
  const missing = new Set();
  // The overviews, by card and by style: the air conditioners and the fans share theirs, at the place of the first
  const overs = new Map();
  for (const id of order.filter((x) => x !== "cards" && x !== "history")) {
    const family = hcFamilyOf(id);
    const unfold = hcUnfold(config, roomId, id);
    // `fold`, of the overviews: folded on their header
    const fold = { fold: unfold === "auto" ? unfold : !unfold };
    const cards = [];
    const lines = [];
    const show = () => {
      const choice = hcChoice(config, room, family);
      const all = choice.card === "none" || (family === "measures" && !hcSenses(room)) ? [] : hcFamily(hass, inventory, room, family);
      if (!all.length) return;
      const make = (mini, c, of) => {
        cards.push({ type: `custom:${hcTag(mini.card)}`, ...hcModelled(mini.card, c, of), ...hcStyled(mini, choice), ...(mini.folds && fold), ...language });
      };
      const list = all.filter((c) => {
        const mini = hcSuits(family, choice, c, "over");
        if (!mini) return true;
        const key = JSON.stringify([mini.card, hcStyled(mini, choice)]);
        if (!overs.has(key)) {
          overs.set(key, { mini, choice, list: [], family, fold, cards, at: cards.length });
          cards.push(null);
        }
        overs.get(key).list.push(c);
        return false;
      });
      if (!list.length) return;
      const together = list.length > 1 && choice.group && HC_GROUPED.includes(family);
      const one = together || (list.length > 1 && choice.card === "room-lights") ? hcSuits(family, choice, list[0], true) : null;
      if (one) {
        make(one, one.all(list, t(`fam_${family}`), hass.areas?.[room.id] ? room.id : undefined), list);
        return;
      }
      const left = list.filter((c) => {
        const mini = hcSuits(family, choice, c, false);
        if (mini) make(mini, { ...mini.config(c), ...hcExtras(family, choice, c) }, [c]);
        return !mini;
      });
      if (choice.card === "auto") for (const c of left) missing.add(hcAdvised(family, c));
      const line = (c) => {
        const [icon, level] = hcLook(family, c);
        // What it can be told, now
        const act = family === "media" ? (c.st.state === "playing" ? "pause" : null) : family === "robots" ? (["cleaning", "mowing"].includes(c.st.state) ? "dock" : null) : null;
        return { id: c.id, family, icon, level, title: c.title, state: c.state, on: c.on, act };
      };
      if (left.length < 2) {
        lines.push(...left.map(line));
        return;
      }
      const { awake, ...says } = (HC_SAYS[family] || hcBusySays)(left, { t, tn, lang, running, measures: () => hcMeasures(hass, inventory, roomId, lang) }, family);
      // Told as the room opens: a lamp turned off does not fold them under the finger
      if (!folds.has(id)) folds.set(id, unfold === "auto" ? awake : unfold);
      const unfolded = folds.get(id);
      const lit = family === "lights" ? left.filter((c) => c.on).map((c) => c.id) : [];
      lines.push({ id, family, group: true, lit, unfolded, icon: HC_CARD_ICONS[id], title: t(hcCardName(id)), ...says });
      if (unfolded) lines.push(...left.map((c) => ({ ...line(c), inner: true })));
    };
    show();
    if (cards.length || lines.length) blocks.push({ id, cards, lines });
  }
  for (const o of overs.values()) o.cards[o.at] = { type: `custom:${hcTag(o.mini.card)}`, ...hcModelled(o.mini.card, o.mini.over(o.list, t(`fam_${o.mini.titled ?? o.family}`), hass.areas?.[room.id] ? room.id : undefined, o.family === "measures" ? hcCardLimits(hass, inventory, config, room) : null), o.list), ...hcExtras(o.family, o.choice), ...hcStyled(o.mini, o.choice), ...(o.mini.folds === false ? {} : o.fold), ...language };
  const rich = blocks.length > 0 && Object.values(HC_MINIS).flat().some((m) => !m.card.startsWith("room-") && hcInstalled(m.card));
  return { rich, blocks, missing: [...missing].filter(Boolean) };
};
