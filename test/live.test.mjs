// The card in a real page (Chromium): Home Assistant sends an update several times a second, and nothing must flicker,
// be drawn for nothing, nor move the page. With an <ha-card> that lays its content out a microtask late, as Home
// Assistant's, and without the browser's scroll anchoring, which hides these bugs in Chromium and does not exist in Safari.
// Needs the built bundle (`npm run build`) and Chromium (`npx playwright install chromium`, or CHROMIUM_PATH).
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { after, test } from "node:test";
import { FEEDS, makeHass, NOW, PEOPLE } from "../scripts/screenshots/mock.mjs";
import * as harness from "../scripts/screenshots/harness.mjs";
import { mine } from "../scripts/screenshots/shard.mjs";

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
const open = async (config = {}, { tag = "house-card", width = 390, hass = makeHass(), setup = "", height = 700, editor = false } = {}) => {
  const page = await harness.openPage(browser, { theme: "light", width, icons: {}, lit: true, now: NOW });
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.setViewportSize({ width: width + 32, height });
  await page.addStyleTag({ content: "html { overflow-anchor: none; }" });
  await page.addScriptTag({ content: TOOLS + setup });
  if (editor) await harness.loadEditor(page);
  await harness.mountCard(page, { tag, hass, config: { people: PEOPLE, ...config } });
  await page.waitForTimeout(200);
  return page;
};
const live = (name, options, run) =>
  mine() &&
  test(name, { skip }, async () => {
    // A test that makes the editor by its name finds it there
    const page = await open(options.config, { editor: /"house-card-editor"|\bedit(or)?\(/.test(`${run}${options.setup}`), ...options });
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
    return { made: window.made, updates: kid.updates, config: kid.config, same, nodes: seen.nodes, gone: !$("room-card"), kept: card()._slots.size };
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
    const now = () => ($("ha-card").classList.contains("wide") ? "wide" : "narrow");
    for (const [w, wanted] of [[905, "wide"], [895, "wide"], [880, "wide"], [865, "narrow"], [880, "narrow"], [895, "narrow"], [905, "wide"]]) {
      document.body.style.width = `${w}px`;
      // WebKit without a window sometimes tells the new size late: up to 3 s for a layout that has to change
      for (let i = 0; i < 10; i++) {
        await new Promise((q) => setTimeout(q, 300));
        if (now() === wanted) break;
      }
      out.push(`${card().offsetWidth} ${now()}`);
    }
    return out;
  });
  assert.deepEqual(r, ["905 wide", "895 wide", "880 wide", "865 narrow", "880 narrow", "895 narrow", "905 wide"]);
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

live("the editor: the form stays short, and passes on what it does not show", { setup: `${FIELDS}customElements.define("ha-form", class extends HTMLElement {});` }, async (page) => {
  const r = await page.evaluate(() => {
    const ed = document.createElement("house-card-editor");
    ed.hass = card().hass;
    ed.setConfig({ type: "custom:house-card", rooms: { living: { card: false, cards: [{ type: "x" }] } }, entities: { "light.attic": "hidden", "switch.a": { as: "light" } } });
    const form = ed.querySelector("ha-form");
    const outs = [];
    ed.addEventListener("config-changed", (ev) => outs.push(ev.detail.config));
    const send = (change) => form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, ...change } } }));
    send({});
    send({ hide: ["light.kids"] });
    return { outs, lines: form.schema.length, labels: fields(form.schema).map((s) => form.computeLabel(s)), hide: form.data.hide };
  });
  assert.equal(r.lines, 7, "short when it opens");
  assert.deepEqual(r.hide, ["light.attic"]);
  assert.ok(!r.labels.some((l) => l.startsWith("ed_")));
  assert.deepEqual(r.outs[0], { type: "custom:house-card", rooms: { living: { card: false, cards: [{ type: "x" }] } }, entities: { "light.attic": "hidden", "switch.a": { as: "light" } } }, "nothing touched, nothing written");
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
      set({ "light.living": { attributes: { rgb_color: [255, i, 0], brightness: 255 } }, "media_player.tv": { attributes: { media_position: i } }, "sensor.washer_finish_time": { state: new Date(Date.parse("2026-06-29T14:15:00Z") + i * 200).toISOString() } });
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
    // The other houses come in a file of their own: the one shown stays meanwhile
    const kept = seen()[0] === first;
    for (let i = 0; i < 100 && seen()[0] === first; i++) await frame();
    const [chalet, same] = seen();
    card().setConfig({ house_style: "castle" });
    return { kept, rooms: rooms === same, changed: first !== chalet, back: seen()[0] === first };
  });
  assert.deepEqual(r, { kept: true, rooms: true, changed: true, back: true });
});

// ── An open room ──
// Stand for the owner's mini cards: they keep what they were given
const minis = (...names) => `${names.map((n) => `customElements.define("${n}-mini-card", class extends HTMLElement { setConfig(c) { this.config = c; window.made = (window.made || 0) + 1; } set hass(h) { this.updates = (this.updates || 0) + 1; } });`).join("")}
window.loadCardHelpers = async () => ({ createCardElement: (c) => { const el = document.createElement(c.type.replace("custom:", "")); el.setConfig(c); return el; } });
// The cards of a room for some of its families (without \`fold\`, which has a test of its own), the room opened when it is not.
window.FAMILIES = { environment: ["environment"], openings: ["openings", "covers", "locks"], lights: ["lights"], air: ["heating", "air"], devices: ["media", "appliances", "robots", "plugs", "safety"] };
window.lines = (tab, s = ".name") => FAMILIES[tab].flatMap((id) => [...(card()._lineSlots.get(id)?.querySelectorAll(".row " + s) || [])]).map((el) => el.textContent);
window.blocks = () => card()._model.detail?.blocks || [];
window.shown = async (tab, room = "living") => { if (!$(".back")) $('.room[data-id="' + room + '"]').click(); await frame(); const wanted = blocks().filter((x) => !tab || FAMILIES[tab].includes(x.id)).flatMap((x) => x.cards).map((c) => JSON.stringify(c)); return [...card().shadowRoot.querySelectorAll(".cards .extra > *")].map((el) => el.config).filter((c) => !tab || wanted.includes(JSON.stringify(c))).map(({ fold, ...c }) => c); };`;

live("an open room without any card: simple lines, those of a family folded under one that says how it is", { hass: makeHass({ lit: ["living"] }), setup: minis() }, async (page) => {
  const r = await page.evaluate(async () => {
    const calls = [];
    set({}, { callService: async (...a) => calls.push(a) });
    const cards = await shown();
    // Some are on: unfolded as the room opens
    const unfolded = lines("lights");
    const says = lines("lights", ".state")[0];
    $('.lines [data-act="unfold"][data-id="lights"]').click();
    const folded = lines("lights");
    $('.lines [data-act="all_off"]').click();
    const hint = $(".hint").textContent;
    $('.lines [data-act="dock"]').click();
    // Turned off, they stay as they are until the room is opened again
    $('.lines [data-act="unfold"][data-id="lights"]').click();
    set(Object.fromEntries(["light.living", "light.living_floor_lamp", "light.living_strip"].map((id) => [id, { state: "off" }])));
    await frame();
    const kept = [lines("lights").length, lines("lights", ".state")[0]];
    $(".back").click();
    await frame();
    $('.room[data-id="living"]').click();
    await frame();
    return { cards, unfolded, says, folded, hint, kept, again: lines("lights"), calls };
  });
  assert.deepEqual(r.cards, []);
  assert.deepEqual(r.unfolded, ["Lights", "Ceiling", "Floor Lamp", "LED Strip"]);
  assert.equal(r.says, "3 lights on");
  assert.deepEqual(r.folded, ["Lights"]);
  assert.match(r.hint, /Light/, "the cards worth installing");
  assert.deepEqual(r.kept, [4, "Lights are off"]);
  assert.deepEqual(r.again, ["Lights"]);
  assert.deepEqual(r.calls, [["homeassistant", "turn_off", { entity_id: ["light.living", "light.living_floor_lamp", "light.living_strip"] }], ["vacuum", "return_to_base", { entity_id: "vacuum.robot" }]]);
});

live("the installed mini cards: one for the lights, without those hidden, with the names given, and a line for what they do not show", { setup: ROOM_CARD + minis("light", "cover", "opening", "media", "room-lights"), config: { entities: { "light.living_strip": "hidden", "light.living": { name: "Big one" } } } }, async (page) => {
  const r = await page.evaluate(async () => ({ lights: await shown("lights"), openings: await shown("openings"), room: !!$("room-card"), devices: await shown("devices"), lines: lines("devices") }));
  assert.deepEqual(r.lights, [{ type: "custom:room-lights-mini-card", area: "living", title: "Lights", entities: [{ entity: "light.living", name: "Big one" }, { entity: "light.living_floor_lamp", name: "Floor Lamp" }], illustration: false }]);
  assert.deepEqual(r.openings, [{ type: "custom:opening-mini-card", entity: "binary_sensor.living_window", name: "Window", opening_type: "window_double", illustration: false }, { type: "custom:cover-mini-card", entity: "cover.living_shutter", title: "Shutter", device_class: "shutter", illustration: false }]);
  assert.equal(r.room, false, "the mini cards take the place of the Room card");
  assert.deepEqual(r.devices.map((c) => c.type), ["custom:media-mini-card"]);
  assert.deepEqual(r.lines, ["Robot vacuum"], "what no card shows stays on a line");
});

const overviews = (...names) => names.map((n) => `customElements.define("${n}-overview-card", class extends HTMLElement { static get takesEntities() { return true; } setConfig(c) { this.config = c; } set hass(h) {} });`).join("");
const AIR = `window.air = () => { const h = card().hass; const add = (id, state, name, attributes = {}) => { h.states[id] = { entity_id: id, state, attributes: { friendly_name: name, ...attributes }, last_changed: new Date().toISOString() }; h.entities[id] = { entity_id: id, area_id: "living", platform: "x" }; };
  add("climate.living", "heat", "Radiator", { hvac_modes: ["off", "heat"] }); add("climate.ac", "cool", "Air conditioner", { hvac_modes: ["off", "cool", "heat"] }); add("fan.purifier", "on", "Air purifier"); add("fan.stand", "off", "Fan");
  card().hass = { ...h, states: { ...h.states }, entities: { ...h.entities } }; };`;
live("the overviews go before the mini cards: one for the openings, one for what heats, one for what cools and the fans", { setup: minis("opening", "heating", "climate-air-aircon", "climate-air-fan") + overviews("opening", "heating", "climate-air") + AIR, config: { rooms: { kitchen: { openings: "opening" } } } }, async (page) => {
  const r = await page.evaluate(async () => {
    air();
    await frame();
    const out = { air: await shown("air"), openings: await shown("openings") };
    $(".back").click();
    card().setConfig({ rooms: { living: { openings: "opening", heating: "climate-air-aircon", air: { style: "scene" } } } });
    await frame();
    return { ...out, chosen: [await shown("openings"), await shown("air")].map((l) => l.map((c) => [c.type, c.entity || (c.entities || c.zones).map((e) => e.entity), c.illustration, c.room_type])) };
  });
  assert.deepEqual(r.air, [
    { type: "custom:heating-overview-card", entities: [{ entity: "climate.living", name: "Radiator" }], group_by: "none", show_summary: false, illustration: false },
    { type: "custom:climate-air-overview-card", entities: [{ entity: "climate.ac", name: "Air conditioner" }, { entity: "fan.purifier", name: "Air purifier", type: "purifier" }, { entity: "fan.stand", name: "Fan", type: "fan" }], zoom: false, group_by: "none", illustration: false },
  ]);
  assert.deepEqual(r.openings.filter((c) => c.type.includes("opening")), [{ type: "custom:opening-overview-card", title: "Doors and windows", entities: [{ entity: "binary_sensor.living_window", name: "Window", opening_type: "window_double" }], illustration: false }]);
  assert.deepEqual(r.chosen[0][0].slice(0, 2), ["custom:opening-mini-card", "binary_sensor.living_window"], "a mini card asked for by its name");
  assert.deepEqual(r.chosen[1].at(-1), ["custom:climate-air-overview-card", ["fan.purifier", "fan.stand"], undefined, "living"]);
  assert.ok(r.chosen[1].slice(0, -1).every(([type]) => type === "custom:climate-air-aircon-mini-card"));
});
live("a night light is left to the Light card, which draws it; the others are told", { setup: minis("light") + overviews("light"), config: { entities: { "light.living": { name: "Veilleuse" } } } }, async (page) => {
  const [{ entities }] = await page.evaluate(() => shown("lights"));
  assert.deepEqual(entities.map((e) => [e.name, e.kind]), [["Veilleuse", undefined], ["Floor Lamp", "floor"], ["LED Strip", "strip"]]);
});

live("the lights, the shutters, the media players and the robots have their overview too, unless they are asked for one by one", { setup: minis("light", "cover", "media") + overviews("light", "cover", "media") }, async (page) => {
  const r = await page.evaluate(async () => {
    const out = { lights: await shown("lights"), openings: await shown("openings"), devices: await shown("devices") };
    card().setConfig({ entities: { "light.living": { lamp: "ceiling" } }, rooms: { living: { covers: { group: false } } } });
    await frame();
    return { ...out, fixed: await shown("lights"), apart: await shown("openings") };
  });
  const lights = (...first) => [{ type: "custom:light-overview-card", title: "Lights", entities: [{ entity: "light.living", name: "Ceiling", ...first[0] }, { entity: "light.living_floor_lamp", name: "Floor Lamp", kind: "floor" }, { entity: "light.living_strip", name: "LED Strip", kind: "strip" }], illustration: false }];
  assert.deepEqual(r.lights, lights());
  assert.deepEqual(r.fixed, lights({ kind: "ceiling" }));
  assert.deepEqual(r.openings, [{ type: "custom:cover-overview-card", title: "Shutters and blinds", entities: [{ entity: "cover.living_shutter", name: "Shutter", device_class: "shutter" }], illustration: false }]);
  assert.deepEqual(r.apart.map((c) => c.type), ["custom:cover-mini-card"]);
  assert.equal(r.devices[0].type, "custom:media-overview-card");
  assert.equal(r.devices[0].entities.length, 1);
});
live("an overview before it took the list of a room is left aside, but the Heating one, told by its zones", { setup: `${minis("light")}for (const n of ["light", "heating"]) customElements.define(n + "-overview-card", class extends HTMLElement { setConfig(c) { this.config = c; } });${AIR}` }, async (page) => {
  const r = await page.evaluate(async () => {
    air();
    await frame();
    return { lights: await shown("lights"), air: await shown("air") };
  });
  assert.deepEqual(r.lights.map((c) => c.type), ["custom:light-mini-card"]);
  assert.deepEqual(r.air, [{ type: "custom:heating-overview-card", zones: [{ entity: "climate.living", name: "Radiator" }], group_by: "none", show_summary: false, show_actions: false, illustration: false }]);
});
live("a Climate & Air overview that does not know the list of a room is left aside: it would show the whole home", { setup: `${minis("climate-air-fan")}customElements.define("climate-air-overview-card", class extends HTMLElement { setConfig(c) { this.config = c; } });${AIR}` }, async (page) => {
  const types = await page.evaluate(async () => {
    air();
    await frame();
    return (await shown("air")).map((c) => c.type);
  });
  assert.deepEqual([...new Set(types)], ["custom:climate-air-fan-mini-card"]);
});

live("the card, the style and the grouping: the family over the room, the room over the house", { setup: minis("light", "media", "room-lights"), config: { card_style: "neutral", group_lights: false, rooms: { living: { style: "scene", lights: { card: "light", style: "none" } }, kids: { lights: "none" }, kitchen: { lights: { group: true, card: "light" }, scene: "bedroom" }, bedroom: { lights: "lines" } } } }, async (page) => {
  const r = await page.evaluate(async () => {
    const out = { lights: await shown("lights"), media: await shown("devices") };
    for (const id of ["kitchen", "bedroom", "kids"]) {
      $(".back").click();
      out[id] = await shown("lights", id);
      out[`${id}Blocks`] = blocks().map((x) => x.id);
      out[`${id}Lines`] = lines("lights").length;
    }
    return out;
  });
  assert.deepEqual(r.lights.map((c) => [c.type, c.entity, c.illustration]), ["light.living", "light.living_floor_lamp", "light.living_strip"].map((id) => ["custom:light-mini-card", id, false]));
  assert.equal(r.media[0].room_type, "living");
  assert.deepEqual([r.kitchen[0].entities.length, r.kitchen[0].room_type], [3, "none"], "the style of the house: a neutral scene");
  assert.equal(r.bedroom.length, 0);
  assert.ok(r.bedroomLines >= 1);
  assert.ok(!r.kidsBlocks.includes("lights"), "nothing of the lights");
});

live("the Room card: when asked for, or without any other mini card; every other room has its sections", { setup: ROOM_CARD + minis("room-lights", "cover"), config: { rooms: { bedroom: { card: true }, kids: { card: { columns: 1 } }, attic: { card: false } } } }, async (page) => {
  const r = await page.evaluate(async () => {
    const out = {};
    for (const id of ["living", "bedroom", "kids", "kitchen", "attic"]) {
      $('.room[data-id="' + id + '"]').click();
      await frame();
      out[id] = $("room-card")?.config.columns ?? !!$("room-card");
      $(".back").click();
    }
    return out;
  });
  assert.deepEqual(r, { living: false, bedroom: true, kids: 1, kitchen: false, attic: false });
});

live("an open room writes nothing for nothing, and makes its cards once", { setup: minis("light", "cover", "opening") }, async (page) => {
  const r = await page.evaluate(async () => {
    await shown("openings");
    const made = window.made;
    const end = watch();
    for (let i = 0; i < 20; i++) set({ "sensor.solar_power": { state: String(3900 + i) } });
    const seen = await end();
    set({ "cover.living_shutter": { state: "closed", attributes: { current_position: 0 } } });
    await frame();
    return { seen, again: window.made - made, updates: $("cover-mini-card").updates };
  });
  assert.deepEqual(r.seen, { nodes: 0, attributes: [], texts: 0 });
  assert.equal(r.again, 0);
  assert.ok(r.updates > 20, "the cards get every update");
});

// ── The rooms in the editor ──
const EDITOR = `customElements.define("ha-form", class extends HTMLElement {});
window.edit = (config) => {
  const ed = document.createElement("house-card-editor");
  ed.setConfig({ type: "custom:house-card", ...config });
  ed.hass = { ...card().hass, themes: {} };
  document.body.append(ed);
  window.outs = [];
  ed.addEventListener("config-changed", (ev) => { outs.push(ev.detail.config); ed.setConfig(ev.detail.config); });
  const root = ed.querySelector("house-rooms-editor").shadowRoot;
  root.querySelector("details").open = true;
  window.at = (s) => root.querySelector(s);
  window.all = (s) => [...root.querySelectorAll(s)];
  window.last = () => outs.at(-1);
  return ed;
};`;
live("the editor of the rooms: order, place, left out, drawing, back to automatic", { setup: EDITOR }, async (page) => {
  const r = await page.evaluate(() => {
    edit({ rooms: { living: { cards: [{ type: "x" }], temperature: "sensor.a" } } });
    const names = () => all(".room").map((el) => el.dataset.id);
    const first = names();
    at('[data-do="down"][data-room="kitchen"]').click();
    const swapped = [last().rooms, names()];
    at('[data-do="hide"][data-room="attic"]').click();
    const hidden = last().exclude;
    at('.out [data-do="show"]').click();
    const back = last().exclude;
    at('[data-do="drawing"][data-room="kitchen"]').click();
    const open = at("dialog").open;
    at(".search").value = "offi";
    at(".search").dispatchEvent(new Event("input", { bubbles: true }));
    const found = all(".tile").filter((b) => !b.hidden && !b.closest("[hidden]")).map((b) => b.dataset.value);
    at('.tile[data-value="office"]').click();
    at('[data-do="apply"]').click();
    const drawn = last().rooms.kitchen;
    at('[data-do="room"][data-room="garage"]').click();
    at('[data-do="place"][data-to="house"]').click();
    const place = last().rooms.garage;
    at('[data-do="reset"]').click();
    return { unfolded: at("details").open, first, swapped, hidden, back, open, closed: !at("dialog").open, found, drawn, place, reset: last().rooms };
  });
  assert.deepEqual(r.first, ["attic", "bedroom", "bathroom", "kids", "kitchen", "living", "garage", "laundry", "terrace"], "from the roof to the garden");
  assert.equal(r.unfolded, true, "a change does not fold the section");
  assert.deepEqual(r.swapped[0], { living: { cards: [{ type: "x" }], temperature: "sensor.a", order: 1 }, kitchen: { order: 2 } });
  assert.deepEqual(r.swapped[1].slice(4, 6), ["living", "kitchen"]);
  assert.deepEqual([r.hidden, r.back, r.open, r.closed], [["attic"], undefined, true, true]);
  assert.deepEqual(r.found, ["office"]);
  assert.deepEqual(r.drawn, { order: 2, type: "office" });
  assert.deepEqual(r.place, { place: "house" });
  assert.deepEqual(r.reset, { living: { cards: [{ type: "x" }], temperature: "sensor.a" } }, "what is not of the drawing stays");
});

