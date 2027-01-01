// ── The view « Info »: what is open around the home, what there is to do there, the lunch of the school and the name day ──
// Each comes from one of the ha-* integrations, known by its platform and by the key of its entities, which no language changes.
import { hcClean, hcDays, hcDayText, hcList, hcName, hcNumber, hcTime } from "./helpers.js";
import { hcInstant } from "./views-home.js";

const HA_HOUR = 3600000;
const HA_MOST = { places: 8, fuels: 2, events: 3, films: 3 };
// Over this hour, the lunch to come is the next one
const HA_LUNCH_OVER = 14;
const HA_SHOPS = { bakery: "mdi:baguette", supermarket: "mdi:cart-outline", greengrocer: "mdi:food-apple-outline", butcher: "mdi:food-steak", pharmacy: "mdi:hospital-box-outline", health: "mdi:medical-bag", restaurant: "mdi:silverware-fork-knife", cafe: "mdi:coffee", hairdresser: "mdi:content-cut", clothes: "mdi:tshirt-crew", books: "mdi:book-open-variant", florist: "mdi:flower", hardware: "mdi:hammer-wrench", post: "mdi:email-outline", bank: "mdi:bank", recycling: "mdi:recycle", office: "mdi:briefcase-outline" };
const HA_LOST = new Set(["unavailable", "unknown", ""]);

/** A state that says something, else null. */
export const hiAlive = (hass, id) => (id && hass.states[id] && !HA_LOST.has(hass.states[id].state) ? hass.states[id] : null);

/** What is around, by family. `of`: the entities of a platform in a domain. */
export const hcAroundFound = (hass, of, kept) => {
  const keyed = (ids, key) => ids.filter((id) => hass.entities[id].translation_key === key);
  const cinemas = of("cinema_showtimes");
  const device = (id) => hass.entities[id].device_id;
  const times = new Map(keyed(cinemas, "next_time").map((id) => [device(id), id]));
  const lunch = of("school_canteen");
  return {
    places: kept("nearby", [...of("shop_hours", "binary_sensor"), ...of("pharmacies_france"), ...of("dechetteries_france")], []),
    bathing: kept("nearby", of("baignades_france"), []),
    chargers: kept("nearby", keyed(of("charging_stations_france"), "nearest_free"), []),
    fuels: kept("nearby", keyed(of("carburants_france"), "best_price"), []),
    films: kept("outings", keyed(cinemas, "next_movie").map((id) => [id, times.get(device(id))]).filter(([, time]) => time), []),
    outings: kept("outings", of("sorties_france", "calendar"), []),
    weekend: kept("outings", keyed(of("sorties_france"), "weekend"), []),
    lunch: kept("school", [...keyed(lunch, "today"), ...keyed(lunch, "next")], []),
    saint: kept("saint", keyed(of("saint_of_the_day"), "today")[0] ?? null, null),
  };
};
export const hcAroundIds = (found) => [found.places, found.bathing, found.chargers, found.fuels, found.films.flat(), found.outings, found.weekend, found.lunch, found.saint ?? []].flat();

// "19:30", "Tomorrow 9:00", "Mon 9:00"
const haWhen = (at, now, hass, lang) => {
  const days = hcDays(at, now);
  const hour = hcTime(at, hass, lang);
  return days === 0 ? hour : `${days === 1 ? hcDayText(1, lang) : new Date(at).toLocaleDateString(lang, { weekday: "short", ...(days > 6 ? { day: "numeric", month: "short" } : {}) })} ${hour}`;
};
// Within a sentence: "Opens tomorrow 9:00"
const haWithin = (text, lang) => text.charAt(0).toLocaleLowerCase(lang) + text.slice(1);
// The number and its unit never part
const haFar = (km, lang) => (Number.isFinite(km) ? `${hcNumber(km, lang, 1)}\u00a0km` : "");
const haJoin = (...parts) => parts.filter(Boolean).join(" · ");

