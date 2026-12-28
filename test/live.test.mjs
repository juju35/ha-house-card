// The card in a real page (Chromium): Home Assistant sends an update several times a second, and nothing must flicker,
// be drawn for nothing, nor move the page. With an <ha-card> that lays its content out a microtask late, as Home
// Assistant's, and without the browser's scroll anchoring, which hides these bugs in Chromium and does not exist in Safari.
// Needs the built bundle (`npm run build`) and Chromium (`npx playwright install chromium`, or CHROMIUM_PATH).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { after, test } from "node:test";
import { makeHass, NOW, PEOPLE } from "../scripts/screenshots/mock.mjs";
import * as harness from "../scripts/screenshots/harness.mjs";

const built = existsSync(`${harness.root}dist/ha-house-card.js`);
const browser = built ? await harness.launch().catch(() => null) : null;
const skip = !browser && (built ? "no Chromium" : "no bundle (npm run build)");
after(() => browser?.close());

// What the pages below use: `set(changes)` sends an update as Home Assistant does, `watch()` counts what it changes.
const TOOLS = `
window.card = () => document.querySelector("#root > :last-child");
window.frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
window.set = (changes, more = {}) => {
  const el = card(), h = el.hass, states = { ...h.states };
  for (const [id, c] of Object.entries(changes)) states[id] = { ...states[id], entity_id: id, ...c, attributes: { ...states[id]?.attributes, ...c.attributes } };
  el.hass = { ...h, ...more, states };
};
window.watch = () => {
  const seen = { nodes: 0, attributes: [], texts: 0 };
  const o = new MutationObserver((list) => { for (const m of list) { if (m.type === "childList") seen.nodes += m.addedNodes.length + m.removedNodes.length; else if (m.type === "attributes") seen.attributes.push([m.target.className || m.target.localName, m.attributeName].join(".")); else seen.texts++; } });
  o.observe(card().shadowRoot, { childList: true, subtree: true, attributes: true, characterData: true });
  return async () => { await frame(); o.disconnect(); return seen; };
};
window.$ = (s) => card().shadowRoot.querySelector(s);
`;
const open = async (config = {}, { tag = "house-card", width = 390, hass = makeHass(), setup = "", height = 700 } = {}) => {
  const page = await harness.openPage(browser, { theme: "light", width, icons: {}, lit: true, now: NOW });
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.setViewportSize({ width: width + 32, height });
  await page.addStyleTag({ content: "html { overflow-anchor: none; }" });
  await page.addScriptTag({ content: TOOLS + setup });
  await harness.mountCard(page, { tag, hass, config: { people: PEOPLE, ...config } });
  await page.waitForTimeout(200);
  return page;
};
const live = (name, options, run) =>
  test(name, { skip }, async () => {
    const page = await open(options.config, options);
    try {
      await run(page);
      assert.deepEqual(page.errors, []);
    } finally {
      await page.close();
    }
  });
// Stands for the Room card: counts what it is given
const ROOM_CARD = `customElements.define("room-card", class extends HTMLElement {
  setConfig(c) { this.config = c; window.made = (window.made || 0) + 1; this.style.display = "block"; this.style.height = "300px"; }
  set hass(h) { this.updates = (this.updates || 0) + 1; }
});`;

// The fields of a form, those of its groups and sections included
const FIELDS = "window.fields = (schema) => schema.flatMap((s) => (s.schema ? fields(s.schema) : [s]));";

for (const tag of ["house-card", "house-mini-card"]) {
  live(`${tag}: an update about something else reads and draws nothing`, { tag }, async (page) => {
    const r = await page.evaluate(async () => {
      const end = watch();
      let renders = 0;
      const el = card(), render = el._render;
      el._render = function (...a) { renders++; return render.apply(this, a); };
      for (let i = 0; i < 50; i++) set({ "sensor.elsewhere": { state: String(i) }, "sensor.solar_power": { state: String(3900 + i) } });
      return { ...(await end()), renders };
    });
    assert.deepEqual(r, { nodes: 0, attributes: [], texts: 0, renders: 0 });
  });

  live(`${tag}: a number that moves by a decimal nobody sees writes nothing`, { tag }, async (page) => {
    const r = await page.evaluate(async () => {
      const end = watch();
      for (let i = 1; i <= 50; i++) set({ "sensor.kitchen_temperature": { state: String(21.4 + i * 1e-5) }, "light.kitchen": { attributes: { brightness: 130 + i } }, "cover.living_shutter": { attributes: { current_position: 100 } } });
      return end();
    });
    assert.deepEqual(r, { nodes: 0, attributes: [], texts: 0 });
  });
}

