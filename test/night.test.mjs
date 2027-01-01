// What is heard, the detectors that say nothing, going to bed, the moment of the sky, the last 24 hours.
import assert from "node:assert/strict";
import { test } from "node:test";
import { HcCleaning } from "../src/house-card/cleaning.js";
import { hcHeardRole, hcSoundKind } from "../src/house-card/heard.js";
import { hcLeaving } from "../src/house-card/leaving.js";
import { hcBands, hcInventory, hcRead, hcTrendKinds } from "../src/house-card/model.js";
import { hcHour, hcMoon, hcTrees } from "../src/house-card/moment.js";
import { hcTrend, hcTrendCard } from "../src/house-card/trends.js";
import { makeHass, NOW } from "../scripts/screenshots/mock.mjs";

const t = (key, vars = {}) => [key, ...Object.values(vars)].join(" ");
const at = Date.parse(NOW);
const ago = (minutes) => new Date(at - minutes * 60000).toISOString();
const add = (h, area, id, state, attributes = {}, more = {}) => {
  h.states[id] = { entity_id: id, state, attributes, last_changed: more.since ?? ago(3), last_updated: ago(3) };
  h.entities[id] = { entity_id: id, area_id: area, device_id: more.device ?? null, translation_key: more.key };
};
const read = (h, config = {}, inventory = hcInventory(h, config), now = at) => ({ inventory, m: hcRead(h, inventory, config, { lang: "en", t, now }) });

test("a sound by its name, in several languages; a dog that barks is nothing", () => {
  const kind = (name, dc = "sound") => hcSoundKind("binary_sensor.x", { attributes: { friendly_name: name, device_class: dc } });
  for (const name of ["Baby crying", "Pleurs de bébé", "Baby weint", "Llanto", "Pianto", "Płacz dziecka", "Baby gråter", "Плач ребёнка", "Κλάμα μωρού"]) assert.equal(kind(name), "cry", name);
  for (const name of ["Glass break", "Bris de verre", "Glasbruch", "Rottura vetri", "Rotura de cristal", "Szkło", "Разбитое стекло", "Σπάσιμο τζαμιού"]) assert.equal(kind(name), "glass", name);
  for (const name of ["Barking", "Miaulements", "Doorway noise"]) assert.equal(kind(name), null, name);
  assert.equal(kind("Glass break", "window"), null);
  const role = (id, attributes, key) => hcHeardRole(id, { attributes }, key);
  assert.equal(role("event.porch", { device_class: "doorbell" }), "bells");
  assert.equal(role("binary_sensor.porch_visitor", {}, "visitor"), "bells");
  assert.equal(role("event.sonnette", { device_class: "button" }), "bells");
  assert.equal(role("binary_sensor.doorbell_motion", { device_class: "motion" }), null);
  assert.equal(role("binary_sensor.doorbell_battery", { device_class: "battery" }), null);
  assert.equal(role("event.hall_button", { device_class: "button" }), null);
  // Every sensor of a doorbell has its name
  const of = (device, name, dc, key) => hcHeardRole(`binary_sensor.${name.toLowerCase().replace(/ /g, "_")}`, { attributes: { friendly_name: name, device_class: dc } }, key, device);
  assert.deepEqual([of("G4 Doorbell", "G4 Doorbell Is dark"), of("G4 Doorbell", "G4 Doorbell Vehicle"), of("G4 Doorbell", "G4 Doorbell Visitor"), of("Sonnette", "Sonnette")], [null, null, "bells", "bells"]);
  assert.equal(of("Véranda vitrée", "Véranda vitrée Aboiements", "sound"), null);
  assert.equal(hcHeardRole("event.sonnette_action", { attributes: { friendly_name: "Sonnette Action" } }, "", "Sonnette"), "bells");
});

