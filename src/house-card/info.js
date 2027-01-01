// ── The view « Info »: what comes from outside the house ──
// The weather, the school, the calendars, the parcels, the next buses and trains, the bins, the lists, and what is given to a
// guest (Wero, the Wi-Fi); what is around the home is in info-around.js. Each family is found by itself, but the last one. All it reads is written by others: through `hcEsc`
// where it is drawn (info-view.js).
import { hcClean, hcDays, hcDayText, hcDuration, hcList, hcName, hcNumber, hcPlain, hcSoon, hcStateText, hcTime } from "./helpers.js";
import { hcCollection, hcSignsFound } from "./signs.js";
import { hcInstant } from "./views-home.js";
import { hcAroundFound, hcAroundIds, hcLunch, hcNameDay, hcNearby, hcOutings, hiAlive } from "./info-around.js";

const HI_HOUR = 3600000;
const HI_WEEK = 7;
const HI_MOST = 4;
/** The families, in their order: icon, colour and text. `cards`: those of the config. */
export const HC_INFO = {
  saint: { icon: "mdi:star-four-points-outline", level: "grey", text: "fam_saint" },
  weather: { icon: "mdi:weather-partly-cloudy", level: "amber", text: "ed_weather" },
  school: { icon: "mdi:school", level: "violet", text: "fam_school" },
  agenda: { icon: "mdi:calendar", level: "blue", text: "fam_agenda" },
  outings: { icon: "mdi:ticket-confirmation-outline", level: "violet", text: "fam_outings" },
  parcels: { icon: "mdi:package-variant-closed", level: "cyan", text: "fam_parcels" },
  transport: { icon: "mdi:bus", level: "green", text: "fam_transport" },
  nearby: { icon: "mdi:storefront-outline", level: "green", text: "fam_nearby" },
  bins: { icon: "mdi:trash-can", level: "amber", text: "ed_bins" },
  lists: { icon: "mdi:format-list-checks", level: "blue", text: "fam_lists" },
  share: { icon: "mdi:qrcode", level: "violet", text: "fam_share" },
  cards: { icon: "mdi:card-plus-outline", level: "grey", text: "ed_other_cards" },
};
const hiObject = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
/** The options of the view (`info`), whatever was written there. */
export const hcInfoConfig = (config) => hiObject(config?.info);
/** The order of the families: that of the config, then those it does not name. */
export const hcInfoOrder = (config) => {
  const own = hcList(hcInfoConfig(config).order).filter((id) => Object.hasOwn(HC_INFO, id));
  return [...new Set([...own, ...Object.keys(HC_INFO)])];
};
/** How a family is as the view opens: `hidden`, true, false, or `auto`. */
export const hcInfoShown = (config, id) => {
  const { hide, unfold } = hcInfoConfig(config);
  const to = hiObject(unfold)[id];
  return hcList(hide).includes(id) ? "hidden" : typeof to === "boolean" ? to : "auto";
};

// Someone's calendars: those of the projects and of the services (meals, bins, parcels, holidays) are told elsewhere
const HI_DIARIES = new Set(["local_calendar", "google", "caldav", "remote_calendar", "ms365_calendar", "o365", "office365", "icloud", "icloud3", "nextcloud", "ical", "ics_calendar"]);
// `\b` only knows the Latin letters; the Swedish "lov" at the end of a word alone
const HI_SCHOOL = /vacances|scolaire|school|ferien|vacaciones|vacanze|vakantie|ferie|каникул|διακοπ|prazdnin|skolferie|lov($|[^\p{L}])/iu;
const HI_WARNED = { jaune: "amber", orange: "amber", rouge: "red" };

// Météo-France names its weather after the town; the others say « Home », or the name of the service
const HI_TOWNS = new Set(["meteo_france"]);
/** The town of the home: `city` of the config (`false`: none), else the name of a weather that has it. */
const hiCity = (hass, own, weather) => {
  if (own.city === false) return null;
  if (typeof own.city === "string" && own.city.trim()) return hcClean(own.city, 40);
  return HI_TOWNS.has(hass.entities?.[weather]?.platform) ? hcClean(hcName(hass.states[weather], ""), 40) || null : null;
};

const hiBoards = (hass, ids) => ids.filter((id) => ["departures", "next_departures"].some((k) => Array.isArray(hass.states[id]?.attributes[k])));

