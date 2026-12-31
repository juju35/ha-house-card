// The view « Info », read from the sample home: what each family finds and says.
import assert from "node:assert/strict";
import { test } from "node:test";
import { hcInfoFound, hcInfoOrder, hcInfoShown, hcOnlyParcel } from "../src/house-card/info.js";
import { hcInfoList } from "../src/house-card/info-view.js";
import { hcViewRead } from "../src/house-card/views.js";
import { HC_I18N } from "../src/house-card/i18n/hc-i18n.js";
import { hcT } from "../src/house-card/helpers.js";
import { makeHass, now, read } from "./home.mjs";

const t = (key, vars) => hcT(HC_I18N, "en", key, vars);
const DAY = 864e5;
const day = (n) => new Date(now + n * DAY).toISOString().slice(0, 10);
const info = (hass, config = {}, feed = null) => {
  const { inventory, ...m } = read(hass, { info: config });
  return hcViewRead("info", hass, inventory, { m, lang: "en", t, now, feed });
};
const put = (hass, platform, id, state, attributes = {}) => {
  hass.states[id] = { entity_id: id, state, attributes, last_updated: new Date(now).toISOString() };
  hass.entities[id] = { entity_id: id, platform };
  return hass;
};
const family = (view, id) => view.families.find((f) => f.id === id);
const said = (f) => f.tiles.map((x) => [x.name, x.state]);
const home = () => makeHass({ projects: true });

test("the families are found by themselves; the weather and the bins alone make no view", () => {
  assert.deepEqual(info(home()).families.map((f) => f.id), ["weather", "parcels", "transport", "bins", "lists"], "the calendars have not answered");
  assert.equal(hcInfoFound(makeHass({}), {}), null);
  assert.ok(hcInfoFound(makeHass({}), { info: { wifi: { ssid: "Guests" } } }));
  const { diaries, school } = hcInfoFound(home(), {});
  assert.deepEqual([diaries, school], [["calendar.family"], "calendar.school_holidays"], "neither the meals nor the holidays among the calendars");
});

test("the parcels: the most pressing first, unfolded when one comes today; one alone for its card", () => {
  const f = family(info(home()), "parcels");
  assert.deepEqual(said(f), [["Headphones", "Out for delivery"], ["Light bulbs", "To collect"], ["Books", "On its way · In 2 days"]]);
  assert.deepEqual([f.unfolded, f.pill.text], [true, "1 today"]);
  const alone = hcOnlyParcel(home(), f.tiles[1].only).states["sensor.parcel_deliveries"];
  assert.deepEqual([alone.state, alone.attributes.deliveries.map((d) => d.description)], ["1", ["Light bulbs"]]);
});

test("the buses and the trains: each line once with the next one, the late and the cancelled", () => {
  const hass = home();
  // A line of the same stop tells the same bus
  put(hass, "public_transport", "sensor.line_c4", "x", { next_departures: hass.states["sensor.main_square_next_departure"].attributes.departures.filter((d) => d.line === "C4") });
  const at = (minutes) => now / 1000 + minutes * 60;
  put(hass, "db_infoscreen", "sensor.central", "x", { next_departures: [{ departure_timestamp: at(20), train: "RE 5", destination: "Coast", is_cancelled: true }, { departure_timestamp: at(-5), train: "RE 1", destination: "Gone" }] });
  const f = family(info(hass), "transport");
  assert.deepEqual(said(f), [["Station", "4 min · 16 min"], ["University", "9 min · +2 min"], ["RE 5 · Coast", "Cancelled"]]);
  assert.deepEqual(f.tiles.map((x) => x.level), ["green", "amber", "red"]);
  hass.states["sensor.main_square_next_departure"].attributes.departures[0].color = "red;background:url(//x)";
  assert.equal(family(info(hass), "transport").tiles[0].badge.color, null, "a colour is a colour or nothing");
});