test("a cry is drawn and said with its camera, lasts a little, once a room; not in the past", () => {
  const h = makeHass({ quiet: true });
  add(h, "kids", "binary_sensor.a", "on", { device_class: "sound", friendly_name: "Baby crying" }, { device: "cam", since: ago(3) });
  add(h, "kids", "binary_sensor.b", "on", { device_class: "sound", friendly_name: "Crying" }, { since: ago(2) });
  add(h, "kids", "camera.kids", "idle", {}, { device: "cam" });
  const { inventory, m } = read(h);
  const said = m.see.filter((x) => x.kind === "cry");
  assert.equal(said.length, 1);
  assert.deepEqual([said[0].room, said[0].level, said[0].act.entity, said[0].state], ["kids", "amber", "camera.kids", "for_time 3 min"]);
  assert.deepEqual(m.rooms.find((r) => r.id === "kids").fx, { kind: "cry" });
  for (const id of ["binary_sensor.a", "binary_sensor.b"]) h.states[id] = { ...h.states[id], state: "off" };
  const later = (minutes) => read(h, {}, inventory, at + minutes * 60000).m.see.some((x) => x.kind === "cry");
  assert.deepEqual([later(1), later(3)], [true, false]);
  h.states["binary_sensor.a"] = { ...h.states["binary_sensor.a"], state: "on" };
  assert.ok(!read(h, {}, { ...inventory, past: true }).m.see.some((x) => x.kind === "cry"));
});

test("a pane that breaks is red, ten minutes; a sensor that comes back off has heard nothing", () => {
  const h = makeHass({ quiet: true });
  add(h, "living", "binary_sensor.pane", "off", { device_class: "sound", friendly_name: "Glass break" }, { since: ago(0) });
  const { inventory, m } = read(h);
  assert.ok(!m.see.some((x) => x.kind === "glass"));
  h.states["binary_sensor.pane"] = { ...h.states["binary_sensor.pane"], state: "on" };
  assert.equal(read(h, {}, inventory).m.see[0].kind, "glass");
  h.states["binary_sensor.pane"] = { ...h.states["binary_sensor.pane"], state: "off" };
  const later = (minutes) => read(h, {}, inventory, at + minutes * 60000).m.see.find((x) => x.kind === "glass")?.state;
  assert.deepEqual([later(5), later(11)], ["5 minutes ago", undefined]);
});

test("someone at the door: at the entrance, before the rest, for a minute and a half; without an area too", () => {
  const h = makeHass();
  h.areas.hall = { area_id: "hall", name: "Entrance", floor_id: "ground" };
  add(h, "hall", "light.hall", "off");
  add(h, "terrace", "event.bell", ago(0.5), { device_class: "doorbell", event_type: "ring" });
  const { inventory, m } = read(h);
  assert.deepEqual([m.see[0].kind, m.see[0].room, m.see[0].state], ["ring", "hall", "just_now"]);
  assert.equal(m.rooms.find((r) => r.id === "hall").fx.kind, "ring");
  assert.ok(!read(h, {}, inventory, at + 90000).m.see.some((x) => x.kind === "ring"));
  h.states["event.bell"].attributes.event_type = "motion";
  assert.ok(!read(h).m.see.some((x) => x.kind === "ring"));
  delete h.areas.hall;
  h.states["event.bell"].attributes.event_type = "ring";
  h.entities["event.bell"].area_id = null;
  assert.equal(read(h).m.see[0].room, undefined);
  assert.ok(!read(h, { entities: { "event.bell": "hidden" } }).m.see.some((x) => x.kind === "ring"));
});

test("a detector unavailable for an hour is said once a device; never one that is only unknown", () => {
  const h = makeHass({ quiet: true });
  const mute = () => read(h).m.see.filter((x) => x.kind === "mute");
  add(h, "kitchen", "binary_sensor.s", "unavailable", { device_class: "smoke" }, { since: ago(59), device: "d" });
  assert.equal(mute().length, 0);
  h.states["binary_sensor.s"].last_changed = ago(61);
  add(h, "kitchen", "binary_sensor.c", "unavailable", { device_class: "carbon_monoxide" }, { since: ago(61), device: "d" });
  add(h, "bathroom", "binary_sensor.l", "unknown", { device_class: "moisture" }, { since: ago(600) });
  add(h, null, "binary_sensor.loose", "unavailable", { device_class: "moisture" }, { since: ago(120) });
  assert.deepEqual(mute().map((x) => [x.id, x.room]).sort(), [["binary_sensor.loose", undefined], ["binary_sensor.s", "kitchen"]]);
  assert.equal(read(h).m.rooms.find((r) => r.id === "kitchen").alert.short, "silent");
  // Named by its device or by one of its entities, its silence is normal
  for (const own of ["d", "binary_sensor.c"]) {
    const { m } = read(h, { expected_offline: [own, "binary_sensor.loose"] });
    assert.deepEqual([m.see.filter((x) => x.kind === "mute"), m.rooms.find((r) => r.id === "kitchen").alert?.short], [[], undefined]);
  }
});

