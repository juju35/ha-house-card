// The parts loaded on demand (src/house-card/parts.js), in a real page that serves them as Home Assistant does.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { after, test } from "node:test";
import { makeHass, NOW } from "../scripts/screenshots/mock.mjs";
import * as harness from "../scripts/screenshots/harness.mjs";

const dist = `${harness.root}dist/`;
const built = existsSync(`${dist}ha-house-card.js`);
const browser = built ? await harness.launch().catch(() => null) : null;
const skip = !browser && (built ? "no Chromium" : "no bundle (npm run build)");
after(() => browser?.close());

const open = async (config = {}, before = async () => {}) => {
  const page = await harness.openPage(browser, { theme: "light", width: 1240, now: NOW });
  page.asked = [];
  page.on("request", (r) => page.asked.push(new URL(r.url()).pathname.slice(1)));
  await before(page);
  await harness.mountCard(page, { tag: "house-card", hass: makeHass(), config });
  await page.waitForTimeout(200);
  return page;
};

test("no part is in the card, and each says its version", { skip: !built && "no bundle" }, () => {
  const read = (part) => readFileSync(`${dist}ha-house-card${part}.js`, "utf8");
  assert.doesNotMatch(read(""), /class (HouseCardEditor|HouseRoomsEditor|CcCarPicker)|haChristmasTree = |HA_SHELL = |haLookPicture = /);
  const { version } = JSON.parse(readFileSync(`${harness.root}package.json`, "utf8"));
  for (const part of [".editor", ".houses", ".tree"]) assert.ok(read(part).includes(`export const version = "${version}";`), part);
  assert.deepEqual(readdirSync(dist).filter((f) => !f.includes(".i18n.")).sort(), ["ha-house-card.editor.js", "ha-house-card.houses.js", "ha-house-card.js", "ha-house-card.tree.js"]);
});

test("the card fetches no part before it is wanted; the editor once, for both cards", { skip }, async () => {
  const page = await open();
  assert.deepEqual(page.asked, []);
  const tags = await page.evaluate(async () => {
    const all = await Promise.all(["house-card", "house-mini-card", "house-card"].map((tag) => customElements.get(tag).getConfigElement()));
    return all.map((el) => [el.localName, typeof el.setConfig]);
  });
  assert.deepEqual(tags, [["house-card-editor", "function"], ["house-mini-card-editor", "function"], ["house-card-editor", "function"]]);
  assert.deepEqual(page.asked, ["ha-house-card.editor.js"]);
  await page.close();
});

test("at Christmas the tree comes in the house already drawn, which stays as it is", { skip }, async () => {
  const page = await open({ season: "christmas" }, async (p) => {
    await p.route("**/ha-house-card.tree.js*", async (route) => {
      await new Promise((r) => setTimeout(r, 600));
      await route.fallback();
    });
  });
  const root = page.locator("house-card");
  assert.equal(await root.locator(".season image").count(), 0);
  await root.locator(".room").first().evaluate((el) => {
    window.room = el;
  });
  await root.locator(".season image").waitFor({ state: "attached" });
  assert.equal(await page.evaluate(() => window.room.isConnected), true);
  assert.deepEqual(page.asked.filter((f) => f.endsWith(".js")), ["ha-house-card.tree.js"]);
  await page.close();
});

test("another kind of house is never shown as the first one meanwhile, unless its file fails", { skip }, async () => {
  const slow = async (p) => {
    // The shells drawn, one after the other
    await p.evaluate(() => {
      window.shells = new Set();
      const look = () => {
        const src = document.querySelector("house-card")?.shadowRoot?.querySelector(".shell")?.src;
        if (src) window.shells.add(src);
        requestAnimationFrame(look);
      };
      look();
    });
    await p.route("**/ha-house-card.houses.js*", async (route) => {
      await new Promise((r) => setTimeout(r, 500));
      await route.fallback();
    });
  };
  const page = await open({ house_style: "chalet" }, slow);
  assert.equal(await page.locator("house-card .shell").count(), 0);
  await page.locator("house-card .shell").waitFor();
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.shells.size), 1);
  assert.deepEqual(page.asked, ["ha-house-card.houses.js"]);
  await page.close();

  let n = 0;
  const failing = await open({ house_style: "chalet" }, (p) => p.route("**/ha-house-card.houses.js*", (route) => (n++ ? route.fallback() : route.fulfill({ status: 503, body: "" }))));
  const shell = () => failing.locator("house-card .shell").getAttribute("src");
  const first = await shell();
  await failing.waitForTimeout(1500);
  assert.notEqual(await shell(), first);
  await failing.close();
});

test("a part that fails is asked for again, and one of another version is refused", { skip }, async () => {
  let n = 0;
  const page = await open({ season: "christmas" }, (p) => p.route("**/ha-house-card.*.js*", (route) => (n++ ? route.fallback() : route.fulfill({ status: 503, body: "" }))));
  await page.locator("house-card .season image").waitFor({ state: "attached", timeout: 5000 });
  assert.equal(n, 2);
  await page.route("**/ha-house-card.editor.js*", (route) => route.fulfill({ contentType: "text/javascript", body: 'export const version = "0.0.1"; export default () => ({});' }));
  const editor = () => page.evaluate(() => customElements.get("house-card").getConfigElement().then((el) => el.localName, (err) => err.message));
  assert.match(await editor(), /0\.0\.1.*reload the page/);
  await page.unroute("**/ha-house-card.editor.js*");
  assert.equal(await editor(), "house-card-editor");
  await page.close();
});