live("a light turned on changes one picture and the words about it, no node", {}, async (page) => {
  const r = await page.evaluate(async () => {
    const before = $('.room[data-id="living"] img').src;
    const shell = $(".shell").src;
    const end = watch();
    set({ "light.living": { state: "on" } });
    return { ...(await end()), changed: before !== $('.room[data-id="living"] img').src, shell: shell === $(".shell").src };
  });
  assert.equal(r.nodes, 0);
  assert.equal(r.changed, true);
  assert.equal(r.shell, true, "the house itself is not drawn again");
  assert.deepEqual(r.attributes.filter((a) => a.endsWith(".src")), ["img.src"]);
});

live("a state seen before is not drawn again: its picture is kept", {}, async (page) => {
  const made = await page.evaluate(async () => {
    let n = 0;
    const create = URL.createObjectURL;
    URL.createObjectURL = (b) => { n++; return create.call(URL, b); };
    for (let i = 0; i < 20; i++) set({ "light.living": { state: i % 2 ? "off" : "on" } });
    return n;
  });
  assert.equal(made, 1);
});

for (const [name, options] of [["the card", {}], ["the wide card", { width: 1200, height: 500 }], ["the mini card", { tag: "house-mini-card", height: 300 }]]) {
  live(`${name}: the page scrolled to its end stays there`, options, async (page) => {
    const r = await page.evaluate(async () => {
      const space = document.createElement("div");
      space.style.height = "600px";
      document.body.prepend(space);
      const root = document.scrollingElement;
      root.scrollTop = 1e6;
      const [top, height] = [root.scrollTop, root.scrollHeight];
      const tops = new Set();
      root.ownerDocument.addEventListener("scroll", () => tops.add(root.scrollTop));
      for (let i = 0; i < 30; i++) {
        set({ "light.living": { state: i % 2 ? "off" : "on" }, "sensor.kitchen_temperature": { state: String(21 + (i % 3) / 10) }, "cover.living_shutter": { attributes: { current_position: (i * 25) % 101 } } });
        tops.add(root.scrollTop);
        await new Promise(requestAnimationFrame);
        tops.add(root.scrollTop);
      }
      return { top, height, tops: [...tops], after: root.scrollHeight };
    });
    assert.ok(r.top > 100, "the page scrolls");
    assert.deepEqual(r.tops, [r.top]);
    assert.equal(r.after, r.height, "same height");
  });
}

live("the place of the house is kept while its pictures load", {}, async (page) => {
  const r = await page.evaluate(() => {
    const el = document.createElement("house-card");
    el.setConfig({ type: "custom:house-card" });
    el.hass = card().hass;
    document.getElementById("root").appendChild(el);
    return new Promise((done) => {
      const heights = new Set();
      let n = 0;
      const look = () => {
        heights.add(el.offsetHeight);
        if (n++ < 20) requestAnimationFrame(look);
        else done([...heights]);
      };
      requestAnimationFrame(look);
    });
  });
  assert.equal(r.length, 1, `heights seen: ${r}`);
});

live("the time goes by: one timer, only while an opening is shown, stopped when the card leaves", {}, async (page) => {
  const r = await page.evaluate(async () => {
    const out = [!!card()._timer];
    set({ "binary_sensor.bedroom_window": { state: "off" } });
    out.push(!!card()._timer);
    set({ "binary_sensor.bedroom_window": { state: "on" } });
    const first = card()._timer;
    set({ "light.living": { state: "on" } });
    out.push(first === card()._timer);
    const el = card();
    el.remove();
    out.push(!!el._timer);
    document.getElementById("root").appendChild(el);
    out.push(!!el._timer);
    return out;
  });
  assert.deepEqual(r, [true, false, true, false, true]);
});

