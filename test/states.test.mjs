// What a room shows of its lamps, its screens, its appliances, its comfort and the weather.
import assert from "node:assert/strict";
import { test } from "node:test";
import { HA_EFFECT_KINDS } from "../src/house-art/effects.js";
import { hmOutsidePicture, hmRoomPicture, hmShellPicture, hmYardPicture } from "../src/house-art/house.js";
import { HA_OTHERS, HA_LOOKS } from "../src/house-art/kinds.js";
import * as looks from "../src/house-art/looks.js";
import { HA_FANS } from "../src/house-art/fans.js";
import { HA_LAMPS } from "../src/house-art/lamps.js";
import { HA_MACHINES } from "../src/house-art/machines.js";
import { HA_COVERINGS, HA_OPENINGS } from "../src/house-art/openings.js";
import { HA_WEATHER } from "../src/house-art/weather.js";
import { hcAppliance, hcAtWork } from "../src/house-card/appliances.js";
import { hcShortName } from "../src/house-card/helpers.js";
import { hcGlow, hcLampKind } from "../src/house-card/lamp-kinds.js";
import { hcLayout } from "../src/house-card/layout.js";
import { HC_LOOKS, hcFace } from "../src/house-card/people.js";
import { hcChanged, hcRead } from "../src/house-card/model.js";
import { HC_ROOM_TYPES } from "../src/house-card/room-types.js";
import { makeHass, now, read, update } from "./home.mjs";

const room = (m, id) => m.rooms.find((r) => r.id === id);
const quiet = (changes, config, options) => read(update(makeHass({ quiet: true, ...options }), changes), config);
// A new entity of a room, with its device
const put = (hass, id, state, attributes, area = "kids", more = {}) => ({ ...update(hass, { [id]: { state, attributes } }), entities: { ...hass.entities, [id]: { entity_id: id, area_id: area, device_id: null, ...more } } });
const sound = (svg, what) => {
  assert.doesNotMatch(svg, /NaN|undefined|null|Infinity/, what);
  const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, `${what}: an id twice`);
  for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(id), `${what}: ${id}`);
};

// One of each opening, and each cover open, halfway and closed
const WALL = [...HA_OPENINGS.flatMap((t) => [0, 1].map((open) => ({ t, open, covers: [] }))), ...HA_COVERINGS.flatMap((k) => [0, 0.5, 1].map((p) => ({ t: "window", open: 0, covers: [[k, p]] })))];

test("every lamp, state, machine and weather, in every room, draws a sound picture", () => {
  const lamps = HA_LAMPS.flatMap((k) => [{ k, b: 1, c: "#4a6bff" }, { k, b: 0.25, c: null }, { k, b: 0 }]);
  for (const type of HC_ROOM_TYPES) {
    for (const night of [false, true]) {
      const base = { type, w: 136, h: 118, night, lamps, low: 0.25 };
      sound(hmRoomPicture({ ...base, tv: night, gear: HA_MACHINES.map((k) => ({ k, on: night })), fans: HA_FANS.map((k) => ({ k, on: !night })), openings: night ? WALL : WALL.slice(0, 3) }), type);
      for (const kind of HA_EFFECT_KINDS) sound(hmRoomPicture({ ...base, fx: { kind, tint: "stale", level: 2, stuck: night } }), `${type} ${kind}`);
      for (const weather of HA_WEATHER) {
        sound(hmRoomPicture({ ...base, weather }), `${type} ${weather}`);
        sound(hmOutsidePicture({ ...base, weather }), `${type} ${weather} outside`);
      }
    }
  }
  const { plan } = hcLayout(read(makeHass()).rooms, "wide");
  for (const weather of HA_WEATHER) {
    sound(hmShellPicture(plan, { weather, night: true, solar: true, loft: { lamps, fx: { kind: "hot" } } }), weather);
    sound(hmYardPicture({ count: 1, w: 300, h: 118, weather, sun: true }), weather);
  }
});

