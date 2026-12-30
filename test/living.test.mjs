// The house that lives: the robots in the rooms, the machines to empty, the limits, the seasons, the devices without a room,
// what is left before leaving.
import assert from "node:assert/strict";
import { test } from "node:test";
import { hcToEmpty } from "../src/house-card/appliances.js";
import { hcLeaving } from "../src/house-card/leaving.js";
import { hcInventory, hcRead, hcStrays } from "../src/house-card/model.js";
import { HcReplay } from "../src/house-card/replay.js";
import { hcSeason } from "../src/house-card/seasons.js";
import { makeHass, now, read, update } from "./home.mjs";

const room = (m, id) => m.rooms.find((r) => r.id === id);
const HOUR = 3600000;

test("a robot is drawn where it cleans, on its base at rest, by the name of its map", () => {
  const at = (hass, config) => Object.fromEntries(read(hass, config).rooms.filter((r) => r.robots.length).map((r) => [r.id, r.robots.map((x) => x.how)]));
  assert.deepEqual(at(makeHass({ robot: "Bedroom" })), { bedroom: ["work"] });
  assert.deepEqual(at(makeHass({ robot: "Chambre 2" })), { living: ["work"] }, "a name nobody knows: its own room");
  assert.deepEqual(at(makeHass({ robot: "Chambre 2" }), { rooms: { kids: { map_name: "chambre 2" } } }), { kids: ["work"] });
  assert.deepEqual(at(makeHass({ robot: "Bedroom", quiet: true })), { living: ["base"] }, "docked: at home, whatever its last room");
  assert.equal(read(makeHass({ robot: "Bedroom" })).running.find((r) => r.id === "vacuum.robot").sub, "Bedroom");
});

test("a machine that has finished stays until its door is opened, or marked", () => {
  const done = (m) => m.see.filter((s) => s.kind === "done").map((s) => s.title);
  const hass = makeHass({ quiet: true, finished: true });
  assert.deepEqual(done(read(hass)), ["Dishwasher"]);
  const door = (state, minutes) => {
    const h = { ...hass, entities: { ...hass.entities, "binary_sensor.dishwasher_door": { entity_id: "binary_sensor.dishwasher_door", area_id: "kitchen", device_id: "dishwasher" } } };
    return update(h, { "binary_sensor.dishwasher_door": { state, last_changed: new Date(now - minutes * 60000).toISOString(), attributes: { device_class: "door", friendly_name: "Dishwasher Door" } } });
  };
  assert.deepEqual(done(read(door("off", 200))), ["Dishwasher"], "closed since before the end");
  assert.deepEqual(done(read(door("on", 5))), []);
  assert.deepEqual(done(read(door("off", 5))), [], "opened then closed since");
  assert.deepEqual(done(read(hass, {}, now + 13 * HOUR)), [], "forgotten");
});

test("a machine by its power: over after a real run, not after a pause nor a moment", () => {
  const plug = (w) => ({ state: String(w), attributes: { device_class: "power", unit_of_measurement: "W" }, last_changed: new Date(now).toISOString() });
  const run = (minutes) => {
    const memory = new Map();
    hcToEmpty(memory, "x", plug(900), true, null, now);
    return [hcToEmpty(memory, "x", plug(0), false, null, now + minutes * 60000), hcToEmpty(memory, "x", plug(0), false, null, now + 5 * HOUR)];
  };
  assert.deepEqual(run(60), [now + HOUR, null]);
  assert.deepEqual(run(2)[0], null);
  const memory = new Map();
  const st = (state) => ({ state, attributes: {}, last_changed: new Date(now - HOUR).toISOString() });
  hcToEmpty(memory, "x", st("run"), true, null, now);
  assert.equal(hcToEmpty(memory, "x", st("paused"), false, null, now), null);
  assert.ok(memory.get("x").since, "a pause is not an end");
});

test("the limits: the room's, the card's, those of Smart Comfort, the usual ones", () => {
  const hass = makeHass({ projects: true, quiet: true, air: true });
  const told = (limits) => update(hass, { "sensor.smart_comfort_kids_comfort": { attributes: { limits } } });
  const air = (h, config) => read(h, config).see.find((s) => s.kind === "air" && s.room === "kids")?.level;
  assert.equal(air(hass), "amber", "1284 ppm, over 1000");
  assert.equal(air(told({ co2: [1300, 1700] })), undefined);
  assert.equal(air(told({ co2: [800, 1200] })), "red");
  assert.equal(air(told({ co2: [null, null] })), undefined, "turned off there");
  assert.equal(air(told({ co2: [1300, 1700] }), { thresholds: { co2: [900, 1100] } }), "red", "the card comes first");
  assert.equal(air(told({ co2: [1300, 1700] }), { thresholds: { co2: [900, 1100] }, rooms: { kids: { thresholds: { co2: [2000, 3000] } } } }), undefined);
  const calm = makeHass({ projects: true, quiet: true });
  const warm = (limits) => room(read(update(calm, { "sensor.smart_comfort_kids_comfort": { attributes: { limits } } })), "kids").fx?.kind;
  assert.equal(warm({ temperature: [17, 20] }), "hot");
  assert.equal(warm({ temperature: [21, 27] }), "cold");
  assert.equal(warm({ temperature: [null, null] }), undefined);
});

