// The signs of the drawing and the views, read from the sample home.
import assert from "node:assert/strict";
import { test } from "node:test";
import { hcViewRead } from "../src/house-card/views.js";
import { hcEvents, hcFamilyIds } from "../src/house-card/views-home.js";
import { hcChanged } from "../src/house-card/model.js";
import { HC_I18N } from "../src/house-card/i18n/hc-i18n.js";
import { hcPluralKey, hcT } from "../src/house-card/helpers.js";
import { makeHass, now, read, update } from "./home.mjs";

const t = (key, vars) => hcT(HC_I18N, "en", key, vars);
const view = (id, hass, { config = {}, feed = null } = {}) => {
  const { inventory, ...m } = read(hass, config);
  return hcViewRead(id, hass, inventory, { m, lang: "en", t, tn: (base, n) => t(hcPluralKey(HC_I18N, "en", base, n), { n }), now, feed });
};
const signs = (options, config) => read(makeHass({ projects: true, ...options }), config).signs;

test("the car: away, charging, at rest; found by itself, never a phone", () => {
  assert.deepEqual(["charging", "home", "away"].map((car) => signs({ car }).car.how), ["charging", "home", "away"]);
  assert.equal(signs({}).car.battery, "64 %");
  assert.equal(signs({}, { car: false }).car, null);
  assert.equal(signs({}, { car: "sensor.car_battery" }).car.how, "charging");
  assert.equal(signs({}, { car: { tracker: "person.robin" } }).car.how, "away");
  const phone = makeHass({ projects: true });
  for (const e of Object.values(phone.entities)) if (e.device_id === "car") e.platform = "mobile_app";
  assert.equal(read(phone).signs.car, null);
  const { rooms } = read(makeHass({ projects: true, car: "away" }));
  assert.deepEqual(rooms.filter((r) => r.parked).map((r) => [r.id, r.parked.how]), [["garage", "away"]]);
});

test("the bins: collected today or tomorrow, whatever the way it is told", () => {
  const day = (n) => new Date(now + n * 864e5).toISOString().slice(0, 10);
  const next = (state, attributes = {}, id = "sensor.recycling") => {
    const hass = makeHass({ projects: true });
    hass.states[id] = { entity_id: id, state, attributes, last_updated: new Date(now).toISOString() };
    return read(hass, { bins: id }).signs.bins.map((b) => [b.title, b.when]);
  };
  assert.deepEqual(next("Recycling, Glass in 1 days"), [["Recycling, Glass", "Tomorrow"]]);
  assert.deepEqual(next("Recycling in 4 days"), []);
  assert.deepEqual(next(day(0), { friendly_name: "Bins", device_class: "date" }), [["Bins", "Today"]]);
  assert.deepEqual(next("1", { friendly_name: "Bins", unit_of_measurement: "days" }), [["Bins", "Tomorrow"]]);
  assert.deepEqual(next("Paper", { daysTo: 1 }), [["Paper", "Tomorrow"]]);
  assert.deepEqual(next("on", { [day(1)]: "Glass", [day(9)]: "Paper" }), [["Glass", "Tomorrow"]]);
  assert.deepEqual(next("off", { message: "Paper", start_time: `${day(1)} 00:00:00` }, "calendar.bins"), [["Paper", "Tomorrow"]]);
  assert.deepEqual(next("unavailable"), []);
  assert.deepEqual(signs({}, { bins: false }).bins, []);
  // Without Waste Collection Schedule: by the name, in any alphabet
  for (const name of ["Poubelles jaunes", "Вывоз: мусор", "Αποκομιδή σκουπιδιών", "Biomüll", "Cabinet"]) {
    const hass = makeHass({});
    hass.states["sensor.x"] = { entity_id: "sensor.x", state: day(1), attributes: { friendly_name: name, device_class: "date" }, last_updated: new Date(now).toISOString() };
    assert.equal(read(hass).signs.bins.length, name === "Cabinet" ? 0 : 1, name);
  }
});