test("the kind of a lamp: the config, its icon, its name, else the ceiling", () => {
  const kind = (name, more = {}) => hcLampKind({ name, ...more });
  for (const [name, k] of [["Lampadaire", "floor"], ["Lampe de chevet", "table"], ["Ruban LED", "strip"], ["Spot 3", "spot"], ["Plafonnier", "ceiling"], ["Suspension", "pendant"], ["Applique miroir", "wall"], ["Lampe de bureau", "desk"], ["Guirlande", "string"], ["Stehlampe", "floor"], ["Deckenlampe", "ceiling"], ["Nachttischlampe", "table"], ["Vägglampa", "wall"], ["Light", "ceiling"], ["Торшер", "floor"]]) assert.equal(kind(name), k, name);
  assert.equal(kind("Lamp", { icon: "mdi:floor-lamp" }), "floor");
  assert.equal(kind("Lampadaire", { wanted: "pendant" }), "pendant");
  assert.equal(kind("Light", { outside: true }), "outdoor");
  assert.equal(kind("Guirlande", { outside: true }), "string");
});

test("the light of a lamp: quarters of brightness, a few colours, a warm white left as it is", () => {
  const glow = (attributes, state = "on") => hcGlow({ state, attributes });
  assert.deepEqual(glow({}, "off"), { b: 0 });
  assert.deepEqual(glow({}), { b: 1, c: null });
  assert.equal(glow({ brightness: 1 }).b, 0.25);
  assert.equal(glow({ brightness: 130 }).b, glow({ brightness: 190 }).b);
  assert.equal(glow({ color_mode: "color_temp", color_temp_kelvin: 2700, rgb_color: [255, 167, 87] }).c, null);
  assert.equal(glow({ color_mode: "color_temp", color_temp_kelvin: 6000 }).c, "#cfe4ff");
  assert.equal(glow({ color_mode: "rgb", rgb_color: [0, 0, 255] }).c, "#4a6bff");
  assert.equal(new Set(Array.from({ length: 256 }, (_, i) => glow({ rgb_color: [255, i, 0] }).c)).size <= 3, true);
});

test("a room has the lamps it has: their number, a group left for its members", () => {
  assert.deepEqual(room(read(makeHass()), "kitchen").lamps.map((l) => [l.k, l.b]), [["ceiling", 0.75], ["spot", 1], ["spot", 1]]);
  let h = put(makeHass({ quiet: true }), "light.kids_group", "on", { friendly_name: "Kids lights", entity_id: ["light.kids"] });
  assert.equal(room(read(h), "kids").lamps.length, 1, "its member is there already");
  h = put(makeHass({ quiet: true }), "light.kids_group", "on", { friendly_name: "Kids spots", entity_id: ["light.a", "light.b"] });
  h = update(h, { "light.a": { state: "on", attributes: {} }, "light.b": { state: "off", attributes: {} } });
  const m = read(h);
  assert.equal(room(m, "kids").lamps.length, 3, "members Home Assistant hides are drawn");
  assert.equal(room(m, "kids").lights, 2, "and count as the one light the group is");
  const hue = put(makeHass({ quiet: true }), "light.hue", "on", { is_hue_group: true });
  assert.equal(room(read(hue), "kids").lamps.length, 1, "a room of Hue is no lamp");
  const twice = put(h, "light.kids_all", "on", { entity_id: ["light.kids_group"] });
  assert.equal(room(read(twice), "kids").lights, 2, "nor a group of groups");
  assert.equal(room(read(h, { entities: { "light.kids": { lamp: "strip" } } }), "kids").lamps[0].k, "strip");
});

test("one thing is drawn in a room, the gravest", () => {
  const m = read(makeHass({ trouble: true, quiet: true }));
  const kinds = Object.fromEntries(m.rooms.map((r) => [r.id, r.fx?.kind ?? null]));
  assert.deepEqual(kinds, { attic: "hot", bedroom: "cold", bathroom: "humid", kids: "noise", kitchen: "smoke", living: "lock", garage: null, laundry: "leak", terrace: null });
  assert.deepEqual(m.see.map((s) => s.kind), ["smoke", "moisture", "open"], "the comfort of a room is not something to see to");
  const h = put(makeHass({ trouble: true, quiet: true }), "binary_sensor.leak", "on", { device_class: "moisture" }, "kitchen");
  assert.equal(room(read(h), "kitchen").fx.kind, "smoke");
});

