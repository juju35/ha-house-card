// The captures of the README: the house on a computer and on a phone, a room open with the Room card or the mini cards in
// it, the rooms in the visual editor, the mini card.
// These cards are other projects: their released bundles are fetched, at a set version, for the captures alone. ROOM_CARD: a
// local file instead; CARDS: a folder with the others.
import { mkdirSync, readFileSync } from "node:fs";
import { cardClip, iconsFor, launch, loadEditor, mountCard, openPage, pair, root, writeIfChanged } from "./harness.mjs";
import { mine } from "./shard.mjs";
import { ACTIONS, FEEDS, makeHass, NOW, PEOPLE } from "./mock.mjs";

const ROOM_CARD = "https://github.com/juju35/ha-room-card/releases/download/v2.34.0/ha-room-card.js";
const bundle = async (url, local) => {
  if (local) return readFileSync(local, "utf8");
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
  return answer.text();
};
const roomCard = await bundle(ROOM_CARD, process.env.ROOM_CARD);
const MINIS = [
  "ha-opening-card/releases/download/v1.10.0/opening-card.js", "ha-cover-card/releases/download/v1.22.0/cover-card.js", "ha-light-card/releases/download/v1.9.0/ha-light-card.js",
  "ha-heating-card/releases/download/v1.28.0/heating-card.js", "ha-climate-air-card/releases/download/v2.38.0/ha-climate-air-card.js", "ha-media-card/releases/download/v1.15.0/media-card.js",
];
// Each in a scope of its own, as the modules they are
const minis = await Promise.all(MINIS.map(async (path) => `(() => {${await bundle(`https://github.com/juju35/${path}`, process.env.CARDS && `${process.env.CARDS}/${path.split("/")[0]}.js`)}\n})()`));
// Stands for the dialog of Home Assistant that makes the cards, and for its forms, left out of the captures
const HELPERS = `window.loadCardHelpers = async () => ({ createCardElement: (c) => { const el = document.createElement(c.type.replace("custom:", "")); el.setConfig(c); return el; } });
customElements.define("ha-form", class extends HTMLElement { connectedCallback() { this.style.display = "none"; } });`;

// By night: a few lamps on, the shutters of the kids closed
const NIGHT = { lit: ["attic", "kitchen", "living", "kids", "terrace"], shut: { kids: 100, living: 50 } };
const shots = [
  ...pair("house", { width: 1240 }),
  ...pair("house-phone", { width: 390 }),
  ...pair("house-room", { width: 390, press: '.room[data-id="living"]' }),
  ...pair("house-cards", { width: 1240, press: '.room[data-id="living"]', mock: { rich: true }, minis: true }),
  ...pair("house-scenes", { width: 1240, press: '.room[data-id="living"]', mock: { rich: true }, minis: true, config: { card_style: "scene" } }),
  ...pair("house-openings", { width: 390, mock: { rich: true, lit: ["kitchen"] } }),
  ...pair("house-editor", { width: 460, mock: { rich: true }, editor: ["living", "openings"] }),
  ...pair("house-air", { width: 390, mock: { air: true, quiet: true } }),
  ...pair("house-heard", { width: 390, mock: { heard: true, quiet: true } }),
  ...pair("house-states", { width: 390, mock: { trouble: true, quiet: true } }),
  ...pair("house-rain", { width: 390, mock: { weather: "rainy" } }),
  ...pair("house-snow", { width: 390, mock: { weather: "snowy" } }),
  ...pair("view-info", { width: 390, mock: { projects: true, around: true }, view: "info", config: { info: { city: "Riverside", unfold: { nearby: true }, wero: { url: "https://example.com/pay" }, wifi: { ssid: "Guests" } } } }),
  ...pair("view-comfort", { width: 390, mock: { projects: true }, view: "comfort" }),
  ...pair("view-security", { width: 390, mock: { projects: true }, view: "security" }),
  ...pair("view-family", { width: 390, mock: { projects: true }, view: "family" }),
  ...pair("view-energy", { width: 1240, mock: { projects: true }, view: "energy" }),
  ...pair("view-rules", { width: 390, mock: { projects: true }, view: "rules" }),
  ...pair("view-upkeep", { width: 390, mock: { projects: true }, view: "upkeep" }),
  ...pair("view-notify", { width: 390, mock: { projects: true }, view: "notify" }),
  ...pair("house-alarm", { width: 1240, mock: { projects: true, car: "away", alarm: "triggered" } }),
  ...pair("house-country", { width: 390, config: { house_style: "country" } }),
  ...pair("house-modern", { width: 390, config: { house_style: "modern" } }),
  ...pair("house-apartment", { width: 390, config: { house_style: "apartment" } }),
  ...pair("house-chalet", { width: 390, config: { house_style: "chalet" } }),
  ...pair("house-coastal", { width: 390, config: { house_style: "coastal" } }),
  ...pair("house-cabin", { width: 390, config: { house_style: "cabin" } }),
  ...pair("house-leaving", { width: 390, press: '[data-act="leaving"]' }),
  ...pair("house-night", { width: 390, press: '[data-act="night"]', mock: { projects: true, alarm: "disarmed", lit: ["attic", "kitchen", "living", "kids"], shut: {} } }),
  ...pair("house-day", { width: 390, press: '.room[data-id="living"]', mock: { cleans: true, quiet: true }, config: { unfold: { history: true } } }),
  ...pair("house-dusk", { width: 1240, mock: { sun: { elevation: 1, rising: false } } }),
  ...pair("house-replay", { width: 1240, press: '[data-act="replay"]', at: 84 }),
  ...pair("house-robot", { width: 390, mock: { robot: "Bedroom", finished: true } }),
  ...pair("view-network", { width: 390, mock: { projects: true, network: true }, view: "network" }),
  ...pair("house-christmas", { width: 1240, config: { season: "christmas" } }),
  ...pair("house-halloween", { width: 1240, config: { season: "halloween", house_style: "country" } }),
  ...pair("house-spring", { width: 1240, config: { season: "spring", house_style: "coastal" } }),
  ...pair("house-mini", { width: 460, tag: "house-mini-card" }),
];

const icons = iconsFor([...[roomCard, ...minis].join("").match(/mdi:[a-z0-9-]+/g), ...ACTIONS.map((a) => a.icon)]);
// Git keeps no empty folder: it may not be there yet
mkdirSync(`${root}screenshots`, { recursive: true });
// The visual editor in place of the card, a room open on a tab
const edit = (page, [room, tab]) =>
  page.evaluate(([id, name]) => {
    const card = document.querySelector("#root > *");
    const el = document.createElement("house-card-editor");
    el.setConfig({ type: "custom:house-card" });
    el.hass = { ...card.hass, themes: { darkMode: card.hass.themes?.darkMode } };
    card.replaceWith(el);
    const root = el.querySelector("house-rooms-editor").shadowRoot;
    root.querySelector("details").open = true;
    root.querySelector(`[data-do="room"][data-room="${id}"]`).click();
    root.querySelector(`[data-tab="${name}"]`).click();
  }, [room, tab]);
const browser = await launch();
for (const { file, theme, width, tag = "house-card", press, mock = {}, config = {}, minis: cards = false, editor, view, at } of shots.filter(mine)) {
  const dark = theme === "dark";
  const page = await openPage(browser, { theme, width, icons, label: file, now: NOW, ws: FEEDS });
  for (const content of cards ? [...minis, HELPERS] : editor ? [HELPERS] : [roomCard]) await page.addScriptTag({ content });
  await mountCard(page, { tag, hass: makeHass({ ...(dark ? NIGHT : {}), ...mock }), config: { people: PEOPLE, actions: ACTIONS, ...config }, dark });
  if (editor) {
    await loadEditor(page);
    await edit(page, editor);
  }
  // Its drawing is fetched the first time it is wanted
  if (config.season === "christmas") await page.waitForFunction(() => document.querySelector("#root > *").shadowRoot.querySelector(".season image"));
  if (view) await page.evaluate((id) => document.querySelector("#root > *").shadowRoot.querySelector(`[data-act="view"][data-id="${id}"]`).click(), view);
  if (press) await page.evaluate((s) => document.querySelector("#root > *").shadowRoot.querySelector(s).click(), press);
  // The day again, stopped in the evening
  if (at) {
    await page.waitForTimeout(200);
    await page.evaluate((step) => {
      const slider = document.querySelector("#root > *").shadowRoot.querySelector('input[type="range"]');
      slider.value = step;
      slider.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    }, at);
  }
  // Another kind of house is drawn once its file is in
  if (!editor) await page.waitForFunction(() => document.querySelector("#root > *").shadowRoot.querySelector("img"));
  // Every picture drawn, and no ring of focus left by the press
  await page.evaluate(async () => {
    const el = document.querySelector("#root > *");
    const card = el.shadowRoot || el.querySelector("house-rooms-editor").shadowRoot;
    card.activeElement?.blur();
    await Promise.all([...card.querySelectorAll("img")].map((img) => img.decode()));
  });
  await page.waitForTimeout(500);
  const path = `screenshots/${file}.png`;
  const png = await page.screenshot({ clip: await cardClip(page, width), animations: "disabled" });
  console.log(`${path}${(await writeIfChanged(page, `${root}${path}`, png)) ? "" : " (unchanged)"}`);
  await page.close();
}
await browser.close();