// A place, as its integration tells it: `open` is null when its hours say nothing of a day like this one (a public holiday)
const haPlace = (hass, id) => {
  const st = hass.states[id];
  if (!st || st.state === "unavailable") return [];
  const a = st.attributes;
  const own = (icon, name, open, change, card) => [{ id, icon, name: hcClean(name, 40), open, at: change ? hcInstant(change) : Number.NaN, card }];
  const told = { on: true, open: true, off: false, closed: false }[st.state] ?? null;
  if (id.startsWith("binary_sensor.")) return own(HA_SHOPS[a.kind] || "mdi:storefront-outline", hcName(st, id), a.week?.[0]?.unsure ? null : told, a.next_change, { type: "custom:shop-hours-card", shops: [id] });
  if (!Array.isArray(a.locations)) return own("mdi:recycle", hcName(st, id), told, a.next_change, { type: "custom:dechetteries-france-card", entity: id });
  // The nearest open one; none: the first to open; on a day nobody knows of, the nearest
  const near = a.locations.find((p) => p?.status === "open")
    ?? a.locations.filter((p) => p?.status === "closed" && p.next_change).sort((x, y) => hcInstant(x.next_change) - hcInstant(y.next_change))[0]
    ?? a.locations.find((p) => p?.name);
  return near ? own("mdi:hospital-box-outline", near.name, { open: true, closed: false }[near.status] ?? null, near.next_change, { type: "custom:pharmacies-france-card", entity: id }) : [];
};

/** The names of the fuels followed, as their integration writes them ("E10", "Gazole"). */
export const hcFuelNames = (hass) => [...new Set(Object.entries(hass.entities).filter(([, e]) => e.platform === "carburants_france" && e.translation_key === "best_price").map(([id]) => hcClean(hass.states[id]?.attributes.fuel, 12)).filter(Boolean))];
const haFuelKey = (name) => String(name ?? "").trim().toLowerCase();

/** What is open around: the shops, the nearest pharmacy, the recycling centre, a bathing ban, a free charging point, the cheapest fuel. */
export const hcNearby = (hass, { places, bathing, chargers, fuels, own }, { t, lang, now }) => {
  // What is open first, the first to close on top; then the first to open; then those nobody knows of
  const rank = (p) => (p.open ? 0 : p.open === false ? 1 : 2);
  const list = places.flatMap((id) => haPlace(hass, id)).sort((x, y) => rank(x) - rank(y) || (x.at || Infinity) - (y.at || Infinity) || 0);
  const tiles = list.slice(0, HA_MOST.places).map(({ id, icon, name, open, at, card }) => {
    const when = at > now ? haWithin(haWhen(at, now, hass, lang), lang) : "";
    const state = open == null ? t("hours_unsure") : open ? (when ? t("until", { t: when }) : t("open_now")) : when ? t("opens_at", { t: when }) : t("closed_now");
    return { id, icon, level: !open ? "grey" : at - now < HA_HOUR ? "amber" : "green", name, state, entity: id, card };
  });
  const today = new Date(now).toLocaleDateString("sv");
  // A ban is told, never that one may swim: nobody says it
  const banned = bathing.flatMap((id) => hcList(hass.states[id]?.attributes.sites).filter((s) => s?.bulletin && (s.bulletin.flagged || hcList(s.bulletin.notices).some((n) => n.date <= today && (!n.end || n.end >= today)))).slice(0, 2).map((s) => ({ id: `${id}-${s.id}`, icon: "mdi:swim", level: "red", name: hcClean(s.name, 40), state: t("bathing_ban"), entity: id, card: { type: "custom:baignades-card", entity: id } })));
  const points = chargers.flatMap((id) => {
    const a = hiAlive(hass, id)?.attributes;
    return a?.free ? [{ id, icon: "mdi:ev-station", level: "green", name: hcClean(a.name || a.operator || a.address, 40), state: haJoin(t("n_free", { n: a.free }), haFar(Number(hass.states[id].state), lang)), entity: id, card: { type: "custom:charging-stations-card", device: hass.entities[id]?.device_id } }] : [];
  });
  // Those chosen (`info.fuels`), in their order; else the first ones
  const wanted = hcList(own.fuels).map(haFuelKey);
  const fuelOf = (id) => haFuelKey(hass.states[id]?.attributes.fuel);
  const shown = wanted.length ? fuels.filter((id) => wanted.includes(fuelOf(id))).sort((x, y) => wanted.indexOf(fuelOf(x)) - wanted.indexOf(fuelOf(y))) : fuels.slice(0, HA_MOST.fuels);
  const pumps = shown.flatMap((id) => {
    const st = hiAlive(hass, id);
    const a = st?.attributes;
    return st && Number(st.state) > 0 ? [{ id, icon: "mdi:gas-station", level: "blue", name: haJoin(hcClean(a.fuel, 12), `${hcNumber(Number(st.state), lang, 3)}\u00a0€`), state: haJoin(hcClean(a.brand || a.station_name || a.city, 30), haFar(a.distance, lang)), entity: id, card: { type: "custom:carburants-france-card", sort_fuel: fuelOf(id), ...(wanted.length ? { fuels: wanted } : {}) } }] : [];
  });
  const all = [...banned, ...tiles, ...points, ...pumps];
  if (!all.length) return null;
  const open = list.filter((p) => p.open).length;
  const pill = banned.length ? { level: "red", text: t("bathing_ban") } : open ? { level: "green", text: t("open_n", { n: open }) } : list.some((p) => p.open === false) ? { level: "grey", text: t("closed_now") } : null;
  return { pill, sub: haJoin(all[0].name, all[0].state), tiles: all, now: banned.length > 0 };
};