test("the comfort: its limits, in the unit of the sensor, held around them, for the rooms people live in", () => {
  const at = (v, config) => room(quiet({ "sensor.kids_temperature": { state: String(v) } }, config), "kids").fx?.kind ?? null;
  assert.deepEqual([15.9, 16, 27.9, 28].map((v) => at(v)), ["cold", null, null, "hot"]);
  assert.equal(at(24, { thresholds: { temperature: [18, 23] } }), "hot");
  assert.equal(at(24, { thresholds: { temperature: [10, 18, 23, 24] } }), "hot", "the four values of the Environment card");
  assert.equal(room(quiet({ "sensor.kids_temperature": { state: "70", attributes: { unit_of_measurement: "°F" } } }), "kids").fx, null);
  assert.equal(room(quiet({ "sensor.garage_temperature": { state: "4" } }), "garage").fx, null, "a cold garage is a garage");
  const h = makeHass({ quiet: true });
  const { inventory } = read(h);
  const held = (v) => hcRead(update(h, { "sensor.kids_temperature": { state: String(v) } }), inventory, {}, { lang: "en", t: (k) => k, now }).rooms.find((r) => r.id === "kids").fx?.kind ?? null;
  assert.deepEqual([28, 27.8, 28.1, 27.6, 27.4, 27.9].map(held), ["hot", "hot", "hot", "hot", null, null]);
});

test("someone is drawn where there is motion, or where someone known is, as they look", () => {
  const people = { people: [{ entity: "person.alex", room: "sensor.alex_room" }] };
  assert.equal(room(read(makeHass({ quiet: true })), "living").fx.kind, "motion");
  const living = (more) => room(read(makeHass({ quiet: true }), { people: [{ ...people.people[0], ...more }] }), "living").fx;
  const aside = { aside: true };
  assert.deepEqual(living(), { kind: "motion", ...aside }, "beside the robot on its base");
  assert.deepEqual(living({ look: "man" }), { kind: "motion", look: "man", ...aside });
  assert.deepEqual(living({ look: "man", character: "grandfather" }), { kind: "motion", look: "grandfather", ...aside });
  assert.equal(living({ character: false }), null, "their face alone");
  const chosen = (character, config) => room(read(makeHass({ quiet: true }), { rooms: { living: { character } }, ...config }), "living").fx;
  assert.deepEqual(chosen("girl"), { kind: "motion", look: "girl", ...aside }, "the one chosen for the room");
  assert.deepEqual(chosen("girl", people), { kind: "motion", look: "girl", ...aside }, "for someone known without a look too");
  assert.equal(chosen(false), null);
});

test("someone said away by mistake is where a sensor places them, as long as something moves there", () => {
  const people = [{ entity: "person.alex", look: "man", room: "sensor.alex_room" }];
  // Left an hour ago; the sensor of their room has given news `news` minutes ago
  const alex = (motion, news) => {
    const h = makeHass({ quiet: true });
    const ago = (minutes) => new Date(now - minutes * 60000).toISOString();
    Object.assign(h.states["person.alex"], { state: "not_home", last_changed: ago(60), last_updated: ago(60) });
    Object.assign(h.states["sensor.alex_room"], { last_changed: ago(200), last_updated: ago(news) });
    h.states["binary_sensor.living_motion"] = { ...h.states["binary_sensor.living_motion"], state: motion };
    const m = read(h, { people });
    return [m.people[0].home, m.people[0].room, room(m, "living").fx?.look ?? null];
  };
  assert.deepEqual(alex("on", 1), [true, "living", "man"]);
  assert.deepEqual(alex("off", 1), [false, null, null], "nothing moves: they may have left the room");
  assert.deepEqual(alex("on", 90), [false, null, null], "silent since they left: someone else moves there");
});