test("the alarm: its level, and first of what is to see to when it rings", () => {
  assert.deepEqual(["disarmed", "armed_away", "pending", "triggered"].map((alarm) => signs({ alarm }).alarm.level), ["grey", "green", "amber", "red"]);
  assert.equal(signs({}, { alarm: false }).alarm, null);
  assert.equal(read(makeHass({ projects: true, alarm: "triggered" })).see[0].id, "alarm_control_panel.home");
});

test("the house gathers what the projects have to say, each thing once", () => {
  const { see, today, counts } = read(makeHass({ projects: true }));
  assert.deepEqual(see.map((s) => s.title), ["Bedroom Window", "Clean the hood filter"], "due in the week, not in twelve days");
  assert.deepEqual(today.map((s) => s.title), ["Recycling", "Shutters at sunset"]);
  assert.deepEqual(counts, { upkeep: 2, rules: 0, family: 0, security: 1, notify: 1 });
});

test("the views: those of the projects there, or of the config", () => {
  const views = (config, options = { projects: true }) => Object.keys(read(makeHass(options), config).inventory.views.found || {});
  assert.deepEqual(views({}), ["info", "comfort", "security", "energy", "family", "rules", "upkeep", "notify", "starter"]);
  assert.deepEqual(views({}, {}), []);
  assert.deepEqual(views({ views: false }), []);
  assert.deepEqual(views({ views: ["energy", "rules"] }), ["energy", "rules"]);
});

test("comfort: the rooms of Smart Comfort on those of the house", () => {
  const v = view("comfort", makeHass({ projects: true }));
  assert.equal(v.pill.text, "86 % comfort");
  assert.deepEqual(v.says.bedroom, { level: "amber", wash: "amber", alert: "window_open", chip: null });
  assert.equal(v.says.living.chip.text, "21°");
  assert.deepEqual(v.rows.slice(0, 2).map((r) => r.title), ["Bedroom", "Kids"]);
  const f = makeHass({ projects: true });
  assert.equal(view("comfort", { ...f, config: { unit_system: { temperature: "°F" } } }).says.living.chip.text, "69.8°");
});

test("energy: what each room draws, one sensor a device, nothing that makes or stores it", () => {
  const hass = makeHass({ projects: true });
  const v = view("energy", hass);
  assert.deepEqual([v.says.kitchen.value, v.says.kitchen.flow, v.says.laundry.flow, v.says.bedroom.flow], ["1.2 kW", 2, 1, 0]);
  assert.equal(v.pill, null, "nothing said of the source before the flow is there");
  const pill = (live, soc = 64) => view("energy", hass, { feed: { data: { live, batteries: { fleet: { soc } } } } }).pill.text;
  assert.equal(pill({ pv_kw: 3, load_kw: 2, grid_kw: -1 }), "On the sun");
  assert.equal(pill({ pv_kw: 0, load_kw: 1, grid_kw: 0 }), "On battery");
  assert.equal(pill({ pv_kw: 0.2, load_kw: 2, grid_kw: 1.8 }), "On the grid");
  const twice = makeHass({ projects: true });
  for (const [id, area] of [["sensor.oven_current_power", "kitchen"], ["sensor.battery_power", "kitchen"]]) {
    twice.states[id] = { ...twice.states["sensor.oven_power"], entity_id: id, state: "1200" };
    twice.entities[id] = { entity_id: id, area_id: area, device_id: "oven" };
  }
  twice.entities["sensor.oven_power"].device_id = "oven";
  assert.equal(view("energy", twice).says.kitchen.value, "1.2 kW");
  const meter = makeHass({ projects: true });
  meter.states["sensor.zlinky_power"] = { ...meter.states["sensor.oven_power"], entity_id: "sensor.zlinky_power", state: "3000" };
  meter.entities["sensor.zlinky_power"] = { entity_id: "sensor.zlinky_power", area_id: "bathroom" };
  assert.equal(view("energy", meter).says.bathroom, undefined, "the meter of the home is not a room");
});