test("going to bed: the night lights and the children's rooms are left, the alarm offered when it needs no code", () => {
  const h = makeHass({ quiet: true, lit: ["kids", "kitchen"] });
  add(h, "bathroom", "light.night", "on", { friendly_name: "Night light" });
  add(h, null, "alarm_control_panel.home", "disarmed", { supported_features: 7, code_arm_required: false });
  const list = (night) => {
    const { inventory, m } = read(h);
    return hcLeaving(h, inventory, m, { t, night });
  };
  const ids = (l, id) => l.tasks.find((x) => x.id === id)?.ids ?? [];
  const night = list(true);
  assert.ok(ids(night, "lights").includes("light.kitchen") && !ids(night, "lights").includes("light.kids") && !ids(night, "lights").includes("light.night"));
  assert.ok(!ids(night, "shades").includes("cover.kids_shutter") && ids(night, "shades").includes("cover.living_shutter"));
  assert.deepEqual(night.kept, ["Kids", "Night light"]);
  assert.deepEqual(ids(night, "alarm"), ["alarm_control_panel.home"]);
  const away = list(false);
  assert.ok(ids(away, "lights").includes("light.kids") && !ids(away, "alarm").length && !away.kept.length);
  h.states["alarm_control_panel.home"].attributes.code_arm_required = true;
  assert.ok(!ids(list(true), "alarm").length && list(true).hand.some((x) => x.id === "alarm_control_panel.home"));
});

test("dawn and dusk by the sun, the moon by the date, the trees by the season", () => {
  const sun = (elevation, rising) => hcHour({ states: { "sun.sun": { attributes: { elevation, rising } } } });
  assert.deepEqual([sun(1, true), sun(-3, false), sun(20, true), sun(-20, false), hcHour({ states: {} })], ["dawn", "dusk", null, null, null]);
  // New on 12 August 2026 (an eclipse), full on 28 August
  assert.ok([0, 1 / 30, 29 / 30].some((v) => Math.abs(hcMoon(Date.UTC(2026, 7, 12, 17)) - v) < 1e-6));
  assert.ok(Math.abs(hcMoon(Date.UTC(2026, 7, 28, 4)) - 0.5) < 0.05);
  const on = (day, latitude = 48, wanted = "auto") => hcTrees(wanted, Date.parse(`${day}T12:00:00`), latitude);
  assert.deepEqual(["2026-01-10", "2026-04-10", "2026-07-10", "2026-10-10"].map((d) => on(d)), ["winter", "spring", "summer", "autumn"]);
  assert.deepEqual([on("2026-01-10", -34), on("2026-01-10", 10), on("2026-07-10", 48, "christmas"), on("2026-07-10", 48, "none")], ["summer", "summer", "winter", "summer"]);
});

test("the last 24 hours: their place is kept while they come, and given back without any", () => {
  const card = (more) => hcTrendCard({ kinds: [{ kind: "co2", name: "CO₂" }], picked: "co2", level: "green", unfolded: true, text: "", chart: null, ...more }, { t: (key) => key });
  assert.match(card({ wait: true }), /class="plot"/);
  assert.doesNotMatch(card({ wait: false }), /class="plot"/);
});

