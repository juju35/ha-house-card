// ── What the house holds, and what it is doing ──
// Two steps, so that an update costs next to nothing: the inventory (which entity is what, in which room) is made again
// only when the registries or a device class change; the reading of the states, only when an entity shown changed.
import { hcDuration, hcList, hcName, hcNumber, hcShortName, hcStateText } from "./helpers.js";
import { hcRoomPlace, hcRoomType } from "./room-types.js";

const HC_DOMAINS = new Set(["light", "switch", "cover", "binary_sensor", "sensor", "climate", "media_player", "vacuum", "lawn_mower", "lock", "person"]);
const HC_LIGHT_NAME = /(^|\s)(lumi[eè]re|lampe|lamp|light|veilleuse|guirlande)(\s|$)/i;
// The covers the shutters button moves: never a garage door nor a gate, even one without a device class.
const HC_SHADES = new Set(["shutter", "blind", "shade", "curtain"]);
const HC_SHADE_NAME = /volet|store|rideau|shutter|blind|curtain|shade|roll?ladens?|rollo|jalousie|persiana|tapparell|rolluik/i;
const HC_DOORS = new Set(["garage", "gate", "door"]);
const HC_OPENINGS = new Set(["door", "window", "opening", "garage_door"]);
const HC_MOTION = new Set(["occupancy", "presence", "motion"]);
export const HC_DANGERS = { moisture: "leak", smoke: "smoke", gas: "gas", carbon_monoxide: "co" };

// The inside of an appliance is not the air of its room: a fridge, an oven, a water heater… (from ha-room-card)
const HC_APPLIANCE = /\b(oven|four|cavity|cavite|meat probe|food probe|sonde a viande|sonde à viande|fridge|refrigerator|refrigerateur|réfrigérateur|frigo|freezer|congelateur|congélateur|dishwasher|lave vaisselle|washer|washing|lave linge|dryer|seche linge|sèche linge|boiler|water heater|chauffe eau|ballon|cumulus|tank|aquarium|pool|piscine|spa|wine|cave a vin|cave à vin|cellar|kettle|bouilloire|flow|return|depart|départ|retour|nozzle|hotend|hot end|extruder|extrudeur|heatbed|heat bed|hot bed|print bed|bed temp|bed temperature|bed target|chamber|tool\d|buse|plateau|lit chauffant|temperature du lit|température du lit|target|cible|setpoint|consigne|printer|imprimante|bambu|bambulab|bambu lab|ams|octoprint|moonraker|klipper|prusa|prusalink)\b/;
const hcFolded = (s) => String(s || "").toLowerCase().replace(/[._-]+/g, " ");
const hcOfTheRoom = (id, st) => {
  if (HC_APPLIANCE.test(hcFolded(id)) || HC_APPLIANCE.test(hcFolded(st.attributes.friendly_name))) return false;
  // Nobody lives above 50 °C: the inside of a device again
  return st.attributes.device_class !== "temperature" || !(Number.parseFloat(st.state) > (/F$/.test(st.attributes.unit_of_measurement || "") ? 122 : 50));
};

// The air of a room, with the limits of ha-room-card's Environment card: a warning, then an alert. `step`: how it is
// rounded, `haze` how it is drawn. Volatile compounds come in several units.
const HC_AIR = {
  co2: { classes: ["carbon_dioxide"], limits: [1000, 1500], step: 10, haze: "stale", icon: "mdi:molecule-co2", name: "CO₂", title: "air_out" },
  pm25: { classes: ["pm25"], limits: [15, 35], step: 1, haze: "dusty", icon: "mdi:blur", name: "PM2.5", title: "particles" },
  pm10: { classes: ["pm10"], limits: [45, 100], step: 1, haze: "dusty", icon: "mdi:blur-radial", name: "PM10", title: "particles" },
  voc: { classes: ["volatile_organic_compounds", "volatile_organic_compounds_parts"], limits: [300, 1000], units: { ppb: [220, 660], ppm: [0.22, 0.66] }, step: 1, haze: "stale", icon: "mdi:scent", name: "VOC", title: "air_out" },
  aqi: { classes: ["aqi"], limits: [100, 150], step: 1, haze: "dusty", icon: "mdi:air-filter", name: "AQI", title: "air_quality" },
};
const HC_AIR_CLASSES = new Set(Object.values(HC_AIR).flatMap((k) => k.classes));