test("the electrical panel is no door", () => {
  const h = put(makeHass({ quiet: true }), "binary_sensor.panel", "on", { device_class: "door", friendly_name: "Tableau électrique" });
  assert.equal(room(read(h), "kids").fx.kind, "panel");
  assert.equal(read(h, { entities: { "binary_sensor.panel": { as: "door" } } }).rooms.find((r) => r.id === "kids").openings.find((o) => o.open).t, "inner", "a door is drawn open in its wall");
});

test("the televisions: one a room, on or off, on without playing", () => {
  assert.equal(room(read(makeHass({ quiet: true })), "living").tv, false);
  assert.equal(room(read(makeHass()), "living").tv, true);
  assert.equal(room(read(makeHass()), "kids").tv, null);
  const m = quiet({ "media_player.tv": { state: "on" } });
  assert.equal(room(m, "living").tv, true);
  assert.deepEqual(m.running.map((r) => [r.kind, r.act]), [["media", false]], "nothing to pause");
  assert.equal(room(quiet({ "media_player.tv": { state: "unavailable" } }), "living").tv, false, "a television unplugged is off");
  const h = put(makeHass({ quiet: true }), "media_player.kids_tv", "on", { friendly_name: "Kids TV" });
  assert.equal(room(read(h), "kids").tv, true, "known by its name");
  assert.equal(room(read(h, { entities: { "media_player.kids_tv": { as: "player" } } }), "kids").tv, null);
});

test("the appliances at work: by their state, their power, until their end", () => {
  const m = read(makeHass());
  const gear = (r) => r.gear.map((g) => `${g.k} ${g.on}`);
  assert.deepEqual(gear(room(m, "laundry")), ["washer true"]);
  const [line] = m.running.filter((r) => r.kind === "washer");
  assert.equal(line.title, "Washing machine");
  assert.match(line.state, /^Until \d+:15/);
  assert.deepEqual(gear(room(read(makeHass({ quiet: true })), "laundry")), ["washer false"], "still there at rest");
  const h = put(makeHass({ quiet: true }), "sensor.dryer_power", "900", { device_class: "power", unit_of_measurement: "W", friendly_name: "Dryer Power" }, "bathroom");
  assert.deepEqual(gear(room(read(h), "bathroom")), ["dryer true"]);
  assert.deepEqual(room(read(put(h, "sensor.plug", "50", { device_class: "power", unit_of_measurement: "W" }), { entities: { "sensor.plug": { as: "coffee" } } }), "kids").gear, [{ k: "coffee", on: true }]);
  const { inventory } = read(h);
  const run = (watts, minutes) => hcRead(update(h, { "sensor.dryer_power": { state: String(watts) } }), inventory, {}, { lang: "en", t: (k) => k, now: now + minutes * 60000 }).running.some((r) => r.kind === "dryer");
  assert.deepEqual([[900, 1], [6, 2], [1, 3], [1, 6], [900, 7], [0.5, 8], [0.5, 13], [6, 14]].map(([w, m]) => run(w, m)), [true, true, true, true, true, true, false, false], "a machine rests between two phases");
  for (const s of ["run", "Running", "BSH.Common.EnumType.OperationState.Run", "in_use", "washing", "running_maincycle"]) assert.equal(hcAtWork({ state: s, attributes: {} }), true, s);
  for (const s of ["ready", "stop", "off", "finished", "pause", "program_ended", "not_running", "inactive"]) assert.equal(hcAtWork({ state: s, attributes: {} }), false, s);
});

