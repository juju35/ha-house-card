// ── The views: the same house told by the other projects ──
// Each one shows when its project is there (hcViewsFound, with the inventory), and reads what it publishes: its sensors, and
// for the energy the flow of Energy Hub (feeds.js). A view gives its header, its list, and what each room says.
import { hcInfoFound, hcInfoRead } from "./info.js";
import { hcClean, hcClock, hcDays, hcDayText, hcDuration, hcName, hcNumber, hcPlain, hcSoon, hcStateText } from "./helpers.js";
import { hcDevicesFound, hcExpected, hcNetworkView } from "./views-network.js";
import { hcCamerasFound, hcFamilyView, hcSecurityView, hcToSign } from "./views-home.js";

/** In the order of the bar; `bell`: opened by the bell of the header; `foot`: a line under the lists. `domain`: a project without entities. */
export const HC_VIEWS = {
  info: { icon: "mdi:information-variant" },
  comfort: { icon: "mdi:thermometer", platform: "smart_comfort", project: "Smart Comfort", path: "smart-comfort" },
  security: { icon: "mdi:shield-home", domain: "security_panel", project: "Security", path: "security-panel" },
  energy: { icon: "mdi:lightning-bolt", platform: "energy_hub", project: "Energy Hub", path: "energy-hub" },
  family: { icon: "mdi:account-group", domain: "family_panel", project: "Family", path: "family" },
  rules: { icon: "mdi:home-automation", platform: "house_rules", project: "House Rules", path: "house-rules" },
  network: { icon: "mdi:lan", domain: "network_panel", project: "Network", path: "network" },
  upkeep: { icon: "mdi:wrench-clock", platform: "maintenance", project: "Maintenance", path: "home-maintenance" },
  notify: { icon: "mdi:bell", platform: "notify_hub", project: "Notify Hub", path: "notify-hub", bell: true },
  starter: { icon: "mdi:rocket-launch-outline", platform: "starter", project: "Starter", path: "starter", foot: true },
};
const HC_LOST = new Set(["unavailable", "unknown"]);
const HC_HOUR = 3600000;
const HC_ROWS = 6;
// What a room draws to be tinted, in watts: some, then a lot
const HC_DRAWS = [300, 1000];