test("rules: what comes, the soonest first, in the rooms it is for", () => {
  const v = view("rules", makeHass({ projects: true }));
  assert.deepEqual(v.rows.map((r) => [r.title, r.room]), [["Bathroom ceiling light", "bathroom"], ["Shutters at sunset", "living"]]);
  assert.match(v.rows[0].state, /^In 12 minutes$/);
  assert.ok(v.says.kids && v.says.bedroom, "every room with a shutter of the rule");
  assert.deepEqual(v.more.rows.map((r) => r.title), ["Garage light off", "Shutters at sunset"]);
});

test("upkeep and notifications", () => {
  const upkeep = view("upkeep", makeHass({ projects: true }));
  assert.deepEqual(upkeep.rows.map((r) => !!r.act), [true, false, false, false, false], "a task that is due, not a consumable");
  assert.equal(upkeep.says.living.alert, "Robot vacuum brush");
  const notify = view("notify", makeHass({ projects: true }));
  assert.deepEqual([notify.rows.length, notify.more.rows.length, notify.rows[0].act.id], [4, 2, "seen"]);
});

test("a project back from unavailable is read again; its sensors wake the card in its view only", () => {
  const hass = makeHass({ projects: true });
  const gone = update(hass, { "sensor.maintenance_overdue": { state: "unavailable" } });
  const { inventory } = read(hass);
  assert.equal(hcChanged(inventory, hass.states, gone.states), "inventory");
  const power = update(hass, { "sensor.tv_power": { state: "5" } });
  assert.equal(hcChanged(inventory, hass.states, power.states), null);
  assert.equal(hcChanged(inventory, hass.states, power.states, "energy"), "states");
});

test("security: what is open, unlocked, watched, and the grave first", () => {
  const calm = view("security", makeHass({ projects: true, quiet: true }));
  assert.deepEqual([calm.pill.text, calm.pill.level, calm.guarded], ["All closed", "green", true]);
  const hass = makeHass({ projects: true });
  const v = view("security", hass);
  assert.deepEqual([v.pill.text, v.says.bedroom.alert, v.says.garage.chip.level, v.says.terrace.chip.level], ["Open: 1", "Open for 38 min", "grey", "red"]);
  assert.equal(v.rows.filter((r) => r.act).length, 0);
  const leak = view("security", update(hass, { "binary_sensor.laundry_leak": { state: "on" }, "lock.front_door": { state: "unlocked" } }));
  assert.deepEqual([leak.pill.level, leak.says.laundry.level, leak.says.living.level], ["red", "red", "amber"]);
  assert.deepEqual(leak.rows.map((r) => r.id).slice(0, 4), ["alarm_control_panel.home", "binary_sensor.laundry_leak", "binary_sensor.bedroom_window", "lock.front_door"]);
  assert.equal(view("security", makeHass({ projects: true, alarm: "disarmed" })).guarded, false);
});