live("the editor of the rooms: the kind of an entity, its window, its card; a complete config stays as it is", { setup: EDITOR + minis("light", "room-lights") }, async (page) => {
  const full = { people: ["person.alex"], exclude: ["attic"], rooms: { living: { name: "Den", type: "living", floor: 0, card: { columns: 1 }, cards: [{ type: "x" }], covers: { style: "scene" } }, kids: {} }, entities: { "light.kids": { hidden: true }, "light.living": { lamp: "spot", name: "Big" }, "switch.x": "hidden" }, actions: ["script.bed"] };
  const r = await page.evaluate((config) => {
    const ed = edit(config);
    const kind = (id, value) => {
      at(`[data-do="kind"][data-entity="${id}"]`).click();
      const picked = at('dialog [aria-pressed="true"]').dataset.value;
      if (value !== undefined) at(`dialog [data-value="${value}"]`).click();
      at('[data-do="apply"]').click();
      return picked;
    };
    at('[data-do="room"][data-room="living"]').click();
    at('[data-tab="lights"]').click();
    const lamp = kind("light.living");
    const same = last();
    kind("light.living", "");
    const cleared = last().entities["light.living"];
    at('[data-tab="openings"]').click();
    kind("cover.living_shutter", "venetian");
    kind("binary_sensor.living_window", "bay");
    at('[data-do="window"]').click();
    at('dialog [data-value="own"]').click();
    at('[data-do="apply"]').click();
    const fixed = { ...last().entities };
    at('[data-tab="room"]').click();
    const tv = (value) => {
      const form = at('ha-form[data-id="f-room"]');
      form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, tv: value } }, bubbles: true }));
      return last().rooms?.living?.tv;
    };
    const tvs = [tv(false), tv(true) ?? null];
    const drawn = (value) => {
      const form = at('ha-form[data-id="f-room"]');
      form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...form.data, character: value } }, bubbles: true }));
      return [last().rooms?.living?.character ?? null, at('ha-form[data-id="f-room"]').data.character];
    };
    const characters = ["girl", "none", "auto"].map(drawn);
    at('[data-tab="lights"]').click();
    at('[data-do="card"][data-family="lights"]').click();
    at('dialog [data-value="light"]').click();
    at('dialog [data-do="dress"][data-value="neutral"]').click();
    const warned = !at(".warn").hidden;
    at('[data-do="apply"]').click();
    at('[data-do="group"]').click();
    const lights = last().rooms.living.lights;
    at('[data-do="veil"][data-entity="light.living_strip"]').click();
    const veiled = last().entities["light.living_strip"];
    at('[data-do="unveil"][data-entity="light.living_strip"]').click();
    const add = at('ha-form[data-id="f-add"]');
    add.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { add: "light.garage" } }, bubbles: true }));
    const added = last().entities["light.garage"];
    add.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { add: "sensor.solar_power" } }, bubbles: true }));
    return { tvs, characters, lamp, same, cleared, fixed, lights, warned, veiled, shown: last().entities["light.living_strip"], added, strange: last().entities["sensor.solar_power"], room: last().rooms.living, labels: ed.querySelector("house-rooms-editor").shadowRoot.textContent.match(/\b(ed|op|fam|tab|lamp|fan|gear|style|card)_\w+/g) };
  }, full);
  assert.deepEqual(r.tvs, [false, null], "written only when it is not the usual one");
  assert.deepEqual(r.characters, [["girl", "girl"], [false, "none"], [null, "auto"]], "who is drawn in the room");
  assert.equal(r.lamp, "spot");
  assert.deepEqual(r.same, { type: "custom:house-card", ...full }, "opened, applied, nothing changed");
  assert.deepEqual(r.cleared, { name: "Big" });
  assert.deepEqual(r.fixed["cover.living_shutter"], { opening: "venetian", window: false });
  assert.deepEqual(r.fixed["binary_sensor.living_window"], { opening: "bay" });
  assert.deepEqual([r.lights, r.warned], [{ card: "light", style: "neutral", group: false }, false]);
  assert.deepEqual([r.veiled, r.shown], ["hidden", undefined]);
  assert.deepEqual(r.added, { room: "living" });
  assert.deepEqual(r.strange, { room: "living", as: "light" });
  assert.deepEqual([r.room.card, r.room.cards, r.room.covers], [{ columns: 1 }, [{ type: "x" }], { style: "scene" }]);
  assert.equal(r.labels, null, "every text is there");
});

live("a room dragged by its handle, and Escape that gives up", { setup: EDITOR, width: 480, height: 1400 }, async (page) => {
  await page.evaluate(() => {
    edit({});
    document.querySelector("#root").style.display = "none";
    at('[data-id="kids"]').scrollIntoView();
    window.box = (id) => { const b = at(`.room[data-id="${id}"] .grip`).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  });
  const drag = async (from, to, key) => {
    const [a, b] = await page.evaluate(([x, y]) => [box(x), box(y)], [from, to]);
    await page.mouse.move(...a);
    await page.mouse.down();
    await page.mouse.move(b[0], b[1] - 25, { steps: 6 });
    if (key) await page.keyboard.press(key);
    await page.mouse.up();
  };
  await drag("kids", "bedroom", "Escape");
  assert.equal(await page.evaluate(() => outs.length), 0);
  await drag("kids", "bedroom");
  assert.deepEqual(await page.evaluate(() => last().rooms), { kids: { order: 1 }, bedroom: { order: 2 }, bathroom: { order: 3 } });
});

live("no animation in the pictures of a device that asks for none", { hass: makeHass({ rich: true }) }, async (page) => {
  const moving = () => page.evaluate(async () => { set({ "fan.living": { state: "off" } }); set({ "fan.living": { state: "on" } }); return (await (await fetch($('.room[data-id="living"] img').src)).text()).includes("@keyframes"); });
  assert.equal(await moving(), false);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  assert.equal(await moving(), true);
});

// The catalogue as the page reads it: each file asked is counted, `window.down` cuts the network.
const CARS = `window.asked = []; window.fetch = ((real) => async (url, ...a) => {
  if (!String(url).includes("cdn.jsdelivr.net")) return real(url, ...a);
  asked.push(url);
  if (window.down) throw new Error("offline");
  return new Response('<svg data-paint="1e3f6d" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 508 199"><defs><linearGradient id="paint"><stop stop-color="#1e3f6d"/></linearGradient><path id="wheel" d="M0 0h9v9z"/></defs><path class="body" fill="url(#paint)" d="M0 99h508v99H0z"/><use xlink:href="#wheel"/></svg>');
})(window.fetch.bind(window));
window.garage = async () => { const img = $('.room[data-id="garage"] img'); await img.decode(); return (await fetch(img.src)).text(); };`;
const PARKED = { rooms: { garage: { model: "renault-espace", paint: "#aa3322" } } };

live("the car chosen is parked in the garage, in its paint, asked once; nothing is asked without one", { config: PARKED, setup: CARS }, async (page) => {
  const own = await page.evaluate(() => garage());
  assert.match(own, /class="body"/);
  assert.match(own, /stop-color="#aa3322"/);
  assert.match(own, /id="car-paint".*url\(#car-paint\).*href="#car-wheel"/, "its names are its own in the picture");
  assert.deepEqual(await page.evaluate(() => asked), ["https://cdn.jsdelivr.net/gh/juju35/vehicle-images@1/cars/renault-espace.svg"]);
  const green = await page.evaluate(() => {
    asked.length = 0;
    card().setConfig({ type: "custom:house-card" });
    return garage();
  });
  assert.doesNotMatch(green, /class="body"/);
  assert.match(green, /gr-car-cut/);
  assert.deepEqual(await page.evaluate(() => asked), []);
});

live("without internet the green car stays in the garage", { config: PARKED, setup: `${CARS} window.down = true;` }, async (page) => {
  assert.match(await page.evaluate(() => garage()), /gr-car-cut/);
});

live("every card but the mower's draws the room it is told, a neutral one, or no picture", { setup: minis("opening", "cover", "smartlock", "heating", "vacuum", "climate-air-fan"), hass: makeHass({ rich: true, trouble: true }) }, async (page) => {
  const r = await page.evaluate(async () => {
    const out = {};
    for (const card_style of ["scene", "neutral", "none"]) {
      card().setConfig({ type: "custom:house-card", card_style });
      card().hass = { ...card().hass };
      await frame();
      const seen = [];
      for (const tab of ["openings", "air"]) seen.push(...(await shown(tab)));
      out[card_style] = { types: [...new Set(seen.map((c) => c.type.slice(7, -10)))].sort(), dress: [...new Set(seen.map((c) => [c.room_type, c.illustration].join()))] };
    }
    return out;
  });
  assert.deepEqual(r.scene.types, ["climate-air-fan", "cover", "heating", "opening", "smartlock"]);
  assert.deepEqual([r.scene.dress, r.neutral.dress, r.none.dress], [["living,"], ["none,"], [",false"]]);
});

// ── The views ──
const PROJECTS = { hass: makeHass({ projects: true }), setup: FEEDS };
const VIEWS = `window.view = async (id) => { $('[data-act="view"][data-id="' + id + '"]').click(); await frame(); await new Promise((r) => setTimeout(r, 50)); };
window.rows = () => [...card().shadowRoot.querySelectorAll(".lists .row .name")].map((el) => el.textContent);`;

live("a view for each project installed, none without", { ...PROJECTS, setup: FEEDS + VIEWS }, async (page) => {
  const r = await page.evaluate(async () => {
    const out = { bar: [...card().shadowRoot.querySelectorAll(".view")].map((el) => el.dataset.id), bell: !!$(".bell") };
    for (const id of ["comfort", "security", "energy", "family", "rules", "upkeep", "notify"]) {
      await view(id);
      out[id] = [$(".head .title").textContent, $(".goto").getAttribute("href"), rows().length > 1, getComputedStyle($(".people")).display];
    }
    await view("notify");
    out.back = $(".head .title").textContent;
    return out;
  });
  assert.deepEqual(r.bar, ["home", "info", "comfort", "security", "energy", "family", "rules", "upkeep"]);
  assert.equal(r.bell, true);
  assert.deepEqual(r.comfort, ["Comfort", "/smart-comfort", true, "none"]);
  assert.deepEqual([r.energy[1], r.rules[1], r.upkeep[1], r.notify[1]], ["/energy-hub", "/house-rules", "/home-maintenance", "/notify-hub"]);
  assert.deepEqual([r.security[1], r.family[1]], ["/security-panel", "/family"]);
  assert.equal(r.back, "House", "the bell closes what it opened");
});
live("without any project the card has no bar and no bell", {}, async (page) => {
  assert.deepEqual(await page.evaluate(() => [$(".views").hidden, !!$(".bell"), !!$(".goto")]), [true, false, false]);
});
const PRESS = `window.act = async (id) => { $('[data-act="' + id + '"]').click(); await frame(); };
window.seen = (s) => !!$(s)?.offsetHeight;
window.cells = () => [...card().shadowRoot.querySelectorAll(".cell")].map((c) => c.dataset.id);
window.tall = () => Math.round($(".scene").getBoundingClientRect().height);`;
live("on a phone, a view has the rooms in a strip, the house comes back with a button and the browser remembers it", { ...PROJECTS, setup: FEEDS + VIEWS + PRESS }, async (page) => {
  const r = await page.evaluate(async () => {
    const out = { house: [tall(), seen(".strip"), seen(".refold")] };
    await view("security");
    out.strip = [tall(), seen(".house"), cells().slice(0, 2), cells().length === card()._model.rooms.length + 1];
    // A room that raises an alert is marked where it stands
    const before = cells();
    set({ "binary_sensor.kids_window": { state: "on" } });
    await frame();
    out.still = JSON.stringify(cells()) === JSON.stringify(before);
    const strip = $(".strip");
    strip.scrollLeft = 200;
    const house = $(".house");
    await act("whole");
    out.whole = [tall(), seen(".strip"), seen(".refold"), localStorage.getItem("ha-house-card.whole")];
    out.focus = card().shadowRoot.activeElement?.className;
    await view("info");
    out.kept = seen(".house");
    await act("whole");
    out.back = [seen(".strip"), seen(".refold")];
    out.refocus = card().shadowRoot.activeElement?.className;
    $(".strip").scrollLeft = 200;
    await view("comfort");
    out.first = [$(".strip").scrollLeft, $(".house") === house];
    await view("home");
    out.home = [tall(), seen(".strip"), seen(".refold")];
    return out;
  });
  const [tall] = r.house;
  assert.deepEqual(r.house.slice(1), [false, false]);
  assert.ok(tall < 460, `the house leaves room under it: ${tall}`);
  assert.ok(r.strip[0] < 130, `the strip is low: ${r.strip[0]}`);
  assert.deepEqual([r.strip[1], r.strip[2][0], r.strip[3], r.still], [false, "/whole", true, true]);
  assert.deepEqual([r.focus, r.refocus, r.first], ["refold", "cell whole", [0, true]], "the focus follows, and another view starts at its first room");
  assert.deepEqual(r.whole, [tall, false, true, "1"]);
  assert.deepEqual([r.kept, r.back, r.home], [true, [true, false], [tall, false, false]]);
});

live("on a phone, a room pressed in the strip opens, and the strip comes back where it was slid", { ...PROJECTS, setup: FEEDS + VIEWS + PRESS }, async (page) => {
  const r = await page.evaluate(async () => {
    await view("comfort");
    $(".strip").scrollLeft = 240;
    const id = cells().at(-1);
    $('.cell[data-id="' + id + '"]').click();
    await frame();
    const open = card()._open === id;
    await act("back");
    return [open, $(".strip").scrollLeft, card().shadowRoot.activeElement?.dataset.id === id];
  });
  assert.deepEqual(r, [true, 240, true]);
});

live("in the strip, the rooms that draw much come first, and a long press switches the lights of one", { ...PROJECTS, setup: FEEDS + VIEWS + PRESS }, async (page) => {
  const r = await page.evaluate(async () => {
    const calls = [];
    set({}, { callService: async (...a) => calls.push(a.slice(0, 2).join(".")) });
    await view("energy");
    const first = [...card().shadowRoot.querySelectorAll(".cell .said")].slice(1).map((x) => x.classList.contains("amber"));
    const press = (type) => $('.cell[data-id="kitchen"] .thumb').dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true, clientX: 5, clientY: 5 }));
    press("pointerdown");
    await new Promise((done) => setTimeout(done, 700));
    press("pointerup");
    return [first.lastIndexOf(true) < first.filter(Boolean).length && first[0], calls];
  });
  assert.deepEqual(r, [true, ["homeassistant.turn_off"]]);
});

const TOUCH = `{ const media = window.matchMedia.bind(window);
window.matchMedia = (q) => (q === "(pointer: coarse)" ? { matches: true, addEventListener() {}, removeEventListener() {} } : media(q)); }`;
live("a phone on its side: the house at the left as high as the screen, what is read at its right, the room too", { ...PROJECTS, width: 812, height: 390, setup: FEEDS + VIEWS + PRESS + TOUCH }, async (page) => {
  const r = await page.evaluate(async () => {
    const box = (s) => $(s).getBoundingClientRect();
    const beside = (s) => Math.round(box(s).left) >= Math.round(box(".scene").right);
    const out = [card()._mode(), beside(".head"), beside(".views"), beside(".side"), box(".scene").bottom <= innerHeight + 1];
    await view("security");
    out.push(!seen(".strip"), seen(".house"), !seen(".refold"));
    scrollTo(0, 200);
    await frame();
    out.push(scrollY > 100, Math.round(box(".scene").top) <= 60 && box(".scene").top >= 0);
    $('.room[data-id="living"]').click();
    await frame();
    out.push(seen(".house"), seen(".sheet"), beside(".sheet"), seen(".head"), document.documentElement.scrollWidth <= innerWidth);
    await act("back");
    out.push(seen(".sheet"), seen(".head"));
    return out;
  });
  assert.deepEqual(r, ["phone", true, true, true, true, true, true, true, true, true, true, true, true, false, true, false, true]);
});

live("an unfolded phone, almost a square: the bar of the browser changes nothing, a turn of the phone does", { ...PROJECTS, width: 688, height: 700, setup: `${FEEDS + VIEWS + PRESS + TOUCH} Object.defineProperty(window, "screen", { value: { width: 430, height: 932 } });` }, async (page) => {
  await page.evaluate(() => addEventListener("resize", () => (window.told = `${innerWidth} ${innerHeight}`)));
  for (const [width, height, lying] of [[720, 770, true], [720, 700, true], [620, 800, false], [800, 620, true]]) {
    await page.setViewportSize({ width, height });
    // WebKit tells a new size late: the card hears of it with the page
    await page.waitForFunction((size) => window.told === size, `${width} ${height}`, { timeout: 8000 });
    await page.evaluate(() => frame());
    assert.equal(await page.evaluate(() => !!card()._lying), lying, `${width} x ${height}`);
  }
});

live("an unfolded phone: the house beside the lists is as high as the screen, whatever its kind", { ...PROJECTS, width: 786, height: 675, setup: `${FEEDS + VIEWS + PRESS + TOUCH} Object.defineProperty(window, "screen", { value: { width: 430, height: 932 } });` }, async (page) => {
  for (const style of ["juju35", "apartment", "country"]) {
    const r = await page.evaluate(async (house_style) => {
      card().setConfig({ house_style });
      for (let i = 0; i < 6; i++) await frame();
      await new Promise((done) => setTimeout(done, 200));
      const scene = $(".scene");
      const left = innerHeight - Math.round(scene.getBoundingClientRect().top + scrollY) - scene.scrollHeight;
      const wide = scene.offsetWidth;
      $('.room[data-id="living"]').click();
      await frame();
      return [card()._lying, Math.abs(left) <= 3, scene.offsetWidth === wide, Math.abs(innerHeight - Math.round(scene.getBoundingClientRect().top) - scene.scrollHeight) <= 3];
    }, style);
    assert.deepEqual(r, [true, true, true, true], style);
    await page.evaluate(() => act("back"));
  }
});

live("on its side, the bars of the browser that come and go do not change the width of the house", { ...PROJECTS, width: 812, height: 390, setup: FEEDS + VIEWS + PRESS + TOUCH }, async (page) => {
  const read = () => page.evaluate(async () => (await new Promise((done) => setTimeout(done, 150)), Math.round($(".scene").getBoundingClientRect().width)));
  const all = [await read()];
  for (const height of [340, 390]) {
    await page.setViewportSize({ width: 844, height });
    await page.waitForFunction((h) => innerHeight === h, height, { timeout: 5000 });
    all.push(await read());
  }
  assert.ok(all[0] > 280 && all.every((w) => w === all[0]), `${all}`);
  await page.setViewportSize({ width: 700, height: 340 });
  // Another screen is measured again
  await page.waitForFunction((was) => Math.round($(".scene").getBoundingClientRect().width) !== was, all[0], { timeout: 5000 });
});