const hcRole = (id, st) => {
  const dc = st.attributes.device_class;
  switch (id.slice(0, id.indexOf("."))) {
    case "light":
      return Array.isArray(st.attributes.entity_id) ? null : "lights";
    case "switch":
      return HC_LIGHT_NAME.test(st.attributes.friendly_name || "") ? "lights" : null;
    case "cover":
      if (HC_DOORS.has(dc)) return "doors";
      return HC_SHADES.has(dc) || (!dc && HC_SHADE_NAME.test(`${id} ${st.attributes.friendly_name || ""}`)) ? "shades" : null;
    case "binary_sensor":
      return HC_OPENINGS.has(dc) ? "openings" : HC_MOTION.has(dc) ? "motion" : HC_DANGERS[dc] ? "dangers" : null;
    case "sensor":
      if (HC_AIR_CLASSES.has(dc)) return "airs";
      if (dc !== "temperature" && dc !== "humidity") return null;
      return hcOfTheRoom(id, st) ? (dc === "temperature" ? "temperatures" : "humidities") : null;
    case "climate":
      return "climates";
    case "media_player":
      return "players";
    case "vacuum":
    case "lawn_mower":
      return "robots";
    case "lock":
      return "locks";
    default:
      return null;
  }
};
// `entities.<id>.as`: what an entity is, when its class or its name misleads. Its role, and the class it then stands for.
export const HC_AS = {
  light: ["lights"], shutter: ["shades"], door: ["openings", "door"], window: ["openings", "window"], motion: ["motion"],
  leak: ["dangers", "moisture"], smoke: ["dangers", "smoke"], gas: ["dangers", "gas"], co: ["dangers", "carbon_monoxide"],
  temperature: ["temperatures", "temperature"], humidity: ["humidities", "humidity"], co2: ["airs", "carbon_dioxide"], pm25: ["airs", "pm25"], pm10: ["airs", "pm10"], voc: ["airs", "volatile_organic_compounds"], aqi: ["airs", "aqi"],
  climate: ["climates"], player: ["players"], robot: ["robots"], lock: ["locks"],
};
// The corrections of the config, by entity: `hidden`, or `{ as, room, name, hidden }`.
const hcFixes = (config) => new Map(Object.entries(config.entities || {}).map(([id, v]) => [id, v === "hidden" ? { hidden: true } : v || {}]));
// An entity as corrected: the class it stands for in place of its own.
const hcAs = (fix, st) => {
  const dc = HC_AS[fix?.as]?.[1];
  return st && (dc || fix?.name) ? { ...st, attributes: { ...st.attributes, ...(dc ? { device_class: dc } : {}), ...(fix.name ? { friendly_name: fix.name } : {}) } } : st;
};

const HC_ROLES = ["lights", "shades", "doors", "openings", "motion", "dangers", "temperatures", "humidities", "airs", "climates", "players", "robots", "locks"];

const hcPeople = (hass, config) => {
  if (config.show_people === false) return [];
  const list = config.people ? hcList(config.people) : Object.keys(hass.states).filter((id) => id.startsWith("person.") && !hass.entities?.[id]?.hidden);
  return list.map((p) => (typeof p === "string" ? { entity: p } : p)).filter((p) => p?.entity);
};

