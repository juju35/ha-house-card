// ── What the house holds, and what it is doing ──
// Two steps, so that an update costs next to nothing: the inventory (which entity is what, in which room) is made again
// only when the registries or a device class change; the reading of the states, only when an entity shown changed.
import { hcCameraKind, hcCameraState, hcCameras, hcPrivacyFound } from "./cameras.js";
import { ccCarOf } from "./catalogue.js";
import { HC_APPLIANCES, hcAppliance, hcAtWork, HC_EMPTIED, hcGearDoor, hcGearRole, hcRobotAtWork, hcRobotIcon, hcRobotName, hcToEmpty, hcWatts, hcWetFault, hcWetVacuum } from "./appliances.js";
import { hcGlow, hcLampKind } from "./lamp-kinds.js";
import { hcAgo, hcClock, hcDuration, hcFolded, hcList, hcName, hcNumber, hcPlain, hcShortName, hcStateText } from "./helpers.js";
import { hcAirKind, hcAirOn, hcCools, hcCoverKind, hcGlassed, hcOpeningKind, hcOpeningRole, hcWall } from "./opening-kinds.js";
import { hcRoomPlace, hcRoomType } from "./room-types.js";
import { hcSignsFound, hcSignsIds, hcSignsRead } from "./signs.js";
import { hcMapped, hcRobotDrawn, hcWhereabouts } from "./robots.js";
import { hcLimitsFound, hcViewsBrief, hcViewsFound } from "./views.js";
import { hcExpected } from "./views-network.js";
import { hcCleanedFound, hcCleans } from "./cleaning.js";
import { hcHeard, hcHeardRole, hcRang, hcSoundKind } from "./heard.js";
import { HA_WALLS_OF } from "../house-art/walls.js";

const HC_DOMAINS = new Set(["light", "switch", "cover", "binary_sensor", "sensor", "climate", "media_player", "vacuum", "lawn_mower", "lock", "person", "weather", "fan", "humidifier", "camera", "event"]);
const HC_DRAWN_LAMPS = 8;
const HC_LIGHT_NAME = /(^|\s)(lumi[eè]re|lampe|lamp|light|veilleuse|guirlande)(\s|$)/i;
// A smart plug whose integration gives no class: HomeKit says whether it is in use, the others only by its name. What sets a plug is not one
const HC_PLUG_NAME = /\b(multi)?prises?\b|\bsmart ?plug|\bplug\b|\bsocket\b|\boutlet\b|power ?strip|steckdose|\benchufes?\b|\bregleta\b|\bpres[ae]\b|\bciabatta\b|\btomadas?\b|stopcontact|stekkerdoos|gniazdk|\bpriza\b|\bprize\b|stikkontakt|eluttag|розетк|контакт|konnektor|zasuvk|vticnic|uticnic|утичниц|kontaktligzd|πριζα/;
const HC_PLUG_SETTING = /\b(lock|led|child|enfant|verrou\w*|kinder\w*|indicator|voyant|reset|overload|protect\w*|update|auto|schedule|timer|rule)\b/;
const hcIsPlug = (id, st) => {
  const { device_class: dc, outlet_in_use: used } = st.attributes;
  if (dc) return dc === "outlet";
  const words = hcPlain(`${id.slice(7)} ${st.attributes.friendly_name || ""}`);
  return used !== undefined || (HC_PLUG_NAME.test(words) && !HC_PLUG_SETTING.test(words));
};
// The covers the shutters button moves: never a garage door nor a gate, even one without a device class.
const HC_SHADES = new Set(["shutter", "blind", "shade", "curtain"]);
// Without a class, what is a door or a gate by its name is not one either ("Garage roller shutter door", "Storeroom").
const HC_SHADE_NAME = /volet|\bstores?\b|rideau|shutter|blind|curtain|shade|roll?ladens?|rollo|jalousie|persiana|tapparell|rolluik/i;
const HC_NO_SHADE = /\bdoor\b(?! (blind|shutter|curtain|shade))|garage ?door|\bgate\b|\bporte\b(?! fenetre)|portail|portillon|\btor\b|garagentor|puerta|porton|cancello|portone|\bpoort\b|garagedeur|\bbrama\b|\bvrata\b|store ?room/;
const HC_PANEL_NAME = /tableau|armoire electrique|electrical panel|breaker|fuse ?box|consumer unit|distribution board|sicherung|verteilerkasten|schaltschrank|quadro elettrico|cuadro electrico|quadro eletrico|meterkast|rozdzieln|щиток|электрощит/;
const HC_DOORS = new Set(["garage", "gate", "door"]);
const HC_OPENINGS = new Set(["door", "window", "opening", "garage_door"]);
const HC_MOTION = new Set(["occupancy", "presence", "motion"]);
export const HC_DANGERS = { moisture: "leak", smoke: "smoke", gas: "gas", carbon_monoxide: "co" };

