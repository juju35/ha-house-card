import assert from "node:assert/strict";
import { test } from "node:test";
import { hcMeasures, hcMeasureLevel, hcChanged, hcRead } from "../src/house-card/model.js";
import { hcLayout } from "../src/house-card/layout.js";
import { hcRoomPlace, hcRoomType } from "../src/house-card/room-types.js";
import { makeHass, now, read, update } from "./home.mjs";

const room = (m, id) => m.rooms.find((r) => r.id === id);
const type = (name) => hcRoomType({ area_id: "x", name });

test("the kind of a room comes from the name of its area, else from its icon", () => {
  for (const [name, kind] of [["Terrace", "terrace"], ["Terrasse", "terrace"], ["Salle de bain", "bathroom"], ["Chambre", "bedroom"], ["Wohnzimmer", "living"], ["Cuisine", "kitchen"], ["WC", "toilet"], ["Couloir", "corridor"], ["Entrée", "hall"], ["Allée", "facade"], ["Grenier", "attic"], ["Cave", "cellar"]]) assert.equal(type(name), kind, name);
  assert.equal(hcRoomType({ area_id: "x", name: "Zed", icon: "mdi:bed" }), "bedroom");
  assert.equal(type("Zed"), "lounge");
  assert.deepEqual(["Séjour", "sejour", "Salon"].map(type), ["lounge", "lounge", "living"], "a séjour has its table, a salon does not");
  assert.deepEqual(["Pièce de vie", "Open space", "Wohnküche", "Salon cuisine", "Cuisine ouverte", "Kitchen", "Cuisine"].map(type), ["open_plan", "open_plan", "open_plan", "open_plan", "open_plan", "kitchen", "kitchen"]);
  for (const name of ["Salon et cuisine", "Wohnzimmer / Küche", "Cucina e soggiorno", "Cozinha e sala de estar", "Cozinha, sala de jantar e estar", "Kuchnia z salonem", "Кухня-гостиная"]) assert.equal(type(name), "open_plan", name);
  for (const name of ["Cozinha / sala de jantar", "Cuisine / salle à manger", "Salon", "Séjour", "Wohnzimmer"]) assert.notEqual(type(name), "open_plan", name);
  assert.equal(hcRoomType({ name: "Kitchen" }, "office"), "office");
  assert.equal(hcRoomType({ name: "Kitchen" }, "castle"), "kitchen", "an unknown kind is not taken");
});

test("the place of a room: its kind, its floor, or the config", () => {
  assert.equal(hcRoomPlace("garage", -1), "basement");
  assert.equal(hcRoomPlace("garage", 0), "house");
  assert.equal(hcRoomPlace("cellar", null), "basement");
  assert.equal(hcRoomPlace("terrace", 0), "outside");
  assert.equal(hcRoomPlace("attic", 2), "attic");
  assert.equal(hcRoomPlace("garage", -1, "house"), "house");
});

test("the house as it is: lights, open window, temperature, people in their room", () => {
  const m = read(makeHass(), { people: [{ entity: "person.alex", room: "sensor.alex_room" }, "person.robin"] });
  assert.deepEqual(m.lit, ["light.kitchen", "light.kitchen_spot_1", "light.kitchen_spot_2", "light.laundry"]);
  assert.deepEqual(room(m, "bedroom").openings, [{ t: "window", open: 1, covers: [["roller", 0]] }]);
  assert.equal(room(m, "bedroom").alert.text, "Open for 38 min");
  assert.equal(m.temp, "20.6°", "neither the attic, the basement nor the terrace");
  assert.deepEqual(m.people.map((p) => [p.room, p.home]), [["living", true], [null, false]]);
  assert.deepEqual(m.see.map((s) => s.id), ["binary_sensor.bedroom_window"]);
  assert.deepEqual(m.running.map((s) => s.kind).sort(), ["media", "vacuum", "washer"]);
});

test("an opening is reported after `open_after` minutes, and drawn open at once", () => {
  assert.equal(read(makeHass(), { open_after: 60 }).see.length, 0);
  assert.equal(room(read(makeHass(), { open_after: 60 }), "bedroom").openings[0].open, 1);
  assert.equal(read(makeHass(), { open_after: 60 }, now + 22 * 60000).see.length, 1);
  assert.equal(read(makeHass(), { open_after: 0 }).see.length, 1);
});