/** What each family reads, or null when the view would only repeat the weather and the bins. `ids`: those that may come back. */
export const hcInfoFound = (hass, config, collected) => {
  const own = hcInfoConfig(config);
  const by = new Map();
  for (const [id, e] of Object.entries(hass.entities || {})) {
    if (e.hidden || !hass.states[id]) continue;
    const kind = `${e.platform}|${id.split(".")[0]}`;
    if (!by.has(kind)) by.set(kind, []);
    by.get(kind).push(id);
  }
  const of = (platform, domain = "sensor") => by.get(`${platform}|${domain}`) || [];
  const bins = collected ?? hcSignsFound(hass, { car: false, alarm: false, bins: config.bins }).bins;
  const calendars = [...by].filter(([kind]) => kind.endsWith("|calendar")).flatMap(([kind, ids]) => ids.map((id) => [id, kind.split("|")[0]]));
  const school = calendars.find(([id, platform]) => !["holiday", "workday"].includes(platform) && HI_SCHOOL.test(hcPlain(`${id} ${hcName(hass.states[id], id)}`)))?.[0] ?? null;
  const diaries = own.calendars ? hcList(own.calendars) : calendars.filter(([id, platform]) => HI_DIARIES.has(platform) && id !== school && !bins.includes(id)).map(([id]) => id);
  const todos = own.lists ? hcList(own.lists) : [...by].filter(([kind]) => kind.endsWith("|todo")).flatMap(([, ids]) => ids);
  const stops = [...of("public_transport"), ...of("db_infoscreen")];
  const parcels = of("parcel");
  const weather = config.weather === false ? null : config.weather || Object.keys(hass.states).find((id) => id.startsWith("weather.") && !hass.entities?.[id]?.hidden) || null;
  const alerts = [...of("meteo_france"), ...of("meteoalarm", "binary_sensor")];
  const share = [own.wero, own.wifi].some((v) => Object.keys(hiObject(v)).length);
  // What is hidden is neither read nor asked for
  const kept = (id, v, none) => (hcInfoShown(config, id) === "hidden" ? none : v);
  const found = {
    weather: kept("weather", weather, null),
    alerts: kept("weather", alerts, []),
    city: hiCity(hass, own, weather),
    school: kept("school", school, null),
    holidays: school && kept("school", of("holiday", "calendar")[0] ?? null, null),
    diaries: kept("agenda", diaries, []),
    parcels: kept("parcels", parcels, []),
    stops: kept("transport", stops, []),
    bins: kept("bins", bins, []),
    todos: kept("lists", todos, []),
    ...hcAroundFound(hass, of, kept),
    own,
  };
  const more = found.school || [found.places, found.chargers, found.fuels, found.films, found.outings, found.lunch, found.diaries, found.parcels, found.stops, found.todos, kept("cards", hcList(own.cards), [])].some((l) => l.length) || kept("share", share, false);
  return more ? { ...found, ids: [found.weather, ...found.alerts, found.school, ...found.diaries, ...found.parcels, ...found.stops, ...found.bins, ...found.todos, ...hcAroundIds(found)].filter(Boolean) } : null;
};

