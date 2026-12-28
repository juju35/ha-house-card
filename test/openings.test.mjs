// The openings of a room: their kind, the cover of each, their place in the picture. And the fans.
import assert from "node:assert/strict";
import { test } from "node:test";
import { hmRoomPicture } from "../src/house-art/house.js";
import { HA_KINDS } from "../src/house-art/rooms.js";
import { HA_WALLS_OF, haPlaced } from "../src/house-art/walls.js";
import { hcCoverKind, hcFanKind, hcOpeningKind } from "../src/house-card/opening-kinds.js";
import { hcChanged, hcInventory } from "../src/house-card/model.js";
import { makeHass, read } from "./home.mjs";

const add = (h, area, id, state, attributes = {}, more = {}) => {
  h.states[id] = { entity_id: id, state, attributes };
  h.entities[id] = { entity_id: id, area_id: area, device_id: null, ...more };
  return h;
};
// A bathroom has neither an opening nor a cover in the mock home
const wall = (things, config = {}, area = "bathroom") => {
  const h = makeHass({ quiet: true });
  for (const [id, state, name, dc, more = {}] of things) add(h, area, id, state, { friendly_name: name, device_class: dc, ...more.attributes }, more.entity);
  return read(h, config).rooms.find((r) => r.id === area).openings;
};
const W = "window";
const S = "shutter";

test("the kind of an opening, in several languages, and as corrected", () => {
  const kind = (name, dc, more = {}) => hcOpeningKind({ dc, names: [name], ...more });
  for (const [name, dc, wanted] of [
    ["Fenêtre salon", W, W], ["Fenêtre simple WC", W, "window_single"], ["Window, one sash", "opening", "window_single"], ["Fenster einflügelig", W, "window_single"], ["Fenêtre double", W, W], ["Baie vitrée", W, "bay"], ["Schiebetür", "door", "bay"], ["Porte-fenêtre", "door", "french"], ["Porte-fenêtre simple cuisine", W, "french_single"], ["Porte fenêtre 1 vantail", "door", "french_single"], ["Capteur porte fenêtre double salon", W, "french"], ["Balkontür einflügelig", W, "french_single"], ["Balkontür", W, "french"], ["Velux", W, "roof"], ["Dachfenster", "opening", "roof"],
    ["Porte d'entrée", "door", "entry"], ["Haustür", "door", "entry"], ["Puerta del baño", "door", "inner"], ["Porte de garage", "garage", "garage"], ["Portail", "gate", "gate"], ["Garden gate", "opening", "gate"], ["Contact", "opening", W],
  ]) assert.equal(kind(name, dc), wanted, name);
  assert.equal(kind("Porte", "door", { room: "hall" }), "entry", "the door of the hall");
  assert.equal(kind("Fenêtre", W, { wanted: "bay" }), "bay");
  assert.equal(kind("Fenêtre", W, { wanted: "nonsense" }), W);
});

test("the kind of a cover and of a fan", () => {
  const cover = (name, dc, wanted) => hcCoverKind({ dc, names: [name], wanted });
  for (const [name, dc, kind] of [["Volet", S, "roller"], ["Volets battants", S, "swing"], ["Store vénitien", "blind", "venetian"], ["Rollo", "blind", "shade"], ["Shade", "shade", "shade"], ["Rideaux", "curtain", "curtains"], ["Store banne", "awning", "awning"], ["Store banne", undefined, "awning"], ["Vorhang", undefined, "curtains"]]) assert.equal(cover(name, dc), kind, name);
  assert.equal(cover("Volet", S, "swing"), "swing");
  const fan = (name, icon = "") => hcFanKind({ names: [name], icon });
  assert.deepEqual([fan("Ventilateur"), fan("Ventilateur de plafond"), fan("Turmventilator"), fan("Purificateur"), fan("VMC"), fan("Kitchen hood"), fan("Fan", "mdi:ceiling-fan")], ["stand", "ceiling", "tower", "purifier", null, null, "ceiling"]);
});