test("the calendars: today before tomorrow, an event over or far left out; what each publishes until they answer", () => {
  const e = (title, from, to, whole = false) => ({ id: title, calendar: "calendar.family", title, day: whole, at: now + from * 6e4, end: now + to * 6e4 });
  const f = family(info(home(), {}, { events: [e("Cinema", 1500, 1600), e("Dentist", 40, 70), e("Over", -90, -30), e("Far", 14 * 1440, 14 * 1440 + 60)] }), "agenda");
  assert.deepEqual(f.tiles.map((x) => x.name), ["Dentist", "Cinema"]);
  assert.match(f.tiles[0].state, / · In 40 minutes$/);
  assert.match(f.tiles[1].state, /^Tomorrow · /);
  assert.deepEqual([f.unfolded, f.pill.text], [true, "1 today"]);
  const hass = home();
  hass.states["calendar.family"].attributes = { friendly_name: "Family", message: "Cinema", start_time: new Date(now + DAY).toISOString(), end_time: new Date(now + DAY + 36e5).toISOString() };
  const early = family(info(hass), "agenda");
  assert.deepEqual([early.tiles[0].name, early.unfolded, early.pill], ["Cinema", false, null]);
});

test("the school: what tomorrow is, and the next holidays", () => {
  const at = (n) => Date.parse(`${day(n)}T00:00`);
  const school = (from, to, config) => family(info(home(), config, { events: [{ id: "h", calendar: "calendar.school_holidays", title: "Summer holidays", day: true, at: at(from), end: at(to) }] }), "school");
  assert.deepEqual(said(school(12, 60)), [["Tomorrow", "School day"], ["Summer holidays", "In 12 days"]]);
  const during = school(-3, 5);
  assert.deepEqual([during.tiles[0].state, /^Until /.test(during.tiles[1].state)], ["School holidays", true]);
  assert.equal(school(12, 60, { options: { school: { school_days: ["mon", "thu"] } } }).tiles[0].state, "Weekend");
});

test("the weather: the rain to come, and the alerts in their colour", () => {
  const hass = put(home(), "meteo_france", "sensor.weather_alert", "Orange", { "Vent violent": "Orange", Orages: "Vert" });
  const forecast = { daily: [{ datetime: new Date(now).toISOString(), temperature: 16, templow: 8 }], hourly: [{ datetime: new Date(now + 40 * 6e4).toISOString(), condition: "rainy" }] };
  const f = family(info(hass, {}, { forecast }), "weather");
  assert.deepEqual(f.tiles.map((x) => x.name).slice(1), ["Rain", "Vent violent"]);
  assert.deepEqual([f.tiles[0].state, f.tiles[1].state, f.pill.level, f.unfolded], ["↑ 16° ↓ 8°", "In 40 minutes", "amber", true]);
  assert.equal(family(info(put(home(), "meteo_france", "sensor.weather_alert", "Vert", { Orages: "Vert" })), "weather").tiles.length, 1);
});

test("the header: the town, then the next departure by its line and its time, not a list of places", () => {
  const under = (hass, config) => info(hass, config).under;
  const only = { hide: ["parcels", "agenda", "school", "lists", "bins"] };
  assert.equal(under(home(), { ...only, city: " Riverside " }), "Riverside · C4 → Station · 4 min");
  assert.equal(under(home(), only), "C4 → Station · 4 min");
  const hass = home();
  hass.states["weather.home"].attributes.friendly_name = "Rennes";
  assert.equal(under(hass, only), "C4 → Station · 4 min", "the name of any other weather is not a town");
  hass.entities["weather.home"].platform = "meteo_france";
  assert.equal(under(hass, only), "Rennes · C4 → Station · 4 min");
  assert.match(family(info(hass, only), "weather").sub, /^Rennes · 14° · /);
  assert.equal(under(hass, { ...only, city: false }), "C4 → Station · 4 min");
  // The weather says it itself
  assert.match(under(hass, { hide: [...only.hide, "transport"], cards: [{ type: "markdown" }] }), /^Rennes · 14° · /);
});

