// ── An open room, by families ──
// What a room holds, sorted in families and in sections, and the card each family is shown with: the mini cards that are
// installed, else simple lines. `card`, `style` and `group` are set for the house, a room or a family of a room, the most precise winning.
import { HC_APPLIANCES, hcRobotIcon, hcRobotName, hcWetVacuum } from "./appliances.js";
import { hcList, hcName, hcNumber, hcPlain, hcShortName, hcStateText } from "./helpers.js";
import { HC_NIGHT_LIGHT } from "./lamp-kinds.js";
import { HC_DANGERS, hcCardLimits, hcIsTv, hcMeasureLevel, hcMeasures } from "./model.js";
import { HA_COOLERS } from "../house-art/fans.js";
import { hcAirOn, hcCools } from "./opening-kinds.js";
import { HC_ROOM_TYPES } from "./room-types.js";

export const HC_STYLES_OF = ["none", "neutral", "scene"];
// The sections, and the families in each, with their roles in the inventory
export const HC_TABS = { environment: ["measures"], openings: ["openings", "covers", "locks"], lights: ["lights"], air: ["heating", "air"], devices: ["media", "robots", "appliances", "plugs", "safety"] };
const HC_ROLES_OF = { openings: ["openings", "doors", "panels"], covers: ["shades", "awnings"], locks: ["locks"], lights: ["lights"], heating: ["climates"], air: ["fans", "humids"], media: ["players"], robots: ["robots"], plugs: ["plugs"], safety: ["dangers"], measures: ["temperatures", "humidities", "airs", "noises", "lux"] };
export const HC_FAMILIES = Object.values(HC_TABS).flat();
/** The families whose entities can share one card. */
export const HC_GROUPED = ["lights", "covers"];