live("the keyboard of a tablet does not make it a phone on its side", { ...PROJECTS, width: 1240, height: 390, setup: `${FEEDS + VIEWS + PRESS + TOUCH} Object.defineProperty(window, "screen", { value: { width: 1280, height: 800 } });` }, async (page) => {
  assert.deepEqual(await page.evaluate(() => [card()._mode(), !!card()._lying]), ["wide", false]);
});

live("on a phone scrolled down, a view keeps its bar under the finger", { ...PROJECTS, height: 480, setup: FEEDS + VIEWS + PRESS }, async (page) => {
  const r = await page.evaluate(async () => {
    const at = () => Math.round($(".views").getBoundingClientRect().top);
    scrollTo(0, 420);
    await frame();
    const was = at();
    await view("upkeep");
    return [was, at(), scrollY > 0];
  });
  assert.ok(Math.abs(r[0] - r[1]) <= 1, `${r}`);
  assert.equal(r[2], true);
});

for (const [name, width] of [["a narrow card on a wide screen", 390], ["a small tablet", 700], ["a computer", 1240]])
  live(`${name} keeps its whole house in every view`, { ...PROJECTS, width, setup: FEEDS + VIEWS + PRESS }, async (page) => {
    if (width === 390) {
      await page.setViewportSize({ width: 1280, height: 900 });
      // WebKit without a window tells the new size late
      await page.waitForFunction(() => innerWidth === 1280 && card()._mode() === "narrow", null, { timeout: 5000 });
    }
    const r = await page.evaluate(async () => {
      await frame();
      const mode = card()._mode();
      const before = tall();
      await view("security");
      return [mode, tall() === before, seen(".strip"), seen(".refold")];
    });
    assert.deepEqual(r, [width === 390 ? "narrow" : "wide", true, false, false]);
  });

live("the flow of the energy is followed only while its view is shown", { ...PROJECTS, setup: FEEDS + VIEWS }, async (page) => {
  const r = await page.evaluate(async () => {
    const out = [window.followed || 0];
    await view("energy");
    $('[data-act="whole"]').click();
    out.push(window.followed, !!$(".trace"), !!$(".over .flow"));
    await view("rules");
    out.push(window.followed);
    await view("energy");
    const el = card(), root = el.parentNode;
    el.remove();
    await frame();
    out.push(window.followed);
    root.appendChild(el);
    await frame();
    out.push($(".head .title").textContent);
    return out;
  });
  assert.deepEqual(r, [0, 1, true, true, 0, 0, "House"]);
});
live("a view writes nothing for nothing, and the power of a room only in its view", { ...PROJECTS, setup: FEEDS + VIEWS }, async (page) => {
  const r = await page.evaluate(async () => {
    const out = [];
    const load = async () => {
      const end = watch();
      for (let i = 0; i < 10; i++) set({ "sensor.oven_power": { state: String(2100 + i * 100) } });
      const seen = await end();
      return seen.texts > 0;
    };
    out.push(await load());
    await view("energy");
    out.push(await load());
    const end = watch();
    for (let i = 0; i < 10; i++) set({ "sensor.oven_power": { state: `3000.${i}` }, "sensor.unknown_thing": { state: String(i) } });
    await frame();
    const again = watch();
    end();
    for (let i = 0; i < 10; i++) set({ "sensor.oven_power": { state: `3000.${i}` } });
    const seen = await again();
    out.push(seen.nodes + seen.texts + seen.attributes.length);
    return out;
  });
  assert.deepEqual(r, [false, true, 0]);
});
live("a task done, a notification acknowledged, a project opened without leaving Home Assistant", { ...PROJECTS, setup: FEEDS + VIEWS }, async (page) => {
  const r = await page.evaluate(async () => {
    const calls = [];
    set({}, { callService: async (...a) => calls.push(a), panels: { "home-maintenance": {} } });
    await view("upkeep");
    $('.lists [data-act="done"]').click();
    let went = null;
    history.pushState = (_, __, href) => (went = href);
    const heard = new Promise((r) => addEventListener("location-changed", () => r(true), { once: true }));
    $(".goto").click();
    await heard;
    await view("notify");
    $('.lists [data-act="seen"]').click();
    return { calls, went, link: !!$(".goto") };
  });
  assert.deepEqual(r, { calls: [["maintenance", "done", { item: "task:hood" }], ["notify_hub", "acknowledge", { id: "a1" }]], went: "/home-maintenance", link: false });
});
live("what another project writes is never read as HTML", { ...PROJECTS, setup: FEEDS + VIEWS }, async (page) => {
  const r = await page.evaluate(async () => {
    const bad = '<img src=x onerror="window.hacked=1">';
    set({ "sensor.notify_hub_critical_to_acknowledge": { attributes: { recent: [{ id: `"><b>`, time: new Date().toISOString(), title: bad, message: bad, source: bad, priority: bad, status: "pending" }], next_digest: bad, quiet_hours: [bad, bad] } }, "sensor.maintenance_overdue": { attributes: { items: [{ id: bad, kind: "task", name: bad, icon: `"><i onclick=1>`, days_left: 1, status: "overdue" }] } } });
    await view("notify");
    await view("upkeep");
    await frame();
    return [window.hacked ?? null, card().shadowRoot.querySelectorAll(".lists img, .lists b b, .head img").length];
  });
  assert.deepEqual(r, [null, 0]);
});
live("a hallway with lights and the electrical panel opens on its cards, as the living room", { config: {}, hass: makeHass({ rich: true }), setup: ROOM_CARD + minis("room-lights", "opening") }, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    const states = { ...h.states }, entities = { ...h.entities };
    const add = (id, state, attributes) => { states[id] = { entity_id: id, state, attributes, last_changed: new Date().toISOString() }; entities[id] = { entity_id: id, area_id: "hallway" }; };
    add("light.hallway", "off", { friendly_name: "Hallway Ceiling" });
    add("light.hallway_night", "off", { friendly_name: "Hallway Night light" });
    add("binary_sensor.panel", "off", { friendly_name: "Electrical panel", device_class: "opening" });
    set({}, { states, entities, areas: { ...h.areas, hallway: { area_id: "hallway", name: "Hallway", floor_id: "ground" } } });
    card().hass = { ...h, states, entities, areas: { ...h.areas, hallway: { area_id: "hallway", name: "Hallway", floor_id: "ground" } } };
    await frame();
    $('.room[data-id="hallway"]').click();
    await frame();
    await frame();
    return { room: !!$("room-card"), tabs: blocks().map((x) => x.id), kind: [...card()._slots.values()][0]?.card.config?.opening_type };
  });
  assert.deepEqual([r.room, r.tabs], [false, ["openings", "lights"]]);
});
live("the other cards of a room, in the editor of Home Assistant: added, set, deleted; a YAML being typed is not sent", { config: {}, setup: `
  customElements.define("ha-form", class extends HTMLElement {});
  customElements.define("hui-stack-card-editor", class extends HTMLElement { setConfig(c) { this.sets = (this.sets || 0) + 1; this.config = c; } });
  window.loadCardHelpers = async () => ({ createCardElement: (c) => { if (!customElements.get("hui-vertical-stack-card")) customElements.define("hui-vertical-stack-card", class extends HTMLElement { static async getConfigElement() { return document.createElement("hui-stack-card-editor"); } }); return document.createElement("div"); } });
` }, async (page) => {
  const r = await page.evaluate(async () => {
    const wait = (ms = 60) => new Promise((done) => setTimeout(done, ms));
    const ed = document.createElement("house-card-editor");
    const sent = [];
    ed.addEventListener("config-changed", (ev) => {
      sent.push(ev.detail.config);
      ed.setConfig(ev.detail.config);
    });
    ed.setConfig({ rooms: { living: { name: "Lounge", cards: [{ type: "markdown", content: "a" }] } } });
    ed.hass = card().hass;
    const asked = "lovelace" in ed;
    ed.lovelace = { views: [] };
    document.body.append(ed);
    const rooms = ed.querySelector("house-rooms-editor").shadowRoot;
    rooms.querySelector('[data-do="room"][data-room="living"]').click();
    const box = rooms.querySelector("house-cards-editor").shadowRoot;
    const title = box.querySelector("summary span").textContent;
    const before = !!box.querySelector("hui-stack-card-editor");
    box.querySelector("details").open = true;
    await wait();
    const stack = box.querySelector("hui-stack-card-editor");
    const given = [stack.config.cards.length, !!stack.hass, !!stack.lovelace, stack._schema.length];
    const say = (cards) => stack.dispatchEvent(new CustomEvent("config-changed", { detail: { config: { type: "vertical-stack", cards } }, bubbles: true, composed: true }));
    stack.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { name: "x" } }, bubbles: true, composed: true }));
    say([{ type: "markdown", content: "a" }, undefined]);
    const typed = sent.length;
    say([{ type: "markdown", content: "a" }, { type: "tile", entity: "light.living" }]);
    const added = sent.at(-1).rooms.living;
    const same = box.querySelector("hui-stack-card-editor") === stack && stack.sets === 1;
    say([]);
    return { asked, title, before, given, typed, added, same, none: sent.at(-1).rooms.living, n: sent.length };
  });
  assert.deepEqual(r, { asked: true, title: "Other cards 1", before: false, given: [1, true, true, 0], typed: 0, added: { name: "Lounge", cards: [{ type: "markdown", content: "a" }, { type: "tile", entity: "light.living" }] }, same: true, none: { name: "Lounge" }, n: 2 });
});

live("the editor keeps the signs set in YAML, and the views as they are picked", {}, async (page) => {
  const r = await page.evaluate(async () => {
    const el = document.createElement("house-card-editor");
    const sent = [];
    el.addEventListener("config-changed", (ev) => sent.push(ev.detail.config));
    el.setConfig({ type: "custom:house-card", car: { tracker: "device_tracker.car" }, bins: false, alarm: false });
    el.hass = card().hass;
    document.getElementById("root").appendChild(el);
    const { data } = el._form;
    el._changed({ ...data, title: "Home" });
    el._changed({ ...data, views: ["energy"] });
    el._changed({ ...data, views: [] });
    el.remove();
    return [data.views.length, sent];
  });
  assert.equal(r[0], 10);
  const signs = { car: { tracker: "device_tracker.car" }, bins: false, alarm: false };
  assert.deepEqual(r[1], [{ type: "custom:house-card", title: "Home", ...signs }, { type: "custom:house-card", views: ["energy"], ...signs }, { type: "custom:house-card", views: false, ...signs }]);
});
live("the family: its inventory once, its calendars and its vote only in its view", { ...PROJECTS, setup: FEEDS + VIEWS }, async (page) => {
  const r = await page.evaluate(async () => {
    const asked = (type) => window.asked.filter((t) => t === type).length;
    for (let i = 0; i < 10; i++) set({ "light.kitchen": { state: i % 2 ? "on" : "off" } });
    await frame();
    const out = { start: [asked("family_panel/inventory"), asked("call_service"), window.voting || 0], see: rows().includes("School note to sign") };
    await view("family");
    out.open = [asked("call_service"), window.voting, rows()];
    out.coming = [...card().shadowRoot.querySelectorAll(".cell.away > :not(.thumb)")].map((x) => x.textContent).join("");
    $('[data-act="whole"]').click();
    out.whole = $(".coming:not([hidden])")?.textContent;
    await view("home");
    out.left = [window.voting, !!$(".coming:not([hidden])")];
    set({ "sensor.charlie_to_sign": { state: "0" } });
    await frame();
    out.signed = rows().includes("School note to sign");
    return out;
  });
  assert.deepEqual(r.start, [1, 0, 0]);
  assert.equal(r.see, true);
  assert.deepEqual(r.open, [1, 1, ["Swimming lesson", "Vegetable lasagne", "Recycling", "Charlie", "Film tonight or board game?"]]);
  assert.deepEqual([r.coming, r.whole], ["RobinBack in 18 min", "RobinBack in 18 min"]);
  assert.deepEqual([r.left, r.signed], [[0, false], false]);
});
live("a user kept from Family Panel or Security Panel has neither view, and nothing is asked", { ...PROJECTS, setup: FEEDS + VIEWS }, async (page) => {
  const r = await page.evaluate(async () => {
    const el = document.createElement("house-card");
    el.setConfig({ type: "custom:house-card" });
    window.asked.length = 0;
    el.hass = { ...card().hass, panels: { "energy-hub": {} } };
    document.getElementById("root").appendChild(el);
    await frame();
    return [[...card().shadowRoot.querySelectorAll(".view")].map((v) => v.dataset.id), window.asked.length, !!card().shadowRoot.querySelector('[data-id="starter"]')];
  });
  assert.deepEqual(r, [["home", "info", "comfort", "energy", "rules", "upkeep"], 0, false]);
});
live("a door is locked from the view of the security, never unlocked", { ...PROJECTS, setup: FEEDS + VIEWS }, async (page) => {
  const r = await page.evaluate(async () => {
    const calls = [];
    set({}, { callService: async (...a) => calls.push(a) });
    await view("security");
    const locked = !!$('.lists [data-act="lock"]');
    set({ "lock.front_door": { state: "unlocked" } });
    await frame();
    $('.lists [data-act="lock"]').click();
    $('[data-act="whole"]').click();
    return [locked, calls, !!$(".over .pulse")];
  });
  assert.deepEqual(r, [false, [["lock", "lock", { entity_id: "lock.front_door" }]], true]);
});
live("an appliance on a plug has the Power Device card, never the Smart Appliance one", { setup: minis("smart-appliance", "power-device") }, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    const plug = (id, name, device_class) => ({ entity_id: id, state: "0", attributes: { friendly_name: name, device_class, unit_of_measurement: "W" }, last_changed: new Date().toISOString() });
    const states = { ...h.states, "sensor.plug_power": plug("sensor.plug_power", "Microwave Power", "power"), "binary_sensor.fridge_contact": { ...plug("binary_sensor.fridge_contact", "Fridge Door", "door"), state: "off" } };
    const entities = { ...h.entities, "sensor.plug_power": { entity_id: "sensor.plug_power", area_id: "attic", device_id: "plug", platform: "matter" }, "binary_sensor.fridge_contact": { entity_id: "binary_sensor.fridge_contact", area_id: "attic", device_id: "contact", platform: "matter" } };
    set({}, { states, entities, devices: { ...h.devices, plug: { id: "plug", name: "Microwave", manufacturer: "NodOn" }, contact: { id: "contact", name: "Fridge" } } });
    card().hass = { ...card().hass, states, entities, devices: { ...h.devices, plug: { id: "plug", name: "Microwave", manufacturer: "NodOn" }, contact: { id: "contact", name: "Fridge" } } };
    await frame();
    return { cards: await shown("devices", "attic"), lines: lines("devices") };
  });
  assert.deepEqual(r.cards, [{ type: "custom:power-device-mini-card", entity: "sensor.plug_power", title: "Microwave", kind: "microwave", illustration: false }]);
  assert.deepEqual(r.lines, ["Fridge"]);
});
live("a wet-dry vacuum, a diagnostic sensor and no more, is among the robots", { setup: minis("vacuum") }, async (page) => {
  const r = await page.evaluate(async () => {
    const wet = (state) => {
      const h = card().hass;
      const states = { ...h.states, "sensor.f25_status": { entity_id: "sensor.f25_status", state, attributes: { friendly_name: "F25 Ultra Status", device_class: "enum", options: ["washing", "ready", "charging", "self_clean_cleaning", "drying"] }, last_changed: new Date().toISOString() } };
      card().hass = { ...h, states, entities: { ...h.entities, "sensor.f25_status": { entity_id: "sensor.f25_status", device_id: "f25", platform: "roborock", entity_category: "diagnostic" } }, devices: { ...h.devices, f25: { id: "f25", name: "F25 Ultra", area_id: "attic" } } };
    };
    const running = () => card().shadowRoot.textContent.includes("F25 Ultra");
    wet("charging");
    await frame();
    const rest = running();
    wet("washing");
    await frame();
    return { rest, work: running(), dock: !!$('[data-act="dock"][data-id="sensor.f25_status"]'), cards: await shown("devices", "attic") };
  });
  assert.deepEqual([r.rest, r.work, r.dock], [false, true, false]);
  assert.deepEqual(r.cards, [{ type: "custom:vacuum-mini-card", device: "f25", title: "F25 Ultra", illustration: false }]);
});
const TALL = { config: { house_style: "apartment" }, width: 1000 };
live("on a computer, the building loses its other floors when they push the card out of the screen, and has them back", { ...TALL, height: 640 }, async (page) => {
  const read = () =>
    page.evaluate(async () => {
      await frame();
      await frame();
      const at = (s) => $(s).getBoundingClientRect();
      return { house: at(".house").height, room: at(".room").height, home: at(".home").bottom, beside: at(".people").left > at(".home").right - 1 && at(".actions").top >= at(".people").bottom - 1 };
    });
  // The page hears of its new size when the browser tells it, later in Safari: wait for the house to change
  const resized = async (height, from) => {
    await page.setViewportSize({ width: 1032, height });
    await page.waitForFunction((h) => Math.abs($(".house").getBoundingClientRect().height - h) > 50, from, { timeout: 5000 });
    return read();
  };
  const short = await read();
  const full = await resized(1400, short.house);
  const again = await resized(640, full.house);
  assert.ok(short.house < full.house - 100, `${short.house} / ${full.house}`);
  assert.ok(Math.abs(short.room - full.room) < 1, "the rooms keep their size");
  assert.equal(again.house, short.house);
  assert.ok(short.beside && full.beside, "the people, then the buttons, beside the house");
});
// A phone held sideways: the rooms of a wide screen side by side, without the floors of the neighbours. Its bars come and go with a scroll: nothing moves then
for (const [name, width, per] of [["held sideways", 645, 5], ["held upright", 370, 3]])
  live(`on a phone ${name}, the building loses its other floors too, and keeps so when the bars of the browser leave`, { config: { house_style: "apartment" }, width, height: 470 }, async (page) => {
    const read = () => page.evaluate(async () => (await frame(), await frame(), { house: $(".house").getBoundingClientRect().height, w: card()._layouts, bottom: $(".home").getBoundingClientRect().bottom + scrollY, stacked: $(".lists").getBoundingClientRect().top > $(".home").getBoundingClientRect().bottom - 1 }));
    const short = await read();
    assert.deepEqual(Object.keys(short.w).sort(), per === 5 ? ["apartment wide", "apartment wide short"] : ["apartment phone", "apartment phone short"]);
    assert.ok(short.stacked);
    const whole = await page.evaluate((mode) => { const [a, b] = [card()._layouts[mode], card()._layouts[`${mode} short`]].map((l) => l.plan.ratio); return card().clientWidth * (1 / a - 1 / b); }, per === 5 ? "apartment wide" : "apartment phone");
    assert.ok(whole > 100, String(whole));
    await page.setViewportSize({ width: width + 32, height: Math.round(short.bottom + whole + 90) });
    await page.waitForTimeout(200);
    assert.equal((await read()).house, short.house);
    await page.setViewportSize({ width: width + 32, height: Math.round(short.bottom + whole + 320) });
    await page.waitForFunction((h) => $(".house").getBoundingClientRect().height > h + 50, short.house, { timeout: 5000 });
  });
live("on a phone the people and the buttons stay between the house and the lists, and leave with it when a room is open", { config: { house_style: "apartment" }, height: 500 }, async (page) => {
  const order = await page.evaluate(() => [".house", ".people", ".actions", ".lists"].map((s) => $(s).getBoundingClientRect().top));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  await page.evaluate(() => $('.room[data-id="living"]').click());
  assert.deepEqual(await page.evaluate(() => [".home", ".people", ".actions"].map((s) => getComputedStyle($(s)).display)), ["none", "none", "none"]);
});