test("the appliances: their name in the languages of the card, and what is theirs is not the room's", () => {
  for (const [name, k] of [["Lave-linge", "washer"], ["Lave-vaisselle", "dishwasher"], ["Sèche-linge", "dryer"], ["Four", "oven"], ["Micro-ondes", "microwave"], ["Waschmaschine", "washer"], ["Geschirrspüler", "dishwasher"], ["Cafetière", "coffee"], ["Réfrigérateur", "fridge"], ["Office lamp", null], ["Fourth room", null], ["Skylight", null], ["Shelly Four", null], ["Kylskåp", "fridge"]]) assert.equal(hcAppliance(name), k, name);
  const h = makeHass({ quiet: true });
  h.devices.oven = { id: "oven", name: "Oven" };
  h.devices.fridge = { id: "fridge", name: "Fridge" };
  let g = put(h, "light.oven", "on", { friendly_name: "Oven Light" }, "kitchen", { device_id: "oven" });
  g = put(g, "binary_sensor.oven_door", "on", { device_class: "door" }, "kitchen", { device_id: "oven" });
  assert.equal(room(read(g), "kitchen").fx, null);
  assert.equal(room(read(g), "kitchen").lights, 3);
  g = put(g, "binary_sensor.fridge_door", "on", { device_class: "door" }, "kitchen", { device_id: "fridge" });
  assert.deepEqual(read(g, { open_after: 0 }).see.map((s) => [s.kind, s.title]), [["fridge", "Fridge"]]);
});

test("the weather: what it looks like, with its temperature; a chosen entity, or none", () => {
  const sky = (weather, config) => read(makeHass({ weather }), config).weather;
  for (const [state, look] of [["sunny", null], ["clear-night", null], ["rainy", "rain"], ["lightning-rainy", "storm"], ["snowy", "snow"], ["fog", "fog"], ["cloudy", "cloudy"]]) assert.equal(sky(state).sky, look, state);
  assert.equal(sky("rainy").temp, "14°");
  assert.equal(sky("rainy", { weather: false }), null);
  assert.equal(sky("unavailable"), null);
});

test("the shutters button never moves a door nor a gate, even without a class", () => {
  const shade = (name) => read(put(makeHass({ quiet: true }), "cover.x", "closed", { friendly_name: name })).shades.includes("cover.x");
  for (const name of ["Garage roller shutter door", "Storeroom Door", "Store room", "Porte rideau garage", "Portail volet", "Gate shutter", "Rolladen Tor"]) assert.equal(shade(name), false, name);
  for (const name of ["Volet salon", "Store banne", "Volet porte-fenêtre", "Patio door blind", "Rideau", "Rollladen Küche"]) assert.equal(shade(name), true, name);
});

test("a cellar has its temperature, not that of the wine nor of the fridge in it", () => {
  const at = (name) => {
    const h = makeHass({ quiet: true });
    h.areas.cellar = { area_id: "cellar", name: "Cave", floor_id: null };
    return room(read(put(h, "sensor.x", "13", { device_class: "temperature", friendly_name: name }, "cellar")), "cellar")?.temp ?? null;
  };
  assert.deepEqual(["Cave Température", "Cave à vin Température", "Cave Congélateur"].map(at), ["13°", null, null]);
});

test("no minus zero, no unknown word that breaks the card", () => {
  assert.equal(read(update(makeHass(), { "weather.home": { attributes: { temperature: -0.3 } } })).weather.temp, "0°");
  assert.ok(read(makeHass(), { entities: { "light.kitchen": { as: "constructor" } } }).rooms.length);
});

test("a group of lights: its hidden lamps stay out, and it is counted again when its lamps change", () => {
  let h = put(makeHass({ quiet: true }), "light.group", "on", { entity_id: ["light.a", "light.b"] });
  h = update(h, { "light.a": { state: "on", attributes: {} }, "light.b": { state: "on", attributes: {} } });
  assert.equal(room(read(h, { entities: { "light.b": "hidden" } }), "kids").lamps.length, 2);
  const { inventory } = read(h);
  assert.equal(hcChanged(inventory, h.states, update(h, { "light.group": { attributes: { brightness: 3 } } }).states), "states");
  assert.equal(hcChanged(inventory, h.states, update(h, { "light.group": { attributes: { entity_id: ["light.a"] } } }).states), "inventory");
});

test("a weather that comes after the card is found", () => {
  const h = makeHass();
  h.entities["weather.home"] = { entity_id: "weather.home" };
  const { "weather.home": later, ...states } = h.states;
  const { inventory } = read({ ...h, states });
  assert.equal(inventory.weather, null);
  assert.equal(hcChanged(inventory, states, { ...states, "weather.home": later }), "inventory");
});