test("a danger comes first, from a sensor without a room too", () => {
  const h = update(makeHass(), { "binary_sensor.laundry_leak": { state: "on" }, "binary_sensor.smoke": { state: "on", attributes: { device_class: "smoke", friendly_name: "Smoke" } } });
  h.entities["binary_sensor.smoke"] = { entity_id: "binary_sensor.smoke" };
  const m = read(h);
  assert.deepEqual(m.see.map((s) => s.level), ["red", "red", "amber"]);
  assert.equal(room(m, "laundry").alert.level, "red");
});

test("the shutters button never moves a garage door nor a gate", () => {
  const h = makeHass();
  const add = (id, attributes) => {
    h.states[id] = { entity_id: id, state: "open", attributes };
    h.entities[id] = { entity_id: id, area_id: "garage" };
  };
  add("cover.portail", { friendly_name: "Portail" });
  add("cover.gate", { device_class: "gate" });
  add("cover.awning", { device_class: "awning" });
  add("cover.volet_garage", { friendly_name: "Volet garage" });
  assert.deepEqual(read(h).shades.sort(), ["cover.bedroom_shutter", "cover.kids_shutter", "cover.living_shutter", "cover.volet_garage"]);
});

test("hidden entities, configuration entities and groups of lights are left out", () => {
  const h = makeHass({ lit: ["kitchen"] });
  for (const [id, extra, attributes] of [["light.hidden", { hidden: true }], ["light.led", { entity_category: "config" }], ["light.all", {}, { entity_id: ["light.kitchen"] }]]) {
    h.states[id] = { entity_id: id, state: "on", attributes: attributes || {} };
    h.entities[id] = { entity_id: id, area_id: "kitchen", ...extra };
  }
  assert.deepEqual(read(h).lit, ["light.kitchen", "light.kitchen_spot_1", "light.kitchen_spot_2"]);
});

test("unavailable entities say nothing", () => {
  const h = update(makeHass(), Object.fromEntries(Object.keys(makeHass().states).map((id) => [id, { state: "unavailable" }])));
  const m = read(h);
  assert.deepEqual([m.see.filter((x) => x.kind !== "mute").length, m.running.length, m.lit.length, m.temp], [0, 0, 0, null]);
  assert.ok(!JSON.stringify(m).includes("NaN"));
});

test("what an update calls for: nothing for what is not shown, the inventory for a new device class", () => {
  const h = makeHass();
  const { inventory } = read(h);
  const after = (changes) => hcChanged(inventory, h.states, update(h, changes).states);
  assert.equal(after({ "sensor.solar_power": { state: "3950" } }), null);
  assert.equal(after({ "light.kitchen": { state: "off" } }), "states");
  assert.equal(after({ "binary_sensor.living_window": { attributes: { device_class: "door" } } }), "inventory");
});

test("the shutters are drawn by quarters: a percent more is the same picture", () => {
  const shut = (living) => room(read(makeHass({ shut: { living } })), "living").openings[0].covers[0][1];
  assert.deepEqual([0, 3, 49, 50, 51, 99, 100].map(shut), [0, 0.25, 0.5, 0.5, 0.5, 0.75, 1]);
});

test("the plan: a level per floor, the attic under the roof, one place outside beside a wide house, under a narrow one", () => {
  const { rooms } = read(makeHass());
  const wide = hcLayout(rooms, "wide");
  assert.deepEqual(wide.plan.levels.map((l) => l.under), [false, false, true]);
  assert.deepEqual(wide.plan.places.filter((p) => p.loft || p.yard).map((p) => p.id), ["attic", "terrace"]);
  assert.equal(wide.yards.length, 0);
  const narrow = hcLayout(rooms, "narrow");
  assert.deepEqual(narrow.yards.map((y) => y.ids), [["terrace"]]);
  for (const { plan } of [wide, narrow, hcLayout(rooms, "mini")]) {
    for (const p of plan.places) assert.ok(p.left >= 0 && p.top >= 0 && p.left + p.width <= 100 && p.top + p.height <= 100, p.id);
  }
});