test("each cover goes to its window: by its device, its name, the correction, else the next one", () => {
  const two = [["binary_sensor.a", "off", "Street window", W], ["binary_sensor.b", "on", "Garden window", W]];
  const down = { attributes: { current_position: 0 } };
  assert.deepEqual(wall([...two, ["cover.x", "closed", "Garden shutter", S, down], ["cover.y", "open", "Street shutter", S, { attributes: { current_position: 100 } }]]), [{ t: W, open: 0, covers: [["roller", 0]] }, { t: W, open: 1, covers: [["roller", 1]] }], "by their name");
  assert.deepEqual(wall([...two, ["cover.x", "closed", "Shutter", S]]).map((o) => o.covers.length), [1, 0], "no name to tell: the first free one");
  assert.deepEqual(wall([...two, ["cover.x", "closed", "Shutter", S]], { entities: { "cover.x": { window: "binary_sensor.b" } } }).map((o) => o.covers.length), [0, 1], "as corrected");
  assert.equal(wall([...two, ["cover.x", "closed", "Shutter", S]], { entities: { "cover.x": { window: false } } }).length, 3, "a window of its own");
  assert.deepEqual(wall([["cover.x", "closed", "Shutter", S], ["cover.y", "closed", "Baie", S]]).map((o) => o.t), [W, "bay"], "without a sensor, a window is drawn for each");
  const both = wall([["binary_sensor.a", "off", "Window", W], ["cover.x", "closed", "Shutter", S], ["cover.y", "open", "Curtain", "curtain"]]);
  assert.deepEqual(both, [{ t: W, open: 0, covers: [["roller", 1], ["curtains", 0]] }], "a curtain and a shutter share it");
  assert.equal(wall([["cover.x", "closed", "Left", S], ["cover.all", "closed", "All", S, { attributes: { entity_id: ["cover.x"] } }]]).length, 1, "a group is not one more");
  assert.deepEqual(wall([["binary_sensor.a", "unavailable", "Window", W]]), [{ t: W, open: 0, covers: [] }]);
});

test("the awning that is open is out; the garage door is as far as it is up", () => {
  assert.deepEqual(wall([["cover.x", "open", "Awning", "awning"]])[0].covers, [["awning", 1]]);
  assert.deepEqual(wall([["cover.x", "closed", "Awning", "awning"]])[0].covers, [["awning", 0]]);
  const garage = (state, position) => wall([["cover.g", state, "Big door", "garage", { attributes: { current_position: position } }]], { entities: { "cover.garage_door": "hidden" } }, "garage")[0].open;
  assert.deepEqual([garage("closed", 0), garage("open", 50), garage("open", 100)], [0, 0.5, 1]);
});

test("the order of the openings, and an entity given a kind from anywhere", () => {
  const list = [["binary_sensor.a", "off", "Window", W], ["binary_sensor.b", "off", "Front door", "door"]];
  assert.deepEqual(wall(list, { entities: { "binary_sensor.b": { order: 1 }, "binary_sensor.a": { order: 2 } } }).map((o) => o.t), ["entry", W]);
  assert.deepEqual(wall([["binary_sensor.c", "on", "Vibration", "vibration"]], { entities: { "binary_sensor.c": { opening: "french" } } }), [{ t: "french", open: 1, covers: [] }]);
  assert.deepEqual(wall([["cover.c", "open", "Thing", "damper"]], { entities: { "cover.c": { opening: "venetian" } } })[0].covers, [["venetian", 0]]);
});

test("the shutters button never moves an awning, a door nor a gate", () => {
  const h = makeHass({ quiet: true });
  add(h, "living", "cover.awning", "open", { device_class: "awning" });
  add(h, "garage", "cover.gate", "open", { device_class: "gate" });
  assert.ok(!read(h).shades.some((id) => ["cover.awning", "cover.gate", "cover.garage_door"].includes(id)));
});

test("the places of each room: within its picture, apart, and the pieces they replace exist", () => {
  const o = (t, open = 0) => ({ t, open, covers: [] });
  for (const [type, { windows, doors, drop = [] }] of Object.entries(HA_WALLS_OF)) {
    const k = HA_KINDS[type];
    const art = [];
    k.draw((...x) => art.push(...x), () => {});
    for (const i of [...drop, ...windows, ...doors].flatMap((s) => s.drop ?? s)) assert.ok(art[i], `${type}: piece ${i}`);
    const { placed, more } = haPlaced(type, [...windows.map(() => o("window")), ...doors.map(() => o("entry"))]);
    assert.equal(more, 0, type);
    for (const p of placed) assert.ok(p.x >= k.x && p.x + p.w <= k.x + k.w + (p.extra || 0) && p.y + p.h <= 280, `${type}: ${p.t} at ${p.x}`);
    const seen = placed.filter((p) => p.t === "window").sort((a, b) => a.x - b.x);
    for (let i = 1; i < seen.length; i++) assert.ok(seen[i - 1].x + seen[i - 1].w < seen[i].x, `${type}: two windows overlap`);
  }
});