test("the drawn faces have their eyes: nothing but SVG elements", () => {
  for (const look of HC_LOOKS) assert.deepEqual([...new Set([...hcFace(look).matchAll(/<([a-zA-Z]+)/g)].map((m) => m[1]))].filter((n) => !["svg", "rect", "path", "circle", "ellipse"].includes(n)), [], look);
});

test("every kind of house: a sound drawing, every room in its walls, none over another", () => {
  Object.assign(HA_OTHERS, looks);
  const { rooms } = read(makeHass());
  for (const look of HA_LOOKS) {
    for (const mode of ["wide", "narrow", "mini"]) {
      const { plan, yards } = hcLayout(rooms, mode, look);
      const shown = [...plan.places.map((p) => p.id), ...yards.flatMap((y) => y.ids)];
      assert.deepEqual([...shown].sort(), mode === "mini" ? rooms.filter((r) => r.place !== "outside").map((r) => r.id).sort() : rooms.map((r) => r.id).sort(), `${look} ${mode}`);
      for (const p of plan.places) assert.ok(p.left >= 0 && p.top >= 0 && p.left + p.width <= 100 && p.top + p.height <= 100, `${look} ${mode} ${p.id}`);
      const inside = plan.places.filter((p) => !p.loft && !p.yard);
      for (const [i, a] of inside.entries()) for (const b of inside.slice(i + 1)) assert.ok(a.left + a.width <= b.left + 0.01 || b.left + b.width <= a.left + 0.01 || a.top + a.height <= b.top + 0.01 || b.top + b.height <= a.top + 0.01, `${look} ${a.id} ${b.id}`);
      for (const weather of [null, ...HA_WEATHER]) for (const night of [false, true]) sound(hmShellPicture(plan, { weather, night, solar: night }), `${look} ${mode} ${weather}`);
    }
  }
  assert.equal(new Set(HA_LOOKS.map((l) => hcLayout(rooms, "wide", l).plan.key)).size, HA_LOOKS.length);
});

test("a living room has a television even when Home Assistant knows none; `tv` adds or removes it", () => {
  const h = makeHass({ quiet: true });
  delete h.states["media_player.tv"];
  const tv = (id, config) => room(read(h, config), id).tv;
  assert.deepEqual([tv("living"), tv("kids"), tv("bedroom")], [false, null, null], "turned off");
  assert.deepEqual([tv("living", { rooms: { living: { tv: false } } }), tv("bedroom", { rooms: { bedroom: { tv: true } } })], [null, false]);
  assert.equal(room(read(makeHass(), { rooms: { living: { tv: false } } }), "living").tv, null, "even one that is on");
});

test("the name of a room left out takes with it what stood between the two", () => {
  assert.deepEqual(["Apple TV - Kitchen", "Kitchen - Lamp", "Kitchen Ceiling", "Spot - left", "Kitchen", "Kitchen -"].map((n) => hcShortName(n, "Kitchen")), ["Apple TV", "Lamp", "Ceiling", "Spot - left", "Kitchen", "Kitchen -"]);
});

test("the sensor of a thermostat counts only in a room without another", () => {
  const h = makeHass();
  const add = (id, state, device) => {
    h.states[id] = { entity_id: id, state, attributes: id.startsWith("climate.") ? { current_temperature: 16.5 } : { device_class: "temperature", friendly_name: id, unit_of_measurement: "°C" } };
    h.entities[id] = { entity_id: id, area_id: "kids", device_id: device };
  };
  add("climate.valve", "heat", "valve");
  add("sensor.valve_temperature", "16.5", "valve");
  h.states["sensor.kids_temperature"].state = "20.3";
  const temp = (hass, config) => room(read(hass, config), "kids").temp;
  assert.equal(temp(h), "20.3°");
  assert.equal(temp(update(h, { "sensor.kids_temperature": { state: "unavailable" } })), null, "silent for a while, it does not give way to the valve");
  assert.equal(temp(h, { rooms: { kids: { temperature: "sensor.valve_temperature" } } }), "16.5°", "the one chosen wins");
  assert.equal(temp(h, { entities: { "sensor.kids_temperature": "hidden" } }), "16.5°", "alone, it is the one of the room");
});