test("the last 24 hours: the worst measure first, its curve in its box, its limits; nothing outside", () => {
  const h = makeHass({ cleans: true });
  const { inventory } = read(h);
  const room = inventory.rooms.find((r) => r.id === "living");
  assert.deepEqual(hcTrendKinds(h, inventory, room, t).map((k) => [k.kind, k.level]), [["temperature", "grey"], ["co2", "amber"], ["humidity", "grey"]]);
  const points = Array.from({ length: 25 }, (_, i) => [at - (24 - i) * 3600000, 600 + i * 25]);
  const show = (more) => hcTrend(h, inventory, {}, room, { trends: { read: () => ({ points, end: at }), keep: (_, make) => make() }, unfolded: true, now: at, lang: "en", t, ...more });
  const r = show();
  assert.deepEqual([r.picked, r.text], ["co2", "trend_range CO₂ 600 ppm 1,200 ppm"]);
  assert.deepEqual(r.chart.bands.map((b) => b[2]), ["green", "amber", "red"]);
  for (const [, x, y] of r.chart.d.matchAll(/[ML]([\d.]+) ([\d.]+)/g)) assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100);
  assert.equal(show({ wanted: "humidity" }).picked, "humidity");
  assert.equal(show({ trends: { read: () => ({ points: null }) } }).wait, true);
  assert.equal(show({ trends: { read: () => ({ points: [], end: at }), keep: (_, make) => make() } }).chart, null);
  assert.equal(show({ unfolded: false, trends: { read: () => assert.fail("nothing is asked for while it is folded") } }).chart, null);
  const terrace = inventory.rooms.find((x) => x.id === "terrace");
  assert.deepEqual(hcBands(h, inventory, {}, terrace, { kind: "temperature", raw: "°C" }), []);
});

test("several robots: those that know the room, of its floor, each to be chosen; never another", async () => {
  const h = makeHass({ cleans: true });
  const maps = {};
  const robot = (name, area, rooms, more = {}) => {
    const id = `vacuum.${name}`;
    add(h, area, id, more.state ?? "docked", { friendly_name: more.title ?? name, supported_features: 16 + 16384 }, { device: name });
    h.devices[name] = { id: name, name, ...more.on };
    maps[id] = Object.fromEntries(rooms.map((r) => [r, ["1"]]));
  };
  delete h.states["vacuum.robot"];
  delete h.entities["vacuum.robot"];
  h.callWS = async ({ entity_id: id }) => ({ options: { vacuum: { area_mapping: maps[id] } } });
  const offered = async (room) => {
    const inventory = hcInventory(h, {});
    const cleaning = new HcCleaning(() => {});
    cleaning.know(h, inventory);
    await new Promise((r) => setTimeout(r));
    const ask = (id) => cleaning.read(h, inventory, {}, inventory.rooms.find((r) => r.id === id), at).map((x) => `${x.id.slice(7)} ${x.how}`);
    return { of: ask(room), ask, cleaning };
  };
  robot("down", "living", ["living", "kitchen"]);
  robot("up", "bedroom", ["bedroom", "kids", "living"]);
  assert.deepEqual((await offered("living")).of, ["down ready"], "the one of the floor, though the other knows the room");
  assert.deepEqual((await offered("kids")).of, ["up ready"]);
  assert.deepEqual((await offered("bathroom")).of, [], "no map knows it");
  maps["vacuum.up"].kitchen = [];
  assert.deepEqual((await offered("kitchen")).of, ["down ready"], "an area without a zone of the map is not known");
  // Two on the floor: both, then the one sent alone
  robot("mop", "kitchen", ["living"]);
  const two = await offered("living");
  assert.deepEqual(two.of, ["down ready", "mop ready"]);
  two.cleaning.send("vacuum.mop", "living", at);
  assert.deepEqual(two.ask("living"), ["mop sent"]);
  assert.deepEqual(two.ask("kitchen"), ["down ready"]);
  // Busy elsewhere, it is not replaced by one that cannot come down
  delete h.states["vacuum.mop"];
  h.states["vacuum.down"].state = "cleaning";
  assert.deepEqual((await offered("living")).of, []);
  h.states["vacuum.down"].state = "docked";
  // The same robot from another integration
  robot("twin", "living", ["living"], { title: "Other", on: { connections: [["mac", "AA:BB"]] } });
  h.devices.down.connections = [["mac", "aa:bb"]];
  assert.deepEqual((await offered("living")).of, ["down ready"]);
  h.states["vacuum.down"].state = "unavailable";
  assert.deepEqual((await offered("living")).of, ["twin ready"], "one that does not answer hides no other");
});
