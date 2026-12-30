// ── The appliances ──
// Home Assistant has no kind of entity for them: they are known by the name of their device, and at work by the state of
// their sensor (the word differs with the maker), or by the power they draw.
import { hcFolded, hcPlain } from "./helpers.js";

export const HC_APPLIANCES = {
  washer: { icon: "mdi:washing-machine", re: /wash(er|ing machine)|lave linge|machine a laver|waschmaschine|lavatrice|lavadora|wasmachine|maquina de lavar roupa|pralk|vaskemaskine|tvattmaskin|mosogep|prack|pralni|masina de spalat|стиральн|пральн|перальн|πλυντηριο ρουχων/ },
  dryer: { icon: "mdi:tumble-dryer", re: /dryer|seche linge|trockner|asciugatrice|secadora|droger|suszark|torretumbler|torktumlare|susick|сушильн|στεγνωτηριο/ },
  dishwasher: { icon: "mdi:dishwasher", re: /dish ?washer|lave vaisselle|geschirrspul|spulmaschine|lavastoviglie|lavavajillas|vaatwasser|lava louca|zmywark|opvaskemaskine|diskmaskin|mosogatogep|mycka|umyvack|pomivaln|посудомо|πλυντηριο πιατων/ },
  microwave: { icon: "mdi:microwave", re: /microwave|micro ondes?|mikrowelle|microonde|microondas|magnetron|mikrofal|mikrovln|микроволн/ },
  hob: { icon: "mdi:pot-steam", re: /\bhob\b|cooktop|stovetop|plaques? (de cuisson|a? ?induction)|table de cuisson|induktion|kochfeld|piano cottura|placa de coccion|kookplaat|plyta grzewcza|варочн/ },
  oven: { icon: "mdi:stove", re: /\boven\b|(^|sensor )four\b|backofen|\bforno\b|\bhorno\b|piekarnik|\bovn\b|\bugn\b|trouba|\brura\b|духов/ },
  coffee: { icon: "mdi:coffee-maker", re: /coffee|cafetiere|machine a cafe|kaffee|cafetera|macchina del caffe|koffie|espresso|kaffe/ },
  fridge: { icon: "mdi:fridge-alert", re: /fridge|refrigerat|frigo|freezer|congelat|kuhlschrank|gefrier|nevera|koelkast|vriezer|geladeira|lodowk|zamrazar|\bkyl(skap)?\b|холодильник|морозил/ },
};
// Tested in this order: a dishwasher is not a washer
const HC_ORDER = ["dishwasher", "dryer", "washer", "microwave", "hob", "oven", "coffee", "fridge"];
export const hcAppliance = (...names) => {
  const words = names.map(hcPlain).join(" ");
  return HC_ORDER.find((k) => HC_APPLIANCES[k].re.test(words)) || null;
};

const HC_STATE_ID = /(operation|machine|appliance|job|current|run|wash\w*|dry\w*|oven|cycle|program\w*)? ?(state|status|etat|statut)$/;
const HC_AT_WORK = /^(run|running.*|in use|in progress|on|active|wash.*|rins.*|spin.*|soak.*|dry.*|cool.*|cook.*|bak.*|brew.*|heat.*|preheat.*|steam.*|en marche|en cours|lavage|sechage)$/;
/** What an entity tells of its appliance: its "state", its "power", its "end", or nothing. */
export const hcGearRole = (id, st, key) => {
  const domain = id.slice(0, id.indexOf("."));
  const { device_class: dc } = st.attributes;
  const words = `${hcFolded(id.slice(id.indexOf(".") + 1))}`;
  if (domain === "binary_sensor") return dc === "running" ? "state" : null;
  if (domain !== "sensor" || /door|porte|lock|child|wi ?fi|connect|network|remote|filter|error|firmware|update/.test(words)) return null;
  if (dc === "power") return "power";
  if (dc === "timestamp") return /finish|completion|end|fin\b|remaining|ende|fertig/.test(`${words} ${hcFolded(key)}`) ? "end" : null;
  return (!dc || dc === "enum") && !st.attributes.unit_of_measurement && (HC_STATE_ID.test(words) || HC_STATE_ID.test(hcFolded(key))) ? "state" : null;
};
/** Is it at work? `last`: when it last was, by its power. From 10 W it is, until five minutes under 4: a machine rests between two phases. */
export const hcWatts = (st) => (st.attributes.device_class === "power" ? Number.parseFloat(st.state) * (st.attributes.unit_of_measurement === "kW" ? 1000 : 1) : null);
export const hcAtWork = (st, last = 0, now = 0) => {
  const watts = hcWatts(st);
  if (watts != null) return watts >= 10 || (!!last && (watts >= 4 || now - last < 300000));
  return HC_AT_WORK.test(hcFolded(st.state.split(".").at(-1)));
};