/** What to do: the next outings and the next film of each cinema, by their time. */
export const hcOutings = (hass, { films, outings, weekend }, { t, lang, now, feed }) => {
  const shows = films.flatMap(([id, time]) => {
    const [film, next] = [hiAlive(hass, id), hiAlive(hass, time)];
    const at = next ? hcInstant(next.state) : Number.NaN;
    return film && at > now ? [{ id, entity: id, at, icon: "mdi:movie-open-outline", level: "violet", name: hcClean(film.state, 60), at2: hcClean(hass.devices?.[hass.entities[id]?.device_id]?.name, 30), card: { type: "custom:cinema-showtimes-card" } }] : [];
  }).sort((a, b) => a.at - b.at).slice(0, HA_MOST.films);
  // Until the calendar answers, the next one it publishes
  const own = hcList(feed?.events).filter((e) => outings.includes(e.calendar));
  const told = own.length ? own : outings.map((id) => [id, hiAlive(hass, id)?.attributes]).filter(([, a]) => a?.message && a.start_time).map(([id, a]) => ({ calendar: id, day: !!a.all_day, at: hcInstant(a.start_time), end: hcInstant(a.end_time), title: a.message }));
  const events = told.filter((e) => e.end > now).sort((a, b) => Math.max(a.at, now) - Math.max(b.at, now) || a.end - b.end).slice(0, HA_MOST.events)
    .map((e) => ({ id: `${e.calendar}-${e.at}-${e.title}`, entity: e.calendar, at: e.at, end: e.end, day: e.day, icon: "mdi:map-marker-star-outline", level: "amber", name: hcClean(e.title, 60), card: { type: "custom:sorties-card", place: e.calendar } }));
  const tiles = [...events, ...shows].sort((a, b) => Math.max(a.at, now) - Math.max(b.at, now)).map(({ at, end, day, at2, ...x }) => {
    const when = day ? hcDayText(Math.max(0, hcDays(at, now)), lang) : at > now ? haWhen(at, now, hass, lang) : t("until", { t: haWithin(haWhen(end, now, hass, lang), lang) });
    return { ...x, state: haJoin(when, at2) };
  });
  if (!tiles.length) return null;
  const n = weekend.reduce((sum, id) => sum + (Number(hiAlive(hass, id)?.state) || 0), 0);
  return { pill: n ? { level: "violet", text: t("n_weekend", { n }) } : null, sub: haJoin(tiles[0].name, tiles[0].state), tiles, now: false };
};

/** The tile of the lunch: today's until the early afternoon, then the next one; null without. */
export const hcLunch = (hass, { lunch }, { t, lang, now }) => {
  const meals = lunch.map((id) => [id, hiAlive(hass, id)]).filter(([, st]) => st?.attributes.date).map(([id, st]) => ({ id, st, days: hcDays(st.attributes.date, now) }));
  const meal = meals.filter((m) => m.days > 0 || (m.days === 0 && new Date(now).getHours() < HA_LUNCH_OVER)).sort((a, b) => a.days - b.days)[0];
  if (!meal) return null;
  const day = meal.days < 2 ? hcDayText(meal.days, lang) : new Date(`${meal.st.attributes.date}T12:00:00`).toLocaleDateString(lang, { weekday: "short", ...(meal.days > 6 ? { day: "numeric", month: "short" } : {}) });
  return { id: "lunch", icon: "mdi:silverware-fork-knife", level: "green", name: haJoin(t("lunch"), day), state: hcClean(meal.st.state, 80), entity: meal.id, card: { type: "custom:school-canteen-card" } };
};

/** The name day, and that of tomorrow: a line, which opens its card. */
export const hcNameDay = (hass, { saint }, { t, lang }) => {
  const st = hiAlive(hass, saint);
  if (!st) return null;
  const next = hcList(st.attributes.upcoming)[0]?.label;
  return { line: [hcClean(st.state, 50), next ? `${hcDayText(1, lang)} · ${hcClean(next, 50)}` : ""], title: t("fam_saint"), tiles: [{ id: "today", entity: saint, name: hcClean(st.state, 50), state: "", card: { type: "custom:saint-of-the-day-card" } }], now: false };
};