live("a long press on a room turns its lights on or off, and does not open it; a short one opens it", {}, async (page) => {
  await page.evaluate(() => {
    window.calls = [];
    card().hass = { ...card().hass, callService: async (...a) => window.calls.push(a) };
  });
  const middle = (id) => page.evaluate((r) => { const b = $(`.room[data-id="${r}"]`).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, id);
  const press = async (id, ms, slip = 0) => {
    await page.mouse.move(...(await middle(id)));
    await page.mouse.down();
    if (slip) await page.mouse.move((await middle(id))[0] + slip, (await middle(id))[1]);
    await page.waitForTimeout(ms);
    await page.mouse.up();
    return page.evaluate(async () => { await frame(); return [window.calls.splice(0).map((c) => [c[1], c[2].entity_id.length]), $('.room[aria-expanded="true"]')?.dataset.id ?? null]; });
  };
  assert.deepEqual(await press("kitchen", 700), [[["turn_off", 3]], null]);
  assert.deepEqual(await press("living", 700), [[["turn_on", 3]], null]);
  // What a mouse that slipped does next differs between browsers: it must only leave the lights alone
  assert.deepEqual((await press("kids", 700, 20))[0], [], "a finger that slips is no long press");
  await page.evaluate(() => $('[data-act="back"]')?.offsetParent && $('[data-act="back"]').click());
  assert.deepEqual(await press("bedroom", 50), [[], "bedroom"]);
});

// Two cameras on the terrace, one of a baby
const CAMERAS = `
window.film = async () => {
  const h = card().hass;
  const states = { ...h.states }, entities = { ...h.entities };
  for (const [id, area_id] of [["camera.k_door", "terrace"], ["camera.k_nursery", "terrace"], ["camera.k_living", "living"]]) {
    states[id] = { entity_id: id, state: "idle", last_changed: h.states["person.alex"].last_changed, attributes: {} };
    entities[id] = { entity_id: id, area_id };
  }
  card().hass = { ...h, states, entities };
  await frame();
};
for (const tag of ["home-camera-card", "baby-monitor-mini-card", "hc-camera-wall"]) customElements.define(tag, class extends HTMLElement { setConfig(c) { this.config = c; } set hass(_) {} toggleWall() { this.toggleAttribute("full"); } });
`;

// A phone: a finger, and Home Assistant which hears of its sidebar
const PHONE = `
const media = window.matchMedia.bind(window);
window.matchMedia = (q) => (q === "(pointer: coarse)" ? { matches: true, addEventListener() {}, removeEventListener() {} } : media(q));
history.scrollRestoration = "manual";
window.heard = [];
addEventListener("hass-toggle-menu", () => heard.push("menu"));
window.swipe = (detail) => document.body.dispatchEvent(new CustomEvent("hass-toggle-menu", { detail, bubbles: true, composed: true }));
window.wait = (ms = 150) => new Promise((r) => setTimeout(r, ms));
window.room = () => $('.room[aria-expanded="true"]')?.dataset.id ?? null;
window.go = async (id) => { $('.room[data-id="' + id + '"]').click(); await wait(); };
`;

for (const tag of ["house-card", "house-mini-card"]) {
  live(`${tag}: on a phone, the gesture back leaves an open room, and only that`, { tag, setup: PHONE }, async (page) => {
    const r = await page.evaluate(async () => {
      if ($(".mini")) $(".mini").click();
      await wait();
      const out = {};
      const before = history.length;
      swipe({ open: true });
      out.house = heard.splice(0);
      // The app asks for its sidebar
      await go("kitchen");
      out.open = [room(), history.length - before];
      swipe({ open: true });
      await wait();
      out.app = [room(), heard.splice(0), history.state?.houseRoom ?? null];
      swipe({ open: true });
      out.houseAgain = heard.splice(0);
      // The browser goes back
      await go("living");
      history.back();
      await wait();
      out.browser = [room(), heard.splice(0), history.length - before];
      // The menu button still opens the menu
      await go("living");
      swipe(null);
      out.button = [room(), heard.splice(0)];
      // The arrow, then another room at once
      $('[data-act="back"]').click();
      $('.room[data-id="kitchen"]').click();
      await wait();
      out.quick = [room(), history.state?.houseRoom ?? null, heard.splice(0)];
      // A dialog over the room: back closes it alone
      history.pushState({ dialog: "more-info", open: true }, "");
      history.back();
      await wait();
      out.dialog = [room(), heard.splice(0)];
      $('[data-act="back"]').click();
      await wait();
      out.end = [room(), heard.splice(0), history.state?.houseRoom ?? null];
      return out;
    });
    assert.deepEqual(r, {
      house: ["menu"],
      open: ["kitchen", 1],
      app: [null, [], null],
      houseAgain: ["menu"],
      browser: [null, [], 1],
      button: ["living", ["menu"]],
      quick: ["kitchen", true, []],
      dialog: ["kitchen", []],
      end: [null, [], null],
    });
  });
}

live("on a phone, the house is back at the top of the page; a page left takes nothing along", { setup: PHONE }, async (page) => {
  const r = await page.evaluate(async () => {
    const space = document.createElement("div");
    space.style.height = "2000px";
    document.body.append(space);
    const out = {};
    await go("kitchen");
    scrollTo(0, 400);
    history.back();
    await wait();
    out.top = [room(), scrollY];
    await go("kitchen");
    const el = card();
    history.pushState(null, "", "#elsewhere");
    el.remove();
    await wait();
    out.left = [location.hash, history.state];
    swipe({ open: true });
    out.menu = heard.splice(0);
    return out;
  });
  assert.deepEqual(r, { top: [null, 0], left: ["#elsewhere", null], menu: ["menu"] });
});

live("on a phone, the gesture leaves the wall before the room, and a wide screen has its own back", { setup: PHONE + CAMERAS }, async (page) => {
  const r = await page.evaluate(async () => {
    await film();
    customElements.get("hc-camera-wall").prototype.toggleWall = function () { this.toggleAttribute("full"); };
    const out = {};
    for (const [name, back] of [["browser", () => history.back()], ["app", () => swipe({ open: true })]]) {
      await go("kitchen");
      $('[data-act="cameras"]').click();
      await wait();
      const on = !!$("hc-camera-wall");
      back();
      await wait();
      const left = [on, !!$("hc-camera-wall"), room()];
      back();
      await wait();
      out[name] = [...left, room()];
    }
    // The room now stands beside the house
    const steps = history.length;
    await go("kitchen");
    document.body.style.width = "1100px";
    await wait(300);
    swipe({ open: true });
    out.wide = [room(), heard.splice(0), history.state?.houseRoom ?? null];
    document.body.style.width = "390px";
    await wait(300);
    swipe({ open: true });
    await wait();
    out.narrow = [room(), heard.splice(0), history.length - steps];
    return out;
  });
  assert.deepEqual(r, { browser: [true, false, "kitchen", null], app: [true, false, "kitchen", null], wide: ["kitchen", ["menu"], null], narrow: [null, [], 0] });
});

live("on a phone, back from another page on a room left open: no step that leads nowhere", { setup: PHONE }, async (page) => {
  const r = await page.evaluate(async () => {
    history.replaceState({ house: true }, "");
    await go("kitchen");
    const el = card();
    const parent = el.parentNode;
    history.pushState(null, "", "/other");
    el.remove();
    history.back();
    await wait();
    parent.append(el);
    await wait();
    const back = [history.state, room()];
    // Moved in the page, the room closes and leaves no step either
    await go("kitchen");
    parent.append(el);
    await wait();
    return { back, moved: [history.state, room()] };
  });
  assert.deepEqual(r, { back: [{ house: true }, null], moved: [{ house: true }, null] });
});

for (const [name, options, wanted] of [["on a phone", { setup: PHONE }, 0], ["with a mouse", {}, 150]]) {
  live(`${name}, a card lower in the page: ${wanted ? "the page stays" : "the house is back at its top"}`, { height: 900, ...options }, async (page) => {
    const y = await page.evaluate(async () => {
      const space = (px) => Object.assign(document.createElement("div"), { style: `height: ${px}px` });
      document.body.prepend(space(300));
      document.body.append(space(2000));
      scrollTo(0, 150);
      $('.room[data-id="kitchen"]').click();
      await frame();
      $('[data-act="back"]').click();
      await frame();
      return scrollY;
    });
    assert.equal(y, wanted);
  });
}

live("on a phone, in a window over the page that scrolls by itself: the house is seen, the page under it stays", { setup: PHONE }, async (page) => {
  const r = await page.evaluate(async () => {
    const root = document.getElementById("root");
    const box = Object.assign(document.createElement("div"), { style: "position: fixed; inset: 50px 0; overflow: auto" });
    root.before(box);
    box.append(root, Object.assign(document.createElement("div"), { style: "height: 2000px" }));
    document.body.append(Object.assign(document.createElement("div"), { style: "height: 3000px" }));
    scrollTo(0, 200);
    await wait();
    await go("kitchen");
    box.scrollTop = 400;
    $('[data-act="back"]').click();
    await wait();
    return [scrollY, card().getBoundingClientRect().top >= 50];
  });
  assert.deepEqual(r, [200, true]);
});

live("with a mouse, an open room is no step of the history", {}, async (page) => {
  const steps = await page.evaluate(async () => {
    const before = history.length;
    $('.room[data-id="kitchen"]').click();
    await frame();
    return history.length - before;
  });
  assert.equal(steps, 0);
});

live("before leaving: only what is ticked is done, and the lists come back", {}, async (page) => {
  const r = await page.evaluate(async () => {
    const calls = [];
    card().hass = { ...card().hass, callService: async (...a) => calls.push(a) };
    $('[data-act="leaving"]').click();
    const ticks = [...card().shadowRoot.querySelectorAll(".tick")].map((el) => el.dataset.id);
    $('[data-id="t-shades"]').click();
    $('[data-act="leave"]').click();
    const still = !!$('[data-id="leaving"]');
    $('[data-act="stay"]').click();
    return [ticks, calls.map((c) => c[1]), still, !!$('[data-id="see"]')];
  });
  assert.deepEqual(r, [["t-lights", "t-shades"], ["turn_off"], true, true]);
});

live("the day again: asked once, the slider is not touched while it is moved, its timer stops with the card", { setup: FEEDS, config: {} }, async (page) => {
  const r = await page.evaluate(async () => {
    const out = [];
    $('[data-act="replay"]').click();
    await new Promise((done) => setTimeout(done, 80));
    const slider = $('input[type="range"]');
    const lit = () => [...card().shadowRoot.querySelectorAll(".face")].length;
    for (const step of [30, 84]) {
      slider.value = step;
      slider.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
      await frame();
      out.push([$('input[type="range"]') === slider, slider.value, $(".when b").textContent, $(".house").closest("ha-card").classList.contains("night"), lit()]);
    }
    set({ "light.living": { state: "on" } });
    $('.room[data-id="living"]').click();
    out.push($(".sheet").hidden);
    $('[data-act="play"]').click();
    await new Promise((done) => setTimeout(done, 400));
    out.push(Number(slider.value) > 84);
    const el = card();
    const replay = el._replay;
    el.remove();
    out.push(replay.playing);
    document.getElementById("root").append(el);
    await frame();
    out.push($(".bar").hidden, window.asked.filter((x) => x === "history/history_during_period").length);
    return out;
  });
  assert.deepEqual(r[0].slice(0, 2), [true, "30"]);
  assert.equal(r[0][3], false);
  assert.equal(r[1][3], true, "night in the evening");
  assert.deepEqual(r.slice(2), [true, true, false, true, 1]);
});

live("on a computer a long list folds after three lines, never what is serious", { width: 1240, hass: makeHass({ trouble: true, finished: true }) }, async (page) => {
  const r = await page.evaluate(async () => {
    const rows = () => card().shadowRoot.querySelectorAll('[data-id="see"] .row').length;
    const out = [rows()];
    $('[data-id="more-see"]').click();
    out.push(rows());
    $('[data-id="more-see"]').click();
    out.push(rows(), card().shadowRoot.querySelectorAll('[data-id="see"] .row.red').length);
    return out;
  });
  assert.equal(r[0], 3);
  assert.ok(r[1] > 3);
  assert.equal(r[2], 3);
  assert.equal(r[3], 2);
});

live("a wall tablet: the whole screen, back to the house after a minute, dimmed by night, woken by the first touch", { width: 1240, height: 800, config: { tablet: true } }, async (page) => {
  const r = await page.evaluate(async () => {
    const out = [];
    document.documentElement.requestFullscreen = async () => {};
    $('[data-act="spread"]').click();
    const box = card().getBoundingClientRect();
    out.push(box.top === 0 && box.left === 0 && box.height === innerHeight, card().shadowRoot.querySelector(".house").getBoundingClientRect().bottom <= innerHeight);
    $('.room[data-id="living"]').click();
    set({ "sun.sun": { state: "below_horizon" } });
    card()._tablet._rest();
    out.push($(".sheet").hidden, $(".dim").hidden);
    $(".dim").click();
    out.push($(".dim").hidden);
    $('[data-act="spread"]').click();
    out.push(card().classList.contains("spread"));
    return out;
  });
  assert.deepEqual(r, [true, true, true, false, true, false]);
});

live("default_view: the card opens on it, a tablet left alone comes back to it, the house stays a press away (#50)", { ...PROJECTS, width: 1240, height: 800, config: { default_view: "info", tablet: true } }, async (page) => {
  const r = await page.evaluate(async () => {
    const shown = () => $('[data-act="view"][aria-pressed="true"]')?.dataset.id;
    const out = [shown()];
    $('[data-act="view"][data-id="home"]').click();
    set({ "light.kids_night_lamp": { state: "off" } });
    await frame();
    out.push(shown());
    card()._tablet._rest();
    out.push(shown());
    $('.room[data-id="living"]').click();
    card()._tablet._rest();
    out.push($(".sheet").hidden, shown());
    // Left and back on the page: as it opens
    $('[data-act="view"][data-id="comfort"]').click();
    const el = card();
    const at = el.parentNode;
    el.remove();
    at.append(el);
    await frame();
    out.push(shown());
    return out;
  });
  assert.deepEqual(r, ["info", "home", "info", true, "info", "info"]);
});

for (const default_view of ["network", "nothing", "constructor", "house"])
  live(`default_view: ${default_view}, without its project the house shows`, { ...PROJECTS, config: { default_view } }, async (page) => {
    assert.deepEqual(await page.evaluate(() => [card()._view ?? null, card()._landing]), [null, false]);
  });

live("default_view: opened on the info, what concerns today is unfolded as after a press", { hass: makeHass({ projects: true, around: true }), setup: FEEDS + VIEWS, config: { default_view: "info" } }, async (page) => {
  const r = await page.evaluate(async () => {
    const unfolded = () => [...card().shadowRoot.querySelectorAll('.fam-head[aria-expanded="true"]')].map((el) => el.dataset.id);
    const wait = () => new Promise((done) => setTimeout(done, 300));
    await wait();
    const landed = unfolded();
    await view("home");
    await view("info");
    await wait();
    return [landed, unfolded(), window.asked.filter((x) => x === "todo/item/list").length > 0];
  });
  assert.ok(r[0].length, "something concerns today");
  assert.deepEqual(r[0], r[1]);
  assert.equal(r[2], true);
});

live("default_view: a card touched while Home Assistant starts stays on what it shows", { ...PROJECTS, config: { default_view: "comfort" } }, async (page) => {
  const r = await page.evaluate(async () => {
    const at = card().parentNode;
    const { _hass: h, _config: config } = card();
    const entities = Object.fromEntries(Object.entries(h.entities).filter(([, e]) => e.platform !== "smart_comfort"));
    const out = [];
    for (const touch of [() => {}, () => $(".room").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true })), () => (card()._show("living"), card()._show(null))]) {
      card().remove();
      const el = document.createElement("house-card");
      el.setConfig(config);
      el.hass = { ...h, entities, config: { ...h.config, state: "STARTING" } };
      at.append(el);
      await new Promise((done) => setTimeout(done, 100));
      touch();
      el.hass = { ...h, config: { ...h.config, state: "RUNNING" } };
      for (let i = 0; i < 60 && !el._inventory?.views.found?.comfort; i++) await new Promise((done) => setTimeout(done, 100));
      await frame();
      out.push(!!el._inventory.views.found.comfort, el._view ?? null);
    }
    return out;
  });
  assert.deepEqual(r, [true, "comfort", true, null, true, null]);
});

live("default_view: on a phone left alone, the card comes back to it without moving the page", { ...PROJECTS, width: 390, height: 844, config: { default_view: "comfort", tablet: true } }, async (page) => {
  const r = await page.evaluate(async () => {
    const wait = () => new Promise((done) => setTimeout(done, 150));
    for (const [where, height] of [["prepend", 600], ["append", 2500]]) {
      const space = document.createElement("div");
      space.style.height = `${height}px`;
      document.body[where](space);
    }
    await wait();
    $('[data-act="view"][data-id="home"]').click();
    await wait();
    window.scrollTo(0, 700);
    await wait();
    const before = scrollY;
    card()._tablet._rest(true);
    await wait();
    return [before, scrollY, card()._view];
  });
  assert.deepEqual(r, [700, 700, "comfort"]);
});

live("default_view: the mini card follows it once unfolded", { ...PROJECTS, tag: "house-mini-card", config: { default_view: "comfort" } }, async (page) => {
  const r = await page.evaluate(async () => {
    const out = [card()._view ?? null];
    $(".fold").click();
    await frame();
    out.push(card()._view);
    $(".fold").click();
    await frame();
    out.push(card()._view);
    return out;
  });
  assert.deepEqual(r, [null, "comfort", null]);
});

live("the network: its inventory asked in its view alone, the devices that do not answer in their room", { hass: makeHass({ projects: true, network: true }), setup: FEEDS + VIEWS }, async (page) => {
  const r = await page.evaluate(async () => {
    const asked = () => window.asked.filter((x) => x === "network_panel/inventory").length;
    const out = [asked()];
    await view("network");
    out.push(asked(), rows(), $('.cell[data-id="kids"] .said')?.textContent);
    set({ "light.kids_night_lamp": { state: "off" } });
    await frame();
    out.push(rows());
    return out;
  });
  assert.deepEqual(r, [0, 1, ["Internet box", "Access point", "Night lamp"], "Offline: 1", ["Internet box", "Access point"]]);
});

live("the network: a device often offline is told last, and neither counted nor said in its room", { hass: makeHass({ projects: true, network: true }), setup: FEEDS + VIEWS }, async (page) => {
  const r = await page.evaluate(async () => {
    const room = () => [$('.cell[data-id="kids"] .said')?.textContent ?? "", $(".head .pill").textContent, rows()];
    await view("network");
    const out = [room()];
    card().setConfig({ expected_offline: ["light.kids_night_lamp"] });
    await frame();
    await view("network");
    await frame();
    out.push(room());
    const el = document.createElement("house-card-editor");
    const sent = [];
    el.addEventListener("config-changed", (ev) => sent.push(ev.detail.config.expected_offline ?? null));
    el.setConfig({ type: "custom:house-card", expected_offline: ["light.kids_night_lamp"] });
    el.hass = card().hass;
    const data = el._data();
    el._changed(data);
    el._changed({ ...data, expected_offline: [...data.expected_offline, "other"] });
    el._changed({ ...data, expected_offline: [] });
    return [...out, data.expected_offline[0] === card().hass.entities["light.kids_night_lamp"].device_id, sent];
  });
  const list = ["Internet box", "Access point", "Night lamp"];
  assert.deepEqual(r, [["Offline: 1", "Offline: 1", list], ["", "Nothing to see to", list], true, [["light.kids_night_lamp"], ["light.kids_night_lamp", "other"], null]]);
});

live("the editor: a device without a room gets one, the limits typed are written, the others stay", { setup: EDITOR }, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    card().hass = { ...h, states: { ...h.states, "light.desk": { entity_id: "light.desk", state: "off", attributes: { friendly_name: "Desk" } } }, entities: { ...h.entities, "light.desk": { entity_id: "light.desk", device_id: "desk" } }, devices: { ...h.devices, desk: { id: "desk", name: "Desk lamp" } } };
    const el = document.createElement("house-card-editor");
    const sent = [];
    el.addEventListener("config-changed", (ev) => sent.push(ev.detail.config));
    el.setConfig({ type: "custom:house-card", thresholds: { pm25: [5, 10, 20, 40] } });
    el.hass = card().hass;
    document.body.append(el);
    const select = el.querySelector("house-rooms-editor").shadowRoot.querySelector('select[data-stray="desk"]');
    select.value = "kids";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    const data = el._data();
    el._changed({ ...data, lim_co2_warn: 1800 });
    el._changed({ ...data, lim_pm25_warn: undefined, lim_pm25_alert: undefined });
    return [data.lim_pm25_warn, data.lim_pm25_alert, sent.map((c) => c.entities ?? c.thresholds ?? null)];
  });
  assert.deepEqual(r, [20, 40, [{ "light.desk": { room: "kids" } }, { pm25: [5, 10, 20, 40], co2: [1800, 2700] }, null]]);
});