test("the season of a day, in both hemispheres", () => {
  const on = (day, latitude = 48) => hcSeason("auto", new Date(`${day}T12:00:00`), latitude);
  assert.deepEqual(["2026-12-24", "2027-01-06", "2027-01-07", "2026-10-31", "2026-11-03", "2026-04-10", "2026-07-14"].map((d) => on(d)), ["christmas", "christmas", null, "halloween", null, "spring", null]);
  assert.deepEqual(["2026-04-10", "2026-10-01"].map((d) => on(d, -33)), [null, "spring"]);
  assert.equal(hcSeason("none", new Date("2026-12-24T12:00:00"), 48), null);
  assert.equal(hcSeason("halloween", new Date("2026-06-01T12:00:00"), 48), "halloween");
});

test("the devices without a room: one line a device, what the card can draw alone, gone once Home Assistant has an area", () => {
  const hass = makeHass();
  const add = (id, device_id, attributes = {}, more = {}) => {
    hass.states[id] = { entity_id: id, state: "off", attributes, last_changed: "", last_updated: "" };
    hass.entities[id] = { entity_id: id, device_id, ...more };
  };
  Object.assign(hass.devices, { d1: { id: "d1", name: "Desk lamp", manufacturer: "Signify" }, d2: { id: "d2", name: "Server" }, d3: { id: "d3", name: "Hall lamp", area_id: "kitchen" }, d4: { id: "d4", name: "Old dryer" } });
  add("light.desk", "d1");
  add("light.desk_2", "d1");
  add("sensor.cpu", "d2", { unit_of_measurement: "%" });
  add("light.hall", "d3");
  add("sensor.dryer_operation_state", "d4");
  const found = (config = {}) => hcStrays(hass, config).filter((s) => /^d\d$/.test(s.key)).map(({ name, ids, room: r }) => [name, ids.length, r]);
  assert.deepEqual(found(), [["Desk lamp", 2, null], ["Old dryer", 1, null]]);
  assert.deepEqual(found({ entities: { "light.desk": { room: "kids" }, "light.desk_2": { room: "kids" } } })[0], ["Desk lamp", 2, "kids"]);
  assert.ok(room(read(hass, { entities: { "light.desk": { room: "kids" } } }), "kids").lights > room(read(hass), "kids").lights);
});

test("before leaving: a garage is never moved, a lock whose door is open is left alone", () => {
  const leaving = (hass) => {
    const m = read(hass);
    return hcLeaving(hass, m.inventory, m, { t: (key, { n } = {}) => `${key} ${n ?? ""}` });
  };
  const { hand, tasks } = leaving(makeHass({ trouble: true, lit: ["living"] }));
  assert.ok(hand.some((h) => h.id === "cover.garage_door"));
  assert.deepEqual(tasks.map((x) => x.id), ["lights", "shades", "locks"]);
  assert.ok(!tasks.some((x) => x.ids.includes("cover.garage_door")));
  const open = update(makeHass({ trouble: true }), { "binary_sensor.living_window": { state: "on", attributes: { device_class: "door", friendly_name: "Front door contact" } } });
  assert.ok(!leaving(open).tasks.some((x) => x.id === "locks"));
  assert.ok(leaving(open).hand.some((h) => h.id === "lock.front_door"));
});

test("a moment of the day: the states of then, and nothing said of what the history does not have", async () => {
  const hass = { ...makeHass({ projects: true }), callWS: async () => ({ "light.living": [{ s: "off", lu: (now - 24 * HOUR) / 1000 }, { s: "on", lu: (now - 20 * HOUR) / 1000 }], "light.gone": [{ s: "on", lu: 0 }] }) };
  const inventory = hcInventory(hass, {});
  const replay = new HcReplay(hass, inventory, now, () => {});
  assert.equal(replay.hass(hass), null, "on its way");
  await new Promise((r) => setTimeout(r));
  const lit = (step) => {
    replay.move(step);
    return hcRead(replay.hass(hass), replay.inventory, {}, { lang: "en", t: (k) => k, now: replay.at }).lit;
  };
  assert.deepEqual([0, 47, 48, 288, 999].map((s) => lit(s).length), [0, 0, 1, 1, 1]);
  assert.deepEqual(Object.keys(replay.hass(hass).states), ["light.living"]);
  assert.equal(inventory.done.size, 0, "the past does not change what is known now");
});

test("what Smart Comfort is warning of shows here too, just under the limit included; not in the past, nor over limits of one's own", () => {
  const warned = (alerts, co2 = 1497) => update(makeHass({ quiet: true, projects: true }), { "sensor.kids_co2": { state: String(co2) }, "sensor.smart_comfort_kids_comfort": { state: alerts[0] || "ok", attributes: { alerts, limits: { co2: [1500, 1900] } } } });
  const air = (hass, config) => read(hass, config).see.find((x) => x.kind === "air");
  assert.equal(air(warned([])), undefined);
  assert.deepEqual([air(warned(["co2_high"])).state, air(warned(["co2_high"])).level], ["CO₂ 1,500 ppm", "amber"]);
  assert.equal(air(warned(["co2_high"], 1950)).level, "red");
  assert.equal(air(warned(["co2_high"]), { thresholds: { co2: [1600, 2000] } }), undefined);
  assert.equal(room(read(warned(["too_hot"], 600)), "kids").fx?.kind, "hot");
  const { inventory } = read(warned(["co2_high"]));
  const past = hcRead(warned(["co2_high"]), { ...inventory, past: true, levels: new Map(), marks: new Map() }, {}, { lang: "en", t: (k) => k, now });
  assert.equal(past.see.some((x) => x.kind === "air"), false);
});
