// ── The views of the security and of the family ──
// Security Panel and Family Panel publish no sensor. The first is told from what the card knows of the rooms already; the
// second gives its inventory (feeds.js): which entity is which, for whom.
import { hcCameras } from "./cameras.js";
import { hcClean, hcClock, hcDays, hcDuration, hcName, hcNumber, hcStateText } from "./helpers.js";

const HC_OFF = new Set(["unavailable", "unknown"]);
const HC_RECENT = 12 * 3600000;

/** The cameras of the home, one a device, with their room; `fixes`: `entities` of the config. */
export const hcCamerasFound = (hass, roomOf, fixes = {}) => {
  const ids = Object.entries(hass.entities || {}).filter(([id, e]) => id.startsWith("camera.") && hass.states[id] && !(fixes[id] === "hidden" || fixes[id]?.hidden) && (fixes[id] || !(e.hidden || e.entity_category))).map(([id]) => id);
  return hcCameras(hass, ids, (id) => !!fixes[id]).map((id) => ({ id, room: fixes[id]?.room ?? roomOf(hass, id) }));
};

const hcOpen = (id, st) => (id.startsWith("cover.") ? st.state !== "closed" : st.state === "on");
const HC_LOOSE_LOCKS = new Set(["unlocked", "open", "opening", "unlocking", "jammed"]);
const HC_WATCHING = new Set(["streaming", "recording"]);
export const hcSecurityView = (hass, { cameras }, { m, rooms, loose, t, lang, now }) => {
  const live = (ids) => ids.map((id) => [id, hass.states[id]]).filter(([, st]) => st && !HC_OFF.has(st.state));
  const since = (st) => now - (Date.parse(st.last_changed) || now);
  const says = new Map();
  const opened = [];
  const unlocked = [];
  const locked = [];
  const alerts = [];
  const recent = [];
  let detectors = live(loose).length;
  let closed = 0;
  for (const [id, st] of live(loose)) if (st.state === "on") alerts.push({ id, level: "red", icon: "mdi:alert", title: hcName(st, id), state: hcStateText(hass, st), sub: "" });
  for (const room of rooms) {
    const openings = live([...room.openings, ...room.doors, ...room.panels]);
    const open = openings.filter(([id, st]) => hcOpen(id, st));
    closed += openings.length - open.length;
    for (const [id, st] of open) opened.push({ id, room: room.id, level: "amber", icon: "mdi:window-open-variant", title: hcName(st, id), state: t("open_for", { t: hcDuration(since(st), lang) }), sub: room.name });
    const locks = live(room.locks);
    for (const [id, st] of locks) {
      const free = HC_LOOSE_LOCKS.has(st.state);
      (free ? unlocked : locked).push({ id, room: room.id, level: st.state === "jammed" ? "red" : free ? "amber" : "green", icon: free ? "mdi:lock-open-variant" : "mdi:lock", title: hcName(st, id), state: hcStateText(hass, st), sub: room.name, ...(st.state === "unlocked" ? { act: { id: "lock", icon: "mdi:lock-outline", label: t("lock") } } : {}) });
    }
    const dangers = live(room.dangers);
    detectors += dangers.length;
    const rings = dangers.filter(([, st]) => st.state === "on");
    for (const [id, st] of rings) alerts.push({ id, room: room.id, level: "red", icon: "mdi:alert", title: hcName(st, id), state: hcStateText(hass, st), sub: room.name });
    const motion = live(room.motion);
    for (const [id, st] of [...openings, ...motion]) if (since(st) < HC_RECENT && !open.some(([o]) => o === id)) recent.push({ since: since(st), id, room: room.id, level: st.state === "on" ? "blue" : "grey", icon: motion.some(([k]) => k === id) ? "mdi:motion-sensor" : "mdi:door", title: hcName(st, id), state: hcClock(now - since(st), hass, lang), sub: hcStateText(hass, st) });
    const camera = cameras.find((c) => c.room === room.id);
    const watching = camera && HC_WATCHING.has(hass.states[camera.id]?.state);
    const moves = motion.some(([, st]) => st.state === "on");
    const free = locks.find(([, st]) => HC_LOOSE_LOCKS.has(st.state));
    const alert = rings.length ? hcStateText(hass, rings[0][1]) : open.length ? t("open_for", { t: hcDuration(Math.max(...open.map(([, st]) => since(st))), lang) }) : free ? hcStateText(hass, free[1]) : null;
    const level = rings.length ? "red" : alert ? "amber" : openings.length || locks.length ? "green" : "grey";
    says.set(room.id, {
      level, alert, wash: level === "grey" ? null : level, value: !alert && openings.length ? hcStateText(hass, openings[0][1]) : null,
      chip: moves ? { level: "blue", icon: "mdi:motion-sensor" } : camera ? { level: watching ? "red" : "grey", icon: "mdi:cctv" } : null,
    });
  }
  const { alarm } = m.signs;
  const worst = alarm?.level === "red" || alerts.length ? "red" : opened.length || unlocked.length ? "amber" : "green";
  return {
    pill: { level: worst, text: alarm?.level === "red" ? alarm.text : alerts.length ? alerts[0].state : opened.length ? t("open_n", { n: opened.length }) : unlocked.length ? unlocked[0].state : closed ? t("all_closed") : t("all_clear") },
    under: [alarm?.text, (unlocked[0] || locked[0]) && `${(unlocked[0] || locked[0]).title} · ${(unlocked[0] || locked[0]).state}`].filter(Boolean).join(" · "),
    timed: opened.length > 0,
    rows: [
      ...(alarm ? [{ id: alarm.id, level: alarm.level, icon: { red: "mdi:alarm-light", grey: "mdi:shield-off-outline" }[alarm.level] || "mdi:shield-lock", title: alarm.title, state: alarm.text }] : []),
      ...alerts, ...opened, ...unlocked, ...locked,
      ...cameras.slice(0, 6).map(({ id, room }) => {
        const st = hass.states[id];
        return st && { id, level: HC_WATCHING.has(st.state) ? "green" : "grey", icon: "mdi:cctv", title: hcName(st, id), state: hcStateText(hass, st), sub: rooms.find((r) => r.id === room)?.name ?? "" };
      }).filter(Boolean),
      ...(detectors && !alerts.length ? [{ id: "detectors", go: "security", level: "green", icon: "mdi:smoke-detector-variant", title: t("detectors", { n: detectors }), state: t("all_clear") }] : []),
    ],
    none: t("all_clear"),
    more: recent.length ? { title: t("last_hours"), rows: recent.sort((a, b) => a.since - b.since).slice(0, 5).map(({ since: _, ...r }) => ({ ...r, id: `r-${r.id}`, entity: r.id, room: null })) } : null,
    guarded: alarm?.level === "green",
    says,
  };
};