test("the family: a child whatever the integration of the school", () => {
  const day = (h) => new Date(new Date(now + 864e5).setHours(h, 0, 0, 0));
  const words = [{ child_id: "7", signed: false }, { child_id: "7", signed: true }, { child_id: "8", signed: false }];
  const child = (states, school, link) => {
    const hass = makeHass({ projects: true });
    for (const [id, st] of Object.entries(states)) hass.states[id] = { entity_id: id, attributes: {}, ...st };
    const inventory = { children: [{ id: "a", name: "Noa", school, family_link: link ?? null }] };
    return view("family", hass, { feed: { inventory } }).rows.find((r) => r.id === "c-a");
  };
  const one = child({ "sensor.w": { state: "3", attributes: { words } }, "sensor.h": { state: "4" } }, { child_id: "7", entities: { to_sign: "sensor.w", homework: "sensor.h" } });
  assert.deepEqual([one.state, one.sub], ["To sign: 1", "Homework: 4"], "the words of this child alone");
  const local = `${day(8).getFullYear()}-${String(day(8).getMonth() + 1).padStart(2, "0")}-${String(day(8).getDate()).padStart(2, "0")} 08:00`;
  const ed = child({ "sensor.l": { state: "2", attributes: { "Emploi du temps": [{ start_at: local.replace("08", "07"), is_annule: true }, { start_at: local }] } }, "sensor.h": { state: "9", attributes: { "A faire": 2 } } }, { entities: { lessons_next_day: "sensor.l", homework: "sensor.h" } });
  assert.match(`${ed.state} · ${ed.sub}`, /^Homework: 2 · School tomorrow at 8:00/, "a canceled lesson, the homework done: left out");
  const link = child({ "sensor.r": { state: "1.5", attributes: { unit_of_measurement: "h" } } }, null, { entities: { remaining_time: "sensor.r" } });
  assert.equal(link.state, "Screen time left: 1 hr");
  assert.equal(child({}, { entities: { homework: "sensor.gone" } }), undefined);
  assert.deepEqual(hcFamilyIds({ children: [{ school: { entities: { a: "sensor.a" } }, family_link: null }], chores: ["todo.b"] }), ["sensor.a", "todo.b"]);
  assert.deepEqual(hcFamilyIds(undefined), []);
});

test("the events of the day: the timed ones first, a meal known by its calendar, nothing that is over", () => {
  const at = (h) => new Date(now + h * 36e5).toISOString();
  const events = hcEvents({ "calendar.a": { events: [{ start: "2026-06-29", end: "2026-06-30", summary: "Holiday" }, { start: at(2), end: at(3), summary: "Judo" }, { start: at(-3), end: at(-2), summary: "Over" }] }, "calendar.m": { events: [{ start: at(1), end: at(2), summary: "Soup" }] } }, { meals: ["calendar.m"] });
  const v = view("family", makeHass({ projects: true }), { feed: { inventory: { children: [] }, events } });
  assert.deepEqual(v.rows.slice(0, 3).map((r) => r.title), ["Soup", "Judo", "Holiday"]);
  assert.ok(v.says.kitchen.chip.text);
  assert.deepEqual(hcEvents(undefined), []);
});

test("on the way home: only when away, with a number", () => {
  const people = [{ entity: "person.robin", eta: "sensor.robin_way_home" }, { entity: "person.alex", eta: "sensor.robin_way_home" }];
  assert.deepEqual(read(makeHass({ projects: true }), { people }).people.map((p) => [p.place, p.eta]), [["Back in 18 min", true], ["home", false]]);
  const lost = update(makeHass({ projects: true }), { "sensor.robin_way_home": { state: "unknown" } });
  assert.equal(read(lost, { people }).people[0].eta, false);
});

test("the network: an access point often offline is grey, a box that answers without its line is always told", () => {
  const h = makeHass({ projects: true, network: true });
  const inventory = { box: { id: "box", name: "Box", kind: "box", entities: { clients: "sensor.box_clients", device_state: "sensor.box_state" } }, routers: [{ id: "ap", name: "Access point", kind: "ap", entities: { clients: "sensor.ap_clients" } }] };
  h.states["sensor.ap_clients"] = { ...h.states["sensor.ap_clients"], state: "unavailable" };
  const told = (expected_offline) => {
    const v = view("network", h, { config: { expected_offline }, feed: { inventory } });
    return [v.pill.level, v.rows.map((r) => [r.id, r.level]), v.says.bathroom.chip.level, v.says.bathroom.wash];
  };
  assert.deepEqual(told(), ["red", [["g-ap", "red"], ["g-box", "green"], ["d-night_lamp", "amber"]], "red", "red"]);
  assert.deepEqual(told(["ap", "box", "night_lamp"]), ["green", [["g-box", "green"], ["g-ap", "grey"], ["d-night_lamp", "grey"]], "grey", null]);
  h.states["sensor.box_state"] = { entity_id: "sensor.box_state", state: "disconnected", attributes: {} };
  assert.equal(told(["ap", "box", "night_lamp"])[0], "red");
});