live("the Room card hears at once from its room, once a second from the rest of the house", { setup: ROOM_CARD }, async (page) => {
  const r = await page.evaluate(async () => {
    $('.room[data-id="living"]').click();
    const kid = $("room-card");
    const out = [kid.updates];
    for (let i = 0; i < 40; i++) set({ "sensor.solar_power": { state: String(i) } });
    out.push(kid.updates);
    set({ "sensor.living_humidity": { state: "46" } });
    out.push(kid.updates);
    set({}, { themes: { darkMode: true } });
    out.push(kid.updates);
    for (let i = 0; i < 40; i++) set({ "sensor.solar_power": { state: String(100 + i) } });
    await new Promise((d) => setTimeout(d, 1100));
    out.push(kid.updates);
    set({ "sensor.solar_power": { state: "1" } });
    $(".back").click();
    return { out, late: card()._late };
  });
  assert.deepEqual(r, { out: [1, 1, 2, 3, 4], late: null });
});

for (const [width, wide] of [[390, false], [1200, true]]) {
  live(`at ${width} px the house is drawn once, at its width`, { width }, async (page) => {
    const r = await page.evaluate(async () => {
      let draws = 0;
      const el = document.createElement("house-card"), draw = el._draw;
      el._draw = function () { draws++; return draw.call(this); };
      el.setConfig({ type: "custom:house-card" });
      el.hass = card().hass;
      const before = draws;
      document.getElementById("root").appendChild(el);
      await frame();
      return { before, draws, wide: $("ha-card").classList.contains("wide") };
    });
    assert.deepEqual(r, { before: 0, draws: 1, wide });
  });
}

live("a room opens with the Room card, made once and kept while the house goes on", { setup: ROOM_CARD }, async (page) => {
  const r = await page.evaluate(async () => {
    $('.room[data-id="living"]').click();
    const kid = $("room-card");
    const end = watch();
    for (let i = 0; i < 10; i++) set({ "light.kitchen": { state: i % 2 ? "on" : "off" } });
    const seen = await end();
    const same = kid === $("room-card");
    $(".back").click();
    return { made: window.made, updates: kid.updates, config: kid.config, same, nodes: seen.nodes, gone: !$("room-card"), kept: card()._cards.length };
  });
  assert.deepEqual([r.made, r.updates, r.same, r.nodes, r.gone, r.kept], [1, 1, true, 0, true, 0]);
  assert.equal(r.config.embedded, true);
  assert.equal(r.config.area, "living");
});

live("a room open on a phone starts at its top; an update never moves the page", { setup: ROOM_CARD }, async (page) => {
  const r = await page.evaluate(async () => {
    const root = document.scrollingElement;
    root.scrollTop = 300;
    $('.room[data-id="garage"]').click();
    await frame();
    const top = Math.round(card().getBoundingClientRect().top);
    root.scrollTop = 60;
    const kept = root.scrollTop;
    for (let i = 0; i < 10; i++) set({ "light.garage": { state: i % 2 ? "on" : "off" } });
    await frame();
    return { top, moved: root.scrollTop - kept };
  });
  assert.ok(r.top >= 0 && r.top <= 64, `clear of the bar of Home Assistant: ${r.top}`);
  assert.equal(r.moved, 0);
});

live("the width around the limit switches the layout once, not back and forth", { width: 1000 }, async (page) => {
  const r = await page.evaluate(async () => {
    const out = [];
    for (const w of [905, 895, 880, 865, 880, 895, 905]) {
      document.body.style.width = `${w}px`;
      await frame();
      out.push($("ha-card").classList.contains("wide"));
    }
    return out;
  });
  assert.deepEqual(r, [true, true, true, false, false, false, true]);
});

live("the mini card unfolds, folds back on a click elsewhere, not on one in it nor in a dialog", { tag: "house-mini-card" }, async (page) => {
  const r = await page.evaluate(async () => {
    const full = () => !!$(".house") && !$(".mini");
    const out = [full()];
    $(".fold").click();
    out.push(full());
    $(".person").click();
    out.push(full());
    const dialog = document.body.appendChild(document.createElement("ha-more-info-dialog"));
    dialog.click();
    out.push(full());
    document.body.click();
    out.push(full(), card().offsetHeight);
    return out;
  });
  assert.deepEqual(r, [false, true, true, true, false, 92]);
});

live("the buttons act on what is shown at the time of the press", {}, async (page) => {
  const r = await page.evaluate(async () => {
    const calls = [];
    const callService = async (...a) => calls.push(a);
    set({ "light.living": { state: "on" } }, { callService });
    $('[data-act="lights"]').click();
    $('[data-act="shades"]').click();
    set(Object.fromEntries(["bedroom", "kids", "living"].map((r) => [`cover.${r}_shutter`, { state: "closed", attributes: { current_position: 0 } }])));
    $('[data-act="shades"]').click();
    return calls;
  });
  assert.deepEqual(r[0], ["homeassistant", "turn_off", { entity_id: ["light.kitchen", "light.kitchen_spot_1", "light.kitchen_spot_2", "light.living", "light.laundry"] }]);
  assert.deepEqual(r.slice(1).map((c) => c[1]), ["close_cover", "open_cover"]);
});

