// The repository itself: the version everywhere, the options in the README, the captures.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { HC_LOOKS } from "../src/house-card/people.js";
import { HC_PLACES, HC_ROOM_TYPES } from "../src/house-card/room-types.js";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("the version is the same everywhere", () => {
  const { version } = JSON.parse(read("package.json"));
  assert.equal(JSON.parse(read("package-lock.json")).version, version);
  assert.match(read("CHANGELOG.md"), new RegExp(`^## ${version} - \\d{4}-\\d{2}-\\d{2}$`, "m"));
});

test("the README names every kind of room, place and face", () => {
  const readme = read("README.md");
  for (const name of [...HC_ROOM_TYPES, ...HC_PLACES, ...HC_LOOKS]) assert.ok(readme.includes(`\`${name}\``), name);
  assert.ok(readme.includes(`${HC_ROOM_TYPES.length} kinds`));
});

// Orphans only: a capture just added to the script is rendered by the Screenshots workflow after the first push
test("every file of screenshots/ is rendered by the script", () => {
  const dir = new URL("../screenshots/", import.meta.url);
  const script = read("scripts/screenshots/house.mjs");
  for (const f of existsSync(dir) ? readdirSync(dir) : []) assert.ok(script.includes(`"${f.replace(/(-dark)?\.png$/, "")}"`), f);
});

test("no filled button (charter): at rest a transparent face or the tile", () => {
  const css = read("src/house-card/styles.js");
  assert.match(css, /\.ghost \{ background: transparent; border: 1px solid color-mix\(in srgb, var\(--text\) 18%, transparent\)/);
  const hover = css.match(/\.ghost:hover[^}]*var\(--edge-blue\) (\d+)%/);
  assert.ok(Number(hover[1]) <= 8);
});