// Over, by the word of its state. A machine by its power is over when it stops drawing
const HC_OVER = /^(finish(ed)?|complete(d)?|program ended|cycle (finished|complete)|end(ed)?|done|termine|fini)$/;
export const hcEnded = (st) => HC_OVER.test(hcFolded(st.state.split(".").at(-1)));
/** What is to empty once it is over. */
export const HC_EMPTIED = new Set(["washer", "dryer", "dishwasher"]);
/** The door of an appliance, or false. */
export const hcGearDoor = (id, st) => {
  const words = hcPlain(id.slice(id.indexOf(".") + 1));
  if (id.startsWith("binary_sensor.")) return st.attributes.device_class === "door" || (!st.attributes.device_class && /door|porte$/.test(words));
  return id.startsWith("sensor.") && /(door|porte|tur|puerta|porta|deur|drzwi)( state| status| etat)?$/.test(words) && !/child|lock|alarm|verrou/.test(words);
};
const HC_RUN = 300000;
const HC_FORGET = 12 * 3600000;
const HC_FORGET_BLIND = 3 * 3600000;
/**
 * A machine to empty: since when, or null. `memory` keeps by machine since when it runs and when it ended; `door`: the state of
 * its door, which is opened to empty it. Without a door, it is forgotten after three hours.
 */
export const hcToEmpty = (memory, id, st, work, door, now) => {
  const own = memory.get(id) || {};
  // Stopped for a moment: neither at work nor over
  if (/paus|delay|waiting/.test(hcFolded(st.state))) return null;
  const since = Date.parse(st.last_changed) || now;
  if (work) {
    memory.set(id, { since: own.since ?? (st.attributes.device_class === "power" ? now : since) });
    return null;
  }
  const opened = !!door && ["on", "open", "opened"].includes(hcFolded(door.state));
  let at = own.at ?? null;
  // It ran for a while: a machine turned on then off is not over
  if (at == null && own.since != null) at = (st.attributes.device_class === "power" ? now : since) - own.since >= HC_RUN ? (st.attributes.device_class === "power" ? now : since) : null;
  if (at == null && hcEnded(st)) at = own.emptied >= since ? null : since;
  const emptied = at != null && (opened || (door && door.binary && Date.parse(door.last_changed) > at) || now - at > (door ? HC_FORGET : HC_FORGET_BLIND));
  if (at == null || emptied) {
    if (memory.has(id) || emptied) memory.set(id, { emptied: emptied ? Math.max(at, since) : own.emptied });
    return null;
  }
  memory.set(id, { at, emptied: own.emptied });
  return at;
};

// A wet-dry vacuum (Roborock's F25, Dyad…) has no entity of its kind, only sensors: it is known by the one of its state, and what that one can say
const HC_WET_AT_WORK = /^(washing|mop_washing|dusting_mode|self_clean_\w+)$/;
export const hcWetVacuum = (id, st) => id.startsWith("sensor.") && !!st?.attributes.options?.includes?.("self_clean_cleaning");
/** The sensor of what is wrong with it, known the same way. */
export const hcWetFault = (id, st) => id.startsWith("sensor.") && !!st?.attributes.options?.includes?.("dirty_tank_full");
/** Is this robot, or this wet-dry vacuum, at work? */
export const hcRobotAtWork = (id, st) => (hcWetVacuum(id, st) ? HC_WET_AT_WORK.test(st.state) : ["cleaning", "returning", "mowing"].includes(st.state));
export const hcRobotIcon = (id) => (id.startsWith("lawn_mower.") ? "mdi:robot-mower" : id.startsWith("sensor.") ? "mdi:vacuum" : "mdi:robot-vacuum");
/** Its name: that of the device for a wet-dry vacuum, whose sensor is named after its state. */
export const hcRobotName = (hass, id, st, name) => {
  const device = hcWetVacuum(id, st) ? hass.devices?.[hass.entities?.[id]?.device_id] : null;
  return device?.name_by_user || device?.name || name;
};
