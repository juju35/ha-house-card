// What is open around the home and what there is to do there, in the view « Info ».
import assert from "node:assert/strict";
import { test } from "node:test";
import { hcInfoFound } from "../src/house-card/info.js";
import { hcInfoList } from "../src/house-card/info-view.js";
import { hcViewRead } from "../src/house-card/views.js";
import { HC_I18N } from "../src/house-card/i18n/hc-i18n.js";
import { hcT } from "../src/house-card/helpers.js";
import { makeHass, now, read } from "./home.mjs";

const t = (key, vars) => hcT(HC_I18N, "en", key, vars);
const at = (minutes) => new Date(now + minutes * 60000).toISOString();
const day = (n) => at(n * 1440).slice(0, 10);
const info = (hass, config = {}, feed = null, time = now) => {
  const { inventory, ...m } = read(hass, { info: config });
  return hcViewRead("info", hass, inventory, { m, lang: "en", t, now: time, feed });
};
const family = (view, id) => view.families.find((f) => f.id === id);
const put = (hass, platform, key, id, state, attributes = {}) => {
  hass.states[id] = { entity_id: id, state, attributes, last_updated: at(0) };
  hass.entities[id] = { entity_id: id, platform, translation_key: key };
  return hass;
};
const home = () => makeHass({ projects: true, around: true });
const names = (f) => f.tiles.map((x) => `${x.name} | ${x.level}`);

test("what is open around: the first to close on top, then the first to open; each opens its card", () => {
  const f = family(info(home()), "nearby");
  assert.deepEqual(names(f), ["Grocery | amber", "Bakery | green", "Park Pharmacy | green", "Optician | grey", "Recycling centre | grey", "E10 · 1.807\u00a0€ | blue"]);
  assert.deepEqual([f.pill, f.unfolded], [{ level: "green", text: "Open: 3" }, false]);
  assert.match(f.tiles[0].state, /^Until \d/);
  assert.match(f.tiles[3].state, /^Opens tomorrow /);
  assert.equal(f.tiles[5].state, "Station North · 3.2\u00a0km");
  assert.deepEqual(f.tiles.map((x) => x.card.type.slice(7)), ["shop-hours-card", "shop-hours-card", "pharmacies-france-card", "shop-hours-card", "dechetteries-france-card", "carburants-france-card"]);
  assert.deepEqual(f.tiles[0].card.shops, ["binary_sensor.grocery"]);
});

test("a day whose hours nobody knows is said so, never open nor closed", () => {
  const hass = makeHass({ projects: true });
  const unsure = [{ date: day(0), hours: [["09:00", "12:00"]], holiday: "New Year", unsure: true }];
  put(hass, "shop_hours", "open", "binary_sensor.bakery", "on", { friendly_name: "Bakery", kind: "bakery", next_change: at(60), week: unsure });
  put(hass, "pharmacies_france", "status", "sensor.pharmacies", "unknown", { locations: [{ name: "Park Pharmacy", status: null, holiday: true, next_change: null }] });
  put(hass, "dechetteries_france", "status", "sensor.centre", "unavailable", {});
  const f = family(info(hass), "nearby");
  assert.deepEqual(f.tiles.map((x) => [x.name, x.state, x.level]), [["Bakery", "Hours not confirmed", "grey"], ["Park Pharmacy", "Hours not confirmed", "grey"]]);
  assert.equal(f.pill, null);
  // None open: the first of the pharmacies to open
  const closed = (name, next_change) => ({ name, status: "closed", next_change });
  hass.states["sensor.pharmacies"] = { ...hass.states["sensor.pharmacies"], state: "closed", attributes: { locations: [closed("Far", at(900)), closed("First", at(600)), closed("Never", null)] } };
  assert.equal(family(info(hass), "nearby").tiles[0].name, "First");
});

test("a bathing ban is told and unfolds; nothing says that one may swim", () => {
  const hass = makeHass({ projects: true });
  const site = (id, bulletin) => ({ id, name: id, km: 1, bulletin });
  const sites = (list) => put(hass, "baignades_france", null, "sensor.baignades", String(list.length), { sites: list });
  sites([site("Good", { flagged: false, notices: [], results: [{ grade: "good" }] }), site("No bulletin"), site("Over", { notices: [{ date: day(-20), end: day(-10) }] })]);
  assert.equal(family(info(hass), "nearby"), undefined);
  sites([site("Beach", { notices: [{ date: day(-1), end: null }] }), site("Lake", { flagged: true })]);
  const f = family(info(hass), "nearby");
  assert.deepEqual([names(f), f.unfolded, f.pill.level], [["Beach | red", "Lake | red"], true, "red"]);
});

test("a free charging point; none free, no tile", () => {
  const hass = put(makeHass({ projects: true }), "charging_stations_france", "nearest_free", "sensor.nearest", "0.85", { name: "Station Square", free: 2 });
  assert.deepEqual(family(info(hass), "nearby").tiles.map((x) => [x.name, x.state]), [["Station Square", "Free: 2 · 0.9\u00a0km"]]);
  hass.states["sensor.nearest"] = { ...hass.states["sensor.nearest"], state: "unknown", attributes: {} };
  assert.equal(family(info(hass), "nearby"), undefined);
});

