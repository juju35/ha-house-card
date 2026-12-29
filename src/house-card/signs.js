// ── The signs of the drawing: the car, the bins, the alarm ──
// Found by themselves (hcSignsFound, with the inventory), or named in the config (`car`, `bins`, `alarm`; `false`: none).
import { hcClean, hcDays, hcDayText, hcList, hcName, hcNumber, hcPlain, hcStateText } from "./helpers.js";

const HC_NO_STATE = new Set(["unavailable", "unknown", ""]);
const hcAlive = (hass, id) => (id && hass.states[id] && !HC_NO_STATE.has(hass.states[id].state) ? hass.states[id] : null);
// `\b` only knows the Latin letters
const HC_BIN_WORDS = /(^|[^\p{L}])(waste|trash|garbage|rubbish|recycling|bins?|poubelles?|dechets?|ordures|\p{L}*mull|abfall|afval|vuilnis|basura|rifiuti|spazzatura|odpady?|smieci|gunoi|affald|skrald|sopor|avfall|hulladek|atkritum\p{L}*|мусор|отпадъци|сміття|смеце|σκουπιδ\p{L}*)($|[^\p{L}])/u;
// The plug or the charge of a car, whatever its integration words it
const HC_CHARGING = /^(on|charging|charge_in_progress|en_charge)$/i;
const HC_PLUGGED = /^(on|plugged|plugged_in|connected|charge_ended|waiting_for_a_planned_charge|energy_flap_opened)$/i;

// A car: a device with an odometer. Its tracker says where it is, its battery and its plug how it is.
const hcCarFound = (hass, config) => {
  if (config.car === false) return null;
  if (config.car && typeof config.car === "object") return config.car;
  const devices = new Map();
  for (const [id, e] of Object.entries(hass.entities || {})) {
    if (!e.device_id || e.hidden || e.platform === "mobile_app" || !hass.states[id]) continue;
    if (!devices.has(e.device_id)) devices.set(e.device_id, []);
    devices.get(e.device_id).push([id, hass.states[id]]);
  }
  const odometer = ([id, st]) => id.startsWith("sensor.") && st.attributes.device_class === "distance" && String(st.attributes.state_class).startsWith("total") && /km|mi/.test(st.attributes.unit_of_measurement);
  const wanted = typeof config.car === "string" ? hass.entities?.[config.car]?.device_id : null;
  const list = wanted ? devices.get(wanted) : [...devices.values()].find((own) => own.some(odometer) && own.some(([id, st]) => id.startsWith("device_tracker.") || st.attributes.device_class === "battery"));
  if (!list) return null;
  const pick = (test) => list.find(([id, st]) => test(id, st.attributes.device_class))?.[0];
  return {
    tracker: pick((id) => id.startsWith("device_tracker.")),
    battery: pick((id, dc) => id.startsWith("sensor.") && dc === "battery"),
    charging: pick((id, dc) => id.startsWith("binary_sensor.") && dc === "battery_charging") || pick((id) => /^sensor\..*(charge_state|charging_state|etat_de_charge|etat_charge)$/.test(id)),
    plug: pick((id, dc) => id.startsWith("binary_sensor.") && dc === "plug") || pick((id) => /^sensor\..*(plug_state|etat_de_la_prise)$/.test(id)),
  };
};

const hcBinsFound = (hass, config) => {
  if (config.bins === false) return [];
  if (config.bins) return hcList(config.bins);
  const ids = Object.keys(hass.states).filter((id) => /^(sensor|calendar)\./.test(id) && !hass.entities?.[id]?.hidden);
  const own = ids.filter((id) => hass.entities?.[id]?.platform === "waste_collection_schedule");
  if (own.length) return own;
  return ids.filter((id) => (id.startsWith("calendar.") || ["date", "timestamp"].includes(hass.states[id].attributes.device_class)) && HC_BIN_WORDS.test(hcPlain(`${id} ${hass.states[id].attributes.friendly_name || ""}`)));
};