// ── What the card must not lose, nor move ──
live("an area renamed while a machine rests between two phases: it is not said to be over", { hass: makeHass({ rich: true }) }, async (page) => {
  const r = await page.evaluate(async () => {
    const plug = { attributes: { device_class: "power", unit_of_measurement: "W", friendly_name: "Washing machine power" } };
    const h = card().hass;
    card().hass = { ...h, entities: { ...h.entities, "sensor.wm_power": { entity_id: "sensor.wm_power", area_id: "kitchen", device_id: "wm" } }, devices: { ...h.devices, wm: { id: "wm", name: "Washing machine" } }, states: { ...h.states, "sensor.wm_power": { entity_id: "sensor.wm_power", state: "400", last_changed: h.states["person.alex"].last_changed, ...plug } } };
    const now = Date.now;
    const from = now();
    Date.now = () => from + 1200000;
    set({ "sensor.wm_power": { state: "401" } });
    Date.now = () => from + 1260000;
    set({ "sensor.wm_power": { state: "1" } });
    const over = () => [...card().shadowRoot.querySelectorAll('[data-id="see"] .row')].some((el) => el.dataset.id === "sensor.wm_power");
    const before = over();
    set({}, { entities: { ...card().hass.entities } });
    const after = over();
    Date.now = now;
    return { before, after };
  });
  assert.deepEqual(r, { before: false, after: false });
});

live("the wall tablet follows the height of the screen, and dims when the night falls on it", { width: 1240, height: 800, config: { tablet: true } }, async (page) => {
  await page.evaluate(() => {
    document.documentElement.requestFullscreen = async () => {};
    $('[data-act="spread"]').click();
  });
  const wide = () => page.evaluate(() => Number.parseInt(card().style.getPropertyValue("--spread"), 10));
  const before = await wide();
  await page.setViewportSize({ width: 1272, height: 900 });
  // The browser tells the new size in its own time
  await page.waitForFunction((was) => Number.parseInt(card().style.getPropertyValue("--spread"), 10) > was, before, { timeout: 5000 });
  const dims = await page.evaluate(async () => {
    const out = [];
    set({ "sun.sun": { state: "above_horizon" } });
    card()._tablet._rest();
    out.push($(".dim").hidden);
    set({ "sun.sun": { state: "below_horizon" } });
    out.push($(".dim").hidden);
    set({ "sun.sun": { state: "above_horizon" } });
    out.push($(".dim").hidden);
    set({ "sun.sun": { state: "below_horizon" } });
    $(".dim").click();
    set({ "light.living": { state: "on" } });
    out.push($(".dim").hidden);
    return out;
  });
  assert.deepEqual(dims, [true, false, true, true]);
});

live("the mini card folds on the house of now, and has its full screen once unfolded", { tag: "house-mini-card", setup: FEEDS, width: 1240, height: 800, config: { tablet: true } }, async (page) => {
  const r = await page.evaluate(async () => {
    document.documentElement.requestFullscreen = async () => {};
    const el = card();
    const fold = () => $(".fold").click();
    fold();
    $('[data-act="replay"]').click();
    await new Promise((done) => setTimeout(done, 80));
    $('[data-act="play"]').click();
    fold();
    const out = [!!el._replay, $(".mini") !== null];
    fold();
    $('[data-act="leaving"]').click();
    fold();
    fold();
    out.push(!!$('[data-id="leaving"].list'));
    $('[data-act="spread"]').click();
    out.push(el.classList.contains("spread"));
    fold();
    out.push(el.classList.contains("spread"));
    return out;
  });
  assert.deepEqual(r, [false, true, false, true, false]);
});

live("the editor: the devices without a room stay open while they are settled, the search starts empty", { setup: EDITOR }, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    const lamp = (id) => ({ entity_id: id, state: "off", attributes: { friendly_name: id } });
    card().hass = { ...h, states: { ...h.states, "light.a1": lamp("light.a1"), "light.b1": lamp("light.b1") }, entities: { ...h.entities, "light.a1": { entity_id: "light.a1" }, "light.b1": { entity_id: "light.b1" } } };
    edit({});
    at(".strays").open = true;
    const select = at('select[data-stray="light.a1"]');
    select.value = "kids";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await frame();
    const open = at(".strays").open;
    at('[data-do="drawing"][data-room="kids"]').click();
    const search = at(".search");
    search.value = "garage";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    const few = all(".tile:not([hidden])").length;
    at('dialog [data-do="close"]').click();
    at('[data-do="drawing"][data-room="kids"]').click();
    return { open, few, value: at(".search").value, tiles: all(".tile:not([hidden])").length > few };
  });
  assert.deepEqual(r, { open: true, few: 1, value: "", tiles: true });
});

// Cards that draw a moment after they are made, as those of Home Assistant
const SLOW = (...names) => `${names.map((n) => `customElements.define("${n}-overview-card", class extends HTMLElement { static get takesEntities() { return true; } setConfig(c) { this.config = c; window.made = (window.made || 0) + 1; this.style.display = "block"; setTimeout(() => { this.style.height = "900px"; }, 60); } set hass(h) {} });`).join("")}
window.loadCardHelpers = async () => { await new Promise((r) => setTimeout(r, 30)); return { createCardElement: (c) => { const el = document.createElement(c.type.replace("custom:", "")); el.setConfig(c); return el; } }; };`;
live("a card folded, or an entity more in the room: the page stays where it is, the other cards are kept", { setup: SLOW("light", "cover", "opening", "media"), hass: makeHass({ rich: true }) }, async (page) => {
  const r = await page.evaluate(async () => {
    const wait = (ms) => new Promise((done) => setTimeout(done, ms));
    $('.room[data-id="living"]').click();
    await wait(300);
    const tops = [];
    const follow = async () => {
      for (let i = 0; i < 12; i++) {
        tops.push(Math.round(scrollY));
        await new Promise(requestAnimationFrame);
        await wait(15);
      }
    };
    scrollTo(0, 500);
    await wait(30);
    const at = Math.round(scrollY);
    const kept = $(".cards opening-overview-card");
    const h = card().hass;
    const more = { "cover.more": { entity_id: "cover.more", state: "open", attributes: { device_class: "shutter", friendly_name: "More" } } };
    card().hass = { ...h, states: { ...h.states, ...more }, entities: { ...h.entities, "cover.more": { entity_id: "cover.more", area_id: "living" } } };
    await follow();
    const same = $(".cards opening-overview-card") === kept;
    card().setConfig({ unfold: { lights: false } });
    await follow();
    await wait(700);
    return { at, tops: [...new Set(tops)], same, left: $(".sheet").style.minHeight };
  });
  assert.equal(r.at, 500);
  assert.deepEqual(r.tops, [500]);
  assert.equal(r.same, true);
  assert.equal(r.left, "");
});

live("a line that comes above what is read, inside the card, does not move it, in a browser that does not hold it", { hass: makeHass({ trouble: true }) }, async (page) => {
  const r = await page.evaluate(async () => {
    document.body.append(Object.assign(document.createElement("div"), { style: "height:3000px" }));
    Object.getPrototypeOf(customElements.get("house-card")).anchored = false;
    const line = $('[data-id="running"]');
    scrollTo(0, scrollY + line.getBoundingClientRect().top - 40);
    await frame();
    const before = Math.round(line.getBoundingClientRect().top);
    const height = card().offsetHeight;
    const h = card().hass;
    card().hass = { ...h, states: { ...h.states, "binary_sensor.leak9": { entity_id: "binary_sensor.leak9", state: "on", last_changed: h.states["person.alex"].last_changed, attributes: { device_class: "moisture", friendly_name: "Leak" } } }, entities: { ...h.entities, "binary_sensor.leak9": { entity_id: "binary_sensor.leak9", area_id: "kitchen" } } };
    await frame();
    return { grew: card().offsetHeight > height, moved: Math.round($('[data-id="running"]').getBoundingClientRect().top) - before };
  });
  assert.deepEqual(r, { grew: true, moved: 0 });
});

live("on a phone the day again opens on the house, its slider in the screen", { setup: FEEDS, hass: makeHass({ trouble: true }) }, async (page) => {
  const r = await page.evaluate(async () => {
    const button = $('[data-act="replay"]');
    button.scrollIntoView({ block: "center" });
    await frame();
    const above = $(".scene").getBoundingClientRect().bottom < innerHeight / 2;
    button.click();
    await frame();
    const bar = $(".bar").getBoundingClientRect();
    return { above, slider: bar.top >= 0 && bar.bottom <= innerHeight, house: $(".scene").getBoundingClientRect().bottom > innerHeight / 2 };
  });
  assert.deepEqual(r, { above: true, slider: true, house: true });
});

live("after a long press whose finger leaves the room, the next press of a key is heard", {}, async (page) => {
  const r = await page.evaluate(async () => {
    const room = $('.room[data-id="living"]');
    room.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true, button: 0 }));
    await new Promise((done) => setTimeout(done, 600));
    room.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, composed: true }));
    await new Promise((done) => setTimeout(done, 50));
    // Enter on a focused button: a click without a pointer
    room.click();
    await frame();
    return $(".sheet").hidden;
  });
  assert.equal(r, false);
});

live("the smart plugs: with the appliances that measure, but the plug of one of these; a lamp on a plug stays a lamp", { setup: minis("light") + overviews("power-device") }, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    const states = { ...h.states };
    const entities = { ...h.entities };
    const add = (id, name, device_id, attributes) => {
      states[id] = { entity_id: id, state: "on", attributes: { friendly_name: name, ...attributes } };
      entities[id] = { entity_id: id, area_id: "living", device_id };
    };
    add("switch.tv_plug", "TV plug", "tv_plug", { device_class: "outlet" });
    add("switch.microwave", "Microwave", "micro", { device_class: "outlet" });
    add("sensor.microwave_power", "Microwave power", "micro", { device_class: "power", unit_of_measurement: "W" });
    states["sensor.microwave_power"].state = "0";
    add("switch.sofa", "Sofa lamp", "sofa", { device_class: "outlet" });
    add("switch.child_lock", "Child lock", "tv_plug", { device_class: "switch" });
    const lone = { ...h.areas, shed: { area_id: "shed", name: "Shed" } };
    states["switch.shed"] = { entity_id: "switch.shed", state: "off", attributes: { friendly_name: "Shed plug", device_class: "outlet" } };
    entities["switch.shed"] = { entity_id: "switch.shed", area_id: "shed" };
    card().hass = { ...h, states, entities, areas: lone, devices: { ...h.devices, micro: { id: "micro", name: "Microwave" } } };
    await frame();
    const cards = await shown("devices");
    return { over: cards.filter((c) => c.type.includes("power-device")), shed: !!card()._inventory.rooms.find((r) => r.id === "shed") };
  });
  assert.deepEqual(r.over, [{ type: "custom:power-device-overview-card", title: "Smart plugs", entities: [{ entity: "sensor.microwave_power", name: "Microwave", kind: "microwave" }, { entity: "switch.tv_plug", name: "TV plug" }], illustration: false }]);
  assert.equal(r.shed, false, "a place with a plug alone is no room");
});

const PICTURES = `customElements.get("power-device-overview-card").pictures = ({ language, night }) => [["tv"], ["fridge"], ["fridge", "wine"]].map(([kind, model]) => ({ kind, model, label: (model || kind) + " " + language, art: "<svg></svg>" }));`;
live("the picture of a plug is chosen in the editor, among those of its card", { setup: EDITOR + minis() + overviews("power-device") + PICTURES }, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    const plug = { entity_id: "switch.tv_plug", state: "on", attributes: { friendly_name: "Box", device_class: "outlet" } };
    card().hass = { ...h, states: { ...h.states, "switch.tv_plug": plug }, entities: { ...h.entities, "switch.tv_plug": { entity_id: "switch.tv_plug", area_id: "living" } } };
    await frame();
    edit({});
    at('[data-do="room"][data-room="living"]').click();
    at('[data-tab="devices"]').click();
    const text = () => at('[data-do="plug"]').textContent;
    const out = { before: text() };
    at('[data-do="plug"]').click();
    out.tiles = all("dialog .tile").map((b) => [b.dataset.value, b.textContent, !!b.querySelector("svg")]);
    const search = at("dialog .search");
    search.value = "wine";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    out.found = all("dialog .tile").filter((b) => !b.hidden).length;
    at('dialog [data-value="fridge/wine"]').click();
    at('[data-do="apply"]').click();
    out.after = text();
    out.config = last().entities;
    card().setConfig(last());
    await frame();
    out.entity = (await shown("devices")).find((c) => c.type.includes("power-device")).entities.find((e) => e.entity === "switch.tv_plug");
    return out;
  });
  assert.match(r.before, / · /);
  assert.deepEqual(r.tiles, [["tv", "tv en", true], ["fridge", "fridge en", true], ["fridge/wine", "wine en", true]]);
  assert.equal(r.found, 1);
  assert.match(r.after, /^wine en · /);
  assert.deepEqual(r.config, { "switch.tv_plug": { plug: "fridge/wine" } });
  assert.deepEqual(r.entity, { entity: "switch.tv_plug", name: "Box", kind: "fridge", model: "wine" });
});

const MODELS = (card, options, values) => `customElements.get("${card}-overview-card").pictures = ({ hass, entry, language }) => { (window.asked ||= []).push(entry); return { options: ${JSON.stringify(options)}, auto: "Guess", styles: ".x { color: red; }", list: ${JSON.stringify(values)}.map(([option, value]) => ({ option, value, label: value + " " + language, art: '<svg class="x"></svg>' })) }; };`;
live("the model of a device is chosen in the editor, among those of its card, with its colour", { setup: EDITOR + minis() + overviews("climate-air", "heating", "smartlock") + AIR + MODELS("climate-air", ["illustration"], [["illustration", "split"], ["illustration", "portasplit"]]) + MODELS("smartlock", ["image", "finish"], [["image", "knob"], ["finish", "black"]]) }, async (page) => {
  const r = await page.evaluate(async () => {
    air();
    const h = card().hass;
    card().hass = { ...h, states: { ...h.states, "lock.front": { entity_id: "lock.front", state: "locked", attributes: { friendly_name: "Front" }, last_changed: new Date().toISOString() } }, entities: { ...h.entities, "lock.front": { entity_id: "lock.front", area_id: "living", platform: "x" } } };
    await frame();
    edit({});
    at('[data-do="room"][data-room="living"]').click();
    at('[data-tab="devices"]').click();
    const link = (id) => at('[data-do="model"][data-entity="' + id + '"]');
    // The version of Heating installed there says none
    const out = { heating: !!link("climate.living"), before: link("climate.ac").textContent, asked: window.asked?.length || 0 };
    link("climate.ac").click();
    out.tiles = all("dialog .family .tile").map((b) => [b.dataset.value, b.textContent, !!b.querySelector(".model").shadowRoot.querySelector("svg.x")]);
    out.auto = at("dialog .wide").textContent;
    at('dialog [data-value="portasplit"]').click();
    at('[data-do="apply"]').click();
    out.after = link("climate.ac").textContent;
    at('[data-tab="openings"]').click();
    link("lock.front").click();
    out.window = all("dialog .tile").map((b) => [b.dataset.do, b.dataset.value, !!b.querySelector(".model")?.shadowRoot]);
    at('dialog [data-do="dress"][data-value="black"]').click();
    at('dialog [data-do="choose"][data-value="knob"]').click();
    at('[data-do="apply"]').click();
    out.lock = link("lock.front").textContent;
    out.config = last().entities;
    card().setConfig(last());
    await frame();
    out.shown = [...(await shown("air")), ...(await shown("openings"))].flatMap((c) => c.entities || []).filter((e) => ["climate.ac", "lock.front", "fan.stand"].includes(e.entity));
    at('[data-tab="devices"]').click();
    link("climate.ac").click();
    at('dialog .wide').click();
    at('[data-do="apply"]').click();
    out.reset = last().entities;
    return out;
  });
  assert.equal(r.heating, false);
  assert.equal(r.asked, 0, "nothing is drawn before a window opens");
  assert.match(r.before, /^Model: Automatic · /);
  assert.deepEqual(r.tiles, [["split", "split en", true], ["portasplit", "portasplit en", true]]);
  assert.match(r.auto, /Guess/);
  assert.match(r.after, /^Model: portasplit en · /);
  assert.deepEqual(r.window, [["dress", "", false], ["dress", "black", true], ["choose", "knob", true]]);
  assert.match(r.lock, /^knob en · black en · /);
  assert.deepEqual(r.config, { "climate.ac": { picture: "portasplit" }, "lock.front": { picture: "knob", finish: "black" } });
  assert.deepEqual(r.shown.find((e) => e.entity === "climate.ac").illustration, "portasplit");
  assert.equal(r.shown.find((e) => e.entity === "fan.stand").illustration, undefined);
  const { image, finish } = r.shown.find((e) => e.entity === "lock.front");
  assert.deepEqual([image, finish], ["knob", "black"]);
  assert.deepEqual(r.reset, { "lock.front": { picture: "knob", finish: "black" } });
});

live("the model goes to the mini cards too, without their header as with it; another card chosen has its own models", { setup: EDITOR + minis("heating", "climate-air-aircon") + overviews("climate-air", "heating") + AIR + MODELS("climate-air", ["illustration"], [["illustration", "portasplit"]]) + MODELS("heating", ["illustration"], [["illustration", "stove"]]) }, async (page) => {
  const r = await page.evaluate(async () => {
    air();
    const entities = { "climate.ac": { picture: "portasplit" }, "climate.living": { picture: "stove" } };
    const read = async (style, one) => {
      if ($(".back")) $(".back").click();
      card().setConfig({ entities, rooms: { living: { style, heating: one } } });
      await frame();
      return (await shown("air")).filter((c) => c.type.includes("mini"));
    };
    const out = { ac: (await read("none", "climate-air-aircon")).find((c) => c.entity === "climate.ac"), rad: (await read("none", "heating")).find((c) => c.zones?.[0].entity === "climate.living") };
    edit({ entities });
    at('[data-do="room"][data-room="living"]').click();
    at('[data-tab="devices"]').click();
    const models = () => {
      at('[data-do="model"][data-entity="climate.ac"]').click();
      const list = all('dialog .tile[data-do="choose"]').map((b) => b.dataset.value);
      at("dialog").close();
      return list;
    };
    out.first = models();
    at('[data-do="card"][data-family="heating"]').click();
    at('dialog [data-value="heating"]').click();
    at('[data-do="apply"]').click();
    out.after = models();
    return out;
  });
  assert.equal(r.ac.illustration, false);
  assert.equal(r.ac.picture, "portasplit");
  assert.equal(r.rad.illustration, false);
  assert.equal(r.rad.zones[0].illustration, "stove");
  assert.deepEqual([r.first, r.after], [["portasplit"], ["stove"]]);
});

live("a plug without any card: a line with its button", { setup: minis() }, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    window.calls = [];
    card().hass = { ...h, callService: async (...a) => window.calls.push(a), states: { ...h.states, "switch.heater": { entity_id: "switch.heater", state: "off", attributes: { friendly_name: "Heater plug" } } }, entities: { ...h.entities, "switch.heater": { entity_id: "switch.heater", area_id: "living" } } };
    card().setConfig({ entities: { "switch.heater": { as: "plug" } } });
    await shown("devices");
    $('.lines [data-act="toggle"][data-entity="switch.heater"]').click();
    return window.calls;
  });
  assert.deepEqual(r, [["homeassistant", "toggle", { entity_id: "switch.heater" }]]);
});