// The inside of an appliance is not the air of its room: a fridge, an oven, a water heater… (from ha-room-card)
const HC_WINE = /\bcave [aà] vin\b|\bwine\b/;
const HC_APPLIANCE = /\b(oven|four|cavity|cavite|meat probe|food probe|sonde a viande|sonde à viande|fridge|refrigerator|refrigerateur|réfrigérateur|frigo|freezer|congelateur|congélateur|dishwasher|lave vaisselle|washer|washing|lave linge|dryer|seche linge|sèche linge|boiler|water heater|chauffe eau|ballon|cumulus|tank|aquarium|pool|piscine|spa|wine|cave a vin|cave à vin|cellar|kettle|bouilloire|flow|return|depart|départ|retour|nozzle|hotend|hot end|extruder|extrudeur|heatbed|heat bed|hot bed|print bed|bed temp|bed temperature|bed target|chamber|tool\d|buse|plateau|lit chauffant|temperature du lit|température du lit|target|cible|setpoint|consigne|printer|imprimante|bambu|bambulab|bambu lab|ams|octoprint|moonraker|klipper|prusa|prusalink)\b/;
// The name of the room is left out: the temperature of a cellar or of a pool house is theirs.
const hcOfTheRoom = (id, st, room) => {
  const names = [room?.name, room?.id].filter(Boolean).map(hcFolded);
  const bare = (words) => names.reduce((w, name) => (w.startsWith(name) ? w.slice(name.length) : w), words);
  if ([id.slice(id.indexOf(".") + 1), st.attributes.friendly_name].some((n) => HC_APPLIANCE.test(bare(hcFolded(n))) || HC_WINE.test(hcFolded(n)))) return false;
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

const hcShadeName = (words) => HC_SHADE_NAME.test(words) && !HC_NO_SHADE.test(words);

const hcRole = (id, st, room) => {
  const dc = st.attributes.device_class;
  switch (id.slice(0, id.indexOf("."))) {
    case "light":
      return Array.isArray(st.attributes.entity_id) || st.attributes.is_hue_group ? "groups" : "lights";
    case "switch":
      return HC_LIGHT_NAME.test(st.attributes.friendly_name || "") ? "lights" : hcIsPlug(id, st) ? "plugs" : null;
    case "cover":
      if (HC_DOORS.has(dc)) return "doors";
      if (dc === "awning") return "awnings";
      return HC_SHADES.has(dc) || (!dc && hcShadeName(hcPlain(`${id} ${st.attributes.friendly_name || ""}`))) ? "shades" : null;
    case "binary_sensor":
      if (HC_OPENINGS.has(dc) && HC_PANEL_NAME.test(hcPlain(`${id} ${st.attributes.friendly_name || ""}`))) return "panels";
      return HC_OPENINGS.has(dc) ? "openings" : HC_MOTION.has(dc) ? "motion" : HC_DANGERS[dc] ? "dangers" : null;
    case "sensor":
      if (HC_AIR_CLASSES.has(dc)) return "airs";
      if (dc === "sound_pressure") return "noises";
      if (dc === "illuminance") return "lux";
      if (hcWetVacuum(id, st)) return "robots";
      if (dc !== "temperature" && dc !== "humidity") return null;
      return hcOfTheRoom(id, st, room) ? (dc === "temperature" ? "temperatures" : "humidities") : null;
    case "fan":
      return "fans";
    case "humidifier":
      return "humids";
    case "climate":
      return "climates";
    case "media_player":
      return "players";
    case "vacuum":
    case "lawn_mower":
      return "robots";
    case "lock":
      return "locks";
    case "camera":
      return "cameras";
    default:
      return null;
  }
};
// `entities.<id>.as`: what an entity is, when its class or its name misleads. Its role, and the class it then stands for.
export const HC_AS = {
  light: ["lights"], shutter: ["shades"], door: ["openings", "door"], window: ["openings", "window"], motion: ["motion"], panel: ["panels", "opening"],
  leak: ["dangers", "moisture"], smoke: ["dangers", "smoke"], gas: ["dangers", "gas"], co: ["dangers", "carbon_monoxide"],
  temperature: ["temperatures", "temperature"], humidity: ["humidities", "humidity"], co2: ["airs", "carbon_dioxide"], pm25: ["airs", "pm25"], pm10: ["airs", "pm10"], voc: ["airs", "volatile_organic_compounds"], aqi: ["airs", "aqi"],
  noise: ["noises", "sound_pressure"], illuminance: ["lux", "illuminance"], climate: ["climates"], fan: ["fans"], humidifier: ["humids"], player: ["players"], tv: ["players", "tv"], ...Object.fromEntries(Object.keys(HC_APPLIANCES).map((k) => [k, ["gear"]])), robot: ["robots"], lock: ["locks"], plug: ["plugs"], camera: ["cameras"], cry: ["sounds", "cry"], glass: ["sounds", "glass"], doorbell: ["bells"],
};
const hcRoleOf = (fix, id) => (fix?.as && Object.hasOwn(HC_AS, fix.as) ? HC_AS[fix.as] : fix?.opening ? hcOpeningRole(fix.opening, id) : []);
// The corrections of the config, by entity: `hidden`, or `{ as, room, name, hidden }`.
const hcFixes = (config) => new Map(Object.entries(config.entities || {}).map(([id, v]) => [id, v === "hidden" ? { hidden: true } : v || {}]));
// An entity as corrected: the class it stands for in place of its own.
const hcAs = (fix, st) => {
  const [, dc] = hcRoleOf(fix, "");
  return st && (dc || fix?.name) ? { ...st, attributes: { ...st.attributes, ...(dc ? { device_class: dc } : {}), ...(fix.name ? { friendly_name: fix.name } : {}) } } : st;
};

const HC_NOT_A_LOAD = /\b(solar|solaire|photovolta\w*|pv|inverter|onduleur|batter\w*|grid|reseau|z?linky|meter|compteur|mains|general|total|export|injection|apparent|max|maximum|limit)\b/;
const HC_GEAR_DOMAINS = new Set(["sensor", "binary_sensor", "light", "switch", "lock"]);
// Where there is usually a television, drawn turned off when Home Assistant knows none; other rooms have theirs in their drawing
const HC_TV_ROOMS = new Set(["living", "lounge", "open_plan"]);
/** Is a television drawn there? `tv` of the room, else its kind. */
export const hcHasTv = (type, own) => own.tv ?? HC_TV_ROOMS.has(type);
const HC_ROLES = ["lights", "groups", "panels", "noises", "shades", "awnings", "doors", "openings", "motion", "dangers", "temperatures", "humidities", "airs", "climates", "fans", "humids", "players", "robots", "locks", "gear", "plugs", "lux", "cameras", "sounds", "bells"];
// Neither is a thing to draw by itself: a room with nothing else is not one
const HC_UNSEEN = new Set(["plugs", "lux", "sounds", "bells"]);
const HC_LOOSE = /^(binary_sensor|event|person|weather)\./;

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
      id: area.area_id, name: own.name || area.name || area.area_id, type, level, place: hcRoomPlace(type, level, own.place), order: own.order ?? null, character: own.character ?? null, tv: own.tv === false ? null : hcHasTv(type, own), set: area.area_id in options, has: 0,
      car: type === "garage" && own.model ? ccCarOf(own) : null,
      ...Object.fromEntries(HC_ROLES.map((r) => [r, []])), powers: [],
    });
  }
  const classed = [];
  const filmed = [];
  const loose = [];
  const bells = [];
  const sounds = new Map();
  const known = new Map();
  const doors = new Map();
  const fixes = hcFixes(config);
  for (const id of new Set([...Object.keys(entities), ...fixes.keys()])) {
    const e = entities[id] || {};
    const fix = fixes.get(id);
    if (fix?.hidden) continue;
    // What the config names is taken as it is, even hidden in Home Assistant or without a registry entry
    if (!fix?.as && !fix?.opening && !fix?.room && (!HC_DOMAINS.has(id.slice(0, id.indexOf("."))) || e.hidden || (e.entity_category && !hcWetVacuum(id, hass.states[id])))) continue;
    const device = devices[e.device_id];
    const room = rooms.get(fix?.room ?? e.area_id ?? device?.area_id ?? devices[device?.parent_device_id]?.area_id);
    // Outside of the rooms, only what may be a danger matters, and the people
    if (!room && !fix?.as && !HC_LOOSE.test(id)) continue;
    classed.push(id);
    const st = hass.states[id];
    // What draws in the room, for the view of the energy: not what makes or stores it
    if (room && id.startsWith("sensor.") && st?.attributes.device_class === "power" && !HC_NOT_A_LOAD.test(hcPlain(`${id} ${st.attributes.friendly_name || ""}`))) room.powers.push(id);
    const [as] = hcRoleOf(fix, id);
    // A garage door is a cover: open unless closed, where a sensor is on or off
    let role = st && (as === "openings" && id.startsWith("cover.") ? "doors" : as || hcHeardRole(id, st, e.translation_key, device?.name_by_user || device?.name) || hcRole(id, st, room));
    // What belongs to an appliance is not the room's: the light of the oven, the door of the washing machine, its lock
    if (st && !as && room) {
      const named = device?.name_by_user || device?.name;
      const appliance = HC_GEAR_DOMAINS.has(id.slice(0, id.indexOf("."))) ? hcAppliance(named || `${id} ${st.attributes.friendly_name || ""}`) : null;
      if (appliance && named && ["lights", "openings", "locks"].includes(role)) role = appliance === "fridge" && role === "openings" ? "gear" : null;
      if (appliance && HC_EMPTIED.has(appliance) && hcGearDoor(id, st)) doors.set(`${e.device_id || id} ${appliance}`, id);
      else if (appliance && appliance !== "fridge" && !role && hcGearRole(id, st, e.translation_key)) role = "gear";
      if (role === "gear") known.set(id, { kind: appliance, device: named ? e.device_id : id, name: named });
    } else if (role === "gear") known.set(id, { kind: fix.as, device: e.device_id || id, name: device?.name_by_user || device?.name });
    if (!role) continue;
    if (role === "bells") bells.push({ id, room: room?.id ?? null });
    if (role === "sounds") sounds.set(id, as ? fix.as : hcSoundKind(id, st, e.translation_key, device?.name_by_user || device?.name));
    if (role === "cameras") filmed.push([id, room]);
    else if (room) {
      room[role].push(id);
      if (!HC_UNSEEN.has(role)) room.has++;
    } else if (role === "dangers") loose.push(id);
  }
  const cameras = new Set(hcCameras(hass, filmed.map(([id]) => id), (id) => fixes.has(id)));
  for (const [id, room] of filmed) {
    if (!room || !cameras.has(id)) continue;
    room.cameras.push(id);
    room.has++;
  }
  // One line an appliance: its sensor of state, else its power
  for (const room of rooms.values()) {
    const byDevice = new Map();
    for (const id of room.gear) {
      const { kind, device, name } = known.get(id);
      const key = kind === "fridge" ? id : `${device} ${kind}`;
      const own = byDevice.get(key) || byDevice.set(key, { kind, name, door: doors.get(key) }).get(key);
      const role = kind === "fridge" ? "state" : hcGearRole(id, hass.states[id], entities[id]?.translation_key) || "state";
      own[role] ??= id;
    }
    room.appliances = [...byDevice.values()].filter((g) => g.state || g.power).map(({ state, power, ...g }) => ({ ...g, id: state || power }));
    // The plug of an appliance is shown with it
    const plugged = new Set(room.appliances.map((g) => entities[g.id]?.device_id).filter(Boolean));
    room.plugs = room.plugs.filter((id) => !plugged.has(entities[id]?.device_id));
    room.gear = room.appliances.flatMap((g) => (g.end ? [g.id, g.end] : [g.id]));
  }
  // A group of lights stands for those of its members the card does not have already: Home Assistant can hide them
  const counted = new Set([...rooms.values()].flatMap((room) => room.lights));
  for (const room of rooms.values()) {
    const icon = (id) => entities[id]?.icon || hass.states[id]?.attributes.icon;
    const kind = (id, wanted = fixes.get(id)?.lamp) => hcLampKind({ name: hcShortName(hcName(hass.states[id], id), room.name), icon: icon(id), outside: room.place === "outside", wanted });
    room.lamps = room.lights.map((id) => ({ id, k: kind(id) }));
    for (const id of room.groups) {
      const members = hcList(hass.states[id].attributes.entity_id).filter((m) => !fixes.get(m)?.hidden);
      // Its lamps are there by themselves, or it is a group of groups, or one that does not say its members
      if (members.some((m) => counted.has(m) || Array.isArray(hass.states[m]?.attributes.entity_id)) || (!members.length && room.lights.length)) continue;
      for (const m of members) counted.add(m);
      room.lights.push(id);
      for (const m of members.length ? members : [id]) room.lamps.push({ id: m, k: kind(m, fixes.get(m)?.lamp ?? fixes.get(id)?.lamp) });
    }
  }
  // A thermostat measures against its radiator or its cold wall: its own sensor counts only without another in the room
  for (const room of rooms.values()) {
    const thermostats = new Set(room.climates.map((id) => entities[id]?.device_id).filter(Boolean));
    const own = room.temperatures.filter((id) => fixes.get(id)?.as || !thermostats.has(entities[id]?.device_id));
    if (own.length) room.temperatures = own;
  }
  // The temperature and the humidity chosen for the room, here or for its area in Home Assistant, come alone
  for (const [id, room] of rooms) {
    for (const [role, key] of [["temperatures", "temperature"], ["humidities", "humidity"]]) {
      const chosen = options[id]?.[key] || areas[id][`${key}_entity_id`];
      if (chosen) room[role] = [chosen];
    }
  }
  for (const room of rooms.values()) {
    const icon = (id) => entities[id]?.icon || hass.states[id]?.attributes.icon || "";
    const about = (id) => {
      const fix = fixes.get(id);
      const st = hcAs(fix, hass.states[id]);
      return { id, dc: st?.attributes.device_class, name: hcName(st, id), names: [id, hcName(st, id)], device: entities[id]?.device_id, order: fix?.order, wanted: fix?.opening, window: fix?.window, room: room.type };
    };
    // A group moves covers that are there by themselves
    const covers = [...room.shades, ...room.awnings].filter((id, _, all) => all.length < 2 || !Array.isArray(hass.states[id].attributes.entity_id)).map(about).map((c) => ({ ...c, k: hcCoverKind(c) }));
    const openings = [...room.openings, ...room.doors].map(about).map((o) => ({ ...o, t: hcOpeningKind(o) }));
    room.kinds = Object.fromEntries([...openings.map((o) => [o.id, o.t]), ...[...room.shades, ...room.awnings].map((id) => [id, hcCoverKind(about(id))]), ...room.cameras.map((id) => [id, hcCameraKind(hass, id, { type: room.type, wanted: fixes.get(id)?.camera })])]);
    room.wall = hcWall(openings, covers, room.name);
    room.blowers = [...room.climates, ...room.fans, ...room.humids].map((id) => ({ id, k: hcAirKind({ ...about(id), st: hass.states[id], wanted: fixes.get(id)?.fan, icon: icon(id) }) }));
  }
  const list = [...rooms.values()].filter((r) => r.has || r.set);
  list.sort((a, b) => (a.order ?? 1e3) - (b.order ?? 1e3));
  const people = hcPeople(hass, config);
  const watched = new Set([...loose, ...bells.map((b) => b.id)]);
  // The light changes all the time and shows in an open room alone: see hcChanged
  for (const room of list) for (const role of HC_ROLES) if (role !== "lux") for (const id of room[role]) watched.add(id);
  for (const room of list) for (const { id } of room.lamps) watched.add(id);
  const weather = config.weather === false ? null : config.weather || Object.keys(hass.states).find((id) => id.startsWith("weather.") && !entities[id]?.hidden) || null;
  if (weather) watched.add(weather);
  for (const p of people) {
    watched.add(p.entity);
    if (p.room) watched.add(p.room);
    if (p.eta) watched.add(p.eta);
  }
  for (const a of hcList(config.actions)) if (typeof a === "string" || a?.entity) watched.add(a.entity ?? a);
  const solar = config.solar ?? Object.keys(hass.states).some((id) => id.startsWith("sensor.") && hass.states[id].attributes.device_class === "power" && /solar|solaire|photovolta|(^|[._])pv([._]|$)/i.test(id));
  for (const id of doors.values()) watched.add(id);
  const privacy = hcPrivacyFound(hass, list.flatMap((r) => r.cameras));
  for (const id of privacy.values()) watched.add(id);
  // Where each robot is, and the limits Smart Comfort has for each room
  const where = new Map(list.flatMap((r) => r.robots).map((id) => [id, hcWhereabouts(hass, id)]).filter(([, s]) => s));
  const limits = hcLimitsFound(hass, list);
  for (const id of [...where.values(), ...limits.values()]) watched.add(id);
  const signs = hcSignsFound(hass, config);
  const views = hcViewsFound(hass, config, list, signs.bins);
  for (const id of [...hcSignsIds(signs), ...(views.always || [])]) watched.add(id);
  // An alert snoozed there goes from here at once
  if (views.found?.comfort?.alerts) watched.add(views.found.comfort.alerts);
  // A wet and dry vacuum has no vacuum entity: what is wrong with it is in a sensor of its own
  const faults = new Map();
  for (const id of list.flatMap((r) => r.robots).filter((x) => hcWetVacuum(x, hass.states[x]))) {
    const { device_id: device } = entities[id] || {};
    const fault = device && Object.keys(entities).find((x) => entities[x].device_id === device && hcWetFault(x, hass.states[x]));
    if (fault) faults.set(id, fault);
  }
  for (const id of faults.values()) watched.add(id);
  // Who hears and who sees: the camera of the same device, else one of the room
  const films = (id, room) => filmed.map(([camera]) => camera).find((camera) => cameras.has(camera) && entities[camera]?.device_id && entities[camera].device_id === entities[id]?.device_id) ?? list.find((r) => r.id === room)?.cameras[0] ?? null;
  const cleaned = new Map(list.flatMap((r) => r.robots).filter((id) => hcCleans(hass, id)).map((id) => [id, hcCleanedFound(hass, id)]));
  return { rooms: list, sounds, bells, films, cleaned, faults, privacy, people, loose, classed, watched, solar: !!solar, fixes, weather, levels: new Map(), marks: new Map(), done: new Map(), where, limits, signs, views, expected: hcExpected(hass, config) };
};