test("hidden, folded, in another order, with other cards and the options of a card", () => {
  const config = { order: ["lists", "cards"], hide: ["bins"], unfold: { lists: true, parcels: false }, cards: [{ type: "markdown", content: "a" }], options: { parcels: { max_events: 2, type: "custom:other" } } };
  const view = info(home(), config);
  assert.deepEqual(view.families.map((f) => f.id), ["lists", "cards", "weather", "parcels", "transport"]);
  assert.deepEqual([family(view, "lists").unfolded, family(view, "parcels").unfolded], [true, false]);
  const { card } = family(view, "parcels").tiles[0];
  assert.deepEqual([card.type, card.max_events, card.illustration], ["custom:parcel-card", 2, false]);
  assert.deepEqual(hcInfoOrder({ info: { order: ["share", "nothing"] } }).slice(0, 2), ["share", "weather"]);
  assert.deepEqual(["bins", "lists", "agenda"].map((id) => hcInfoShown({ info: config }, id)), ["hidden", true, "auto"]);
  assert.deepEqual(hcInfoOrder({ info: "wrong" }).length, 9);
});

test("the Wi-Fi password never goes into the list, and what others write is escaped", () => {
  const hass = home();
  hass.states["sensor.parcel_deliveries"].attributes.deliveries[0].description = "<img src=x onerror=alert(1)>";
  const view = info(hass, { wifi: { ssid: "Guests", password: "a-secret" }, wero: { url: "https://example.com/pay" }, unfold: { share: true } });
  const html = hcInfoList(view.families, { t, tile: null, unfolded: (f) => f.unfolded });
  assert.ok(html.includes("Guests") && !html.includes("a-secret") && !html.includes("example.com/pay"));
  assert.ok(html.includes("&lt;img") && !html.includes("<img"));
});

test("what is hidden is neither read nor asked for; all hidden, no view", () => {
  const found = hcInfoFound(home(), { info: { hide: ["agenda", "lists", "weather"] } });
  assert.deepEqual([found.diaries, found.todos, found.weather], [[], [], null]);
  assert.ok(!found.ids.includes("calendar.family"));
  assert.equal(hcInfoFound(home(), { info: { hide: ["school", "agenda", "parcels", "transport", "lists"] } }), null);
});

test("a parcel expected at an hour, as Parcel writes it or by its timestamp; an event keeps its name when another is over", () => {
  const hass = home();
  const { deliveries } = hass.states["sensor.parcel_deliveries"].attributes;
  deliveries[2].date_expected = `${day(1)} 14:00:00`;
  assert.equal(family(info(hass), "parcels").tiles[2].state, "On its way · Tomorrow");
  Object.assign(deliveries[2], { date_expected: null, timestamp_expected: (now + 2 * DAY) / 1000 });
  assert.equal(family(info(hass), "parcels").tiles[2].state, "On its way · In 2 days");
  const e = (id) => ({ id, calendar: "calendar.family", title: "Cinema", day: false, at: now + 36e5, end: now + 72e5 });
  const ids = ["a-1", "a-0"].map((id) => family(info(home(), {}, { events: [e(id)] }), "agenda").tiles[0].id);
  assert.equal(ids[0], ids[1]);
});

test("the last thing ticked leaves the list open until its card is closed", () => {
  const hass = home();
  hass.states["todo.shopping"].state = "0";
  assert.equal(family(info(hass), "lists"), undefined);
  const { inventory, ...m } = read(hass, {});
  const view = hcViewRead("info", hass, inventory, { m, lang: "en", t, now, feed: null, tile: "lists:todo.shopping" });
  assert.deepEqual(family(view, "lists").tiles.map((x) => x.id), ["lists:todo.shopping"]);
});