export const hcSignsFound = (hass, config) => ({
  car: hcCarFound(hass, config),
  bins: hcBinsFound(hass, config),
  alarm: config.alarm === false ? null : config.alarm || Object.keys(hass.states).find((id) => id.startsWith("alarm_control_panel.") && !hass.entities?.[id]?.hidden) || null,
});
export const hcSignsIds = ({ car, bins, alarm }) => [...Object.values(car || {}), ...bins, alarm].filter((id) => typeof id === "string");

const hcCarRead = (hass, car, lang) => {
  if (!car) return null;
  const { state } = hcAlive(hass, car.tracker) || {};
  const level = Number.parseFloat(hcAlive(hass, car.battery)?.state);
  const is = (id, test) => test.test(hcAlive(hass, id)?.state ?? "-");
  const how = state && state !== "home" ? "away" : is(car.charging, HC_CHARGING) ? "charging" : is(car.plug, HC_PLUGGED) ? "plugged" : "home";
  return { how, battery: Number.isFinite(level) ? `${hcNumber(level, lang, 0)} %` : null, id: [car.tracker, car.battery, car.charging].find((id) => hass.states[id]) ?? null };
};

// The next collection an entity tells: its day, from today, and what is collected
export const hcCollection = (hass, id, now) => {
  const st = hcAlive(hass, id);
  if (!st) return [];
  const a = st.attributes;
  const name = hcName(st, id);
  // Counted from the day the state was written: "in 1 days", read past midnight, is today
  const written = Math.min(0, hcDays(Date.parse(st.last_updated) || now, now));
  if (id.startsWith("calendar.")) return a.start_time && a.message ? [{ id, days: hcDays(a.start_time, now), title: a.message }] : [];
  if (Array.isArray(a.upcoming)) return a.upcoming.filter((c) => c?.date).map((c) => ({ id, days: hcDays(c.date, now), title: hcList(c.types || c.type).join(", ") || name }));
  const worded = st.state.match(/^(.*\S)\s+in\s+(\d+)\s+days?$/i);
  if (worded) return [{ id, days: written + Number(worded[2]), title: worded[1] }];
  if (Number.isFinite(a.daysTo)) return [{ id, days: written + a.daysTo, title: Number.isFinite(Number(st.state)) ? name : st.state }];
  if (/^\d+$/.test(st.state) && a.unit_of_measurement) return [{ id, days: written + Number(st.state), title: name }];
  if (/^\d{4}-\d\d-\d\d/.test(st.state)) return [{ id, days: hcDays(st.state, now), title: name }];
  // Waste Collection Schedule, a day by attribute
  return Object.entries(a).filter(([k]) => /^\d{4}-\d\d-\d\d$/.test(k)).map(([k, v]) => ({ id, days: hcDays(k, now), title: String(v) }));
};

const HC_ALARMS = { triggered: "red", pending: "amber", arming: "amber", disarming: "amber", disarmed: "grey" };
/** What the drawing shows: the car, the bins to take out (collected today or tomorrow), the alarm. */
export const hcSignsRead = (hass, { car, bins, alarm }, { lang, now }) => {
  const seen = new Set();
  const out = bins.flatMap((id) => hcCollection(hass, id, now)).filter((c) => c.days === 0 || c.days === 1).sort((a, b) => a.days - b.days).filter((c) => !seen.has(c.title) && seen.add(c.title));
  const st = hcAlive(hass, alarm);
  return {
    car: hcCarRead(hass, car, lang),
    bins: out.slice(0, 3).map((c) => ({ id: c.id, title: hcClean(c.title), when: hcDayText(c.days, lang) })),
    alarm: st ? { id: alarm, state: st.state, level: HC_ALARMS[st.state] || "green", title: hcName(st, alarm), text: hcStateText(hass, st) } : null,
  };
};