live("names and pictures from Home Assistant are escaped", {}, async (page) => {
  const r = await page.evaluate(async () => {
    const evil = '"><img src=x onerror="window.hacked=1">';
    set({ "person.robin": { attributes: { friendly_name: evil, entity_picture: evil } }, "binary_sensor.bedroom_window": { attributes: { friendly_name: evil } }, "media_player.tv": { attributes: { media_title: evil } } }, { areas: { ...card().hass.areas, kitchen: { area_id: "kitchen", name: evil, floor_id: "ground" } } });
    await new Promise((d) => setTimeout(d, 200));
    return [!!window.hacked, card().shadowRoot.querySelectorAll('img[src="x"]').length];
  });
  assert.deepEqual(r, [false, 0]);
});

live("the buttons of the config: a script by its name, an action with its data", { config: { actions: ["script.bed", { name: "Away", action: "alarm_control_panel.alarm_arm_away", entity: "alarm_control_panel.home", data: { code: "x" } }, { icon: "mdi:help" }] } }, async (page) => {
  const r = await page.evaluate(() => {
    const calls = [];
    set({ "script.bed": { state: "off", attributes: { friendly_name: "Going to bed" } }, "light.living": { state: "on" } }, { callService: async (...a) => calls.push(a) });
    const own = [...card().shadowRoot.querySelectorAll('[data-act^="own-"]')];
    for (const b of own) b.click();
    return { names: own.map((b) => b.textContent), calls };
  });
  assert.deepEqual(r.names, ["Going to bed", "Away"]);
  assert.deepEqual(r.calls, [["script", "turn_on", { entity_id: "script.bed" }], ["alarm_control_panel", "alarm_arm_away", { code: "x", entity_id: "alarm_control_panel.home" }]]);
});

live("a wrong option given to the Room card leaves the rest of the room", { config: { rooms: { living: { card: { bad: true } } } }, setup: ROOM_CARD.replace("this.config = c;", 'if (c.bad) throw new Error("bad"); this.config = c;') }, async (page) => {
  const r = await page.evaluate(() => {
    $('.room[data-id="living"]').click();
    return [$(".about h2").textContent, !!$("room-card")];
  });
  assert.deepEqual(r, ["Living room", false]);
});

live("the editor writes only what differs from the defaults, and keeps the options of a person", { setup: `${FIELDS}customElements.define("ha-form", class extends HTMLElement {});` }, async (page) => {
  const r = await page.evaluate((people) => {
    const ed = document.createElement("house-card-editor");
    ed.hass = card().hass;
    ed.setConfig({ type: "custom:house-card", people, rooms: { kitchen: { order: 1 } } });
    const form = ed.querySelector("ha-form");
    let out;
    ed.addEventListener("config-changed", (ev) => (out = ev.detail.config));
    form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, people: ["person.robin", "person.alex"], solar: "no", open_after: 10, title: "" } } }));
    return { out, labels: fields(form.schema).map((s) => form.computeLabel(s)) };
  }, PEOPLE);
  assert.deepEqual(r.out, { type: "custom:house-card", people: [PEOPLE[2], PEOPLE[0]], rooms: { kitchen: { order: 1 } }, solar: false });
  assert.ok(!r.labels.some((l) => l.startsWith("ed_")));
});

live("a room renamed, hidden or moved: the house follows, no room left in the place of another", {}, async (page) => {
  const r = await page.evaluate(async () => {
    const names = () => [...card().shadowRoot.querySelectorAll(".room")].map((b) => [b.dataset.id, b.querySelector(".what span").textContent]);
    const out = [];
    for (const rooms of [{ kitchen: { order: 2 }, living: { order: 1 } }, { kitchen: { name: "Galley" } }, { kitchen: { hidden: true } }, { terrace: { hidden: true } }, {}]) {
      card().setConfig({ type: "custom:house-card", rooms });
      out.push(names());
    }
    return out;
  });
  const ids = (list) => list.map(([id]) => id);
  assert.ok(ids(r[0]).indexOf("living") < ids(r[0]).indexOf("kitchen"));
  assert.equal(r[1].find(([id]) => id === "kitchen")[1], "Galley");
  assert.ok(!ids(r[2]).includes("kitchen") && ids(r[2]).length === 8);
  assert.ok(!ids(r[3]).includes("terrace"));
  assert.deepEqual(r[4].find(([id]) => id === "kitchen"), ["kitchen", "Kitchen"]);
  for (const list of r) assert.equal(new Set(ids(list)).size, list.length);
});