// The names of the rooms in the cards that draw one
const HC_SCENES = { toilet: "toilets", corridor: "hallway", hall: "entry", baby: "nursery", balcony: "loggia", lounge: "living", open_plan: "living", facade: "garden" };
const HC_MEDIA_SCENES = new Set(["living", "bedroom", "kids", "kitchen", "dining", "office", "loggia", "nursery", "teen", "guest", "cinema", "games", "veranda"]);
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
// `titled`: the family that names it, whichever comes first;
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
    { card: "power-device", name: "Power Device", plain: true, needs: hcMetered, config: (c) => ({ entity: c.id, title: c.title, kind: hcMeterKind(c) }) },
  ],
  // What is on a plug, the card tells it by its name
  plugs: [
    HC_PLUG_OVER,
    { card: "power-device", name: "Power Device", plain: true, config: (c) => ({ entity: c.id, title: c.title, ...hcPlugged(c) }) },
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
const HC_WHOLE = new Set(["safety", "room-environment"]);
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
  };
};
const hcStyled = (mini, { style, scene }) => {
  if (style === "none") return mini.plain ? { illustration: false } : {};
  if (!mini.scenes) return {};
  if (style === "neutral") return { room_type: "none" };
  const name = HC_SCENES[scene] || scene;
  return mini.scenes === true || mini.scenes.has(name) ? { room_type: name } : {};
};
// The remote of a television: its overview has it unless told otherwise, its mini card only when asked to
const hcRemote = (family, { remote }, c) => (family !== "media" ? {} : !c ? (remote ? {} : { show_remote: false }) : c.sort === "tv" && remote ? { show_remote: true } : {});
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
    return { id, st, platform: entities[id]?.platform, device: device && { id: entities[id].device_id, manufacturer: device.manufacturer }, sort: room.kinds[id], fixed: !!inventory.fixes.get(id)?.lamp, named: inventory.fixes.get(id)?.name, plug: inventory.fixes.get(id)?.plug, order: inventory.fixes.get(id)?.order, title: inventory.fixes.get(id)?.name || hcShortName(hcRobotName(hass, id, st, hcName(st, id)), room.name), state: hcStateText(hass, st), on: st.state === "on", ...more };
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
export const hcLook = (family, { sort, id, st, on, level }) => {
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

/** The sections of a room open from the start (`open_sections`, the room's over the house's), or null when nothing says it. */
export const hcOpenSections = (config, roomId) => {
  const own = config.rooms?.[roomId]?.open_sections ?? config.open_sections;
  return own == null ? null : hcList(own).filter((id) => id in HC_TABS);
};
/** What `open_sections` is when it is not set: the environment, on its card. */
export const HC_OPEN_FIRST = ["environment"];
/** The names of the sections, by ID. */
export const hcSectionName = (id) => ({ environment: "fam_measures", cards: "ed_other_cards" })[id] || `tab_${id}`;
/** The sections of a room in their order (`section_order`, the room's over the house's), and `cards`, those of the config. What it leaves out comes last. */
export const hcSectionOrder = (config, roomId) => {
  const all = [...Object.keys(HC_TABS), "cards"];
  const own = [...new Set(hcList(config.rooms?.[roomId]?.section_order ?? config.section_order))].filter((id) => all.includes(id));
  return [...own, ...all.filter((id) => !own.includes(id))];
};
/** Two lists of sections, whatever their order. */
export const hcSameSections = (a, b) => a.length === b.length && a.every((id) => b.includes(id));
/** The icon of each section. */
export const HC_SECTION_ICONS = { cards: "mdi:card-plus-outline", environment: "mdi:leaf", openings: "mdi:window-closed-variant", lights: "mdi:lightbulb-group", air: "mdi:radiator", devices: "mdi:devices" };
const hcSum = (level, parts) => ({ level, state: parts.filter(Boolean).join(" · ") });
const hcFirst = (list) => (list.length > 1 ? `${list[0]} +${list.length - 1}` : list[0]);
// What a section says while it is folded: its colour and a few words
const hcSays = {
  environment: (_, { measures }) => hcSum(["red", "amber"].find((l) => measures.some((x) => x.level === l)) || "green", measures.map((x) => x.text)),
  openings: (held, { t }) => {
    const { openings = [], covers = [], locks = [] } = held;
    const shut = (c) => (c.id.startsWith("cover.") ? "closed" : "off");
    const about = openings.length ? openings : covers;
    // Never said closed without knowing it
    const odd = about.find((c) => ["unavailable", "unknown"].includes(c.st.state));
    const open = about.filter((c) => c !== odd && !["unavailable", "unknown", shut(c)].includes(c.st.state)).length;
    const loose = locks.find((c) => c.st.state !== "locked");
    const level = (openings.length && open) || loose ? "amber" : odd ? "grey" : open ? "blue" : "green";
    return hcSum(level, [open ? t("open_n", { n: open }) : odd ? odd.state : about.length ? t("all_closed") : "", (loose || (!about.length && locks[0]))?.state]);
  },
  lights: ({ lights }, { t, tn }) => {
    const lit = lights.filter((c) => c.on).length;
    return hcSum(lit ? "amber" : "grey", [lit ? tn("lights_on", lit) : t("lights_none")]);
  },
  air: ({ heating = [], air = [] }, { t, lang }) => {
    const warm = heating.find((c) => c.st.attributes.hvac_action === "heating");
    const target = warm?.st.attributes.temperature;
    const busy = [...heating.filter((c) => c !== warm && hcAirOn("climate.", c.st) === "cool"), ...air.filter((c) => c.on)].map((c) => c.title);
    if (!warm && !busy.length) return hcSum("grey", [(heating[0] || air[0]).state]);
    return hcSum(warm ? "amber" : "cyan", [warm && (Number.isFinite(target) ? t("heating_to", { t: `${hcNumber(target, lang)}°` }) : warm.state), hcFirst(busy)]);
  },
  devices: ({ safety = [] }, { t, running }) => {
    const rings = safety.find((c) => c.on);
    if (rings) return hcSum("red", [t(HC_DANGERS[rings.st.attributes.device_class])]);
    return running.length ? hcSum(running[0].level, [hcFirst(running.map((r) => `${r.title} · ${r.state}`))]) : hcSum("grey", [t("nothing_running")]);
  },
};

/**
 * An open room: its `sections`, each with what it says folded (`icon`, `level`, `state`), whether it is `open`, and then the `cards`
 * to mount and the `lines`. `rich`: a card of another project than Room Cards is installed, and the room has something to show:
 * every room is then shown the same way; `missing`: the cards that could take the place of the lines. `opened`: the sections
 * unfolded; `bare`: always so, without its line. `running`: what runs in the room.
 */
export const hcDetail = (hass, inventory, config, roomId, { t, tn, lang, opened, unfolded, running }) => {
  const room = inventory.rooms.find((r) => r.id === roomId);
  const language = config.language ? { language: config.language } : {};
  const sections = [];
  // The Environment card needs no line over it, unless it is to be folded: what it would say is not even read
  const shown = (hcOpenSections(config, roomId) ?? HC_OPEN_FIRST).includes("environment");
  for (const [id, families] of Object.entries(HC_TABS)) {
    const cards = [];
    // The overviews of the tab, by card and by style: the air conditioners and the fans share theirs
    const overs = new Map();
    const lines = [];
    const missing = new Set();
    const held = {};
    for (const family of families) {
      const choice = hcChoice(config, room, family);
      const all = choice.card === "none" || (family === "measures" && !hcSenses(room)) ? [] : hcFamily(hass, inventory, room, family);
      if (!all.length) continue;
      held[family] = all;
      const make = (mini, c) => {
        cards.push({ type: `custom:${hcTag(mini.card)}`, ...c, ...hcStyled(mini, choice), ...language });
      };
      const list = all.filter((c) => {
        const mini = hcSuits(family, choice, c, "over");
        if (!mini) return true;
        const key = JSON.stringify([mini.card, hcStyled(mini, choice)]);
        if (!overs.has(key)) {
          overs.set(key, { mini, choice, list: [], family, at: cards.length });
          cards.push(null);
        }
        overs.get(key).list.push(c);
        return false;
      });
      if (!list.length) continue;
      const together = list.length > 1 && choice.group && HC_GROUPED.includes(family);
      const one = together || (list.length > 1 && choice.card === "room-lights") ? hcSuits(family, choice, list[0], true) : null;
      if (one) {
        make(one, one.all(list, t(`fam_${family}`), hass.areas?.[room.id] ? room.id : undefined));
        continue;
      }
      const left = list.filter((c) => {
        const mini = hcSuits(family, choice, c, false);
        if (mini) make(mini, { ...mini.config(c), ...hcRemote(family, choice, c) });
        return !mini;
      });
      if (choice.card === "auto") for (const c of left) missing.add(hcAdvised(family, c));
      const line = (c) => {
        const [icon, level] = hcLook(family, c);
        // What it can be told, now
        const act = family === "media" ? (c.st.state === "playing" ? "pause" : null) : family === "robots" ? (["cleaning", "mowing"].includes(c.st.state) ? "dock" : null) : null;
        return { id: c.id, family, icon, level, title: c.title, state: c.state, on: c.on, act };
      };
      if (together && family === "lights" && left.length > 1) {
        const lit = left.filter((c) => c.on).map((c) => c.id);
        lines.push({ id: "lights", family, group: true, lit, unfolded, icon: "mdi:lightbulb-group", level: lit.length ? "amber" : "grey", title: t("fam_lights"), state: `${lit.length} / ${left.length}` });
        if (unfolded) lines.push(...left.map((c) => ({ ...line(c), inner: true })));
      } else lines.push(...left.map(line));
    }
    for (const o of overs.values()) cards[o.at] = { type: `custom:${hcTag(o.mini.card)}`, ...o.mini.over(o.list, t(`fam_${o.mini.titled ?? o.family}`), hass.areas?.[room.id] ? room.id : undefined, o.family === "measures" ? hcCardLimits(hass, inventory, config, room) : null), ...hcRemote(o.family, o.choice), ...hcStyled(o.mini, o.choice), ...language };
    if (!Object.keys(held).length) continue;
    const bare = id === "environment" && shown && cards.length > 0;
    const says = bare ? {} : hcSays[id](held, { t, tn, lang, running, measures: id === "environment" ? hcMeasures(hass, inventory, roomId, lang) : null });
    sections.push({ id, icon: HC_SECTION_ICONS[id], title: t(hcSectionName(id)), ...says, bare, cards, lines, missing: [...missing].filter(Boolean) });
  }
  const rich = sections.length > 0 && Object.values(HC_MINIS).flat().some((m) => !m.card.startsWith("room-") && hcInstalled(m.card));
  // The only section with a line has nothing to fold. A folded one makes no card
  const alone = sections.filter((x) => !x.bare).length < 2;
  const own = sections.map((x) => ({ ...x, bare: x.bare || alone })).map((x) => (x.bare || opened.has(x.id) ? { ...x, open: true } : { ...x, open: false, cards: [], lines: [], missing: [] }));
  const order = hcSectionOrder(config, roomId);
  return { rich, sections: own.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) };
};