const HC_STRAY_ROLES = new Set(["lights", "shades", "awnings", "doors", "openings", "dangers", "climates", "fans", "humids", "players", "robots", "locks", "plugs", "cameras"]);
/** What the card could draw but is in no area of Home Assistant, by device: `{ key, name, maker, ids, room }`, `room` the one of the config. */
export const hcStrays = (hass, config) => {
  const { devices = {}, entities = {}, states } = hass;
  const fixes = hcFixes(config);
  const found = new Map();
  for (const [id, e] of Object.entries(entities)) {
    const st = states[id];
    const fix = fixes.get(id);
    if (!st || fix?.hidden || e.hidden || (e.entity_category && !hcWetVacuum(id, st)) || !HC_DOMAINS.has(id.slice(0, id.indexOf(".")))) continue;
    const device = devices[e.device_id];
    if (e.area_id || device?.area_id || devices[device?.parent_device_id]?.area_id || device?.entry_type === "service") continue;
    const own = device?.name_by_user || device?.name;
    const role = hcRole(id, st, null);
    if (!HC_STRAY_ROLES.has(role) && !(own && hcAppliance(own) && hcGearRole(id, st, e.translation_key))) continue;
    const key = e.device_id || id;
    if (!found.has(key)) found.set(key, { key, name: own || hcName(st, id), maker: device?.manufacturer || "", ids: [], room: null });
    const one = found.get(key);
    one.ids.push(id);
    one.room ??= fix?.room ?? null;
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
};
/** The limits of the card for a measure, in the unit of the home. */
export const hcUsualLimits = (kind, fahrenheit) => HC_AIR[kind]?.limits ?? ((fahrenheit && HC_COMFORT[kind].f) || HC_COMFORT[kind].limits);

const HC_GONE = new Set(["unavailable", "unknown"]);
const HC_SILENT = 3600000;
// The lamps of a group of lights, which can change without it
const hcMembers = (st) => (Array.isArray(st?.attributes.entity_id) ? st.attributes.entity_id.join() : "");

// A sensor of a project that was not there: its attributes tell what it is
const hcThere = (st) => !!st && !HC_GONE.has(st.state);
// A camera has a new token every few minutes, which its own card alone needs
const hcMoved = (id, a, b) => a !== b && !(a && b && id.startsWith("camera.") && a.state === b.state && ["friendly_name", "privacy_mode"].every((k) => a.attributes[k] === b.attributes[k]));
/** What an update calls for: "inventory", "states" or nothing (null). `view`: the one shown, with its own sensors; `open`: the room open. */
export const hcChanged = (inventory, before, after, view, open) => {
  if (before === after) return null;
  for (const id of inventory.views.hinged || []) if (before[id] !== after[id] && hcThere(before[id]) !== hcThere(after[id])) return "inventory";
  for (const id of inventory.classed) {
    const a = before[id];
    const b = after[id];
    if (a !== b && (!a !== !b || a.attributes.device_class !== b.attributes.device_class || hcMembers(a) !== hcMembers(b) || hcCools(a) !== hcCools(b))) return "inventory";
  }
  for (const id of inventory.watched) if (hcMoved(id, before[id], after[id])) return "states";
  for (const id of inventory.family || []) if (hcMoved(id, before[id], after[id])) return "states";
  for (const id of (view === "network" && inventory.network) || []) if (hcMoved(id, before[id], after[id])) return "states";
  for (const id of inventory.views.watched?.[view] || []) if (hcMoved(id, before[id], after[id])) return "states";
  if (!open) return null;
  for (const id of [...(inventory.rooms.find((r) => r.id === open)?.lux || []), ...[...inventory.cleaned.values()].flat()]) if (hcMoved(id, before[id], after[id])) return "states";
  return null;
};

const hcMedian = (list) => {
  const s = [...list].sort((a, b) => a - b);
  return s.length ? s[Math.floor((s.length - 1) / 2)] : null;
};
const HC_TV_NAME = /\b(tv|tele|television|televisore?|televisor|fernseher|телевизор|τηλεοραση)\b/;
export const hcIsTv = (id, st, fix) => fix?.as === "tv" || (fix?.as !== "player" && (st.attributes.device_class === "tv" || (!st.attributes.device_class && HC_TV_NAME.test(hcFolded(`${id.slice(13)} ${st.attributes.friendly_name || ""}`)))));
const HC_TV_ON = new Set(["on", "playing", "paused", "buffering"]);

// How far the shutters of a room are down, by quarters: a picture is not drawn again at each percent.
const hcShut = (states) => {
  if (!states.length) return 0;
  const down = states.reduce((sum, st) => sum + (st.attributes.current_position != null ? 100 - st.attributes.current_position : st.state === "closed" ? 100 : 0), 0) / states.length;
  if (down <= 0) return 0;
  return down >= 100 ? 1 : Math.min(0.75, Math.max(0.25, Math.round(down / 25) / 4));
};

const HC_NO_FAULT = new Set(["none", "no_error", "ok"]);
// The limits of a kind: those of the config (`thresholds`, two values or the four of the Environment card), else its own.
// Between the two, those of Smart Comfort for this room, null for an alert turned off there.
const HC_TOLD_AS = { voc: "tvoc" };
// Smart Comfort counts the volatile compounds in µg/m³
const HC_GRAMS = { ppb: 3.76, ppm: 3760, "mg/m³": 1000 };
const hcOwnLimits = (room, config, kind) => config.rooms?.[room.id]?.thresholds?.[kind] ?? config.thresholds?.[kind];
const hcComfortOf = (hass, inventory, room) => hass.states[inventory.limits?.get(room.id)]?.attributes;
const hcTold = (hass, inventory, room) => hcComfortOf(hass, inventory, room)?.limits;
// What Smart Comfort is warning of in the room, in the words of this card. Its alert lasts until the measure is well back, and
// it may have begun before this page was open: it counts, unless the config has limits of its own.
const HC_WARNED_AS = { co2_high: "co2", tvoc_high: "voc", too_hot: "hot", too_cold: "cold", humidity_high: "humid", noise_high: "noise" };
// Those snoozed or acknowledged there are over for now.
const hcAlerts = (hass, inventory, room) => {
  const { alerts, room_id: theirs } = hcComfortOf(hass, inventory, room) || {};
  // The history has the values of the past, not its alerts
  if (inventory.past || !Array.isArray(alerts)) return [];
  const list = hass.states[inventory.views?.found?.comfort?.alerts]?.attributes.alerts;
  const about = (kind) => (Array.isArray(list) ? list : []).find((a) => a?.room === theirs && a.kind === kind);
  return alerts.map((kind) => ({ kind, as: HC_WARNED_AS[kind], ...about(kind) })).filter((a) => !a.snoozed && !a.acknowledged);
};
const HC_LIMITED_BY = { hot: "temperature", cold: "temperature", humid: "humidity" };
const hcLimits = (room, config, kind, unit, told) => {
  const own = hcOwnLimits(room, config, kind);
  if (Array.isArray(own) && own.length >= 2) return own.slice(-2).map((v) => (Number.isFinite(v) ? v : Number.POSITIVE_INFINITY));
  const theirs = told?.[HC_TOLD_AS[kind] || kind];
  if (Array.isArray(theirs)) return theirs.map((v) => (Number.isFinite(v) ? v / ((kind === "voc" && HC_GRAMS[unit]) || 1) : Number.POSITIVE_INFINITY));
  return HC_AIR[kind].units?.[unit] || HC_AIR[kind].limits;
};

// The worst reading of the air of a room, null when it is good. A level already reached holds until the value is 5 % under
// its limit: around it, the haze and the line of the list would come and go, and move the page.
const hcAir = (room, states, inventory, config, told, warned) => {
  let worst = null;
  for (const kind of Object.keys(HC_AIR)) {
    const own = states.filter(([, st]) => HC_AIR[kind].classes.includes(st.attributes.device_class) && Number.isFinite(Number.parseFloat(st.state)));
    if (!own.length) continue;
    const unit = own[0][1].attributes.unit_of_measurement || "";
    const same = own.filter(([, st]) => (st.attributes.unit_of_measurement || "") === unit);
    // Of several sensors, the worst: a mean would hide the corner where the air is bad
    const [id, top] = same.reduce((a, b) => (Number.parseFloat(b[1].state) > Number.parseFloat(a[1].state) ? b : a));
    const value = Number.parseFloat(top.state);
    const key = `${room.id} ${kind}`;
    const before = inventory.levels.get(key) || 0;
    const [warn, alert] = hcLimits(room, config, kind, unit, told);
    const over = (limit, held) => value >= (held ? limit * 0.95 : limit);
    const theirs = warned.has(kind) && !hcOwnLimits(room, config, kind);
    const level = over(alert, before > 1) ? 2 : theirs || over(warn, before > 0) ? 1 : 0;
    inventory.levels.set(key, level);
    inventory.marks.set(key, { unit, value, level, warn, alert });
    if (level > (worst?.level || 0)) worst = { kind, level, value, unit, id };
  }
  return worst;
};

// The comfort of a room, with the limits of the Environment card: too low, too high, and by how much it must come back.
const HC_COMFORT = {
  temperature: { limits: [16, 28], f: [60.8, 82.4], back: 0.5, kinds: ["cold", "hot"] },
  humidity: { limits: [25, 70], back: 2, kinds: ["dry", "humid"] },
  noise: { limits: [null, 70], back: 3, kinds: [null, "noise"] },
};
const hcFahrenheit = (hass, room) => /F$/.test(room.temperatures.map((id) => hass.states[id]).find((st) => st && !HC_GONE.has(st.state))?.attributes.unit_of_measurement || hass.config?.unit_system?.temperature || "");
// Damp by nature, or never heated
const HC_WET = new Set(["bathroom", "laundry", "pool"]);
const HC_UNHEATED = new Set(["garage", "cellar", "attic", "workshop"]);
// Too low, too high: null for a side without a limit
const hcComfortLimits = (room, what, config, told, fahrenheit) => {
  const { limits, f } = HC_COMFORT[what];
  const own = hcOwnLimits(room, config, what);
  let [low, high] = Array.isArray(own) && own.length >= 2 ? [own[0], own.at(-1)] : fahrenheit && f ? f : limits;
  if (what === "noise" && Array.isArray(own)) [low, high] = [null, own.at(-2)];
  if (what === "humidity" && !own && HC_WET.has(room.type)) high = 80;
  const theirs = !own && told?.[what];
  if (Array.isArray(theirs)) {
    const worded = (v) => (Number.isFinite(v) ? (what === "temperature" && fahrenheit ? v * 1.8 + 32 : v) : null);
    if (what === "temperature") [low, high] = theirs.map(worded);
    else high = worded(theirs[0]);
  }
  return [low, high];
};
const hcComfort = (room, what, value, inventory, config, told, warned, fahrenheit) => {
  if (value == null) return null;
  const { back, kinds } = HC_COMFORT[what];
  const own = hcOwnLimits(room, config, what);
  const [low, high] = hcComfortLimits(room, what, config, told, fahrenheit);
  const key = `${room.id} ${what}`;
  const before = inventory.levels.get(key);
  const alerted = own ? null : kinds.find((k) => warned.has(k));
  const kind = high != null && value >= (before === kinds[1] ? high - back : high) ? kinds[1] : low != null && value < (before === kinds[0] ? low + back : low) ? kinds[0] : (alerted ?? null);
  inventory.levels.set(key, kind);
  return kind;
};

/** How a sensor stands against the limits of its room, which hcRead has just gone by: "green", "amber", "red", or "grey" without any. */
export const hcMeasureLevel = (inventory, room, st) => {
  const dc = st.attributes.device_class;
  const kind = Object.keys(HC_AIR).find((k) => HC_AIR[k].classes.includes(dc));
  if (kind) {
    if (room.place === "outside") return "grey";
    // Each sensor by its own value; the worst has the level of the room, which holds a little under its limit
    const mark = inventory.marks.get(`${room.id} ${kind}`);
    const value = Number.parseFloat(st.state);
    const own = !mark || mark.unit !== (st.attributes.unit_of_measurement || "") || value === mark.value ? mark?.level || 0 : value >= mark.alert ? 2 : value >= mark.warn ? 1 : 0;
    return ["green", "amber", "red"][own];
  }
  return dc !== "illuminance" && inventory.levels.get(`${room.id} ${dc === "sound_pressure" ? "noise" : dc}`) ? "amber" : "grey";
};

/** What a room measures over a day, one sensor a kind: `{ kind, id, name, unit, level }`. */
export const hcTrendKinds = (hass, inventory, room, t) => {
  const first = (ids, test = () => true) => ids.find((id) => hass.states[id] && test(hcAs(inventory.fixes.get(id), hass.states[id])));
  const all = [
    ["temperature", first(room.temperatures), t("lim_temperature")],
    ...Object.entries(HC_AIR).map(([kind, { classes, name }]) => [kind, first(room.airs, (st) => classes.includes(st.attributes.device_class)), name]),
    ["humidity", first(room.humidities), t("humidity")],
    ["noise", first(room.noises), t("lim_noise")],
  ];
  return all.filter(([, id]) => id).map(([kind, id, name]) => {
    const st = hcAs(inventory.fixes.get(id), hass.states[id]);
    const unit = st.attributes.unit_of_measurement || "";
    return { kind, id, name, unit: kind === "temperature" ? "°" : unit && ` ${unit}`, raw: unit, level: hcMeasureLevel(inventory, room, st) };
  });
};
/** The colours behind the curve of a measure: `[from, to, level]`, from the lowest. None outside. */
export const hcBands = (hass, inventory, config, room, { kind, raw }) => {
  if (room.place === "outside") return [];
  const told = hcTold(hass, inventory, room);
  const [least, most] = [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY];
  if (HC_AIR[kind]) {
    const [warn, alert] = hcLimits(room, config, kind, raw, told);
    return [[least, warn, "green"], [warn, alert, "amber"], [alert, most, "red"]];
  }
  const [low, high] = hcComfortLimits(room, kind, config, told, /F$/.test(raw));
  const floor = (HC_UNHEATED.has(room.type) ? null : low) ?? least;
  const [under, over] = { temperature: ["blue", "amber"], humidity: ["amber", "blue"], noise: [null, "amber"] }[kind];
  return [[least, floor, under], [floor, high ?? most, "green"], [high ?? most, most, over]];
};

/**
 * The air, the noise and the light of a room in a few words: `{ level, text }`. The coarse particles and the index only show
 * without a finer measure.
 */
export const hcMeasures = (hass, inventory, id, lang) => {
  const room = inventory.rooms.find((r) => r.id === id);
  const live = (ids) => ids.map((e) => hcAs(inventory.fixes.get(e), hass.states[e])).filter((st) => st && !HC_GONE.has(st.state) && Number.isFinite(Number.parseFloat(st.state)));
  const unitOf = (st) => st.attributes.unit_of_measurement || "";
  // Several sensors of one kind: those in the unit of the first
  const values = (list) => list.filter((st) => unitOf(st) === unitOf(list[0])).map((st) => Number.parseFloat(st.state));
  const airs = live(room.airs);
  const found = new Map(Object.keys(HC_AIR).map((kind) => [kind, airs.filter((st) => HC_AIR[kind].classes.includes(st.attributes.device_class))]).filter(([, list]) => list.length));
  if (found.has("pm25")) found.delete("pm10");
  if (found.size > 1) found.delete("aqi");
  const out = [...found].map(([kind, list]) => {
    const { name, step } = HC_AIR[kind];
    const value = Math.max(...values(list));
    const text = value < 10 ? hcNumber(value, lang, step < 1 || /ppm|mg/.test(unitOf(list[0])) ? 2 : 0) : hcNumber(Math.round(value / step) * step, lang, 0);
    const level = room.place === "outside" ? "grey" : ["green", "amber", "red"][inventory.levels.get(`${room.id} ${kind}`) || 0];
    return { level, text: `${name} ${text} ${unitOf(list[0])}`.trim() };
  });
  const noises = live(room.noises);
  if (noises.length) {
    const text = `${hcNumber(Math.max(...noises.map((st) => Number.parseFloat(st.state))), lang, 0)} dB`;
    out.push({ level: inventory.levels.get(`${room.id} noise`) ? "amber" : "grey", text });
  }
  const lux = live(room.lux);
  if (lux.length) {
    // Two figures are enough: the light of the day never stands still
    const all = values(lux);
    const value = all.reduce((a, b) => a + b, 0) / all.length;
    const text = `${hcNumber(value < 10 ? value : Number(value.toPrecision(2)), lang, 0)} ${unitOf(lux[0]) || "lx"}`;
    out.push({ level: "grey", text });
  }
  return out;
};

/** The limits of a room as the Environment card takes them, but where they are its own: too low, low, high, too high. */
export const hcCardLimits = (hass, inventory, config, room) => {
  const told = hcTold(hass, inventory, room);
  const out = {};
  const wide = (v) => (Number.isFinite(v) ? v : null);
  for (const kind of [...Object.keys(HC_COMFORT), ...Object.keys(HC_AIR)]) {
    const own = hcOwnLimits(room, config, kind);
    const theirs = told?.[HC_TOLD_AS[kind] || kind];
    if (Array.isArray(own) && own.length === 4) out[kind] = own;
    else if (HC_AIR[kind]) {
      if (!Array.isArray(own) && !Array.isArray(theirs)) continue;
      const first = room.airs.map((id) => hass.states[id]).find((st) => st && HC_AIR[kind].classes.includes(st.attributes.device_class));
      if (first) out[kind] = [null, null, ...hcLimits(room, config, kind, first.attributes.unit_of_measurement || "", told).map(wide)];
    } else if (Array.isArray(own) && own.length >= 2) out[kind] = kind === "noise" ? [null, null, ...own.slice(-2).map(wide)] : [null, wide(own[0]), wide(own.at(-1)), null];
    else if (Array.isArray(theirs)) {
      const worded = (v) => (Number.isFinite(v) ? (kind === "temperature" && hcFahrenheit(hass, room) ? v * 1.8 + 32 : v) : null);
      out[kind] = kind === "temperature" ? [null, worded(theirs[0]), worded(theirs[1]), null] : [null, kind === "humidity" ? HC_COMFORT.humidity.limits[0] : null, worded(theirs[0]), null];
    }
  }
  return out;
};

const HC_SKIES = { cloudy: "cloudy", fog: "fog", hail: "rain", lightning: "storm", "lightning-rainy": "storm", pouring: "rain", rainy: "rain", snowy: "snow", "snowy-rainy": "snow", windy: "cloudy", "windy-variant": "cloudy" };
const HC_SKY_ICONS = { "clear-night": "mdi:weather-night", cloudy: "mdi:weather-cloudy", exceptional: "mdi:weather-cloudy-alert", fog: "mdi:weather-fog", hail: "mdi:weather-hail", lightning: "mdi:weather-lightning", "lightning-rainy": "mdi:weather-lightning-rainy", partlycloudy: "mdi:weather-partly-cloudy", pouring: "mdi:weather-pouring", rainy: "mdi:weather-rainy", snowy: "mdi:weather-snowy", "snowy-rainy": "mdi:weather-snowy-rainy", sunny: "mdi:weather-sunny", windy: "mdi:weather-windy", "windy-variant": "mdi:weather-windy-variant" };
const hcWeather = (hass, id, lang) => {
  const st = id && hass.states[id];
  if (!st || HC_GONE.has(st.state)) return null;
  const { temperature } = st.attributes;
  return { id, sky: HC_SKIES[st.state] || null, icon: HC_SKY_ICONS[st.state] || "mdi:thermometer", text: hcStateText(hass, st), temp: Number.isFinite(temperature) ? `${hcNumber(temperature, lang, 0)}°` : null };
};

// The openings of a room as they are drawn. A garage door is drawn as far as it is up.
const hcOpenings = (hass, room) => {
  if (!HA_WALLS_OF[room.type] || room.place === "outside") return [];
  const live = (id) => (id && hass.states[id] && !HC_GONE.has(hass.states[id].state) ? hass.states[id] : null);
  return room.wall.map(({ id, t, covers }) => {
    const st = live(id);
    const open = !st ? 0 : !id.startsWith("cover.") ? Number(st.state === "on") : st.state === "closed" ? 0 : t === "garage" ? 1 - Math.min(0.75, hcShut([st])) : 1;
    return { t, open, covers: covers.map((c) => {
      const down = live(c.id) ? hcShut([live(c.id)]) : null;
      // An awning that is open is out
      return [c.k, c.k === "awning" ? (down == null ? 0 : 1 - down) : (down ?? 0)];
    }) };
  });
};

/** The house as it is shown: rounded, worded, so that comparing two readings is comparing what is seen. */
export const hcRead = (hass, inventory, config, { lang, t, now, family }) => {
  const signs = hcSignsRead(hass, inventory.signs, { lang, now });
  const brief = hcViewsBrief(hass, inventory, { rooms: inventory.rooms, t, lang, now, family });
  const seen = (ids) => ids.map((id) => [id, hcAs(inventory.fixes.get(id), hass.states[id])]).filter(([, st]) => st);
  const live = (ids) => seen(ids).filter(([, st]) => !HC_GONE.has(st.state));
  const after = (config.open_after ?? 10) * 60000;
  const see = [];
  const running = [];
  let timed = brief.timed;
  if (signs.alarm?.state === "triggered") see.push({ id: signs.alarm.id, level: "red", kind: "alarm", icon: "mdi:alarm-light", title: signs.alarm.title, state: signs.alarm.text, sub: "" });
  const danger = (id, st, room) => {
    if (st.state === "on") see.push({ id, room: room?.id, level: "red", kind: st.attributes.device_class, icon: { moisture: "mdi:water-alert", smoke: "mdi:smoke-detector-variant-alert" }[st.attributes.device_class] || "mdi:molecule-co", title: hcName(st, id), state: t(HC_DANGERS[st.attributes.device_class]), sub: room?.name || "" });
  };
  for (const [id, st] of live(inventory.loose)) danger(id, st, null);
  // A detector that has not answered for an hour watches nothing: said once a device, unless its silence is expected. Of the past nothing is known of it
  const mute = (ids, room) => {
    const said = new Set();
    for (const [id, st] of inventory.past ? [] : seen(ids)) {
      const since = now - (Date.parse(st.last_changed) || now);
      const device = hass.entities?.[id]?.device_id ?? id;
      if (st.state !== "unavailable" || said.has(device) || inventory.expected.has(device)) continue;
      timed = true;
      if (since < HC_SILENT) continue;
      said.add(device);
      see.push({ id, room: room?.id, level: "amber", kind: "mute", icon: "mdi:access-point-off", title: hcName(st, id), state: t("silent_for", { t: hcDuration(since, lang) }), sub: room?.name || "" });
    }
    return said.size > 0;
  };
  mute(inventory.loose, null);
  // What is heard is said with the camera that sees it
  const watch = (id, room) => {
    const camera = inventory.films(id, room);
    return camera ? { act: { id: "watch", entity: camera, icon: "mdi:video", label: t("see_camera") } } : {};
  };
  const lately = (from) => (now - from < 60000 ? t("just_now") : null);
  // Someone at the door: at the entrance when there is one, else where the doorbell is
  const rung = inventory.past ? [] : inventory.bells.map(({ id, room }) => ({ id, room, from: hcHeard(inventory.levels, `${id} ring`, "ring", [hcRang(id, hass.states[id], now)].filter(Boolean), now) })).filter((b) => b.from);
  const ring = rung[0] && { ...rung[0], at: (inventory.rooms.find((r) => r.type === "hall" && r.place !== "outside") ?? inventory.rooms.find((r) => r.id === rung[0].room))?.id };
  if (ring) {
    timed = true;
    see.push({ id: ring.id, room: ring.at, level: "blue", kind: "ring", icon: "mdi:doorbell", title: t("rings"), state: lately(ring.from) ?? hcAgo(now - ring.from, lang), sub: inventory.rooms.find((r) => r.id === ring.at)?.name || "", ...watch(ring.id, ring.room) });
  }

  const moves = (room) => live(room.motion).some(([, st]) => st.state === "on");
  // Who is home, and where: known before the rooms, which show an unknown presence only
  const byName = new Map(inventory.rooms.flatMap((r) => [[r.id.toLowerCase(), r], [r.name.toLowerCase(), r]]));
  const people = seen(inventory.people.map((p) => p.entity)).map(([id, st]) => {
    const own = inventory.people.find((p) => p.entity === id);
    const told = own.room ? byName.get(String(hass.states[own.room]?.state).toLowerCase()) : null;
    // A phone may be said away by mistake: where a sensor places them and something moves, they are there. But a sensor that has
    // said nothing since they left has stayed on their last room, and who moves there is someone else
    const heard = told && Date.parse(hass.states[own.room].last_updated) > Date.parse(st.last_changed);
    const home = st.state === "home" || (!!heard && moves(told));
    const room = home ? told : null;
    // On the way: the minutes of a travel time sensor
    const minutes = home || !own.eta ? Number.NaN : Number.parseFloat(hass.states[own.eta]?.state);
    const eta = Number.isFinite(minutes) ? t("back_in", { t: hcDuration(minutes * 60000, lang) }) : null;
    return { id, name: own.name || hcName(st, id), look: own.look || null, character: own.character ?? own.look ?? null, picture: st.attributes.entity_picture || null, home, room: room?.id ?? null, place: room?.name ?? eta ?? hcStateText(hass, st), eta: !!eta, level: home ? "green" : eta ? "blue" : st.state === "not_home" || HC_GONE.has(st.state) ? "grey" : "blue" };
  });

  // The robots, each in the room it is in
  const about = new Map();
  const place = new Map();
  for (const own of inventory.rooms) {
    for (const [id, st] of live(own.robots)) {
      const drawn = hcRobotDrawn(id, st);
      if (!drawn) continue;
      const at = drawn.how === "base" ? own : (hcMapped(inventory.rooms, hass.states[inventory.where?.get(id)]?.state, config, hass.areas) ?? own);
      place.set(id, at);
      about.set(at.id, [...(about.get(at.id) || []), drawn]);
    }
  }

  const rooms = inventory.rooms.map((room) => {
    const lights = live(room.lights);
    const lit = lights.filter(([, st]) => st.state === "on").map(([id]) => id);
    const outside = room.place === "outside";
    const told = hcTold(hass, inventory, room);
    const alerts = hcAlerts(hass, inventory, room);
    const warned = new Set(alerts.map((a) => a.as).filter(Boolean));
    // One thing at a time is drawn in a room, the gravest: they come here from the gravest to the lightest
    let fx = null;
    let alert = null;
    const draw = (kind, more = {}) => {
      fx ||= { kind, ...more };
    };
    const tell = (level, text, short = text) => {
      if (!alert || (level === "red" && alert.level !== "red")) alert = { level, text, short };
    };
    // What is only said in the room itself, once open
    const felt = [];
    const feel = ([id], level, icon, title, state) => felt.push({ id: id ?? `${room.id} ${icon}`, level, icon, title, state });
    for (const [id, st] of live(room.dangers).sort(([, x], [, y]) => (x.attributes.device_class === "moisture") - (y.attributes.device_class === "moisture"))) {
      danger(id, st, room);
      const dc = st.attributes.device_class;
      if (st.state !== "on") continue;
      draw(dc === "moisture" ? "leak" : dc === "smoke" ? "smoke" : "gas");
      tell("red", t(HC_DANGERS[dc]));
    }
    const heard = (kind) => {
      const ids = inventory.past ? [] : room.sounds.filter((id) => inventory.sounds.get(id) === kind);
      if (!ids.length) return null;
      const on = live(ids).filter(([, st]) => st.state === "on");
      const from = hcHeard(inventory.levels, `${room.id} ${kind}`, kind, on.map(([, st]) => Date.parse(st.last_changed) || now), now);
      if (from) timed = true;
      return from && { id: on[0]?.[0] ?? ids[0], from };
    };
    const broken = heard("glass");
    if (broken) {
      see.push({ id: broken.id, room: room.id, level: "red", kind: "glass", icon: "mdi:glass-fragile", title: t("glass"), state: lately(broken.from) ?? hcAgo(now - broken.from, lang), sub: room.name, ...watch(broken.id, room.id) });
      draw("glass");
      tell("red", t("glass"));
    }
    if (ring?.at === room.id) {
      draw("ring");
      tell("blue", t("rings"));
    }
    const locks = live(room.locks);
    for (const [id, st] of locks) {
      if (st.state !== "jammed") continue;
      see.push({ id, room: room.id, level: "red", kind: "lock", icon: "mdi:lock-alert", title: hcName(st, id), state: t("jammed"), sub: room.name });
      draw("lock", { stuck: true });
      tell("red", t("jammed"));
    }
    const cry = heard("cry");
    if (cry) {
      see.push({ id: cry.id, room: room.id, level: "amber", kind: "cry", icon: "mdi:emoticon-cry-outline", title: t("cry"), state: lately(cry.from) ?? t("for_time", { t: hcDuration(now - cry.from, lang) }), sub: room.name, ...watch(cry.id, room.id) });
      draw("cry");
      tell("amber", t("cry"));
    }
    const panels = live(room.panels).filter(([, st]) => st.state === "on");
    const open = [...live(room.openings).filter(([, st]) => st.state === "on"), ...live(room.doors).filter(([, st]) => st.state !== "closed")];
    for (const [id, st] of [...panels, ...open]) {
      timed = true;
      const dc = st.attributes.device_class;
      const opening = room.kinds[id];
      const kind = panels.some(([p]) => p === id) ? "panel" : hcGlassed(opening) || (!opening && dc === "window") ? "window" : opening === "garage" ? "garage" : "door";
      // Drawn open in its wall (hcOpenings); the attic is seen under the roof, without its walls
      if (!outside && (kind === "panel" || room.type === "attic" || !HA_WALLS_OF[room.type])) draw(kind);
      const since = now - (Date.parse(st.last_changed) || now);
      if (since < after) continue;
      const state = t("open_for", { t: hcDuration(since, lang) });
      see.push({ id, room: room.id, level: "amber", kind: "open", icon: { panel: "mdi:fuse-alert", window: "mdi:window-open-variant", garage: "mdi:garage-open-variant" }[kind] || "mdi:door-open", title: hcName(st, id), state, sub: room.name });
      tell("amber", state, hcDuration(since, lang));
    }
    const air = outside ? null : hcAir(room, live(room.airs), inventory, config, told, warned);
    if (air) {
      const { icon, name, step, title, haze } = HC_AIR[air.kind];
      const text = `${name} ${air.value < 10 ? hcNumber(air.value, lang, 2) : hcNumber(Math.round(air.value / step) * step, lang, 0)}`;
      const level = air.level > 1 ? "red" : "amber";
      see.push({ id: air.id, room: room.id, level, kind: "air", icon, title: t(title), state: `${text} ${air.unit}`.trim(), sub: room.name });
      draw("haze", { tint: haze, level: air.level });
      tell(level, text);
    }
    const robots = live(room.robots);
    for (const [id, st] of robots) {
      const fault = hass.states[inventory.faults.get(id)];
      if (fault && !HC_GONE.has(fault.state) && !HC_NO_FAULT.has(fault.state)) see.push({ id: fault.entity_id, room: room.id, level: "amber", kind: "robot", icon: "mdi:robot-vacuum-alert", title: hcRobotName(hass, id, st, hcName(st, id)), state: hcStateText(hass, fault), sub: room.name });
      else if (st.state === "error") see.push({ id, room: room.id, level: "amber", kind: "robot", icon: "mdi:robot-vacuum-alert", title: hcName(st, id), state: hcStateText(hass, st), sub: room.name });
    }
    const atWork = robots.filter(([id, st]) => hcRobotAtWork(id, st));
    for (const [id, st] of atWork) running.push({ id, room: (place.get(id) ?? room).id, level: "cyan", kind: id.startsWith("lawn_mower.") ? "mower" : "vacuum", icon: hcRobotIcon(id), title: hcRobotName(hass, id, st, hcName(st, id)), state: hcStateText(hass, st), sub: (place.get(id) ?? room).name, act: st.state !== "returning" && !id.startsWith("sensor.") });
    // A television is on whatever it shows, another player when it plays. Several entities can be the same one: one is drawn
    const players = seen(room.players);
    const tvs = players.filter(([id, st]) => hcIsTv(id, st, inventory.fixes.get(id)));
    const playing = players.filter((p) => p[1].state === "playing" || (HC_TV_ON.has(p[1].state) && tvs.includes(p)));
    const shown = playing.some((p) => tvs.includes(p));
    for (const [id, st] of playing) running.push({ id, room: room.id, level: "violet", kind: "media", icon: tvs.some(([tv]) => tv === id) ? "mdi:television" : "mdi:speaker", title: hcName(st, id), state: hcStateText(hass, st), sub: st.attributes.media_title || room.name, act: st.state === "playing" });
    const run = [];
    const toEmpty = [];
    const gear = new Map();
    for (const { id, kind, name, end, door } of room.appliances) {
      const [found] = live([id]);
      const show = (on) => gear.set(kind, on || !!gear.get(kind));
      show(false);
      if (!found) continue;
      const [, st] = found;
      const { icon } = HC_APPLIANCES[kind];
      const title = inventory.fixes.get(id)?.name || name || hcName(st, id);
      if (kind === "fridge") {
        if (st.state !== "on") continue;
        show(true);
        timed = true;
        const since = now - (Date.parse(st.last_changed) || now);
        if (since >= after) see.push({ id, room: room.id, level: "amber", kind: "fridge", icon, title, state: t("open_for", { t: hcDuration(since, lang) }), sub: room.name });
        continue;
      }
      const last = inventory.levels.get(id);
      const work = hcAtWork(st, last, now);
      const watts = hcWatts(st);
      inventory.levels.set(id, work ? (watts >= 4 || !last ? now : last) : 0);
      // At rest: the minutes tell when it is over
      if (work && watts != null && watts < 4) timed = true;
      if (HC_EMPTIED.has(kind)) {
        const flap = hass.states[door];
        const ended = hcToEmpty(inventory.done, id, st, work, flap && { state: flap.state, last_changed: flap.last_changed, binary: door.startsWith("binary_sensor.") }, now);
        if (ended != null) {
          timed = true;
          toEmpty.push(kind);
          see.push({ id, room: room.id, level: "blue", kind: "done", icon, title, state: t("finished"), sub: room.name, act: { id: "emptied", icon: "mdi:check", label: t("emptied") } });
        }
      }
      if (!work) continue;
      run.push(kind);
      show(true);
      const at = end && Date.parse(hass.states[end]?.state);
      running.push({ id, room: room.id, level: "cyan", kind, icon, title, state: at > now ? t("until", { t: hcClock(at, hass, lang) }) : st.attributes.device_class === "power" ? t("running") : hcStateText(hass, st), sub: room.name });
    }

    if (mute(room.dangers, room)) tell("amber", t("silent"));
    const kindOf = (id) => room.blowers.find((f) => f.id === id)?.k;
    const values = (ids) => live(ids).map(([, st]) => Number.parseFloat(st.state)).filter(Number.isFinite);
    const climates = live(room.climates);
    const temps = values(room.temperatures);
    // Those of the thermostats only in a room without a sensor: one that is silent for a while would make it cold at once
    const temp = hcMedian(room.temperatures.length ? temps : climates.map(([, st]) => st.attributes.current_temperature).filter(Number.isFinite));
    const hum = hcMedian(values(room.humidities));
    // The comfort of the rooms people live in: seen in the room, not among what is to see to, or a heat wave would fill it
    if (!outside) {
      const warm = hcComfort(room, "temperature", temp, inventory, config, told, warned, hcFahrenheit(hass, room));
      if (warm === "hot" || (warm && !HC_UNHEATED.has(room.type) && room.place === "house")) {
        draw(warm);
        tell(warm === "hot" ? "amber" : "blue", t(warm));
        feel(room.temperatures, warm === "hot" ? "amber" : "blue", "mdi:thermometer", t(warm), `${hcNumber(temp, lang)}°`);
      }
      const damp = HC_UNHEATED.has(room.type) ? null : hcComfort(room, "humidity", hum, inventory, config, told, warned);
      if (damp) {
        draw(damp);
        const text = `${hcNumber(hum, lang, 0)} % · ${t(damp)}`;
        tell(damp === "humid" ? "blue" : "amber", text);
        feel(room.humidities, damp === "humid" ? "blue" : "amber", "mdi:water-percent", t(damp), `${hcNumber(hum, lang, 0)} %`);
      }
      const loud = Math.max(...values(room.noises), Number.NEGATIVE_INFINITY);
      if (Number.isFinite(loud) && hcComfort(room, "noise", loud, inventory, config, told, warned)) {
        draw("noise");
        tell("amber", `${hcNumber(loud, lang, 0)} dB`);
        feel(room.noises, "amber", "mdi:volume-high", t("lim_noise"), `${hcNumber(loud, lang, 0)} dB`);
      }
      if (locks.some(([, st]) => ["unlocked", "open", "opening", "unlocking"].includes(st.state))) draw("lock");
    }
    // The other alerts of Smart Comfort, in its words. Not what is said already: the air, a window left open
    for (const { kind, as, severity } of alerts) {
      if (as && (air?.kind === as || hcOwnLimits(room, config, HC_LIMITED_BY[as] || as))) continue;
      if (/window|close/.test(kind) && see.some((x) => x.room === room.id && x.kind === "open")) continue;
      const id = inventory.limits.get(room.id);
      const level = { critical: "red", info: "blue" }[severity] || "amber";
      const text = hcStateText(hass, { ...hass.states[id], state: kind });
      see.push({ id, room: room.id, level, kind: `comfort ${kind}`, icon: "mdi:home-thermometer-outline", title: t("view_comfort"), state: text, sub: room.name });
      tell(level, text);
    }
    // Someone known, as they look, else whoever moves there: the one chosen for the room, never a guess from who is home.
    // A robot on its base takes the corner
    const known = people.find((p) => p.room === room.id && p.character !== false);
    if (room.character !== false && (known || (moves(room) && !people.some((p) => p.room === room.id)))) {
      const look = known?.character || room.character;
      draw("motion", { ...(look && { look }), ...(about.get(room.id)?.some((r) => r.how === "base") && { aside: true }) });
    }
    return {
      id: room.id, name: room.name, type: room.type, place: room.place, level: room.level, car: room.car,
      temp: temp == null ? null : `${hcNumber(temp, lang)}°`, degrees: temp, humidity: hum == null ? null : `${hcNumber(hum, lang, 0)} %`,
      lights: lights.length, lit, lamps: room.lamps.slice(0, HC_DRAWN_LAMPS).map(({ id, k }) => ({ k, ...hcGlow(hass.states[id]) })),
      openings: hcOpenings(hass, room), fx, heat: climates.some(([id, st]) => st.attributes.hvac_action === "heating" && !kindOf(id)), alert, felt,
      tv: room.tv === null ? null : tvs.length ? shown : room.tv ? false : null, gear: [...gear].map(([k, on]) => ({ k, on })).sort((a, b) => (a.k < b.k ? -1 : 1)), fans: seen(room.blowers.filter((f) => f.k).map((f) => f.id)).map(([id, st]) => ({ k: kindOf(id), on: hcAirOn(id, st) })),
      robots: about.get(room.id) || [],
      cameras: room.cameras.filter((id) => hass.states[id]).map((id) => hcCameraState(hass, id, inventory.privacy)),
      chip: toEmpty.length ? { level: "blue", icon: HC_APPLIANCES[toEmpty[0]].icon } : atWork.some(([id]) => !place.has(id) || room.place === "attic") ? { level: "cyan", icon: hcRobotIcon(atWork.find(([id]) => !place.has(id) || room.place === "attic")[0]) } : run.length ? { level: "cyan", icon: HC_APPLIANCES[run[0]].icon } : shown ? { level: "violet", icon: "mdi:television" } : playing.length ? { level: "violet", icon: "mdi:music-note" } : null,
    };
  });

  // Where people live: neither the attic, the basement nor the garden, unless there is nothing else
  const measured = rooms.filter((r) => r.place !== "outside" && r.degrees != null);
  const lived = measured.filter((r) => r.place === "house" && r.type !== "garage");
  const inside = (lived.length ? lived : measured).map((r) => r.degrees);
  // Kept to its shown value: a decimal nobody sees is not a change
  for (const r of rooms) delete r.degrees;
  const shades = live(inventory.rooms.flatMap((r) => r.shades));
  // One car: in the first garage
  const garage = signs.car && rooms.find((r) => r.type === "garage");
  if (garage) garage.parked = { how: signs.car.how, battery: signs.car.battery };
  see.push(...brief.see);
  // Who rings does not wait
  const rank = (r) => (r.level === "red" ? 0 : r.kind === "ring" ? 1 : r.level === "amber" ? 2 : 3);
  see.sort((a, b) => rank(a) - rank(b));
  return {
    rooms, people, see, running, timed, signs, counts: brief.counts, more: brief.more,
    today: [...signs.bins.map((b) => ({ id: b.id, level: "green", icon: "mdi:trash-can-outline", title: b.title, state: b.when, sub: "" })), ...brief.today],
    weather: hcWeather(hass, inventory.weather, lang),
    temp: inside.length ? `${hcNumber(inside.reduce((a, b) => a + b, 0) / inside.length, lang)}°` : null,
    lit: rooms.flatMap((r) => r.lit),
    shades: shades.map(([id]) => id),
    closed: shades.length > 0 && shades.every(([, st]) => st.state === "closed"),
  };
};