const plain = (n, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: `r${i}`, type: "living", place: "house", level: null, ...extra }));
test("the plan of any home: no room, one attic alone, thirty rooms, no floors", () => {
  assert.equal(hcLayout([], "wide").plan, null);
  assert.equal(hcLayout(plain(1, { place: "attic", type: "attic" }), "narrow").plan.places.length, 1);
  assert.equal(hcLayout(plain(3, { place: "attic", type: "attic" }), "wide").plan.places.length, 3);
  for (const mode of ["wide", "narrow", "mini"]) {
    const { plan } = hcLayout(plain(30), mode);
    assert.equal(new Set(plan.places.map((p) => p.id)).size, 30, mode);
    assert.ok(Math.min(...plan.places.map((p) => p.pw)) > 60, mode);
  }
  const { plan } = hcLayout([...plain(4), { id: "bed", type: "bedroom", place: "house", level: null }], "narrow");
  assert.equal(plan.places[0].id, "bed", "without floors, the bedrooms go upstairs");
});

test("`rooms` and `exclude` set the name, the kind, the place, the order", () => {
  const m = read(makeHass(), { exclude: ["bathroom"], rooms: { kitchen: { name: "Galley", type: "office", place: "basement", order: 1 }, kids: { hidden: true } } });
  assert.equal(m.rooms.length, 7);
  assert.deepEqual([m.rooms[0].name, m.rooms[0].type, m.rooms[0].place], ["Galley", "office", "basement"]);
});

test("the inside of a fridge or of an oven is not the temperature of the kitchen", () => {
  const h = makeHass();
  for (const [id, state, name] of [["sensor.fridge_temperature", "4", "Fridge temperature"], ["sensor.a", "3", "Température congélateur"], ["sensor.b", "180", "Probe"]]) {
    h.states[id] = { entity_id: id, state, attributes: { device_class: "temperature", friendly_name: name, unit_of_measurement: "°C" } };
    h.entities[id] = { entity_id: id, area_id: "kitchen" };
  }
  assert.equal(room(read(h), "kitchen").temp, "21.4°");
});

test("a person Home Assistant knows a moment later joins the others", () => {
  const h = makeHass();
  const late = { ...h, states: { ...h.states } };
  delete late.states["person.robin"];
  const { inventory, people } = read(late);
  assert.equal(people.length, 2);
  assert.equal(hcChanged(inventory, late.states, h.states), "inventory");
});

test("an opening without a date is drawn open, with no wrong time", () => {
  const m = read(update(makeHass(), { "binary_sensor.bedroom_window": { last_changed: undefined } }), { open_after: 0 });
  assert.equal(m.see[0].state, "Open for 0 min");
});

const reading = (id, dc, unit, state, area = "kids") => (h) => {
  h.states[id] = { entity_id: id, state: String(state), attributes: { device_class: dc, unit_of_measurement: unit } };
  h.entities[id] = { entity_id: id, area_id: area };
  return h;
};

test("the air of a room: a haze and a line from the warning, thicker and red from the alert", () => {
  const co2 = (v, config) => read(update(makeHass({ quiet: true }), { "sensor.kids_co2": { state: String(v) } }), config);
  assert.equal(room(co2(999), "kids").fx, null);
  assert.deepEqual(room(co2(1000), "kids").fx, { kind: "haze", tint: "stale", level: 1 });
  assert.deepEqual(room(co2(1500), "kids").fx, { kind: "haze", tint: "stale", level: 2 });
  const [line] = co2(1284).see;
  assert.deepEqual([line.level, line.title, line.state, line.sub], ["amber", "Air the room", "CO₂ 1,280 ppm", "Kids"]);
  assert.equal(room(co2(1284), "kids").alert.short, "CO₂ 1,280");
  assert.equal(co2(1284, { thresholds: { co2: [1400, 2000] } }).see.length, 0);
  assert.equal(co2(1284, { thresholds: { co2: [null, null, 800, 1200] } }).see[0].level, "red", "the four values of the Environment card");
  assert.equal(co2(5000, { thresholds: { co2: [null, null] } }).see.length, 0, "no limit");
});

test("the air: the worst kind shows, VOC in their unit, nothing outside", () => {
  const air = (...add) => read(add.reduce((h, f) => f(h), makeHass({ quiet: true })));
  assert.deepEqual(room(air(reading("sensor.a", "pm25", "µg/m³", 60), reading("sensor.b", "carbon_dioxide", "ppm", 1700, "attic")), "kids").fx, { kind: "haze", tint: "dusty", level: 2 });
  assert.equal(room(air(reading("sensor.a", "volatile_organic_compounds_parts", "ppm", 0.5)), "kids").alert.text, "VOC 0.5");
  assert.equal(room(air(reading("sensor.a", "volatile_organic_compounds_parts", "ppb", 200)), "kids").fx, null);
  assert.equal(room(air(reading("sensor.a", "pm25", "µg/m³", 90, "terrace")), "terrace").alert, null);
});