const hcRoomOf = (hass, id) => {
  const e = hass.entities?.[id];
  const device = hass.devices?.[e?.device_id];
  return e?.area_id ?? device?.area_id ?? hass.devices?.[device?.parent_device_id]?.area_id ?? null;
};
const hcMost = (list) => {
  const n = new Map();
  for (const v of list) if (v) n.set(v, (n.get(v) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};

// The rooms of Smart Comfort are its own: the one of the house is where its devices are, else the one of the same name.
const hcComfortFound = (hass, ids, rooms) => {
  const attributes = (id) => hass.states[id]?.attributes || {};
  const own = ids.filter((id) => attributes(id).room_id != null && attributes(id).devices);
  if (!own.length) return null;
  const known = new Set(rooms.map((r) => r.id));
  const scores = ids.filter((id) => id.startsWith("sensor.") && attributes(id).unit_of_measurement === "%");
  const names = own.map((id) => attributes(id).room_name).sort((a, b) => String(b).length - String(a).length);
  const nameOf = (id) => names.find((n) => hcPlain(attributes(id).friendly_name).includes(hcPlain(n)));
  return {
    alerts: ids.find((id) => Array.isArray(attributes(id).alerts) && Array.isArray(attributes(id).holds)) ?? null,
    rooms: own.map((id) => {
      const a = attributes(id);
      const named = rooms.find((r) => hcPlain(r.name) === hcPlain(a.room_name))?.id;
      const area = named ?? hcMost([...Object.keys(a.devices), ...Object.keys(a.lights || {})].map((e) => hcRoomOf(hass, e)).filter((r) => known.has(r)));
      return { id, area: area ?? null, name: a.room_name, score: scores.find((s) => nameOf(s) === a.room_name) ?? null };
    }),
  };
};

/** The sensor of Smart Comfort that gives the limits of each room, by the room of the house. */
export const hcLimitsFound = (hass, rooms) => {
  const ids = Object.keys(hass.entities || {}).filter((id) => hass.entities[id].platform === "smart_comfort" && hass.states[id]);
  return new Map((hcComfortFound(hass, ids, rooms)?.rooms || []).filter((r) => r.area).map((r) => [r.area, r.id]));
};

/** The projects installed, with the sensors read. `config.views`: `false` for none, or the list of those wanted. */
export const hcViewsFound = (hass, config, rooms, bins) => {
  if (config.views === false) return {};
  const wanted = Array.isArray(config.views) ? new Set(config.views) : null;
  const by = new Map();
  for (const [id, e] of Object.entries(hass.entities || {})) {
    if (!by.has(e.platform)) by.set(e.platform, []);
    by.get(e.platform).push(id);
  }
  const has = (key) => (id) => hass.states[id]?.attributes[key] !== undefined;
  const found = {};
  for (const [view, { platform, domain, path }] of Object.entries(HC_VIEWS)) {
    if (view === "info") {
      const info = !wanted || wanted.has(view) ? hcInfoFound(hass, config, bins) : null;
      if (info) found.info = info;
      continue;
    }
    // Without entities, the project is told by its integration and by its panel: some users are kept from it
    const ids = domain ? (hass.config?.components || []).includes(domain) && (!hass.panels || !!hass.panels[path]) : by.get(platform);
    if (!ids || (wanted && !wanted.has(view))) continue;
    const own = {
      comfort: () => hcComfortFound(hass, ids, rooms),
      security: () => ({ cameras: hcCamerasFound(hass, hcRoomOf, config.entities) }),
      family: () => ({}),
      network: () => ({ devices: hcDevicesFound(hass, hcRoomOf), expected: hcExpected(hass, config) }),
      energy: () => ({ saved: ids.find((id) => hass.entities[id].translation_key === "savings_today") ?? null }),
      rules: () => {
        const rules = ids.filter(has("rule_type"));
        const alerts = ids.find(has("house_rules_alerts")) ?? null;
        return rules.length || alerts ? { rules, alerts, timers: ids.find(has("timers")) ?? null } : null;
      },
      upkeep: () => {
        const list = ids.find(has("maintenance"));
        return list ? { list } : null;
      },
      notify: () => {
        const list = ids.find(has("notify_hub"));
        return list ? { list } : null;
      },
      starter: () => {
        const list = ids.find((id) => hass.entities[id].translation_key === "recommended");
        return list ? { list } : null;
      },
    }[view]();
    if (own) found[view] = own;
  }
  // What each one reads. `always`: for the house itself, whatever the view
  const watched = {
    info: found.info?.ids || [],
    comfort: found.comfort ? [found.comfort.alerts, ...found.comfort.rooms.flatMap((r) => [r.id, r.score])] : [],
    network: (found.network?.devices || []).flatMap((d) => d.ids),
    security: (found.security?.cameras || []).map((c) => c.id),
    energy: found.energy ? [found.energy.saved, ...rooms.flatMap((r) => r.powers)] : [],
    rules: found.rules ? [...found.rules.rules, found.rules.timers] : [],
  };
  const always = [found.rules?.alerts, ...(found.rules?.rules || []).filter(has("next_at")), found.upkeep?.list, found.notify?.list, found.starter?.list];
  return {
    found,
    watched: Object.fromEntries(Object.entries(watched).map(([k, ids]) => [k, new Set(ids.filter(Boolean))])),
    always: always.filter(Boolean),
    // A sensor back from "unavailable" has its attributes again: all is looked for again
    hinged: Object.values(HC_VIEWS).flatMap(({ platform }) => by.get(platform) || []),
  };
};

// ── Comfort ──
const hcComfortView = (hass, { alerts, rooms }, { m, t, lang, now, feed }) => {
  const fahrenheit = /F$/.test(hass.config?.unit_system?.temperature || "");
  // Smart Comfort works in °C
  const degrees = (c) => (Number.isFinite(c) ? `${hcNumber(fahrenheit ? c * 1.8 + 32 : c, lang)}°` : null);
  const list = rooms.map((r) => {
    const st = hass.states[r.id];
    if (!st || HC_LOST.has(st.state)) return null;
    const a = st.attributes;
    const score = Number.parseFloat(hass.states[r.score]?.state);
    const troubled = st.state !== "ok" && (a.alerts || []).length > 0;
    return { ...r, a, troubled, text: hcStateText(hass, st), score: Number.isFinite(score) ? Math.round(score) : null, annex: !!a.is_annex };
  }).filter(Boolean);
  const scored = list.filter((r) => r.score != null && !r.annex);
  const mean = scored.length ? Math.round(scored.reduce((sum, r) => sum + r.score, 0) / scored.length) : null;
  const hums = list.filter((r) => !r.annex).map((r) => r.a.humidity).filter(Number.isFinite);
  const outside = degrees(hass.states[alerts]?.attributes.outdoor_temperature) ?? m.weather?.temp ?? null;
  const level = (r) => (r.troubled ? "amber" : r.score == null ? "grey" : r.score >= 75 ? "green" : r.score >= 50 ? "blue" : "amber");
  const percent = (r) => (r.score == null ? "" : t("comfort_n", { n: r.score }));
  const air = (r) => [degrees(r.a.temperature), Number.isFinite(r.a.humidity) ? `${hcNumber(r.a.humidity, lang, 0)} %` : null].filter(Boolean).join(" · ");
  const troubled = list.filter((r) => r.troubled);
  const heating = list.filter((r) => !r.troubled && r.a.heating_now && Number.isFinite(r.a.setpoint));
  const others = list.filter((r) => !troubled.includes(r) && !heating.includes(r) && r.score != null).sort((a, b) => a.score - b.score);
  const since = (r) => {
    const own = (hass.states[alerts]?.attributes.alerts || []).find((e) => e.room === r.a.room_id);
    return own ? hcDuration(now - Date.parse(own.since), lang) : "";
  };
  const says = new Map();
  for (const r of list) {
    if (!r.area) continue;
    const setpoint = r.a.heating_now ? degrees(r.a.setpoint) : null;
    says.set(r.area, { level: level(r), wash: r.annex && !r.troubled ? null : level(r), alert: r.troubled ? r.text : null, chip: setpoint && { level: "amber", icon: "mdi:radiator", text: setpoint } });
  }
  return {
    pill: { level: mean == null ? "grey" : mean >= 75 ? "green" : "amber", text: mean == null ? "" : t("comfort_n", { n: mean }) },
    under: troubled.length ? `${troubled[0].name} · ${troubled[0].text}` : t("all_clear"),
    timed: troubled.length > 0,
    figures: [
      m.temp && ["amber", "mdi:home-thermometer-outline", m.temp, t("inside")],
      outside && ["blue", "mdi:tree-outline", outside, t("outside")],
      hums.length && ["cyan", "mdi:water-percent", `${hcNumber(hums.reduce((a, b) => a + b, 0) / hums.length, lang, 0)} %`, t("humidity")],
      mean != null && ["green", "mdi:leaf", `${mean} %`, t("view_comfort")],
    ].filter(Boolean),
    chart: feed?.chart ?? null,
    rows: [
      ...troubled.map((r) => ({ id: r.id, room: r.area, level: "amber", icon: "mdi:alert-circle-outline", title: r.name, state: r.text, sub: [since(r), air(r)].filter(Boolean).join(" · ") })),
      ...heating.map((r) => ({ id: r.id, room: r.area, level: "amber", icon: "mdi:radiator", title: r.name, state: t("heating_to", { t: degrees(r.a.setpoint) }), sub: [air(r), percent(r)].filter(Boolean).join(" · ") })),
      ...others.map((r) => ({ id: r.id, room: r.area, level: level(r), icon: "mdi:thermometer", title: r.name, state: percent(r), sub: air(r) })),
    ].slice(0, 8),
    says,
  };
};

// ── Energy ──
export const hcPower = (watts, lang) => (Math.abs(watts) >= 995 ? `${hcNumber(watts / 1000, lang)} kW` : `${hcNumber(watts, lang, 0)} W`);
// What a room draws: one sensor a device, the highest, or a plug that measures twice would count twice
const hcRoomPower = (hass, room) => {
  const devices = new Map();
  for (const id of room.powers) {
    const st = hass.states[id];
    const watts = Number.parseFloat(st?.state) * (st?.attributes.unit_of_measurement === "kW" ? 1000 : 1);
    if (!Number.isFinite(watts) || watts < 0) continue;
    const e = hass.entities?.[id];
    const key = e?.device_id || id;
    const device = hass.devices?.[e?.device_id];
    if (watts >= (devices.get(key)?.watts ?? 0)) devices.set(key, { id, watts, name: device?.name_by_user || device?.name || hcName(st, id) });
  }
  const list = [...devices.values()].sort((a, b) => b.watts - a.watts);
  return { known: list.length > 0, watts: list.reduce((sum, d) => sum + d.watts, 0), top: list[0] };
};
const hcEnergyView = (hass, { saved }, { m, rooms, t, lang, feed }) => {
  const d = feed?.data;
  const live = d?.live || {};
  const w = (kw) => (Number.isFinite(kw) ? kw * 1000 : null);
  const [solar, home, grid] = [live.pv_kw, live.load_kw, live.grid_kw].map(w);
  const soc = d?.batteries?.fleet?.soc;
  const drawing = grid != null && grid > 50;
  const sunny = solar != null && solar > 50;
  const source = !d ? null : drawing && !(sunny && solar >= grid) ? ["grey", "on_grid"] : sunny ? ["green", "on_sun"] : soc != null && !drawing ? ["green", "on_battery"] : ["grey", "on_grid"];
  const says = new Map();
  const used = [];
  for (const room of rooms) {
    const { known, watts, top } = hcRoomPower(hass, room);
    if (!known) continue;
    const high = watts >= HC_DRAWS[0];
    says.set(room.id, { value: hcPower(watts, lang), level: high ? "amber" : "grey", wash: watts >= HC_DRAWS[1] ? "strong" : high ? "amber" : null, flow: high ? (watts >= HC_DRAWS[1] ? 2 : 1) : 0 });
    if (watts >= 20) used.push({ watts, row: { id: top.id, room: room.id, level: high ? "amber" : "blue", icon: "mdi:flash", title: room.name, state: hcPower(watts, lang), sub: hcClean(top.name, 40) } });
  }
  used.sort((a, b) => b.watts - a.watts);
  const { car } = m.signs;
  const gain = hass.states[saved];
  const share = d?.today?.self_consumption;
  return {
    pill: source && { level: source[0], text: t(source[1]) },
    under: grid == null ? "" : grid < -50 ? t("to_grid", { p: hcPower(-grid, lang) }) : t("from_grid", { p: hcPower(Math.max(0, grid), lang) }),
    // The view draws the wires, the battery with its charge, and the sun on the roof
    battery: Number.isFinite(soc) ? Math.round(soc / 10) * 10 : null,
    figures: [
      solar != null && ["amber", "mdi:solar-power-variant", hcPower(solar, lang), t("solar")],
      home != null && ["blue", "mdi:home-lightning-bolt-outline", hcPower(home, lang), t("title")],
      Number.isFinite(soc) && ["green", "mdi:home-battery-outline", `${hcNumber(soc, lang, 0)} %`, t("battery")],
      grid != null && ["grey", "mdi:transmission-tower", hcPower(Math.abs(grid), lang), t("grid")],
    ].filter(Boolean),
    chart: feed?.chart ?? null,
    rows: [
      ...(car?.how === "charging" ? [{ id: car.id, level: "green", icon: "mdi:car-electric", title: t("car"), state: t("charging"), sub: car.battery || "" }] : []),
      ...used.slice(0, HC_ROWS).map((u) => u.row),
      ...(gain && !HC_LOST.has(gain.state) ? [{ id: saved, level: "green", icon: "mdi:piggy-bank-outline", title: t("saved_today"), state: hcStateText(hass, gain), sub: Number.isFinite(share) ? t("self_used", { n: hcNumber(share * 100, lang, 0) }) : "" }] : []),
    ],
    says,
  };
};

// ── Rules ──
const HC_RULE_ICONS = { light: "mdi:lightbulb-off-outline", cover: "mdi:window-shutter", fan: "mdi:fan-off", climate: "mdi:radiator-off" };
/** What House Rules will do, the soonest first: its timers, and the next move of its shutters. */
const hcPlanned = (hass, { rules, timers }, now) => {
  const out = [];
  for (const timer of hass.states[timers]?.attributes.timers || []) {
    if (!(timer.ends * 1000 > now)) continue;
    out.push({ id: timer.entity_id, at: timer.ends * 1000, icon: HC_RULE_ICONS[String(timer.entity_id).split(".")[0]] || "mdi:power-plug-off-outline", level: "amber", title: timer.name, room: hcRoomOf(hass, timer.entity_id) });
  }
  for (const id of rules) {
    const st = hass.states[id];
    const a = st?.attributes || {};
    const at = Date.parse(a.next_at);
    if (!(at > now) || a.blocked_by || ["disabled", "snoozed"].includes(st.state)) continue;
    const covers = (a.covers || []).filter((c) => !c.paused).map((c) => c.entity_id);
    out.push({ id, at, icon: /open/.test(a.next) ? "mdi:window-shutter-open" : "mdi:window-shutter", level: "blue", title: hcName(hass.devices?.[hass.entities?.[id]?.device_id] && { attributes: { friendly_name: hass.devices[hass.entities[id].device_id].name } }, hcName(st, id)), room: hcMost(covers.map((c) => hcRoomOf(hass, c))), rooms: covers.map((c) => hcRoomOf(hass, c)) });
  }
  return out.sort((a, b) => a.at - b.at);
};
const hcRulesView = (hass, found, { rooms, t, tn, lang, now }) => {
  const alerts = hass.states[found.alerts]?.attributes.house_rules_alerts || [];
  const states = found.rules.map((id) => [id, hass.states[id]]).filter(([, st]) => st && !HC_LOST.has(st.state));
  const planned = hcPlanned(hass, found, now);
  const done = states.map(([id, st]) => ({ id, st, at: st.attributes.last_run * 1000 })).filter((r) => r.at && hcDays(r.at, now) === 0 && r.at <= now).sort((a, b) => b.at - a.at);
  const named = (id) => rooms.find((r) => r.id === id)?.name ?? "";
  const nameOf = (id, st) => hass.devices?.[hass.entities?.[id]?.device_id]?.name || hcName(st, id);
  const says = new Map();
  for (const p of planned) for (const room of p.rooms || [p.room]) if (room && !says.has(room)) says.set(room, { wash: "blue", chip: { level: p.level, icon: p.icon, text: p.at - now < HC_HOUR ? hcDuration(p.at - now + 59999, lang) : hcClock(p.at, hass, lang) } });
  const from = new Date(now).setMinutes(0, 0, 0);
  return {
    pill: alerts.length ? { level: "amber", text: tn("to_see_to", alerts.length) } : { level: "green", text: t("active_rules", { n: states.filter(([, st]) => st.state !== "disabled").length }) },
    under: planned.length ? `${planned[0].title} · ${hcSoon(planned[0].at, now, hass, lang)}` : t("nothing_planned"),
    timed: planned.length > 0,
    line: planned.length ? { hours: [0, 2, 4, 6, 8].map((h) => hcClock(from + h * HC_HOUR, hass, lang)), marks: planned.filter((p) => p.at < from + 8 * HC_HOUR).slice(0, 8).map((p) => ({ at: Math.round(((p.at - from) / (8 * HC_HOUR)) * 100), icon: p.icon, level: p.level })) } : null,
    rows: [
      ...alerts.map((a) => ({ id: found.rules.find((id) => hass.states[id]?.attributes.rule_id === a.id) ?? found.alerts, level: "amber", icon: "mdi:alert-circle-outline", title: a.name, state: hcClean(a.detail) || t("running") })),
      ...planned.slice(0, HC_ROWS).map((p) => ({ id: p.id, room: p.room, level: p.level, icon: p.icon, title: p.title, state: hcSoon(p.at, now, hass, lang), sub: named(p.room) })),
    ],
    none: t("nothing_planned"),
    more: done.length ? { title: t("lately"), rows: done.slice(0, 4).map(({ id, st, at }) => ({ id, level: "grey", icon: "mdi:check", title: nameOf(id, st), state: hcClock(at, hass, lang), sub: hcClean(st.attributes.detail, 60) })) } : null,
    says,
    alerts: alerts.length,
    planned,
  };
};

// ── Upkeep ──
const HC_CARE_ICONS = { vacuum: "mdi:robot-vacuum", purifier: "mdi:air-purifier", printer: "mdi:printer", safety: "mdi:shield-check", home: "mdi:home", garden: "mdi:tree", vehicle: "mdi:car", other: "mdi:wrench" };
const hcCare = (hass, item, { rooms, t, lang }) => {
  const room = item.source ? hcRoomOf(hass, item.source) : null;
  const when = Number.isFinite(item.days_left) ? hcDayText(item.days_left, lang) : Number.isFinite(item.percent) ? `${hcNumber(item.percent, lang, 0)} %` : "";
  return {
    id: item.id, go: "upkeep", room, entity: item.source || null, level: { overdue: "amber", soon: "amber" }[item.status] || "green",
    icon: item.icon || HC_CARE_ICONS[item.category] || HC_CARE_ICONS.other, title: hcClean(item.name), state: when || t("up_to_date"), sub: rooms.find((r) => r.id === room)?.name ?? "",
    // A consumable is replaced, then its device is told: from its project
    ...(item.kind === "task" && item.status !== "ok" ? { act: { id: "done", icon: "mdi:check", label: t("mark_done") } } : {}),
  };
};
const hcItems = (hass, { list }) => (hass.states[list]?.attributes.items || []).filter((i) => i?.status && i.status !== "unavailable");
const hcUpkeepView = (hass, found, ctx) => {
  const { t, tn } = ctx;
  const items = hcItems(hass, found);
  const due = items.filter((i) => i.status !== "ok").map((i) => hcCare(hass, i, ctx));
  const next = items.filter((i) => i.status === "ok").map((i) => hcCare(hass, i, ctx));
  const says = new Map();
  for (const row of due) if (row.room && !says.has(row.room)) says.set(row.room, { level: "amber", wash: "amber", alert: row.title });
  return {
    pill: due.length ? { level: "amber", text: tn("to_see_to", due.length) } : { level: "green", text: t("up_to_date") },
    under: [...due, ...next].slice(0, 1).map((r) => `${r.title} · ${r.state}`)[0] ?? "",
    rows: [...due, ...next].slice(0, 8),
    none: t("up_to_date"),
    says,
  };
};

// ── Notifications ──
const HC_WAITS = new Set(["grouped", "held"]);
const HC_SENT_ICONS = { critical: ["red", "mdi:bell-ring"], alert: ["amber", "mdi:bell-alert-outline"], digest: ["grey", "mdi:bell-outline"] };
const hcNotifyView = (hass, { list }, { t, tn, lang, now }) => {
  const a = hass.states[list]?.attributes || {};
  const row = (e) => {
    const [level, icon] = HC_SENT_ICONS[e.priority] || ["blue", "mdi:bell-outline"];
    const at = Date.parse(e.time);
    const waits = e.status === "pending";
    return { id: `n-${e.id}`, notice: e.id, go: "notify", level: waits ? "red" : level, icon, title: hcClean(e.title || e.message), state: hcDays(at, now) === 0 ? hcClock(at, hass, lang) : hcDayText(hcDays(at, now), lang), sub: [e.title ? hcClean(e.message) : "", hcClean(e.source, 40)].filter(Boolean).join(" · "), ...(waits ? { act: { id: "seen", icon: "mdi:check", label: t("acknowledge") } } : {}) };
  };
  const recent = a.recent || [];
  const held = recent.filter((e) => HC_WAITS.has(e.status));
  const pending = Number.parseInt(hass.states[list]?.state, 10) || 0;
  const quiet = Array.isArray(a.quiet_hours) ? `${t("quiet_hours")} · ${a.quiet_hours.join(" – ")}` : "";
  const digest = a.next_digest ? t("next_digest", { t: a.next_digest }) : "";
  return {
    pill: pending ? { level: "red", text: tn("to_see_to", pending) } : a.quiet ? { level: "violet", text: t("quiet_hours") } : { level: "green", text: t("all_clear") },
    under: a.quiet ? quiet : digest || quiet,
    rows: recent.filter((e) => !HC_WAITS.has(e.status)).slice(0, HC_ROWS).map(row),
    none: t("no_notice"),
    more: held.length ? { title: digest || t("quiet_hours"), rows: held.slice(0, 4).map(row) } : null,
    says: new Map(),
  };
};

const HC_READERS = { info: hcInfoRead, comfort: hcComfortView, security: hcSecurityView, family: hcFamilyView, network: hcNetworkView, energy: hcEnergyView, rules: hcRulesView, upkeep: hcUpkeepView, notify: hcNotifyView };
/** The view shown, worded: `says` what each room tells, by its id. */
export const hcViewRead = (view, hass, inventory, ctx) => {
  const own = inventory.views.found?.[view];
  if (!own) return null;
  const { says, planned: _, ...read } = HC_READERS[view](hass, own, { ...ctx, rooms: inventory.rooms, loose: inventory.loose });
  return { id: view, ...read, says: Object.fromEntries(says) };
};

/** What the projects add to the house itself: what is to see to, what comes today, and the counts of the bar. */
export const hcViewsBrief = (hass, inventory, { rooms, t, lang, now, family }) => {
  const found = inventory.views.found || {};
  const ctx = { rooms, t, lang };
  const see = [];
  const today = [];
  const counts = {};
  if (found.upkeep) {
    const due = hcItems(hass, found.upkeep).filter((i) => i.status !== "ok");
    counts.upkeep = due.length;
    // Late, or in the week: the rest waits in its view
    see.push(...due.filter((i) => i.status === "overdue" || (i.days_left ?? 0) <= 7).slice(0, 3).map((i) => ({ ...hcCare(hass, i, ctx), kind: "upkeep" })));
  }
  if (found.rules) {
    counts.rules = (hass.states[found.rules.alerts]?.attributes.house_rules_alerts || []).length;
    const covers = hcPlanned(hass, { rules: found.rules.rules }, now).filter((p) => hcDays(p.at, now) === 0);
    today.push(...covers.slice(0, 2).map((p) => ({ id: p.id, level: p.level, icon: p.icon, title: p.title, state: hcSoon(p.at, now, hass, lang), sub: "" })));
  }
  if (found.family) {
    const notes = hcToSign(hass, family, { t, now });
    counts.family = notes.length;
    see.push(...notes.slice(0, 3));
  }
  // Open or unlocked, whatever the time: the view tells more
  if (found.security) counts.security = rooms.reduce((n, r) => n + [...r.openings, ...r.panels].filter((id) => hass.states[id]?.state === "on").length + r.doors.filter((id) => ["open", "opening"].includes(hass.states[id]?.state)).length + r.locks.filter((id) => ["unlocked", "jammed"].includes(hass.states[id]?.state)).length, 0);
  if (found.notify) counts.notify = Number.parseInt(hass.states[found.notify.list]?.state, 10) || 0;
  const top = hass.states[found.starter?.list]?.attributes.projects;
  const more = Array.isArray(top) && top.length ? [{ id: "starter", go: "starter", level: "violet", icon: "mdi:puzzle-plus-outline", title: t("suggested", { n: Number.parseInt(hass.states[found.starter.list].state, 10) || top.length }), state: top.slice(0, 3).map((p) => hcClean(p?.title ?? p?.slug ?? p, 40)).join(", "), sub: "" }] : [];
  return { see, today, more, counts, timed: today.length > 0 };
};