/** The rooms and their entities. `watched`: what is shown; `classed`: what may change role with its device class. */
export const hcInventory = (hass, config) => {
  const { areas = {}, devices = {}, entities = {}, floors = {} } = hass;
  const options = config.rooms || {};
  const excluded = new Set(hcList(config.exclude));
  const rooms = new Map();
  for (const area of Object.values(areas)) {
    const own = options[area.area_id] || {};
    if (excluded.has(area.area_id) || own.hidden) continue;
    const level = own.floor ?? floors[area.floor_id]?.level ?? null;
    const type = hcRoomType(area, own.type);
    rooms.set(area.area_id, {
      id: area.area_id, name: own.name || area.name || area.area_id, type, level, place: hcRoomPlace(type, level, own.place), order: own.order ?? null, set: area.area_id in options, has: 0,
      ...Object.fromEntries(HC_ROLES.map((r) => [r, []])),
    });
  }
  const classed = [];
  const loose = [];
  const fixes = hcFixes(config);
  for (const id of new Set([...Object.keys(entities), ...fixes.keys()])) {
    const e = entities[id] || {};
    const fix = fixes.get(id);
    if (fix?.hidden) continue;
    // What the config names is taken as it is, even hidden in Home Assistant or without a registry entry
    if (!fix?.as && !fix?.room && (!HC_DOMAINS.has(id.slice(0, id.indexOf("."))) || e.hidden || e.entity_category)) continue;
    const device = devices[e.device_id];
    const room = rooms.get(fix?.room ?? e.area_id ?? device?.area_id ?? devices[device?.parent_device_id]?.area_id);
    // Outside of the rooms, only what may be a danger matters, and the people
    if (!room && !fix?.as && !id.startsWith("binary_sensor.") && !id.startsWith("person.")) continue;
    classed.push(id);
    const st = hass.states[id];
    const [as] = HC_AS[fix?.as] || [];
    // A garage door is a cover: open unless closed, where a sensor is on or off
    const role = st && (as === "openings" && id.startsWith("cover.") ? "doors" : as || hcRole(id, st));
    if (!role) continue;
    if (room) {
      room[role].push(id);
      room.has++;
    } else if (role === "dangers") loose.push(id);
  }
  // The temperature and the humidity chosen for the room, here or for its area in Home Assistant, come alone
  for (const [id, room] of rooms) {
    for (const [role, key] of [["temperatures", "temperature"], ["humidities", "humidity"]]) {
      const chosen = options[id]?.[key] || areas[id][`${key}_entity_id`];
      if (chosen) room[role] = [chosen];
    }
  }
  const list = [...rooms.values()].filter((r) => r.has || r.set);
  list.sort((a, b) => (a.order ?? 1e3) - (b.order ?? 1e3));
  const people = hcPeople(hass, config);
  const watched = new Set(loose);
  for (const room of list) for (const role of HC_ROLES) for (const id of room[role]) watched.add(id);
  for (const p of people) {
    watched.add(p.entity);
    if (p.room) watched.add(p.room);
  }
  for (const a of hcList(config.actions)) if (typeof a === "string" || a?.entity) watched.add(a.entity ?? a);
  const solar = config.solar ?? Object.keys(hass.states).some((id) => id.startsWith("sensor.") && hass.states[id].attributes.device_class === "power" && /solar|solaire|photovolta|(^|[._])pv([._]|$)/i.test(id));
  return { rooms: list, people, loose, classed, watched, solar: !!solar, fixes, levels: new Map() };
};

/** What an update calls for: "inventory", "states" or nothing (null). */
export const hcChanged = (inventory, before, after) => {
  if (before === after) return null;
  for (const id of inventory.classed) {
    const a = before[id];
    const b = after[id];
    if (a !== b && (!a !== !b || a.attributes.device_class !== b.attributes.device_class)) return "inventory";
  }
  for (const id of inventory.watched) if (before[id] !== after[id]) return "states";
  return null;
};

const hcMedian = (list) => {
  const s = [...list].sort((a, b) => a - b);
  return s.length ? s[Math.floor((s.length - 1) / 2)] : null;
};
const HC_GONE = new Set(["unavailable", "unknown"]);

// How far the shutters of a room are down, by quarters: a picture is not drawn again at each percent.
const hcShut = (states) => {
  if (!states.length) return 0;
  const down = states.reduce((sum, st) => sum + (st.attributes.current_position != null ? 100 - st.attributes.current_position : st.state === "closed" ? 100 : 0), 0) / states.length;
  if (down <= 0) return 0;
  return down >= 100 ? 1 : Math.min(0.75, Math.max(0.25, Math.round(down / 25) / 4));
};

// The limits of a kind: those of the config (`thresholds`, two values or the four of the Environment card), else its own.
const hcLimits = (config, kind, unit) => {
  const own = config.thresholds?.[kind];
  if (Array.isArray(own) && own.length >= 2) return own.slice(-2).map((v) => (Number.isFinite(v) ? v : Number.POSITIVE_INFINITY));
  return HC_AIR[kind].units?.[unit] || HC_AIR[kind].limits;
};