// ── Family ──
const hcAliveOf = (hass, id) => (id && hass.states[id] && !HC_OFF.has(hass.states[id].state) ? hass.states[id] : null);
const hcCountOf = (st) => {
  const n = Number.parseInt(st?.state, 10);
  return Number.isFinite(n) ? n : 0;
};
const hcListOf = (st, ...keys) => keys.flatMap((k) => (Array.isArray(st?.attributes[k]) ? st.attributes[k] : [])).filter((x) => x && typeof x === "object");
// "2026-12-19 08:00" as an instant: Safari reads no date with a space before its time
export const hcInstant = (v) => Date.parse(String(v || "").replace(/^(\d{4}-\d{2}-\d{2}) (\d)/, "$1T$2"));
/** What a child has to do, read the same whatever the school's integration. */
const hcChild = (hass, child, now) => {
  const own = child.school?.entities || {};
  const s = (role) => hcAliveOf(hass, own[role]);
  // The words of ENT ONE are those of every child of the account
  const words = Array.isArray(s("to_sign")?.attributes.words) && child.school.child_id ? s("to_sign").attributes.words.filter((w) => String(w?.child_id ?? "") === String(child.school.child_id) && !w.signed).length : hcCountOf(s("to_sign"));
  const lessons = [s("lessons_tomorrow"), s("lessons_next_day")].flatMap((st) => hcListOf(st, "lessons", "Emploi du temps")).filter((l) => l.canceled !== true && l.is_annule !== true).map((l) => hcInstant(l.start_at || l.start)).filter((at) => hcDays(at, now) === 1);
  const homework = s("homework");
  const left = homework?.attributes["A faire"];
  const screen = hcAliveOf(hass, child.family_link?.entities?.remaining_time);
  const unit = String(screen?.attributes.unit_of_measurement || "min").toLowerCase();
  const rest = Number.parseFloat(screen?.state) * (unit.startsWith("h") ? 3600000 : unit === "s" ? 1000 : 60000);
  return { id: String(child.id), name: hcClean(child.name, 30), sign: words + hcCountOf(s("documents_to_sign")), homework: Number.isFinite(Number(left ?? Number.NaN)) ? Number(left) : hcCountOf(homework), school: lessons.length ? Math.min(...lessons) : null, screen: Number.isFinite(rest) ? rest : null };
};
const hcChildren = (hass, inventory, now) => (Array.isArray(inventory?.children) ? inventory.children : []).map((c) => hcChild(hass, c, now));
/** The entities the family is read from, to hear of them. */
export const hcFamilyIds = (inventory) => [...(inventory?.children || []).flatMap((c) => [...Object.values(c.school?.entities || {}), ...Object.values(c.family_link?.entities || {})]), ...(inventory?.chores || [])].filter((id) => typeof id === "string");
/** What is to sign, for the house itself. */
export const hcToSign = (hass, inventory, { t, now }) => hcChildren(hass, inventory, now).filter((c) => c.sign).map((c) => ({ id: `sign-${c.id}`, go: "family", kind: "sign", level: "blue", icon: "mdi:pen", title: t("note_to_sign"), state: c.name, sub: "" }));