live("the outlets of a HomeKit power strip, by their own names, in the room of the strip; what sets a plug is not one", { setup: minis() + overviews("power-device") }, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    const states = { ...h.states };
    const entities = { ...h.entities };
    const add = (id, name, device_id, attributes = {}) => {
      states[id] = { entity_id: id, state: "on", attributes: { friendly_name: name, ...attributes } };
      entities[id] = { entity_id: id, device_id, name: name.replace("outlet ", "") };
    };
    add("switch.strip_1", "outlet Camera", "o1", { outlet_in_use: true });
    add("switch.strip_2", "outlet Heater", "o2", { outlet_in_use: false });
    add("switch.prise_lampadaire", "Prise du bureau", "strip");
    add("switch.strip_lock", "Power strip Child lock", "strip");
    add("switch.camera_hdr", "Camera HDR", "strip");
    card().hass = { ...h, states, entities, devices: { ...h.devices, strip: { id: "strip", name: "Power strip", area_id: "terrace" }, o1: { id: "o1", name: "outlet", parent_device_id: "strip" }, o2: { id: "o2", name: "outlet", parent_device_id: "strip" } } };
    await frame();
    return (await shown("devices", "terrace")).filter((c) => c.type.includes("power")).flatMap((c) => c.entities);
  });
  assert.deepEqual(r, [{ entity: "switch.strip_1", name: "Camera" }, { entity: "switch.strip_2", name: "Heater" }, { entity: "switch.prise_lampadaire", name: "Prise du bureau" }]);
});

for (const [name, setup] of [["overview", overviews("media")], ["mini card", ""]]) {
  live(`the remote of the televisions, on the ${name}: there unless told otherwise, for the house or a room`, { setup: minis("media") + setup }, async (page) => {
    const r = await page.evaluate(async () => {
      const seen = [];
      for (const config of [{}, { show_remote: false }, { show_remote: false, rooms: { living: { media: { show_remote: true } } } }, { rooms: { living: { media: { show_remote: false } } } }]) {
        card().setConfig(config);
        seen.push((await shown("devices"))[0].show_remote ?? null);
      }
      return seen;
    });
    assert.deepEqual(r, name === "overview" ? [null, false, null, false] : [true, null, true, null]);
  });
}

// The room "kids" measures its air, its noise and its light, and has a window open for long
const SENSES = `
  window.senses = (more = {}) => {
    const h = card().hass;
    const states = { ...h.states };
    const entities = { ...h.entities };
    const add = (id, state, device_class, unit_of_measurement, area_id = "kids") => {
      states[id] = { entity_id: id, state, attributes: { friendly_name: id, device_class, unit_of_measurement } };
      entities[id] = { entity_id: id, area_id };
    };
    add("sensor.k_pm25", more.pm25 ?? "36", "pm25", "µg/m³");
    add("sensor.k_noise", more.noise ?? "42.4", "sound_pressure", "dB");
    add("sensor.k_lux", "1234", "illuminance", "lx");
    add("sensor.shed_lux", "3", "illuminance", "lx", "shed");
    if (more.leak) add("binary_sensor.k_leak", "on", "moisture");
    card().hass = { ...h, states, entities, areas: { ...h.areas, shed: { area_id: "shed", name: "Shed" } } };
  };
`;

live("an open room says its air, its noise and its light on lines without the Environment card; the light is heard in that room alone", { setup: minis("cover") + SENSES }, async (page) => {
  const r = await page.evaluate(async () => {
    senses();
    await frame();
    let renders = 0;
    const render = card()._render;
    card()._render = function (...a) { renders++; return render.apply(this, a); };
    set({ "sensor.k_lux": { state: "1300" } });
    const closed = renders;
    await shown("environment", "kids");
    const line = (id) => [$(`.lines [data-id="c-${id}"]`).className, $(`.lines [data-id="c-${id}"] .state`).textContent];
    const seen = ["sensor.k_pm25", "sensor.k_noise", "sensor.k_lux"].map((id) => line(id)[0]);
    const before = line("sensor.k_lux")[1];
    set({ "sensor.k_lux": { state: "8" } });
    await frame();
    return { closed, seen, moved: before !== line("sensor.k_lux")[1], facts: [...card().shadowRoot.querySelectorAll(".facts ha-icon")].map((el) => el.getAttribute("icon")), shed: !!$('.room[data-id="shed"]') };
  });
  assert.equal(r.closed, 0);
  assert.deepEqual(r.seen, ["row red inner", "row grey inner", "row grey inner"]);
  assert.equal(r.moved, true);
  assert.deepEqual(r.facts.filter((icon) => icon !== "mdi:account"), ["mdi:thermometer", "mdi:water-percent"], "the header keeps to the temperature and the humidity");
  assert.equal(r.shed, false);
});

live("the Environment card of Room Cards has the measures of a room, with its limits; none for a room that only has a temperature", { setup: minis("cover") + SENSES + 'customElements.define("room-environment-card", class extends HTMLElement { setConfig(c) { this.config = c; } });' }, async (page) => {
  const r = await page.evaluate(async () => {
    card().setConfig({ thresholds: { pm25: [10, 20], temperature: [17, 27], noise: [60, 80] }, rooms: { kids: { thresholds: { humidity: [20, 30, 60, 75] } } } });
    senses();
    await frame();
    const kids = (await shown("environment", "kids")).filter((c) => c.type.includes("environment"));
    const line = lines("environment").length > 0;
    card().setConfig({ rooms: { kids: { measures: "none" } } });
    await frame();
    const none = (await shown()).filter((c) => c.type.includes("environment"));
    $(".back").click();
    await frame();
    $('.room[data-id="bedroom"]').click();
    await frame();
    return { kids, line, none, bedroom: (await shown()).filter((c) => c.type.includes("environment")), has: card()._inventory.rooms.find((x) => x.id === "bedroom").airs.length };
  });
  assert.equal(r.kids.length, 1);
  assert.equal(r.line, false);
  const { entities, ...config } = r.kids[0];
  assert.deepEqual(config, { type: "custom:room-environment-card", title: "Environment", area: "kids", show_history: false, illustration: false, thresholds: { temperature: [null, 17, 27, null], humidity: [20, 30, 60, 75], noise: [null, null, 60, 80], pm25: [null, null, 10, 20] } });
  assert.ok(["sensor.k_pm25", "sensor.k_noise", "sensor.k_lux"].every((id) => entities.includes(id)));
  assert.deepEqual(r.none, []);
  assert.equal(r.bedroom.length, r.has ? 1 : 0);
});

live("a row held stays under the finger while a state changes, and lands where it is dropped", { setup: EDITOR, hass: makeHass({ lit: ["living"] }), width: 480, height: 1600 }, async (page) => {
  const [from, to] = await page.evaluate(() => {
    window.ed = edit({});
    document.querySelector("#root").style.display = "none";
    at('[data-do="room"][data-room="living"]').click();
    at('[data-tab="lights"]').click();
    window.rows = () => all('[data-drag="lights"]').map((el) => el.dataset.id);
    const [a, b] = all('[data-drag="lights"] .grip').map((el) => el.getBoundingClientRect());
    return [[a.x + 5, a.y + a.height / 2], [b.x + 5, b.y + b.height / 2 + 14]];
  });
  const before = await page.evaluate(() => rows());
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 5 });
  const held = await page.evaluate(() => {
    const h = card().hass;
    ed.hass = { ...h, themes: {}, states: { ...h.states, "light.living": { ...h.states["light.living"], state: "off" } } };
    return { rows: rows(), drag: !!at(".drag") };
  });
  const [a, b, ...rest] = before;
  assert.deepEqual(held, { rows: [b, a, ...rest], drag: true });
  await page.mouse.up();
  const after = await page.evaluate(() => ({ rows: rows(), order: last().entities, state: at('[data-id="light.living"] .state').textContent }));
  assert.deepEqual(after.rows, [b, a, ...rest]);
  assert.equal(after.order[b].order, 1);
  assert.match(after.state, /off/i, "what changed meanwhile is shown once dropped");
});

live("the lights all off are said off, never as an order to turn them off; the light of the day redraws nothing over its card", { hass: makeHass(), setup: minis("cover") + SENSES }, async (page) => {
  const r = await page.evaluate(async () => {
    customElements.define("room-environment-card", class extends HTMLElement { setConfig(c) { this.config = c; } });
    senses();
    await shown("lights", "living");
    const off = lines("lights", ".state")[0];
    $(".back").click();
    await frame();
    $('.room[data-id="kids"]').click();
    await frame();
    let draws = 0;
    const draw = card()._draw;
    card()._draw = function (...a) { draws++; return draw.apply(this, a); };
    for (let i = 0; i < 20; i++) set({ "sensor.k_lux": { state: String(100 + i * 100) } });
    return { off, draws, card: !!$(".cards room-environment-card") };
  });
  assert.deepEqual(r, { off: "Lights are off", draws: 0, card: true });
});

live("the cards folded or not as a room opens: by themselves, for the house, for a room, with the names of before; the editor writes what differs", { setup: minis() + overviews("light", "cover", "opening") + EDITOR }, async (page) => {
  const r = await page.evaluate(async () => {
    const enter = async (config) => {
      if ($(".back")) $(".back").click();
      card().setConfig(config);
      await frame();
      $('.room[data-id="living"]').click();
      await frame();
      return ["light", "cover", "opening"].map((n) => $(`${n}-overview-card`).config.fold);
    };
    const seen = {
      usual: await enter({}),
      house: await enter({ unfold: { lights: true, covers: false } }),
      room: await enter({ unfold: { lights: true, covers: false }, rooms: { living: { unfold: { lights: "auto", openings: false } } } }),
      before: await enter({ open_sections: ["openings"] }),
    };
    const ed = document.createElement("house-card-editor");
    let last;
    ed.addEventListener("config-changed", (ev) => {
      last = ev.detail.config;
      ed.setConfig(last);
    });
    ed.setConfig({ open_sections: ["lights"], section_order: ["lights"] });
    ed.hass = card().hass;
    document.body.append(ed);
    const rooms = ed.querySelector("house-rooms-editor").shadowRoot;
    const pick = (id, value, room) => {
      const el = rooms.querySelector(`[data-drag="${room ? "section" : "house"}"][data-id="${id}"] select`);
      const was = el.value;
      el.value = value;
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return [was, last];
    };
    const kept = pick("covers", "false");
    ed.setConfig({});
    const written = [pick("lights", "true")[1].unfold, "unfold" in pick("lights", "auto")[1]];
    rooms.querySelector('[data-do="room"][data-room="living"]').click();
    const inRoom = [pick("lights", "false", true)[1].rooms.living, pick("lights", "auto", true)[1].rooms ?? null];
    return { seen, kept, written, inRoom };
  });
  assert.deepEqual(r.seen, { usual: ["auto", "auto", "auto"], house: [false, true, "auto"], room: ["auto", true, true], before: ["auto", false, false] });
  const { unfold, card_order: order, section_order: a, open_sections: b } = r.kept[1];
  assert.deepEqual([unfold, order[0], a, b], [{ covers: false, lights: true }, "lights", undefined, undefined], "the names of before are written anew");
  assert.deepEqual(r.written, [{ lights: true }, false]);
  assert.deepEqual(r.inRoom, [{ unfold: { lights: false } }, null]);
});

live("the order in a room: its cards and those of the config, then what each holds; set by the handle, or the arrow keys", { setup: minis("mine", "opening") + overviews("light", "opening") + EDITOR }, async (page) => {
  const r = await page.evaluate(async () => {
    const all = (s) => [...card().shadowRoot.querySelectorAll(s)];
    const own = { cards: [{ type: "custom:mine-mini-card" }] };
    card().setConfig({ card_order: ["lights"], rooms: { living: { ...own, card_order: ["media", "cards", "lights"] } }, entities: { "light.living_strip": { order: 1 }, "light.living": { order: 2 }, "binary_sensor.living_window": { order: 1 } } });
    await frame();
    $('.room[data-id="living"]').click();
    await frame();
    const seen = { blocks: blocks().map((x) => x.id), cards: all(".cards .extra > *").map((el) => el.localName), lights: $("light-overview-card").config.entities.map((e) => e.entity), sort: $("opening-overview-card").config.sort };
    $(".back").click();
    card().setConfig({ card_order: ["lights"] });
    await frame();
    $('.room[data-id="living"]').click();
    await frame();
    seen.house = blocks().map((x) => x.id);
    $(".back").click();
    card().setConfig({ section_order: ["devices", "lights"] });
    await frame();
    $('.room[data-id="living"]').click();
    await frame();
    seen.before = blocks().map((x) => x.id);
    const ed = document.createElement("house-card-editor");
    let last;
    ed.addEventListener("config-changed", (ev) => {
      last = ev.detail.config;
      ed.setConfig(last);
    });
    ed.setConfig({});
    ed.hass = card().hass;
    document.body.append(ed);
    const root = ed.querySelector("house-rooms-editor").shadowRoot;
    const key = (row, name) => {
      const grip = root.querySelector(`${row} .grip`);
      grip.focus();
      grip.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, composed: true, cancelable: true }));
      return last;
    };
    for (const box of root.querySelectorAll("details")) box.open = true;
    const house = key('[data-drag="house"][data-id="lights"]', "ArrowUp").card_order;
    const held = root.activeElement?.closest("[data-drag]")?.dataset.id;
    const back = "card_order" in key('[data-drag="house"][data-id="lights"]', "ArrowDown");
    root.querySelector('[data-do="room"][data-room="living"]').click();
    const shown = [...root.querySelectorAll('[data-drag="section"]')].map((el) => el.dataset.id);
    const room = key('[data-drag="section"][data-id="robots"]', "ArrowUp").rooms.living.card_order;
    root.querySelector('[data-do="unsection"]').click();
    const undone = last.rooms ?? null;
    root.querySelector('[data-do="tab"][data-tab="lights"]').click();
    const entities = key('[data-drag="lights"][data-id="light.living_floor_lamp"]', "ArrowUp").entities;
    return { seen, house, held, back, shown, room, undone, entities };
  });
  assert.deepEqual(r.seen, {
    blocks: ["media", "lights", "openings", "covers", "heating", "robots"], cards: ["mine-mini-card", "light-overview-card", "opening-overview-card"],
    lights: ["light.living_strip", "light.living", "light.living_floor_lamp"], sort: "config",
    house: ["lights", "openings", "covers", "heating", "media", "robots"], before: ["media", "robots", "lights", "openings", "covers", "heating"],
  });
  assert.deepEqual(r.house, ["environment", "history", "safety", "cameras", "openings", "covers", "lights", "locks", "heating", "air", "media", "appliances", "robots", "plugs", "cards"]);
  assert.deepEqual([r.held, r.back], ["lights", false], "the handle stays held, and the usual order writes nothing");
  assert.deepEqual(r.shown.filter((id) => !["environment", "history"].includes(id)), ["openings", "covers", "lights", "heating", "media", "robots"]);
  assert.deepEqual(r.room, ["environment", "history", "safety", "cameras", "openings", "covers", "locks", "lights", "heating", "air", "robots", "appliances", "media", "plugs", "cards"]);
  assert.equal(r.undone, null);
  assert.deepEqual(r.entities, { "light.living_floor_lamp": { order: 1 }, "light.living": { order: 2 }, "light.living_strip": { order: 3 } });
});

live("a room with nothing but a card of the config does not say that it is empty", { setup: minis("mine"), config: { rooms: { cellar: { cards: [{ type: "custom:mine-mini-card" }] } } } }, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    card().hass = { ...h, areas: { ...h.areas, cellar: { area_id: "cellar", name: "Cellar" } } };
    await frame();
    const cards = await shown("", "cellar");
    return { cards: cards.length, empty: !!$(".about .empty") };
  });
  assert.deepEqual(r, { cards: 1, empty: false });
});

live("the cards of an open room are made as it opens, kept while it stays open, dropped with it", { setup: minis("light", "cover", "opening", "media") }, async (page) => {
  const r = await page.evaluate(async () => {
    const cards = () => [...card().shadowRoot.querySelectorAll(".cards .extra > *")].map((el) => el.localName.replace("-mini-card", ""));
    $('.room[data-id="living"]').click();
    await frame();
    const open = cards();
    const light = $(".cards light-mini-card");
    set({ "light.living": { state: "off" } });
    await frame();
    const kept = $(".cards light-mini-card") === light;
    $(".back").click();
    await frame();
    return { open, kept, closed: cards() };
  });
  assert.deepEqual(r, { open: ["opening", "cover", "light", "media"], kept: true, closed: [] });
});

live("several alerts in an open room: the gravest beside its name, the number of the others, a tile each", { setup: minis("cover") + SENSES }, async (page) => {
  const r = await page.evaluate(async () => {
    const read = () => ({ pills: [...card().shadowRoot.querySelectorAll(".roomhead .pill")].map((el) => el.textContent), tiles: [...card().shadowRoot.querySelectorAll(".about .tiles > .row")].map((el) => `${el.className} ${el.querySelector(".state").textContent}`) });
    senses({ pm25: "5" });
    await frame();
    $('.room[data-id="kids"]').click();
    await frame();
    const none = read();
    senses();
    await frame();
    const one = read();
    senses({ noise: "78", leak: true });
    await frame();
    return { none, one, many: read(), wide: getComputedStyle(card().shadowRoot.querySelector(".tiles > :last-child")).gridColumnEnd };
  });
  assert.deepEqual(r.none, { pills: [], tiles: [] });
  assert.deepEqual(r.one.pills, ["PM2.5 36"]);
  assert.equal(r.one.tiles.length, 1);
  assert.equal(r.many.pills.length, 2);
  assert.equal(r.many.pills[1], "+2");
  assert.deepEqual(r.many.tiles.map((x) => x.split(" ")[1]), ["red", "red", "amber"]);
  assert.match(r.many.tiles[2], /78 dB$/);
  assert.equal(r.wide, "-1", "an odd one takes the whole width");
});

live("the detectors of a room: on the Safety card, whole, else on lines; one named in the config keeps its name", { setup: minis() }, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    const states = { ...h.states };
    const entities = { ...h.entities };
    for (const [id, state, device_class] of [["binary_sensor.k_smoke", "off", "smoke"], ["binary_sensor.k_leak", "on", "moisture"]]) {
      states[id] = { entity_id: id, state, last_changed: h.states["person.alex"].last_changed, attributes: { friendly_name: id, device_class } };
      entities[id] = { entity_id: id, area_id: "terrace" };
    }
    card().hass = { ...h, states, entities };
    await frame();
    $('.room[data-id="terrace"]').click();
    await frame();
    const lines = [...card().shadowRoot.querySelectorAll('.lines .row[data-id*="k_"]')].map((el) => el.className);
    const hint = $(".hint")?.textContent;
    customElements.define("safety-card", class extends HTMLElement { setConfig(c) { this.config = c; } set hass(h) {} });
    card().setConfig({ entities: { "binary_sensor.k_leak": { name: "Tap" } } });
    await frame();
    return { lines, hint, card: $("safety-card").config };
  });
  assert.deepEqual(r.lines, ["row green inner", "row red inner"]);
  assert.match(r.hint, /Safety/);
  assert.deepEqual(r.card, { type: "custom:safety-card", title: "Safety detectors", area: "terrace", entities: ["binary_sensor.k_smoke", { entity: "binary_sensor.k_leak", name: "Tap" }], illustration: false, fold: "auto" });
});