live("the haze is drawn again at each level, not at each ppm", {}, async (page) => {
  const made = await page.evaluate(() => {
    let n = 0;
    const create = URL.createObjectURL;
    URL.createObjectURL = (b) => { n++; return create.call(URL, b); };
    for (let ppm = 640; ppm < 1800; ppm += 7) set({ "sensor.kids_co2": { state: String(ppm) } });
    return n;
  });
  assert.equal(made, 2);
});

live("the editor: each room says what was guessed, and only a correction is written", { setup: `${FIELDS}customElements.define("ha-form", class extends HTMLElement {});` }, async (page) => {
  const r = await page.evaluate(() => {
    const ed = document.createElement("house-card-editor");
    ed.hass = card().hass;
    ed.setConfig({ type: "custom:house-card", rooms: { living: { card: false, cards: [{ type: "x" }] } }, entities: { "light.attic": "hidden", "switch.a": { as: "light" } } });
    const form = ed.querySelector("ha-form");
    const outs = [];
    ed.addEventListener("config-changed", (ev) => outs.push(ev.detail.config));
    const send = (change) => form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, ...change } } }));
    const rooms = form.schema.find((s) => s.name === "rooms").schema;
    const kitchen = rooms.find((s) => s.name === "kitchen");
    send({});
    send({ rooms: { ...form.data.rooms, kitchen: { ...form.data.rooms.kitchen, type: "office" } }, hide: ["light.kids"] });
    return { outs, count: rooms.length, lines: form.schema.length, title: kitchen.title, first: kitchen.schema[0].schema.map((s) => s.name), guess: fields(kitchen.schema)[0].selector.select.options[0].label, place: fields(rooms.find((s) => s.name === "garage").schema)[1].selector.select.options[0].label, labels: fields(form.schema).map((s) => form.computeLabel(s)), hide: form.data.hide };
  });
  assert.equal(r.count, 9);
  assert.equal(r.lines, 6, "short when it opens");
  assert.equal(r.title, "Kitchen · Kitchen · In the house");
  assert.deepEqual(r.first, ["type", "place"], "the choices that matter first");
  assert.deepEqual([r.guess, r.place, r.hide], ["Automatic (Kitchen)", "Automatic (Basement)", ["light.attic"]]);
  assert.ok(!r.labels.some((l) => l.startsWith("ed_")));
  assert.deepEqual(r.outs[0], { type: "custom:house-card", rooms: { living: { card: false, cards: [{ type: "x" }] } }, entities: { "light.attic": "hidden", "switch.a": { as: "light" } } }, "nothing touched, nothing written");
  assert.deepEqual(r.outs[1].rooms.kitchen, { type: "office" });
  assert.deepEqual(r.outs[1].entities, { "light.kids": "hidden", "switch.a": { as: "light" } });
});

live("the weather changes the sky, the windows and the garden, not the other rooms; its temperature one word", {}, async (page) => {
  const r = await page.evaluate(async () => {
    const pictures = () => Object.fromEntries([...document.querySelector("#root > *").shadowRoot.querySelectorAll(".room")].map((el) => [el.dataset.id, el.querySelector("img")?.src]));
    const before = pictures();
    const shell = $(".shell").src;
    set({ "weather.home": { state: "rainy" } });
    const after = pictures();
    const end = watch();
    set({ "weather.home": { attributes: { temperature: 14.2, humidity: 80, wind_speed: 12 } } });
    return { changed: Object.keys(before).filter((id) => before[id] !== after[id]).sort(), shell: shell !== $(".shell").src, quiet: await end(), sky: $("ha-card").className };
  });
  assert.deepEqual(r.changed, ["bedroom", "kids", "living", "terrace"]);
  assert.equal(r.shell, true);
  assert.match(r.sky, /sky-rain/);
  assert.deepEqual(r.quiet, { nodes: 0, attributes: [], texts: 0 });
});