test("the outings and the films together, by their time; what is going on says until when", () => {
  const hass = home();
  const e = (title, from, to) => ({ id: title, calendar: "calendar.outings", title, day: false, at: now + from * 60000, end: now + to * 60000 });
  const f = family(info(hass, {}, { events: [e("Over", -90, -30), e("Concert", 300, 400), e("Fair", -60, 120)] }), "outings");
  assert.deepEqual(f.tiles.map((x) => x.name), ["Fair", "The Balloon Trip", "Concert"]);
  assert.match(f.tiles[0].state, /^Until /);
  assert.deepEqual(f.pill, { level: "violet", text: "9 this weekend" });
  // Before the calendar answers, the one it publishes; a showing that has begun is left out
  hass.states["sensor.rialto_next_show"] = { ...hass.states["sensor.rialto_next_show"], state: at(-5) };
  assert.deepEqual(family(info(hass), "outings").tiles.map((x) => x.name), ["Concert in the park"]);
  // Never among the events of the family
  assert.equal(family(info(hass, {}, { events: [e("Concert", 30, 60)] }), "agenda"), undefined);
});

test("the lunch of the school: today's until the early afternoon, then the next; told without a calendar of the holidays", () => {
  const hass = makeHass({ projects: true });
  delete hass.entities["calendar.school_holidays"];
  put(hass, "school_canteen", "today", "sensor.lunch_today", "Fish", { date: day(0) });
  put(hass, "school_canteen", "next", "sensor.lunch_next", "Pasta", { date: day(1), upcoming: [] });
  const noon = new Date(now).setHours(11, 0, 0, 0);
  const evening = new Date(now).setHours(18, 0, 0, 0);
  assert.deepEqual([noon, evening].map((time) => family(info(hass, {}, null, time), "school").sub), ["School lunch · Today · Fish", "School lunch · Tomorrow · Pasta"]);
  hass.states["sensor.lunch_today"].state = hass.states["sensor.lunch_next"].state = "unknown";
  assert.equal(family(info(hass), "school"), undefined);
});

test("the name day: a line on top, escaped; hidden, moved, and no view for it alone", () => {
  const hass = home();
  hass.states["sensor.saint_today"] = { ...hass.states["sensor.saint_today"], state: "<b>St Paul</b>" };
  const view = info(hass);
  assert.deepEqual([view.families[0].id, view.families[0].line], ["saint", ["<b>St Paul</b>", "Tomorrow · St Martial"]]);
  const html = hcInfoList(view.families, { t, tile: null, unfolded: (f) => f.unfolded });
  assert.ok(html.includes("&lt;b&gt;St Paul") && !html.includes("<b>St Paul"));
  assert.equal(family(info(hass, { hide: ["saint"] }), "saint"), undefined);
  assert.equal(info(hass, { order: ["weather"] }).families[0].id, "weather");
  const alone = put(makeHass({}), "saint_of_the_day", "today", "sensor.saint", "St Paul", { upcoming: [] });
  assert.equal(hcInfoFound(alone, {}), null);
});

test("what is hidden is neither read nor asked for", () => {
  const found = hcInfoFound(home(), { info: { hide: ["nearby", "outings", "saint", "school"] } });
  assert.deepEqual([found.places, found.fuels, found.films, found.outings, found.weekend, found.lunch, found.saint], [[], [], [], [], [], [], null]);
  assert.ok(!found.ids.some((id) => /bakery|outings|rialto|saint|lunch|e10/.test(id)));
});

test("the fuels: the first two, or those chosen, in their order, whatever their case; the card opens on them", () => {
  const hass = makeHass({ projects: true });
  for (const [id, fuel, price] of [["e10", "E10", "1.807"], ["sp98", "SP98", "1.927"], ["gazole", "Gazole", "1.7"]]) put(hass, "carburants_france", "best_price", `sensor.${id}`, price, { fuel, brand: "Station" });
  const tiles = (fuels) => family(info(hass, { fuels }), "nearby")?.tiles ?? [];
  const names = (fuels) => tiles(fuels).map((x) => x.name.split(" ")[0]);
  assert.deepEqual([names(), names([]), names("sp98"), names([" gazole", "E10", "E85"]), names(["E85"])], [["E10", "SP98"], ["E10", "SP98"], ["SP98"], ["Gazole", "E10"], []]);
  const { card } = tiles(["SP98", "E10"])[1];
  assert.deepEqual([card.sort_fuel, card.fuels], ["e10", ["sp98", "e10"]]);
  assert.equal(tiles()[0].card.fuels, undefined);
  // Its price not read yet: it comes once it is
  hass.states["sensor.sp98"] = { ...hass.states["sensor.sp98"], state: "unavailable", attributes: {} };
  assert.deepEqual(names(["SP98"]), []);
});