test("two sensors of one kind: the worst speaks for the room, each keeps its own colour", () => {
  const h = reading("sensor.kids_station_co2", "carbon_dioxide", "ppm", 1700)(update(makeHass({ quiet: true }), { "sensor.kids_co2": { state: "860" } }));
  const { inventory, ...m } = read(h);
  assert.deepEqual([m.see[0].state, m.see[0].id, m.see[0].level], ["CO₂ 1,700 ppm", "sensor.kids_station_co2", "red"]);
  const kids = inventory.rooms.find((r) => r.id === "kids");
  assert.deepEqual(["sensor.kids_co2", "sensor.kids_station_co2"].map((id) => hcMeasureLevel(inventory, kids, h.states[id])), ["green", "red"]);
  assert.deepEqual(hcMeasures(h, inventory, "kids", "en")[0], { level: "red", text: "CO₂ 1,700 ppm" });
});

test("around its limit, the air does not come and go", () => {
  const h = makeHass({ quiet: true });
  const { inventory } = read(h);
  const level = (v) => hcRead(update(h, { "sensor.kids_co2": { state: String(v) } }), inventory, {}, { lang: "en", t: (k) => k, now }).rooms.find((r) => r.id === "kids").fx?.level ?? 0;
  assert.deepEqual([990, 1001, 995, 960, 1002, 949, 990].map(level), [0, 1, 1, 1, 1, 0, 0]);
});

test("everything guessed can be corrected: an entity, its role, its room, its name", () => {
  const h = makeHass({ quiet: true });
  h.states["switch.sideboard"] = { entity_id: "switch.sideboard", state: "on", attributes: { friendly_name: "Sideboard" } };
  h.entities["switch.sideboard"] = { entity_id: "switch.sideboard", area_id: "living", hidden: true };
  h.states["binary_sensor.yaml"] = { entity_id: "binary_sensor.yaml", state: "on", last_changed: "2026-06-29T12:30:00Z", attributes: { friendly_name: "Contact" } };
  h.states["cover.yard"] = { entity_id: "cover.yard", state: "open", last_changed: "2026-06-29T12:30:00Z", attributes: { device_class: "shutter" } };
  h.entities["cover.yard"] = { entity_id: "cover.yard", area_id: "living" };
  assert.ok(read(h).shades.includes("cover.yard"));
  const m = read(h, { entities: { "light.kitchen": "hidden", "switch.sideboard": { as: "light" }, "binary_sensor.yaml": { as: "leak", room: "bathroom", name: "Under the bath" }, "cover.yard": { as: "door", room: "garage" } } });
  assert.deepEqual(m.lit, ["light.kitchen_spot_1", "light.kitchen_spot_2", "switch.sideboard", "light.laundry"]);
  assert.ok(!m.shades.includes("cover.yard"));
  assert.deepEqual(m.see.map((s) => [s.title, s.state, s.room]), [["Under the bath", "Water leak", "bathroom"], ["cover.yard", "Open for 1 hr", "garage"]]);
});

test("every role an entity can be given exists, and the README lists them", async () => {
  const { HC_AS } = await import("../src/house-card/model.js");
  const readme = (await import("node:fs")).readFileSync(new URL("../README.md", import.meta.url), "utf8");
  for (const as of Object.keys(HC_AS)) {
    const h = makeHass({ quiet: true });
    h.states["sensor.any"] = { entity_id: "sensor.any", state: "1", attributes: {} };
    const { inventory } = read(h, { entities: { "sensor.any": { as, room: "kids" } } });
    assert.ok(inventory.rooms.find((r) => r.id === "kids")[HC_AS[as][0]].includes("sensor.any"), as);
    assert.ok(readme.includes(`\`${as}\``), as);
  }
});

test("a room: its floor, its sensors", () => {
  const h = makeHass({ quiet: true });
  h.states["sensor.desk"] = { entity_id: "sensor.desk", state: "25.5", attributes: {} };
  const m = read(h, { rooms: { laundry: { floor: 1, temperature: "sensor.desk", humidity: "sensor.living_humidity" } } });
  assert.deepEqual([room(m, "laundry").place, room(m, "laundry").level, room(m, "laundry").temp, room(m, "laundry").humidity], ["house", 1, "25.5°", "45 %"]);
});