live("the cameras of a room: a baby's on its monitor, the others on Home Camera, changed one by one or for the room", { setup: minis() }, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    const states = { ...h.states };
    const entities = { ...h.entities };
    for (const [id, device_id] of [["camera.k_door", "dk1"], ["camera.k_nursery", "dk2"]]) {
      states[id] = { entity_id: id, state: "idle", last_changed: h.states["person.alex"].last_changed, attributes: { friendly_name: id } };
      entities[id] = { entity_id: id, area_id: "terrace", device_id };
    }
    card().hass = { ...h, states, entities, devices: { ...h.devices, dk1: { id: "dk1" }, dk2: { id: "dk2" } } };
    await frame();
    $('.room[data-id="terrace"]').click();
    await frame();
    const lines = card().shadowRoot.querySelectorAll('.lines .row[data-id="c-cameras"], .lines .row[data-id*="k_"]').length;
    const define = (tag) => customElements.define(tag, class extends HTMLElement { setConfig(c) { this.config = c; } set hass(h) {} });
    const shown = () => [...card().shadowRoot.querySelectorAll("home-camera-card, home-camera-mini-card, baby-monitor-mini-card")].map(({ config: { type, device, cameras, fold } }) => [`${type.slice(7)}${fold ? ` ${fold}` : ""}`, device ?? cameras.map((c) => c.camera)]);
    const set = async (config) => {
      card().setConfig(config);
      await frame();
      return shown();
    };
    define("home-camera-card");
    define("home-camera-mini-card");
    const alone = await set({ card_style: "none" });
    define("baby-monitor-mini-card");
    return { lines, alone, both: await set({}), changed: await set({ entities: { "camera.k_nursery": { camera: "home" }, "camera.k_door": { camera: "baby" } } }), mini: await set({ rooms: { terrace: { cameras: "home-camera-mini" } } }) };
  });
  const both = ["camera.k_door", "camera.k_nursery"];
  assert.ok(r.lines > 0);
  assert.deepEqual(r.alone, [["home-camera-card", both]]);
  assert.deepEqual(r.both.sort(), [["baby-monitor-mini-card auto", "dk2"], ["home-camera-card", ["camera.k_door"]]]);
  assert.deepEqual(r.changed.sort(), [["baby-monitor-mini-card auto", "dk1"], ["home-camera-card", ["camera.k_nursery"]]]);
  assert.deepEqual(r.mini, [["home-camera-mini-card", both]]);
});

live("a restart of Home Assistant: the inventory is made again a few times, not at each entity that comes back", {}, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    const lit = card()._model.lit.length;
    let made = 0;
    let own = card()._inventory;
    Object.defineProperty(card(), "_inventory", { get: () => own, set: (v) => { if (v) made++; own = v; }, configurable: true });
    let states = {};
    for (const [id, st] of Object.entries(h.states)) {
      states = { ...states, [id]: st };
      card().hass = { ...h, states };
    }
    const during = made;
    await new Promise((done) => setTimeout(done, 1200));
    return { count: Object.keys(h.states).length, during, after: made, lit, now: card()._model.lit.length };
  });
  assert.ok(r.count > 40);
  assert.ok(r.during <= 5, `${r.during} inventories`);
  assert.equal(r.after, r.during + 1);
  assert.equal(r.now, r.lit, "all is there at the end");
});

live("the recordings of the cameras: told to the cards when they are for the administrators", { setup: minis() }, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    const id = "camera.k_door";
    card().hass = { ...h, states: { ...h.states, [id]: { entity_id: id, state: "idle", last_changed: h.states["person.alex"].last_changed, attributes: {} } }, entities: { ...h.entities, [id]: { entity_id: id, area_id: "terrace" } } };
    customElements.define("home-camera-card", class extends HTMLElement { setConfig(c) { this.config = c; } set hass(_) {} });
    const set = async (config) => {
      card().setConfig(config);
      await frame();
      if (!$("home-camera-card")) {
        $('.room[data-id="terrace"]').click();
        await frame();
      }
      return $("home-camera-card").config.recordings_admin_only;
    };
    return [await set({}), await set({ recordings_admin_only: true }), await set({ recordings_admin_only: true, rooms: { terrace: { cameras: { recordings_admin_only: false } } } })];
  });
  assert.deepEqual(r, [undefined, true, undefined]);
});

live("the settings of the cameras: for the house, for a room, on the whole screen, each card its own", { setup: minis() + CAMERAS }, async (page) => {
  const r = await page.evaluate(async () => {
    await film();
    card().setConfig({
      cameras: { quality_entity: "input_select.q", overlay_timeout: 5, columns: 3, hide_overlay: ["stream", "siren"], unknown: 1 },
      rooms: { terrace: { cameras: { overlay_timeout: 0, fullscreen_quality: "same" } } },
      camera_wall: { overlay_timeout: 3 },
    });
    await frame();
    $('.room[data-id="terrace"]').click();
    await frame();
    const seen = (tag) => { const { type, title, cameras, entities, device, illustration, fold, ...c } = $(tag).config; return c; };
    const out = { home: seen("home-camera-card"), baby: seen("baby-monitor-mini-card") };
    $('[data-act="cameras"]').click();
    out.wall = seen("hc-camera-wall");
    return out;
  });
  assert.deepEqual(r, {
    home: { quality_entity: "input_select.q", overlay_timeout: 0, columns: 3, hide_overlay: ["stream", "siren"], fullscreen_quality: "same" },
    baby: { overlay_timeout: 0, hide_overlay: ["live", "siren"], fullscreen_quality: "same" },
    wall: { quality_entity: "input_select.q", overlay_timeout: 3, columns: 3, hide_overlay: ["stream", "siren"] },
  });
});

live("the card of the cameras stays while its options change; a new token of a camera draws nothing", { setup: minis() + CAMERAS }, async (page) => {
  const r = await page.evaluate(async () => {
    await film();
    card().setConfig({ cameras: { aspect_ratio: "1" } });
    $('.room[data-id="terrace"]').click();
    await frame();
    const was = $("home-camera-card");
    for (const aspect_ratio of ["16", "16:", "16:9"]) card().setConfig({ cameras: { aspect_ratio } });
    await frame();
    let renders = 0;
    const el = card(), render = el._render;
    el._render = function (...a) { renders++; return render.apply(this, a); };
    for (let i = 0; i < 20; i++) set({ "camera.k_door": { attributes: { access_token: `${i}`, entity_picture: `/x?token=${i}` } } });
    const token = renders;
    set({ "camera.k_door": { state: "streaming" } });
    return { same: was === $("home-camera-card"), ratio: was.config.aspect_ratio, one: card().shadowRoot.querySelectorAll("home-camera-card").length, token, state: renders };
  });
  assert.deepEqual(r, { same: true, ratio: "16:9", one: 1, token: 0, state: 1 });
});

live("the settings of the cameras in the editor: only what differs is written, what YAML says stays", { setup: EDITOR + minis() + CAMERAS }, async (page) => {
  const r = await page.evaluate(async () => {
    await film();
    const ed = edit({ cameras: { hide_overlay: ["siren"], overlay_timeout: 5 }, rooms: { terrace: { cameras: { card: "home-camera", snapshot_interval: 3 } } } });
    const form = ed.querySelector("ha-form");
    const send = (el, value) => el.dispatchEvent(new CustomEvent("value-changed", { detail: { value }, bubbles: true, composed: true }));
    const out = { wall: form.data.camera_wall.overlay_timeout };
    send(form, { ...form.data });
    out.same = [last().cameras, last().camera_wall ?? null];
    // The house changes: the whole screen follows
    send(form, { ...form.data, cameras: { ...form.data.cameras, overlay_timeout: 8, quality_entity: "input_select.q" } });
    out.house = [last().cameras, last().camera_wall ?? null, form.data.camera_wall.overlay_timeout];
    send(form, { ...form.data, camera_wall: { ...form.data.camera_wall, fullscreen_quality: "sd", overlay_timeout: 0 } });
    out.own = last().camera_wall;
    // What was written stays, even what is usual
    const other = edit({ camera_wall: { overlay_timeout: 0 } });
    send(other.querySelector("ha-form"), { ...other.querySelector("ha-form").data, title: "Home" });
    out.usual = last().camera_wall;
    other.remove();
    edit(ed._config);
    at('[data-do="room"][data-room="terrace"]').click();
    at('[data-tab="devices"]').click();
    const room = () => at('[data-id="f-cameras"]');
    out.labels = room().schema.flatMap((s) => s.schema || [s]).map((s) => room().computeLabel(s)).some((l) => l.startsWith("ed_"));
    out.shown = room().data.overlay_timeout;
    send(room(), { ...room().data, overlay_timeout: 0, columns: 1 });
    out.room = last().rooms.terrace.cameras;
    send(room(), { ...room().data, overlay_timeout: 8, columns: 2 });
    out.back = last().rooms.terrace.cameras;
    return out;
  });
  assert.deepEqual(r, {
    wall: 5,
    same: [{ hide_overlay: ["siren"], overlay_timeout: 5 }, null],
    house: [{ hide_overlay: ["siren"], overlay_timeout: 8, quality_entity: "input_select.q" }, null, 8],
    own: { fullscreen_quality: "sd", overlay_timeout: 0 },
    usual: { overlay_timeout: 0 },
    labels: false,
    shown: 8,
    room: { card: "home-camera", snapshot_interval: 3, overlay_timeout: 0, columns: 1 },
    back: { card: "home-camera", snapshot_interval: 3 },
  });
});

live("all the cameras: a button beside the bell opens their wall within the press, and it goes away once left", {}, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    const states = { ...h.states };
    const entities = { ...h.entities };
    const camera = (id, area_id, attributes = {}) => {
      states[id] = { entity_id: id, state: "idle", last_changed: h.states["person.alex"].last_changed, attributes };
      entities[id] = { entity_id: id, area_id };
    };
    const tell = async () => {
      card().hass = { ...h, states: { ...states }, entities: { ...entities } };
      await frame();
    };
    const button = () => !!$('[data-act="cameras"]');
    camera("camera.k_door", "terrace");
    camera("camera.k_living", "living");
    await tell();
    const seen = { without: button() };
    // Loaded after the card
    customElements.define("hc-camera-wall", class extends HTMLElement {
      setConfig(c) { this.config = c; }
      set hass(x) { this.told = (this.told || 0) + 1; }
      toggleWall() { window.toggled = (window.toggled || 0) + 1; this.toggleAttribute("full", !this.hasAttribute("full")); }
    });
    await frame();
    await frame();
    seen.late = button();
    const set = async (config) => {
      card().setConfig(config);
      await frame();
    };
    await set({ show_cameras: false });
    seen.off = button();
    await set({ entities: { "camera.k_door": { name: "Door" } }, rooms: { terrace: { cameras: { recordings_admin_only: true } } } });
    $('[data-act="cameras"]').click();
    const wall = () => $("hc-camera-wall");
    seen.within = window.toggled;
    seen.config = { ...wall().config, cameras: wall().config.cameras.map((c) => [c.camera, c.name ?? null]).sort() };
    $('[data-act="cameras"]').click();
    seen.once = card().shadowRoot.querySelectorAll("hc-camera-wall").length;
    const told = wall().told;
    await tell();
    seen.told = wall().told > told;
    wall().toggleWall();
    await frame();
    seen.left = [!!wall(), card().shadowRoot.activeElement?.dataset.act];
    // The card taken away takes it along
    $('[data-act="cameras"]').click();
    const el = card();
    const parent = el.parentNode;
    el.remove();
    parent.append(el);
    await frame();
    seen.gone = !wall();
    camera("camera.k_living", "living", { privacy_mode: true });
    await tell();
    seen.one = button();
    camera("camera.k_door", "terrace", { privacy_mode: true });
    await tell();
    seen.hidden = button();
    return seen;
  });
  assert.deepEqual(r, {
    without: false, late: true, off: false, within: 1, config: { cameras: [["camera.k_door", "Door"], ["camera.k_living", null]], recordings_admin_only: true }, once: 1, told: true, left: [false, "cameras"], gone: true, one: true, hidden: false,
  });
});

live("under the wall of the cameras the house stops: no drawing, no size of its own, no Escape, the page still", { width: 390, height: 700 }, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    const states = { ...h.states };
    const entities = { ...h.entities };
    for (const [id, area_id] of [["camera.k_door", "terrace"], ["camera.k_living", "living"]]) {
      states[id] = { entity_id: id, state: "idle", last_changed: h.states["person.alex"].last_changed, attributes: {} };
      entities[id] = { entity_id: id, area_id };
    }
    const Wall = class extends HTMLElement { setConfig() {} set hass(x) {} };
    customElements.define("hc-camera-wall", Wall);
    card().hass = { ...h, states, entities };
    await frame();
    const seen = { older: !!$('[data-act="cameras"]') };
    Wall.prototype.toggleWall = function () { this.toggleAttribute("full", !this.hasAttribute("full")); };
    card()._redraw();
    await frame();
    const frameOf = card().shadowRoot.querySelector("ha-card");
    const height = card().offsetHeight;
    let sized = 0;
    const tooTall = card()._tooTall.bind(card());
    card()._tooTall = (w) => { sized++; return tooTall(w); };
    $('[data-act="cameras"]').click();
    await frame();
    seen.covered = [getComputedStyle(frameOf).contentVisibility, card().offsetHeight === height];
    const drawn = $(".title").textContent;
    card().setConfig({ title: "Later" });
    dispatchEvent(new Event("resize"));
    await frame();
    seen.still = [$(".title").textContent === drawn, sized];
    card()._tile = "x:y";
    let heard = false;
    addEventListener("keydown", () => { heard = true; }, { once: true });
    frameOf.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }));
    seen.escape = [card()._tile, heard];
    card()._tile = null;
    $("hc-camera-wall").toggleWall();
    await frame();
    seen.back = [getComputedStyle(frameOf).contentVisibility, $(".title").textContent, frameOf.getAttribute("style") || ""];
    await new Promise((done) => setTimeout(done, 400));
    seen.sized = sized > 0;
    // A browser without content-visibility: the house is out of the screen, the page as high as before
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (...x) => !String(x[0]).includes("content-visibility") && supports(...x);
    const page = document.documentElement.scrollHeight;
    $('[data-act="cameras"]').click();
    await frame();
    const away = frameOf.getBoundingClientRect().bottom < 0 && document.documentElement.scrollHeight === page;
    $("hc-camera-wall").toggleWall();
    await frame();
    seen.old = [away, frameOf.style.transform];
    CSS.supports = supports;
    return seen;
  });
  assert.deepEqual(r, { old: [true, ""], older: false, covered: ["hidden", true], still: [true, 0], escape: ["x:y", true], back: ["visible", "Later", ""], sized: true });
});

live("in a panel view the card ends at the bottom of the screen, whatever its size, and draws nothing more for it", { width: 1240, height: 1000 }, async (page) => {
  await page.evaluate(async () => {
    const el = card(), config = { type: "custom:house-card" }, hass = el.hass;
    el.remove();
    customElements.define("hui-panel-view", class extends HTMLElement { constructor() { super(); this.attachShadow({ mode: "open" }); } });
    document.body.innerHTML = "";
    document.body.style.cssText = "margin:0;padding:0;width:auto";
    const bar = Object.assign(document.createElement("div"), { id: "bar" });
    bar.style.height = "56px";
    const view = document.createElement("hui-panel-view");
    document.body.append(bar, view);
    window.made = document.createElement("house-card");
    window.card = () => made;
    made.setConfig(config);
    view.shadowRoot.append(made);
    made.hass = hass;
    await frame();
  });
  const at = () => page.evaluate(async () => { await frame(); await frame(); const b = made.getBoundingClientRect(); return [Math.round(b.bottom), document.documentElement.scrollHeight, made._rise]; });
  const [bottom, page1, rise] = await at();
  assert.deepEqual([bottom, page1], [1000, 1000]);
  assert.ok(rise > 0, "the sky takes what is left");
  // Kiosk mode: the bar goes, a while after
  await page.evaluate(() => { document.querySelector("#bar").remove(); window.dispatchEvent(new Event("resize")); });
  const taller = await at();
  assert.deepEqual(taller.slice(0, 2), [1000, 1000]);
  assert.ok(taller[2] > rise);
  const seen = await page.evaluate(async () => { const stop = watch(); for (let i = 0; i < 5; i++) made.hass = { ...made.hass }; return stop(); });
  assert.deepEqual([seen.nodes, seen.attributes, seen.texts], [0, [], 0]);
  // The event of the new size comes a while after it in WebKit
  const fits = async (width, height) => {
    await page.setViewportSize({ width, height });
    await page.waitForFunction((h) => Math.round(made.getBoundingClientRect().bottom) === h && document.documentElement.scrollHeight === h, height, { timeout: 5000 });
    await page.evaluate(async () => { await frame(); await frame(); });
  };
  await fits(1240, 1100);
  // Too low for the house: its floors sink, then it is narrower, its lists wider
  await fits(1240, 480);
  assert.ok(await page.evaluate(() => made._rise < 0 && made.style.getPropertyValue("--home") !== ""));
  // Held upright, the lists under the house: the sky takes what they leave
  await fits(800, 1700);
  assert.ok(await page.evaluate(() => made._rise > 0 && made.style.getPropertyValue("--home") === ""));
  const high = await page.evaluate(() => made._rise);
  const still = await page.evaluate(async () => { const stop = watch(); for (let i = 0; i < 5; i++) made.hass = { ...made.hass }; return stop(); });
  assert.deepEqual([still.nodes, still.attributes, still.texts], [0, [], 0]);
  await page.evaluate(() => made._show("living"));
  await page.evaluate(() => made._show(null));
  assert.equal((await at())[2], high);
  await page.evaluate(() => made.setConfig({ type: "custom:house-card", full_height: false }));
  assert.equal((await at())[2], 0);
});

live("out of a panel view the house keeps its height, unless it is asked for", { width: 1240, height: 1000 }, async (page) => {
  const read = () => page.evaluate(async () => { await frame(); await frame(); return [card()._rise, card().classList.contains("full")]; });
  assert.deepEqual(await read(), [0, false]);
  await page.evaluate(() => card().setConfig({ type: "custom:house-card", full_height: true }));
  const [rise, full] = await read();
  assert.ok(rise > 0 && full);
});

// ── The view « Info » ──
const FULL = `for (const n of ["parcel-card", "public-transport-card", "wifi-qr-card", "own-card"]) customElements.define(n, class extends HTMLElement { setConfig(c) { this.config = c; this.style.display = "block"; this.style.height = "120px"; window.made = (window.made || 0) + 1; } set hass(h) { this.h = h; this.updates = (this.updates || 0) + 1; } });
window.loadCardHelpers = async () => ({ createCardElement: (c) => { const el = document.createElement(c.type.replace("custom:", "")); el.setConfig(c); return el; } });
window.press = async (s) => { $(s).click(); await frame(); await new Promise((r) => setTimeout(r, 40)); };`;
const INFO = { hass: makeHass({ projects: true }), setup: FEEDS + VIEWS + FULL, config: { info: { wifi: { ssid: "Guests", password: "a-secret" }, cards: [{ type: "custom:own-card" }] } } };

