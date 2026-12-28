// The captures of the README: the house on a computer and on a phone, a room open with the Room card in it, the mini card.
// The Room card is another project: its released bundle is fetched, at a set version, for the capture alone. ROOM_CARD: a
// local file instead.
import { mkdirSync, readFileSync } from "node:fs";
import { cardClip, iconsFor, launch, mountCard, openPage, pair, root, writeIfChanged } from "./harness.mjs";
import { ACTIONS, makeHass, NOW, PEOPLE } from "./mock.mjs";

const ROOM_CARD = "https://github.com/juju35/ha-room-card/releases/download/v2.32.0/ha-room-card.js";
const bundle = async () => {
  if (process.env.ROOM_CARD) return readFileSync(process.env.ROOM_CARD, "utf8");
  const answer = await fetch(ROOM_CARD);
  if (!answer.ok) throw new Error(`${ROOM_CARD}: ${answer.status}`);
  return answer.text();
};
const roomCard = await bundle();

// By night: a few lamps on, the shutters of the kids closed
const NIGHT = { lit: ["attic", "kitchen", "living", "kids", "terrace"], shut: { kids: 100, living: 50 } };
const shots = [
  ...pair("house", { width: 1240 }),
  ...pair("house-phone", { width: 390 }),
  ...pair("house-room", { width: 390, press: '.room[data-id="living"]' }),
  ...pair("house-air", { width: 390, mock: { air: true, quiet: true } }),
  ...pair("house-states", { width: 390, mock: { trouble: true, quiet: true } }),
  ...pair("house-rain", { width: 390, mock: { weather: "rainy" } }),
  ...pair("house-snow", { width: 390, mock: { weather: "snowy" } }),
  ...pair("house-country", { width: 390, config: { house_style: "country" } }),
  ...pair("house-modern", { width: 390, config: { house_style: "modern" } }),
  ...pair("house-apartment", { width: 390, config: { house_style: "apartment" } }),
  ...pair("house-chalet", { width: 390, config: { house_style: "chalet" } }),
  ...pair("house-coastal", { width: 390, config: { house_style: "coastal" } }),
  ...pair("house-cabin", { width: 390, config: { house_style: "cabin" } }),
  ...pair("house-mini", { width: 460, tag: "house-mini-card" }),
];

const icons = iconsFor([...roomCard.match(/mdi:[a-z0-9-]+/g), ...ACTIONS.map((a) => a.icon)]);
// Git keeps no empty folder: it may not be there yet
mkdirSync(`${root}screenshots`, { recursive: true });
const browser = await launch();
for (const { file, theme, width, tag = "house-card", press, mock = {}, config = {} } of shots) {
  const dark = theme === "dark";
  const page = await openPage(browser, { theme, width, icons, label: file, now: NOW });
  await page.addScriptTag({ content: roomCard });
  await mountCard(page, { tag, hass: makeHass({ ...(dark ? NIGHT : {}), ...mock }), config: { people: PEOPLE, actions: ACTIONS, ...config }, dark });
  if (press) await page.evaluate((s) => document.querySelector("#root > *").shadowRoot.querySelector(s).click(), press);
  // Every picture drawn, and no ring of focus left by the press
  await page.evaluate(async () => {
    const card = document.querySelector("#root > *").shadowRoot;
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