// The worst reading of the air of a room, null when it is good. A level already reached holds until the value is 5 % under
// its limit: around it, the haze and the line of the list would come and go, and move the page.
const hcAir = (room, states, inventory, config) => {
  let worst = null;
  for (const kind of Object.keys(HC_AIR)) {
    const own = states.filter(([, st]) => HC_AIR[kind].classes.includes(st.attributes.device_class) && Number.isFinite(Number.parseFloat(st.state)));
    if (!own.length) continue;
    const unit = own[0][1].attributes.unit_of_measurement || "";
    const same = own.filter(([, st]) => (st.attributes.unit_of_measurement || "") === unit);
    const value = same.reduce((sum, [, st]) => sum + Number.parseFloat(st.state), 0) / same.length;
    const key = `${room.id} ${kind}`;
    const before = inventory.levels.get(key) || 0;
    const [warn, alert] = hcLimits(config, kind, unit);
    const over = (limit, held) => value >= (held ? limit * 0.95 : limit);
    const level = over(alert, before > 1) ? 2 : over(warn, before > 0) ? 1 : 0;
    inventory.levels.set(key, level);
    if (level > (worst?.level || 0)) worst = { kind, level, value, unit, id: same[0][0] };
  }
  return worst;
};

/** The house as it is shown: rounded, worded, so that comparing two readings is comparing what is seen. */
export const hcRead = (hass, inventory, config, { lang, t, now }) => {
  const seen = (ids) => ids.map((id) => [id, hcAs(inventory.fixes.get(id), hass.states[id])]).filter(([, st]) => st);
  const live = (ids) => seen(ids).filter(([, st]) => !HC_GONE.has(st.state));
  const after = (config.open_after ?? 10) * 60000;
  const see = [];
  const running = [];
  let timed = false;
  const danger = (id, st, room) => {
    if (st.state === "on") see.push({ id, room: room?.id, level: "red", kind: st.attributes.device_class, icon: { moisture: "mdi:water-alert", smoke: "mdi:smoke-detector-variant-alert" }[st.attributes.device_class] || "mdi:molecule-co", title: hcName(st, id), state: t(HC_DANGERS[st.attributes.device_class]), sub: room?.name || "" });
  };
  for (const [id, st] of live(inventory.loose)) danger(id, st, null);

  const rooms = inventory.rooms.map((room) => {
    const lights = live(room.lights);
    const lit = lights.filter(([, st]) => st.state === "on").map(([id]) => id);
    const open = [...live(room.openings).filter(([, st]) => st.state === "on"), ...live(room.doors).filter(([, st]) => st.state !== "closed")];
    let alert = null;
    for (const [id, st] of live(room.dangers)) danger(id, st, room);
    for (const [id, st] of open) {
      timed = true;
      const since = now - (Date.parse(st.last_changed) || now);
      if (since < after) continue;
      const isWindow = st.attributes.device_class === "window";
      const state = t("open_for", { t: hcDuration(since, lang) });
      see.push({ id, room: room.id, level: "amber", kind: "open", icon: isWindow ? "mdi:window-open-variant" : "mdi:door-open", title: hcName(st, id), state, sub: room.name });
      alert ||= { level: "amber", text: state, short: hcDuration(since, lang) };
    }
    for (const [id, st] of live(room.locks)) if (st.state === "jammed") see.push({ id, room: room.id, level: "red", kind: "lock", icon: "mdi:lock-alert", title: hcName(st, id), state: t("jammed"), sub: room.name });
    const air = room.place === "outside" ? null : hcAir(room, live(room.airs), inventory, config);
    if (air) {
      const { icon, name, step, title, haze } = HC_AIR[air.kind];
      const text = `${name} ${air.value < 10 ? hcNumber(air.value, lang, 2) : hcNumber(Math.round(air.value / step) * step, lang, 0)}`;
      const level = air.level > 1 ? "red" : "amber";
      see.push({ id: air.id, room: room.id, level, kind: "air", icon, title: t(title), state: `${text} ${air.unit}`.trim(), sub: room.name, short: text });
      alert ||= { level, text, short: text };
      air.haze = { kind: haze, level: air.level };
    }
    const robots = live(room.robots);
    for (const [id, st] of robots) {
      if (st.state === "error") see.push({ id, room: room.id, level: "amber", kind: "robot", icon: "mdi:robot-vacuum-alert", title: hcName(st, id), state: hcStateText(hass, st), sub: room.name });
    }
    const atWork = robots.filter(([, st]) => ["cleaning", "returning", "mowing"].includes(st.state));
    for (const [id, st] of atWork) running.push({ id, room: room.id, level: "cyan", kind: id.startsWith("vacuum.") ? "vacuum" : "mower", icon: id.startsWith("vacuum.") ? "mdi:robot-vacuum" : "mdi:robot-mower", title: hcName(st, id), state: hcStateText(hass, st), sub: room.name, act: st.state !== "returning" });
    const playing = live(room.players).filter(([, st]) => st.state === "playing");
    for (const [id, st] of playing) running.push({ id, room: room.id, level: "violet", kind: "media", icon: st.attributes.device_class === "tv" ? "mdi:television" : "mdi:speaker", title: hcName(st, id), state: hcStateText(hass, st), sub: st.attributes.media_title || room.name, act: true });
    // The worst of the room, on its picture
    const worst = see.find((s) => s.room === room.id && s.level === "red");
    if (worst) alert = { level: "red", text: worst.state, short: worst.short || worst.state };
    const temps = live(room.temperatures).map(([, st]) => Number.parseFloat(st.state)).filter(Number.isFinite);
    const climates = live(room.climates);
    const temp = hcMedian(temps.length ? temps : climates.map(([, st]) => st.attributes.current_temperature).filter(Number.isFinite));
    const hum = hcMedian(live(room.humidities).map(([, st]) => Number.parseFloat(st.state)).filter(Number.isFinite));
    return {
      id: room.id, name: room.name, type: room.type, place: room.place, level: room.level,
      temp: temp == null ? null : `${hcNumber(temp, lang)}°`, degrees: temp, humidity: hum == null ? null : `${hcNumber(hum, lang, 0)} %`,
      lights: lights.length, lit, open: open.length > 0, haze: air?.haze || null, heat: climates.some(([, st]) => st.attributes.hvac_action === "heating"), shut: hcShut(live(room.shades).map(([, st]) => st)), alert,
      chip: atWork.length ? { level: "cyan", icon: "mdi:robot-vacuum" } : playing.length ? { level: "violet", icon: "mdi:music-note" } : live(room.motion).some(([, st]) => st.state === "on") ? { level: "blue", icon: "mdi:walk" } : null,
    };
  });

  const byName = new Map(rooms.flatMap((r) => [[r.id.toLowerCase(), r.id], [r.name.toLowerCase(), r.id]]));
  const people = seen(inventory.people.map((p) => p.entity)).map(([id, st]) => {
    const own = inventory.people.find((p) => p.entity === id);
    const home = st.state === "home";
    const room = home && own.room ? (byName.get(String(hass.states[own.room]?.state).toLowerCase()) ?? null) : null;
    return { id, name: own.name || hcName(st, id), look: own.look || null, picture: st.attributes.entity_picture || null, home, room, place: room ? rooms.find((r) => r.id === room).name : (hcStateText(hass, st)), level: home ? "green" : st.state === "not_home" || HC_GONE.has(st.state) ? "grey" : "blue" };
  });

  // Where people live: neither the attic, the basement nor the garden, unless there is nothing else
  const measured = rooms.filter((r) => r.place !== "outside" && r.degrees != null);
  const lived = measured.filter((r) => r.place === "house" && r.type !== "garage");
  const inside = (lived.length ? lived : measured).map((r) => r.degrees);
  // Kept to its shown value: a decimal nobody sees is not a change
  for (const r of rooms) delete r.degrees;
  const shades = live(inventory.rooms.flatMap((r) => r.shades));
  see.sort((a, b) => (a.level === "red" ? 0 : 1) - (b.level === "red" ? 0 : 1));
  return {
    rooms, people, see, running, timed,
    temp: inside.length ? `${hcNumber(inside.reduce((a, b) => a + b, 0) / inside.length, lang)}°` : null,
    lit: rooms.flatMap((r) => r.lit),
    shades: shades.map(([id]) => id),
    closed: shades.length > 0 && shades.every(([, st]) => st.state === "closed"),
  };
};

/** The controls of a room, for a home without the Room card. */
export const hcControls = (hass, inventory, id) => {
  const room = inventory.rooms.find((r) => r.id === id);
  const list = (role, kind) => room[role].filter((e) => hass.states[e]).map((e) => ({ id: e, kind, on: hass.states[e].state === "on" || (kind === "shade" && hass.states[e].state !== "closed"), title: inventory.fixes.get(e)?.name || hcShortName(hcName(hass.states[e], e), room.name), state: hcStateText(hass, hass.states[e]) }));
  return [...list("lights", "light"), ...list("shades", "shade"), ...list("climates", "climate"), ...list("players", "media"), ...list("locks", "lock")];
};