const HC_KITCHENS = ["kitchen", "open_plan", "dining", "living"];
export const hcFamilyView = (hass, _, { m, rooms, t, tn, lang, now, feed }) => {
  const { inventory, events = [], vote } = feed || {};
  const kids = hcChildren(hass, inventory, now);
  const away = m.people.filter((p) => !p.home);
  const plans = events.filter((e) => !(e.end <= now)).map((e) => ({ id: `e-${e.id}`, entity: e.calendar, at: e.day ? null : e.at, meal: e.meal, level: e.meal ? "amber" : "blue", icon: e.meal ? "mdi:silverware-fork-knife" : "mdi:calendar", title: hcClean(e.title), state: e.day ? t("today") : hcClock(e.at, hass, lang), sub: e.meal ? "" : hcClean(hcName(hass.states[e.calendar], ""), 40) }));
  const ballot = vote && !vote.ended && Array.isArray(vote.counts) ? vote : null;
  const lead = ballot && Math.max(...ballot.counts);
  const from = new Date(now).setMinutes(0, 0, 0);
  const marks = plans.filter((p) => p.at && p.at > from && p.at < from + 8 * 3600000);
  const says = new Map();
  const meal = plans.find((p) => p.meal && p.at);
  const table = meal && HC_KITCHENS.map((type) => rooms.find((r) => r.type === type)).find(Boolean);
  if (table) says.set(table.id, { chip: { level: "amber", icon: meal.icon, text: meal.state } });
  for (const p of m.people) if (p.home && p.room) says.set(p.room, { ...says.get(p.room), wash: "green" });
  const back = away.find((p) => p.eta);
  return {
    pill: m.people.length ? { level: away.length ? "blue" : "green", text: t("home_count", { n: m.people.length - away.length, total: m.people.length }) } : null,
    under: back ? `${back.name} · ${back.place}` : plans.length ? `${plans[0].title} · ${plans[0].state}` : t("nothing_planned"),
    timed: plans.length > 0,
    line: marks.length ? { hours: [0, 2, 4, 6, 8].map((h) => hcClock(from + h * 3600000, hass, lang)), marks: marks.slice(0, 8).map((p) => ({ at: Math.round(((p.at - from) / (8 * 3600000)) * 100), icon: p.icon, level: p.level })) } : null,
    rows: [
      ...plans.slice(0, 6).map(({ at: _at, meal: _meal, ...p }) => p),
      ...m.signs.bins.map((b) => ({ id: b.id, level: "green", icon: "mdi:trash-can-outline", title: b.title, state: b.when })),
      ...kids.map((c) => {
        const told = [c.sign && t("to_sign", { n: c.sign }), c.homework && t("homework_n", { n: c.homework }), c.school && t("school_tomorrow", { t: hcClock(c.school, hass, lang) }), c.screen != null && t("screen_left", { t: hcDuration(c.screen, lang) })].filter(Boolean);
        return told.length && { id: `c-${c.id}`, go: "family", level: c.sign ? "blue" : "violet", icon: c.sign ? "mdi:pen" : "mdi:school", title: c.name, state: told[0], sub: told.slice(1).join(" · ") };
      }).filter(Boolean),
      ...(ballot ? [{ id: "vote", go: "family", level: "violet", icon: "mdi:vote", title: hcClean(ballot.question), state: lead ? hcClean(ballot.choices[ballot.counts.indexOf(lead)], 40) : t("vote_open"), sub: `${hcNumber(ballot.counts.reduce((a, b) => a + b, 0), lang, 0)} / ${hcNumber(ballot.total || 0, lang, 0)}` }] : []),
      ...(inventory?.chores || []).map((id) => [id, hcAliveOf(hass, id)]).filter(([, st]) => hcCountOf(st)).slice(0, 3).map(([id, st]) => ({ id, level: "amber", icon: "mdi:broom", title: hcName(st, id), state: tn("to_see_to", hcCountOf(st)), sub: "" })),
    ],
    none: t("nothing_planned"),
    coming: away.slice(0, 3).map((p) => p.id),
    says,
  };
};
/** The events of the day of the calendars, and the meals: `{ [calendar]: { events } }`, as Home Assistant answers. */
export const hcEvents = (answer, inventory) => {
  const meals = new Set(inventory?.meals || []);
  return Object.entries(answer || {}).flatMap(([calendar, { events = [] } = {}]) => events.map((e, i) => {
    const day = !String(e.start).includes("T");
    return { id: `${calendar}-${i}`, calendar, meal: meals.has(calendar), day, at: hcInstant(day ? `${e.start}T00:00` : e.start), end: hcInstant(day ? `${e.end}T00:00` : e.end), title: e.summary };
  })).filter((e) => e.title && Number.isFinite(e.at)).sort((a, b) => Number(a.day) - Number(b.day) || a.at - b.at);
};