live("a slow change of colour, a player that advances, a machine that counts down: few pictures, no node", {}, async (page) => {
  const r = await page.evaluate(async () => {
    set({ "light.living": { state: "on", attributes: { rgb_color: [255, 0, 0] } } });
    const seen = new Set();
    const end = watch();
    for (let i = 0; i < 256; i++) {
      set({ "light.living": { attributes: { rgb_color: [255, i, 0], brightness: 255 } }, "media_player.tv": { attributes: { media_position: i } }, "sensor.washer_finish_time": { state: new Date(Date.parse("2026-06-15T14:15:00Z") + i * 200).toISOString() } });
      seen.add($('.room[data-id="living"] img').src);
    }
    return { pictures: seen.size, ...(await end()) };
  });
  assert.ok(r.pictures <= 4, `${r.pictures} pictures`);
  assert.equal(r.nodes, 0);
  assert.equal(r.texts, 0);
});

live("a line that goes from the lists does not move what is read under the card, in a browser that does not hold it", {}, async (page) => {
  const r = await page.evaluate(async () => {
    const root = document.getElementById("root");
    const under = document.createElement("div");
    under.style.height = "4000px";
    root.after(under);
    Object.getPrototypeOf(customElements.get("house-card")).anchored = false;
    const moved = async (y, change) => {
      scrollTo(0, y);
      await frame();
      const [before, height] = [under.getBoundingClientRect().top, card().offsetHeight];
      set(change);
      await frame();
      return [Math.round(under.getBoundingClientRect().top - before), card().offsetHeight !== height];
    };
    const past = card().getBoundingClientRect().bottom + 300;
    const gone = await moved(past, { "media_player.tv": { state: "off" } });
    const back = await moved(past, { "media_player.tv": { state: "playing" } });
    scrollTo(0, 0);
    await frame();
    set({ "media_player.tv": { state: "off" } });
    await frame();
    return { gone, back, seen: scrollY };
  });
  assert.deepEqual(r, { gone: [0, true], back: [0, true], seen: 0 });
});

live("the focus goes back to the room that closes", {}, async (page) => {
  const r = await page.evaluate(async () => {
    $('.room[data-id="kids"]').click();
    const inside = card().shadowRoot.activeElement.className;
    $(".back").click();
    return [inside, card().shadowRoot.activeElement.dataset.id];
  });
  assert.deepEqual(r, ["back", "kids"]);
});

live("a card of the config whose code comes late is made again, once", { config: { rooms: { kids: { cards: [{ type: "custom:late" }] } } }, setup: `window.loadCardHelpers = async () => ({ createCardElement: () => { window.tries = (window.tries || 0) + 1; return document.createElement(window.tries > 1 ? "b" : "i"); } });` }, async (page) => {
  const r = await page.evaluate(async () => {
    $('.room[data-id="kids"]').click();
    await frame();
    $(".extra i").dispatchEvent(new CustomEvent("ll-rebuild", { bubbles: true, composed: true }));
    await frame();
    set({ "light.kids": { state: "on" } });
    return [$(".extra").innerHTML, window.tries, !!$(".extra b").hass];
  });
  assert.deepEqual(r, ["<b></b>", 2, true]);
});

live("the editor keeps the options of a hidden entity", { setup: `${FIELDS}customElements.define("ha-form", class extends HTMLElement {});` }, async (page) => {
  const r = await page.evaluate(() => {
    const el = document.createElement("house-card-editor");
    let out;
    el.addEventListener("config-changed", (ev) => { out = ev.detail.config; });
    el.setConfig({ type: "custom:house-card", entities: { "light.a": { as: "light", hidden: true }, "light.b": "hidden" } });
    el.hass = card().hass;
    const form = el.querySelector("ha-form");
    form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, title: "Home" } } }));
    return out.entities;
  });
  assert.deepEqual(r, { "light.a": { as: "light", hidden: true }, "light.b": "hidden" });
});

live("another kind of house, an unknown one: the house changes, its rooms stay", {}, async (page) => {
  const r = await page.evaluate(async () => {
    const seen = () => [$(".shell").src, card().shadowRoot.querySelectorAll(".room").length];
    const [first, rooms] = seen();
    card().setConfig({ house_style: "chalet" });
    const [chalet, same] = seen();
    card().setConfig({ house_style: "castle" });
    return { rooms: rooms === same, changed: first !== chalet, back: seen()[0] === first };
  });
  assert.deepEqual(r, { rooms: true, changed: true, back: true });
});