const hiToday = (now, lang) => {
  const text = new Date(now).toLocaleDateString(lang, { weekday: "long", day: "numeric", month: "long" });
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// ── The weather ──
const hiAlerts = (hass, ids, t) => ids.flatMap((id) => {
  const st = hiAlive(hass, id);
  if (!st) return [];
  if (id.startsWith("binary_sensor.")) return st.state === "on" ? [{ id, level: /red|extreme/i.test(`${st.attributes.awareness_level} ${st.attributes.severity}`) ? "red" : "amber", name: hcClean(st.attributes.event || st.attributes.headline || t("vigilance")) }] : [];
  const level = HI_WARNED[st.state.toLowerCase()];
  const what = Object.entries(st.attributes).filter(([, v]) => typeof v === "string" && HI_WARNED[v.toLowerCase()]).map(([k]) => k);
  return level && what.length ? [{ id, level, name: hcClean(what.join(", ")) }] : [];
});

const hiWeather = (hass, { weather, alerts, city }, { m, t, lang, now, feed }) => {
  const st = hiAlive(hass, weather);
  if (!st) return null;
  const { apparent_temperature: feels } = st.attributes;
  const { daily = [], hourly = [] } = feed?.forecast || {};
  const degrees = (v) => `${hcNumber(v, lang, 0)}°`;
  const day = daily.find((d) => hcDays(d.datetime, now) === 0);
  const range = day && Number.isFinite(day.temperature) && Number.isFinite(day.templow) ? `↑ ${degrees(day.temperature)} ↓ ${degrees(day.templow)}` : "";
  const text = [m.weather?.temp, hcStateText(hass, st)].filter(Boolean).join(" · ");
  const card = { type: "custom:weather-plus-card", entity: weather };
  const tiles = [{ id: "now", icon: m.weather?.icon || "mdi:thermometer", level: "blue", name: text, state: [Number.isFinite(feels) ? t("feels", { t: degrees(feels) }) : "", range].filter(Boolean).join(" · "), entity: weather, card }];
  // The rain to come, unless it is there already
  const wet = (h) => /rain|pouring|snow|hail/.test(h.condition || "") || h.precipitation > 0.1;
  const next = /rain|pouring|snow|hail/.test(st.state) ? null : hourly.map((h) => ({ ...h, at: hcInstant(h.datetime) })).find((h) => h.at > now && h.at < now + 12 * HI_HOUR && wet(h));
  if (next) tiles.push({ id: "rain", icon: /snow/.test(next.condition) ? "mdi:weather-snowy" : "mdi:weather-pouring", level: "blue", name: t("rain"), state: hcSoon(next.at, now, hass, lang), entity: weather, card });
  const warned = hiAlerts(hass, alerts, t);
  tiles.push(...warned.slice(0, 2).map((a) => ({ id: a.id, icon: "mdi:alert-outline", level: a.level, name: a.name, state: t("vigilance"), entity: a.id })));
  return { pill: warned.length ? { level: warned.some((a) => a.level === "red") ? "red" : "amber", text: t("vigilance") } : null, sub: [city, text, next && `${t("rain")} · ${hcSoon(next.at, now, hass, lang)}`].filter(Boolean).join(" · "), tiles, now: warned.length > 0 || !!next };
};

// ── The school ──
const HI_WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const hiSchool = (hass, { school, holidays, own, lunch }, { t, lang, now, feed }) => {
  const meal = hcLunch(hass, { lunch }, { t, lang, now });
  if (!school || !feed?.events) return meal && { pill: null, sub: `${meal.name} · ${meal.state}`, tiles: [meal], now: false };
  const events = feed.events.filter((e) => e.end > now && hcDays(e.at, now) < 180);
  const breaks = events.filter((e) => e.calendar === school).sort((a, b) => a.at - b.at);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(12, 0, 0, 0);
  const on = (e) => e.at <= tomorrow.getTime() && e.end > tomorrow.getTime();
  const off = breaks.find(on);
  const feast = events.find((e) => e.calendar === holidays && on(e));
  const days = hcList(hiObject(own.options).school?.school_days ?? HI_WEEKDAYS.slice(1, 6));
  const kind = feast ? "feast" : off ? "holidays" : days.includes(HI_WEEKDAYS[tomorrow.getDay()]) ? "school" : "weekend";
  const [icon, text] = { feast: ["mdi:party-popper", hcClean(feast?.title)], holidays: ["mdi:beach", t("day_holidays")], school: ["mdi:school", t("day_school")], weekend: ["mdi:sofa", t("day_weekend")] }[kind];
  const card = { type: "custom:family-day-card" };
  const tiles = [{ id: "tomorrow", icon, level: "violet", name: hcDayText(1, lang), state: text, entity: school, card }];
  const next = breaks.find((e) => e.at <= now) || breaks[0];
  const state = next && (next.at <= now ? t("until", { t: new Date(next.end - 12 * HI_HOUR).toLocaleDateString(lang, { weekday: "short", day: "numeric", month: "short" }) }) : hcDayText(hcDays(next.at, now), lang));
  if (next) tiles.push({ id: "break", icon: "mdi:beach", level: "amber", name: hcClean(next.title), state, entity: school, card });
  if (meal) tiles.push(meal);
  return { pill: { level: "violet", text }, sub: next ? `${hcClean(next.title)} · ${state}` : hcDayText(1, lang), tiles, now: false };
};

// ── The calendars ──
const hiAgenda = (hass, { diaries }, { t, lang, now, feed }) => {
  // Until they answer, the next event each one publishes
  const told = feed?.events ?? diaries.map((id) => [id, hiAlive(hass, id)?.attributes]).filter(([, a]) => a?.message && a.start_time).map(([id, a]) => ({ id, calendar: id, day: !!a.all_day, at: hcInstant(a.start_time), end: hcInstant(a.end_time), title: a.message }));
  const events = told.filter((e) => diaries.includes(e.calendar) && e.end > now && hcDays(e.at, now) < HI_WEEK).sort((a, b) => hcDays(Math.max(a.at, now), now) - hcDays(Math.max(b.at, now), now) || Number(b.day) - Number(a.day) || a.at - b.at);
  if (!events.length) return null;
  const today = events.filter((e) => hcDays(Math.max(e.at, now), now) === 0);
  const when = (e) => {
    const left = Math.ceil((e.at - now) / 60000);
    const hour = e.day ? "" : hcTime(e.at, hass, lang);
    if (hcDays(Math.max(e.at, now), now)) return [hcDayText(hcDays(e.at, now), lang), hour].filter(Boolean).join(" · ");
    return e.day ? hcDayText(0, lang) : left > 0 && left < 60 ? `${hour} · ${hcSoon(e.at, now, hass, lang)}` : hour;
  };
  const card = { type: "custom:calendar-agenda-card", entities: diaries };
  const tiles = events.slice(0, HI_MOST).map((e) => {
    const at = new Date(Math.max(e.at, now));
    return { id: `${e.calendar}-${e.at}-${e.title}`, date: [at.toLocaleDateString(lang, { weekday: "short" }), at.getDate()], level: today.includes(e) ? "blue" : "grey", name: hcClean(e.title), state: when(e), entity: e.calendar, card };
  });
  return { pill: today.length ? { level: "blue", text: t("n_today", { n: today.length }) } : null, sub: `${hcClean(events[0].title)} · ${when(events[0])}`, tiles, now: today.length > 0 };
};

// ── The parcels ──
// By the status code of Parcel, the most pressing first
const HI_PARCELS = { 4: ["p_out", "mdi:truck-delivery", "cyan"], 3: ["p_pickup", "mdi:store", "amber"], 6: ["p_problem", "mdi:package-variant-closed-remove", "red"], 7: ["p_problem", "mdi:package-variant-closed-remove", "red"], 2: ["p_transit", "mdi:package-variant-closed", "grey"], 8: ["p_ready", "mdi:package-variant", "grey"], 5: ["p_ready", "mdi:package-variant", "grey"], 1: ["p_transit", "mdi:package-variant-closed", "grey"] };
const HI_PRESSING = [4, 3, 6, 7, 2, 8, 5, 1];
const hiParcels = (hass, { parcels }, { t, lang, now }) => {
  const list = parcels.flatMap((id) => hcList(hass.states[id]?.attributes.deliveries).filter((d) => HI_PARCELS[d?.status_code]).map((d) => {
    // "2026-12-31 14:00:00" is no date for Safari
    const days = hcDays(d.timestamp_expected ? d.timestamp_expected * 1000 : String(d.date_expected ?? "").trim().replace(" ", "T"), now);
    return { d, id, days: Number.isFinite(days) && days >= 0 ? days : null };
  })).sort((a, b) => HI_PRESSING.indexOf(a.d.status_code) - HI_PRESSING.indexOf(b.d.status_code) || (a.days ?? 99) - (b.days ?? 99));
  if (!list.length) return null;
  const tiles = list.map(({ d, id, days }) => {
    const [text, icon, level] = HI_PARCELS[d.status_code];
    return { id: `${d.carrier_code}-${d.tracking_number}`, icon, level, name: hcClean(d.description || d.carrier_name || d.tracking_number), state: [t(text), d.status_code !== 4 && d.status_code !== 3 && days != null ? hcDayText(days, lang) : ""].filter(Boolean).join(" · "), entity: id, card: { type: "custom:parcel-card", entity: id }, only: { entity: id, number: d.tracking_number } };
  });
  const today = list.filter((p) => p.d.status_code === 4 || p.days === 0).length;
  return { pill: today ? { level: "cyan", text: t("n_today", { n: today }) } : { level: "grey", text: String(list.length) }, sub: `${tiles[0].name} · ${tiles[0].state}`, tiles, now: today > 0 };
};

/** Home Assistant as if one parcel alone was followed: what its tile opens. */
export const hcOnlyParcel = (hass, { entity, number }) => {
  const st = hass.states[entity];
  const deliveries = hcList(st?.attributes.deliveries).filter((d) => d?.tracking_number === number);
  return st ? { ...hass, states: { ...hass.states, [entity]: { ...st, state: String(deliveries.length), attributes: { ...st.attributes, deliveries } } } } : hass;
};

// ── The buses and the trains ──
const HI_COLOR = /^#[0-9a-f]{3,8}$/i;
const hiTrips = (hass, id) => {
  const a = hiAlive(hass, id)?.attributes ?? hass.states[id]?.attributes ?? {};
  return hcList(a.departures ?? a.next_departures).map((d) => {
    if (d?.line_id != null) return { id, at: Date.parse(d.departure), line: String(d.line), to: d.destination, color: d.color, ink: d.text_color, late: d.delay || 0, train: ["train", "rail"].includes(a.mode) };
    if (d?.departure_timestamp) return { id, at: d.departure_timestamp * 1000, line: d.train, to: d.destination, late: d.delay || 0, cancelled: !!d.is_cancelled, platform: d.platform, train: true, board: true };
    return null;
  }).filter((d) => d && Number.isFinite(d.at));
};
const hiTransport = (hass, { stops }, { t, lang, now }) => {
  const seen = new Set();
  const lines = new Map();
  // A stop, and each of its lines, may tell the same bus
  for (const trip of hiBoards(hass, stops).flatMap((id) => hiTrips(hass, id)).filter((d) => d.at > now && d.at < now + 12 * HI_HOUR).sort((a, b) => a.at - b.at)) {
    const key = `${trip.line}|${trip.to}`;
    if (seen.has(`${key}|${trip.at}`)) continue;
    seen.add(`${key}|${trip.at}`);
    lines.set(key, [...(lines.get(key) || []), trip]);
  }
  if (!lines.size) return null;
  const left = (d) => hcDuration(d.at - now, lang);
  const tiles = [...lines].slice(0, HI_MOST).map(([key, [d, then]]) => {
    const far = d.train || d.at - now >= HI_HOUR;
    const late = d.late > 0 ? `+${hcDuration(d.late * 60000, lang)}` : "";
    const state = d.cancelled ? t("tr_cancelled") : (far ? [hcTime(d.at, hass, lang), d.at - now < HI_HOUR && left(d), late] : [left(d), then && then.at - now < HI_HOUR && left(then), late]).filter(Boolean).join(" · ");
    const badge = d.board ? null : { text: hcClean(d.line, 6), color: HI_COLOR.test(d.color) ? d.color : null, ink: HI_COLOR.test(d.ink) ? d.ink : null };
    return { id: key, icon: d.train ? "mdi:train" : "mdi:bus", badge, level: d.cancelled ? "red" : late ? "amber" : "green", name: hcClean(d.board ? `${d.line} · ${d.to}` : d.to), state, entity: d.id, card: d.board ? { type: "custom:train-board-card", entity: d.id } : { type: "custom:public-transport-card", entities: [d.id] } };
  });
  const [first] = [...lines.values()][0];
  const when = first.at - now < HI_HOUR ? left(first) : hcTime(first.at, hass, lang);
  return { pill: { level: tiles[0].level, text: `${hcClean(first.line, 12)} · ${when}` }, sub: tiles.map((x) => x.name).join(", "), tiles, now: first.at - now < HI_HOUR,
    // In the header, places alone would say nothing of what they are
    head: `${hcClean(first.line, 12)} → ${hcClean(first.to, 40)} · ${first.cancelled ? t("tr_cancelled") : when}` };
};

// ── The bins ──
const hiBins = (hass, { bins }, { lang, now }) => {
  const seen = new Set();
  const list = bins.flatMap((id) => hcCollection(hass, id, now)).filter((c) => c.days >= 0 && c.days < 60).sort((a, b) => a.days - b.days).filter((c) => !seen.has(c.title) && seen.add(c.title)).slice(0, HI_MOST);
  if (!list.length) return null;
  const tiles = list.map((c) => ({ id: c.title, icon: "mdi:trash-can", level: c.days < 2 ? "amber" : "grey", name: hcClean(c.title), state: hcDayText(c.days, lang), entity: c.id, card: { type: "custom:waste-card", entities: bins } }));
  return { pill: { level: tiles[0].level, text: tiles[0].state }, sub: tiles.filter((_, i) => list[i].days === list[0].days).map((x) => x.name).join(", "), tiles, now: list[0].days === 0 };
};

// ── The lists ──
const hiLists = (hass, { todos }, { t, feed, tile }) => {
  const list = todos.map((id) => ({ id, st: hiAlive(hass, id), n: Number(hiAlive(hass, id)?.state) })).filter((x) => x.n > 0 || (tile === `lists:${x.id}` && x.st)); // the last thing ticked must not close the list
  if (!list.length) return null;
  const names = (x) => hcList(feed?.items?.[x.id]).map((s) => hcClean(s, 40));
  const tiles = list.map((x) => {
    const [a, b] = names(x);
    return { id: x.id, icon: "mdi:format-list-checks", level: "blue", name: hcName(x.st, x.id), state: a ? `${[a, b].filter(Boolean).join(", ")}${x.n > 2 ? ` +${x.n - 2}` : ""}` : t("to_do", { n: x.n }), entity: x.id, card: { type: "custom:todo-card", entities: [x.id], entity: x.id } };
  });
  return { pill: { level: "blue", text: t("to_do", { n: list.reduce((sum, x) => sum + x.n, 0) }) }, sub: tiles.map((x) => x.name).join(", "), tiles, now: false };
};

// ── For a guest: their code shows full screen, large enough for a phone ──
const hiShare = (_, { own }, { t }) => {
  const wero = hiObject(own.wero);
  const wifi = hiObject(own.wifi);
  const tiles = [
    wero.url && { id: "wero", icon: "mdi:qrcode", level: "amber", name: "Wero", state: t("pay_me"), full: true, card: { qr_size: 280, ...wero, type: "custom:wero-card" } },
    (wifi.ssid || wifi.ssid_entity) && { id: "wifi", icon: "mdi:wifi", level: "blue", name: hcClean(wifi.title || "Wi-Fi"), state: wifi.ssid && !wifi.ssid_entity ? hcClean(wifi.ssid) : t("join_wifi"), full: true, card: { qr_size: 280, ...wifi, type: "custom:wifi-qr-card" } },
  ].filter(Boolean);
  return tiles.length ? { pill: null, sub: tiles.map((x) => x.name).join(" · "), tiles, now: false } : null;
};

const HI_READERS = { saint: hcNameDay, outings: hcOutings, nearby: hcNearby, weather: hiWeather, school: hiSchool, agenda: hiAgenda, parcels: hiParcels, transport: hiTransport, bins: hiBins, lists: hiLists, share: hiShare };

/** The view, worded. A family with nothing to say is left out. */
export const hcInfoRead = (hass, own, ctx) => {
  const config = { info: own.own };
  const options = hiObject(own.own.options);
  const families = hcInfoOrder(config).flatMap((id) => {
    const shown = hcInfoShown(config, id);
    if (shown === "hidden") return [];
    if (id === "cards") return hcList(own.own.cards).length ? [{ id, cards: hcList(own.own.cards) }] : [];
    const read = HI_READERS[id](hass, own, ctx);
    if (!read) return [];
    // Without its own header: the family has one. What the config says of the card goes last
    const card = (c) => c && { ...c, illustration: false, show_title: false, ...hiObject(options[id]), type: c.type, ...(ctx.language ? { language: ctx.language } : {}) };
    return [{ id, line: read.line, icon: HC_INFO[id].icon, level: HC_INFO[id].level, title: ctx.t(HC_INFO[id].text), pill: read.pill, sub: read.sub, head: read.head ?? read.sub, unfolded: shown === "auto" ? read.now : shown, auto: shown === "auto", urgent: read.now, tiles: read.tiles.map((x) => ({ ...x, id: `${id}:${x.id}`, card: card(x.card) })) }];
  });
  const urgent = families.filter((f) => f.urgent && f.id !== "weather").slice(0, 2);
  const told = urgent.length ? urgent : families.filter((f) => f.sub).slice(0, 1);
  // The town first, unless the weather says it already
  const under = [told.some((f) => f.id === "weather") ? null : own.city, ...told.map((f) => f.head)].filter(Boolean).join(" · ");
  return { pill: { level: "blue", text: hiToday(ctx.now, ctx.lang) }, under, rows: [], says: new Map(), timed: true, families };
};