live("the info: a tile opens its card under its row, one at a time, which stays through the updates; Escape closes it", INFO, async (page) => {
  const r = await page.evaluate(async () => {
    const out = {};
    await view("info");
    out.families = [...card().shadowRoot.querySelectorAll(".fam")].map((el) => el.dataset.id);
    out.asked = window.asked.filter((x) => ["call_service", "todo/item/list"].includes(x)).length;
    out.house = !!$(".room .tag, .room img") && !$("ha-card.viewed.wide");
    await press('.info-tile[data-id="parcels:ups-EX0002"]');
    const el = $("parcel-card");
    out.only = el.h.states["sensor.parcel_deliveries"].attributes.deliveries.map((d) => d.description);
    out.place = [...$('.fam[data-id="f-parcels"] .info-tiles').children].map((x) => x.dataset.id);
    const updates = el.updates;
    set({ "sensor.unknown_thing": { state: "1" } });
    set({ "sensor.main_square_next_departure": { attributes: { departures: [] } } });
    await frame();
    out.kept = [$("parcel-card") === el, el.updates - updates, !!$('[data-id="f-transport"]')];
    await press('[data-act="tile"][data-id="parcels:dhl-EX0001"]');
    out.one = card().shadowRoot.querySelectorAll("parcel-card").length;
    $(".info-tile").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }));
    await frame();
    out.closed = [!$("parcel-card"), card().shadowRoot.activeElement?.dataset.id];
    out.own = $("own-card").updates > 1;
    await view("home");
    out.left = [card()._infoSlots.size, !$("own-card")];
    return out;
  });
  assert.deepEqual(r.families, ["f-weather", "f-school", "f-agenda", "f-parcels", "f-transport", "f-bins", "f-lists", "f-share"]);
  assert.equal(r.asked, 5, "two forecasts, the calendars twice, one list");
  assert.deepEqual(r.only, ["Light bulbs"]);
  assert.deepEqual(r.place, ["parcels:dhl-EX0001", "parcels:ups-EX0002", "under", "parcels:ups-EX0003"]);
  assert.deepEqual([r.kept, r.one, r.closed, r.own, r.left], [[true, 0, false], 1, [true, "parcels:dhl-EX0001"], true, [0, true]]);
});
live("the info: nothing asked nor written while nothing changes, folded and unfolded by its header", INFO, async (page) => {
  const r = await page.evaluate(async () => {
    const before = window.asked.length;
    set({ "sensor.parcel_deliveries": { state: "3" } });
    await frame();
    const out = [window.asked.slice(before).length];
    await view("info");
    const asked = window.asked.length;
    const end = watch();
    for (let i = 0; i < 10; i++) set({ "sensor.unknown_thing": { state: String(i) }, "todo.shopping": { attributes: { x: i } } });
    const seen = await end();
    out.push(window.asked.length - asked, seen.nodes + seen.texts + seen.attributes.length);
    await press('.fam-head[data-id="parcels"]');
    out.push(!!$('.fam[data-id="f-parcels"] .info-tiles'), $('.fam-head[data-id="parcels"]').getAttribute("aria-expanded"));
    return out;
  });
  assert.deepEqual(r, [0, 0, 0, false, "false"]);
});
live("the info: the name day opens its card under its line, Escape gives the focus back; the outings are asked for once", { ...INFO, hass: makeHass({ projects: true, around: true }) }, async (page) => {
  const r = await page.evaluate(async () => {
    customElements.define("saint-of-the-day-card", class extends HTMLElement { setConfig(c) { this.config = c; } });
    await view("info");
    const line = () => $(".feast");
    const out = [line().textContent, $(".info").firstElementChild.dataset.id, line().getAttribute("aria-expanded")];
    line().click();
    await frame();
    await frame();
    out.push(line().getAttribute("aria-expanded"), $(".fam[data-id='f-saint'] .host saint-of-the-day-card")?.config.type);
    line().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }));
    await frame();
    out.push(line().getAttribute("aria-expanded"), card().shadowRoot.activeElement === line());
    const end = watch(), asked = window.asked.length;
    for (let i = 0; i < 30; i++) set({ "sensor.elsewhere": { state: String(i) } });
    const seen = await end();
    return [...out, seen.nodes + seen.texts + seen.attributes.length, window.asked.length - asked];
  });
  assert.deepEqual(r, ["St Peter and St PaulTomorrow · St Martial", "f-saint", "false", "true", "custom:saint-of-the-day-card", "false", true, 0, 0]);
});

live("the info: a code shows large over the page, and leaves nothing behind", { ...INFO, config: { info: { ...INFO.config.info, unfold: { share: true } } } }, async (page) => {
  const r = await page.evaluate(async () => {
    await view("info");
    await press('.info-tile[data-id="share:wifi"]');
    const open = [$("dialog.code").open, $("dialog.code wifi-qr-card").config.password];
    await press('[data-act="uncode"]');
    return [...open, $("dialog.code").open, !!$("wifi-qr-card")];
  });
  assert.deepEqual(r, [true, "a-secret", false, false]);
});
live("the info in the editor: hidden, unfolded, moved, its Wi-Fi, its other cards; what YAML says stays", { setup: `customElements.define("ha-form", class extends HTMLElement {});` }, async (page) => {
  const r = await page.evaluate(async () => {
    const ed = document.createElement("house-card-editor");
    const sent = [];
    ed.addEventListener("config-changed", (ev) => {
      sent.push(ev.detail.config.info);
      ed.setConfig(ev.detail.config);
    });
    ed.setConfig({ type: "custom:house-card", info: { options: { lists: { sort: "due" } }, wifi: { security: "SAE" } } });
    ed.hass = card().hass;
    document.body.append(ed);
    const root = ed.querySelector("house-rooms-editor").shadowRoot;
    const set = (id, to) => {
      const el = root.querySelector(`[data-info="${id}"]`);
      el.value = to;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    };
    set("bins", "hidden");
    set("lists", "true");
    set("bins", "auto");
    set("lists", "auto");
    root.querySelector('[data-id="f-info"]').dispatchEvent(new CustomEvent("value-changed", { bubbles: true, detail: { value: { calendars: ["calendar.a"], lists: [], wero: "", wifi: "Guests", wifi_password: "" } } }));
    root.querySelector('[data-of="info"]').dispatchEvent(new CustomEvent("cards-changed", { bubbles: true, detail: { cards: [{ type: "tile" }] } }));
    const row = root.querySelector('[data-drag="info"][data-id="school"] .grip');
    row.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    return sent;
  });
  const yaml = { options: { lists: { sort: "due" } }, wifi: { security: "SAE" } };
  assert.deepEqual(r[0], { ...yaml, hide: ["bins"] });
  assert.deepEqual(r[1], { ...yaml, hide: ["bins"], unfold: { lists: true } });
  assert.deepEqual(r[3], yaml);
  assert.deepEqual(r[5], { ...yaml, wifi: { security: "SAE", ssid: "Guests" }, calendars: ["calendar.a"], cards: [{ type: "tile" }] });
  assert.deepEqual(r[6].order.slice(0, 2), ["saint", "school"]);
});
live("the fuels in the editor: those followed are offered, in the order chosen; none followed, no field and the YAML stays", { hass: makeHass({ projects: true, around: true }), setup: `customElements.define("ha-form", class extends HTMLElement {});` }, async (page) => {
  const r = await page.evaluate(async () => {
    const open = (hass, info) => {
      const ed = document.createElement("house-card-editor");
      const sent = [];
      ed.addEventListener("config-changed", (ev) => sent.push(ev.detail.config.info ?? null));
      ed.setConfig({ type: "custom:house-card", info });
      ed.hass = hass;
      document.body.append(ed);
      const form = ed.querySelector("house-rooms-editor").shadowRoot.querySelector('[data-id="f-info"]');
      const write = (value) => form.dispatchEvent(new CustomEvent("value-changed", { bubbles: true, detail: { value: { ...form.data, ...value } } }));
      return { form, write, sent };
    };
    const { hass } = card();
    const one = open(hass, { fuels: ["e10", "E85"] });
    const field = one.form.schema.find((x) => x.name === "fuels");
    one.write({ fuels: ["E85", "E10"] });
    one.write({ fuels: [] });
    const two = open({ ...hass, entities: Object.fromEntries(Object.entries(hass.entities).filter(([, e]) => e.platform !== "carburants_france")) }, { fuels: ["E10"] });
    two.write({ wifi: "Guests" });
    return [field.selector.select.options, one.form.data.fuels, one.sent, two.form.schema.some((x) => x.name === "fuels"), two.sent];
  });
  assert.deepEqual(r, [["E10", "E85"], ["E10", "E85"], [{ fuels: ["E85", "E10"] }, null], false, [{ fuels: ["E10"], wifi: { ssid: "Guests" } }]]);
});
live("the info: nothing folds nor closes by itself; the theme reaches the card of a parcel", INFO, async (page) => {
  const r = await page.evaluate(async () => {
    const out = [];
    await view("info");
    await press('.info-tile[data-id="parcels:ups-EX0003"]');
    const el = $("parcel-card");
    const { deliveries } = card().hass.states["sensor.parcel_deliveries"].attributes;
    set({ "sensor.parcel_deliveries": { attributes: { deliveries: [deliveries[2]] } } });
    await frame();
    out.push($('.fam-head[data-id="parcels"]').getAttribute("aria-expanded"), $("parcel-card") === el);
    set({}, { themes: { darkMode: true } });
    out.push(el.h.themes.darkMode);
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }));
    await frame();
    out.push(!!$("parcel-card"));
    return out;
  });
  assert.deepEqual(r, ["true", true, true, true]);
});
live("the info: a family that unfolds later stays folded, what opens in its first moment does not fold again", INFO, async (page) => {
  const r = await page.evaluate(async () => {
    const { deliveries } = card().hass.states["sensor.parcel_deliveries"].attributes;
    set({ "sensor.parcel_deliveries": { attributes: { deliveries: [deliveries[2]] } } });
    await view("info");
    const now = () => $('.fam-head[data-id="parcels"]').getAttribute("aria-expanded");
    const out = [now()];
    card()._infoAt -= 10000;
    set({ "sensor.parcel_deliveries": { attributes: { deliveries } } });
    await frame();
    out.push(now(), $('.fam-head[data-id="parcels"] .fam-pill').textContent);
    return out;
  });
  assert.deepEqual(r, ["false", "false", "1 today"]);
});
for (const full of [false, true]) {
  live(`the info: what comes above does not move what is read, ${full ? "in the column of a high card" : "in the page"}`, { ...INFO, width: full ? 1240 : 390, config: { ...INFO.config, full_height: full } }, async (page) => {
    const r = await page.evaluate(async (full) => {
      Object.getPrototypeOf(customElements.get("house-card")).anchored = false;
      // Room under the card, or the end of the page would stop the scroll
      document.body.style.paddingBottom = "2000px";
      await view("info");
      const list = $(".lists");
      const read = $('.fam[data-id="f-lists"]');
      if (full) list.scrollTop = 9999;
      else window.scrollTo(0, read.getBoundingClientRect().top + window.scrollY - 40);
      await frame();
      const at = () => Math.round(read.getBoundingClientRect().top);
      const before = at();
      const { deliveries } = card().hass.states["sensor.parcel_deliveries"].attributes;
      set({ "sensor.parcel_deliveries": { attributes: { deliveries: [...deliveries, ...["N1", "N2"].map((tracking_number) => ({ ...deliveries[2], tracking_number }))] } } });
      await frame();
      return [list.scrollTop > 0, Math.abs(at() - before) <= 1];
    }, full);
    assert.deepEqual(r, [full, true]);
  });
}

live("a link opens a room by its ID or its name, once; closed, it stays closed until the link is pressed again", {}, async (page) => {
  const r = await page.evaluate(async () => {
    const open = () => $('.room[aria-expanded="true"]')?.dataset.id ?? null;
    const go = async (search) => {
      history.pushState(null, "", search);
      window.dispatchEvent(new CustomEvent("location-changed"));
      await frame();
      return open();
    };
    const seen = [await go("/?room=kitchen"), await go("/?room=living%20room"), await go("/?room=nowhere")];
    $(".back").click();
    await frame();
    set({ "light.kids": { state: "on" } });
    const el = card();
    el.remove();
    document.querySelector("#root").append(el);
    await frame();
    seen.push(open(), await go("/?room=kitchen"));
    return seen;
  });
  assert.deepEqual(r, ["kitchen", "living", "living", null, "kitchen"]);
});

live("a link pressed far down a phone opens its room at its top, out of the past; the address touched up opens nothing", { setup: FEEDS, height: 500 }, async (page) => {
  const r = await page.evaluate(async () => {
    const go = async (search, detail) => {
      history.pushState(null, "", search);
      window.dispatchEvent(new CustomEvent("location-changed", { detail }));
      await frame();
      return $('.room[aria-expanded="true"]')?.dataset.id ?? null;
    };
    $('[data-act="replay"]').click();
    await frame();
    scrollTo(0, 600);
    const first = await go("/?room=kitchen", { replace: false });
    const top = Math.round(card().getBoundingClientRect().top);
    $(".back").click();
    await frame();
    return { first, top: top >= 0, touched: await go("/?room=kitchen&edit=1", { replace: true }) };
  });
  assert.deepEqual(r, { first: "kitchen", top: true, touched: null });
});

live("the button of the robot is there as the room opens: its map is asked for before", { hass: makeHass({ cleans: true, quiet: true }), setup: FEEDS }, async (page) => {
  const r = await page.evaluate(() => {
    const asked = window.asked.includes("config/entity_registry/get");
    $('.room[data-id="living"]').click();
    return [asked, !!$('[data-act="clean"]')];
  });
  assert.deepEqual(r, [true, true]);
});

live("the robot is sent to clean the open room, then paused, resumed or sent home from its row", { hass: makeHass({ cleans: true, quiet: true }), setup: FEEDS }, async (page) => {
  const r = await page.evaluate(async () => {
    const calls = [];
    card().hass = { ...card().hass, callService: async (...a) => void calls.push(a) };
    $('.room[data-id="living"]').click();
    await frame();
    await frame();
    const button = () => $('[data-act="clean"]');
    const asked = window.asked.filter((x) => x === "config/entity_registry/get").length;
    button().click();
    await frame();
    const sent = button().disabled && button().textContent === "Request sent" && !!button().closest(".cards");
    // Told once, in its row among the devices
    const once = [...card().shadowRoot.querySelectorAll(".sheet .name")].filter((x) => x.textContent === "Robot vacuum").length;
    const high = $('[data-id="clean"]').offsetHeight;
    set({ "vacuum.robot": { state: "cleaning" } });
    await frame();
    const same = $('[data-id="clean"]').offsetHeight === high;
    const row = [...card().shadowRoot.querySelectorAll('[data-id="clean"] .round')].map((b) => b.dataset.act);
    $('[data-act="halt"]').click();
    set({ "vacuum.robot": { state: "paused" } });
    await frame();
    $('[data-act="resume"]').click();
    set({ "vacuum.robot": { state: "docked" } });
    $(".back").click();
    $('.room[data-id="bedroom"]').click();
    await frame();
    return { asked, sent, once, same, row, calls, unmapped: !button() };
  });
  assert.deepEqual(r, { asked: 1, sent: true, once: 1, same: true, row: ["halt", "dock"], calls: [["vacuum", "clean_area", { entity_id: "vacuum.robot", cleaning_area_id: ["living"] }], ["vacuum", "pause", { entity_id: "vacuum.robot" }], ["vacuum", "start", { entity_id: "vacuum.robot" }]], unmapped: true });
});

live("a robot at work comes first in its room as it opens, and never moves while it is open", { hass: makeHass({ cleans: true, quiet: true, rich: true }), setup: FEEDS }, async (page) => {
  const r = await page.evaluate(async () => {
    const press = async (s) => { $(s).click(); await frame(); await frame(); };
    const rank = () => [...card().shadowRoot.querySelectorAll(".cards > *")].filter((x) => x.offsetHeight).findIndex((x) => x.querySelector('[data-id="clean"]'));
    await press('.room[data-id="living"]');
    const out = [rank() > 0];
    const was = rank();
    await press('[data-act="clean"]');
    out.push(rank() === was);
    set({ "vacuum.robot": { state: "cleaning" } });
    await frame();
    out.push(rank() === was);
    await press(".back");
    await press('.room[data-id="living"]');
    out.push(rank());
    set({ "vacuum.robot": { state: "docked" } });
    await frame();
    out.push(rank());
    await press(".back");
    await press('.room[data-id="living"]');
    return [...out, rank() === was];
  });
  assert.deepEqual(r, [true, true, true, 0, 0, true]);
});

live("a robot shown by its own card has the button alone under it, and nothing twice at work", { hass: makeHass({ cleans: true, quiet: true }), setup: FEEDS + minis("vacuum") }, async (page) => {
  const r = await page.evaluate(async () => {
    const h = card().hass;
    const robot = (state) => ({ ...h, states: { ...h.states, "vacuum.robot": { ...h.states["vacuum.robot"], state } }, entities: { ...h.entities, "vacuum.robot": { ...h.entities["vacuum.robot"], platform: "roborock" } } });
    card().hass = robot("docked");
    $('.room[data-id="living"]').click();
    for (let i = 0; i < 4; i++) await frame();
    const out = [!!$('.does [data-act="clean"]'), !!$('[data-id="clean"]')];
    $('[data-act="clean"]').click();
    card().hass = robot("cleaning");
    for (let i = 0; i < 4; i++) await frame();
    return [...out, !!$('[data-act="clean"]'), !!$('[data-id="clean"]')];
  });
  assert.deepEqual(r, [true, false, false, false]);
});

live("a robot that Home Assistant refuses to send can be asked again at once", { hass: makeHass({ cleans: true, quiet: true }), setup: FEEDS }, async (page) => {
  const r = await page.evaluate(async () => {
    card().hass = { ...card().hass, callService: () => Promise.reject(new Error("no")) };
    $('.room[data-id="living"]').click();
    await frame();
    $('[data-act="clean"]').click();
    const sent = $('[data-act="clean"]').disabled;
    await frame();
    return [sent, $('[data-act="clean"]').disabled];
  });
  assert.deepEqual(r, [true, false]);
});

live("the last 24 hours: asked for once unfolded, once a measure, and nothing written for nothing", { hass: makeHass({ cleans: true, quiet: true }), setup: FEEDS }, async (page) => {
  const r = await page.evaluate(async () => {
    const asked = () => window.asked.filter((x) => /^(recorder|history)/.test(x)).length;
    $('.room[data-id="living"]').click();
    await frame();
    const before = asked();
    const head = () => $('[data-act="unfold"][data-id="history"]');
    head().click();
    await frame();
    await frame();
    const first = { asked: asked(), on: $('.kind[aria-pressed="true"]').dataset.id, path: $(".plot .trace").getAttribute("d").length > 1000 };
    $('.kind[data-id="temperature"]').click();
    await frame();
    await frame();
    const second = [asked(), $('.kind[aria-pressed="true"]').dataset.id];
    const end = watch();
    // The time goes by: the curve ends when it was asked for, not now
    const clock = Date.now;
    for (let i = 0; i < 8; i++) {
      Date.now = () => clock() + i * 60000;
      set({ "sensor.living_co2": { state: String(1180 + i * 1e-5) } });
    }
    const still = (await end()).nodes;
    Date.now = clock;
    head().click();
    await frame();
    return { before, first, second, still, folded: !$(".plot") };
  });
  assert.deepEqual(r, { before: 0, first: { asked: 1, on: "co2", path: true }, second: [2, "temperature"], still: 0, folded: true });
});

live("good night: the alarm is offered, not ticked, and only what is ticked is done", { hass: makeHass({ projects: true, alarm: "disarmed", lit: ["kids", "kitchen"] }), setup: FEEDS }, async (page) => {
  const r = await page.evaluate(async () => {
    const calls = [];
    const h = card().hass;
    const id = Object.keys(h.states).find((x) => x.startsWith("alarm_control_panel."));
    set({ [id]: { attributes: { supported_features: 4, code_arm_required: false } } }, { callService: async (domain, service) => void calls.push(`${domain}.${service}`) });
    $('[data-act="night"]').click();
    await frame();
    const ticks = Object.fromEntries([...card().shadowRoot.querySelectorAll(".tick")].map((x) => [x.dataset.id, x.getAttribute("aria-checked")]));
    const kept = $(".kept").textContent;
    $('[data-id="t-alarm"]').click();
    $('[data-id="t-shades"]').click();
    $('[data-act="leave"]').click();
    return { ticks, kept, calls };
  });
  assert.equal(r.ticks["t-alarm"], "false");
  assert.equal(r.ticks["t-lights"], "true");
  assert.ok(r.kept.includes("Kids"), r.kept);
  assert.ok(r.calls.includes("alarm_control_panel.alarm_arm_night") && r.calls.includes("homeassistant.turn_off") && !r.calls.includes("cover.close_cover"), r.calls.join());
});

live("the hour changes the sky alone: the shell and the header, not the rooms", { hass: makeHass({ quiet: true, sun: { elevation: 20, rising: false } }) }, async (page) => {
  const r = await page.evaluate(async () => {
    const rooms = () => [...card().shadowRoot.querySelectorAll(".house .room > img")].map((x) => x.src).join();
    const [was, shell] = [rooms(), $(".house .shell").src];
    set({ "sun.sun": { attributes: { elevation: 2 } } });
    await frame();
    const dusk = $(".house .shell").src;
    set({ "sun.sun": { attributes: { elevation: 1 } } });
    await frame();
    return { rooms: was === rooms(), sky: shell !== dusk, same: dusk === $(".house .shell").src, head: $("ha-card").className.includes("dusk") };
  });
  assert.deepEqual(r, { rooms: true, sky: true, same: true, head: true });
});