test("more openings than places: the open ones are drawn, the others counted", () => {
  const list = [...Array(5)].map((_, i) => ({ t: "window", open: Number(i > 2), covers: [] }));
  const { placed, more } = haPlaced("dining", list);
  assert.equal(placed.length + more, 5);
  assert.equal(placed.filter((p) => p.open).length, 2);
  assert.deepEqual(haPlaced("garden", list), { placed: [], more: 0 });
});

test("the fans of a room, at rest and at work; an extractor is not drawn", () => {
  const h = add(add(makeHass({ quiet: true }), "kids", "fan.a", "on", { friendly_name: "Ceiling fan" }), "kids", "fan.b", "off", { friendly_name: "VMC" });
  assert.deepEqual(read(h).rooms.find((r) => r.id === "kids").fans, [{ k: "ceiling", on: true }]);
  assert.deepEqual(read(h, { entities: { "fan.a": { fan: "tower" }, "fan.b": { fan: "purifier" } } }).rooms.find((r) => r.id === "kids").fans, [{ k: "tower", on: true }, { k: "purifier", on: false }]);
});

test("the blades turn at work alone, and never for who asks for no animation", () => {
  const moves = (on, still) => hmRoomPicture({ type: "kids", w: 130, h: 120, fans: [{ k: "stand", on }], still }).includes("@keyframes");
  assert.deepEqual([moves(true), moves(false), moves(true, true)], [true, false, false]);
});

test("what cools, cleans, dampens or dries the air of a room", () => {
  const kids = (h, config) => read(h, config).rooms.find((r) => r.id === "kids");
  const modes = { hvac_modes: ["off", "heat", "cool"] };
  let h = makeHass({ quiet: true });
  h = add(h, "kids", "climate.ac", "cool", { friendly_name: "Clim", hvac_action: "cooling", ...modes });
  h = add(h, "kids", "climate.mobile", "off", { friendly_name: "Climatiseur mobile", ...modes });
  h = add(h, "kids", "humidifier.a", "on", { friendly_name: "Brume", device_class: "humidifier" });
  h = add(h, "kids", "humidifier.b", "off", { friendly_name: "Salle", device_class: "dehumidifier" });
  h = add(h, "kids", "humidifier.c", "on", { friendly_name: "Déshumidificateur" });
  h = add(h, "kids", "fan.d", "on", { friendly_name: "Humidificateur" });
  const drawn = [["split", "cool"], ["portable", false], ["humidifier", true], ["humidifier", true], ["dehumidifier", false], ["dehumidifier", true]];
  const sorted = (fans) => fans.map((f) => [f.k, f.on].join()).sort();
  assert.deepEqual(sorted(kids(h).fans), drawn.map((x) => x.join()).sort());
  // A thermostat that only heats is a radiator, unless told otherwise
  const bare = makeHass({ quiet: true });
  delete bare.states["climate.kids"];
  const heater = add(bare, "kids", "climate.r", "heat", { friendly_name: "Radiateur", hvac_action: "heating", hvac_modes: ["off", "heat"] });
  assert.deepEqual([kids(heater).fans, kids(heater).heat], [[], true]);
  const told = kids(heater, { entities: { "climate.r": { fan: "split" } } });
  assert.deepEqual([told.fans, told.heat], [[{ k: "split", on: "heat" }], false], "its air is warm, no radiator glows");
});

test("an air conditioner told late, when Home Assistant starts, is drawn once it is known", () => {
  const h = add(makeHass({ quiet: true }), "kids", "climate.ac", "unavailable", { friendly_name: "Clim" });
  const inventory = hcInventory(h, {});
  const after = { ...h.states, "climate.ac": { ...h.states["climate.ac"], state: "cool", attributes: { friendly_name: "Clim", hvac_modes: ["off", "cool"] } } };
  assert.equal(hcChanged(inventory, h.states, after), "inventory");
});
