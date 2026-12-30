// Every room of the house, in every state, is a picture that parses: an <img> shows nothing at all of a broken SVG.
import assert from "node:assert/strict";
import { test } from "node:test";
import { HA_OTHERS } from "../src/house-art/kinds.js";
import { hmOutsidePicture, hmPlan, hmRoomPicture, hmShellPicture, hmYardPicture } from "../src/house-art/house.js";
import * as looks from "../src/house-art/looks.js";
import { HC_ROOM_TYPES } from "../src/house-card/room-types.js";

const check = (svg, what) => {
  assert.ok(!/NaN|undefined|null|Infinity|@@/.test(svg), `${what}: a value is missing`);
  assert.ok(!svg.includes("<pattern"), `${what}: a browser can lose a pattern, and the wall is then black`);
  const stack = [];
  for (const [, close, tag, self] of svg.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) {
    if (close) assert.equal(stack.pop(), tag, what);
    else if (!self) stack.push(tag);
  }
  assert.deepEqual(stack, [], what);
  for (const [tag] of svg.matchAll(/<[a-zA-Z][^>]*>/g)) {
    const names = [...tag.matchAll(/\s([\w:-]+)="/g)].map((m) => m[1]);
    assert.equal(new Set(names).size, names.length, `${what}: an attribute is written twice in ${tag.slice(0, 160)}`);
  }
  const ids = new Set([...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, id] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.has(id), `${what}: #${id} is not defined`);
  assert.equal(ids.size, [...svg.matchAll(/ id="/g)].length, `${what}: an id is used twice`);
};

// The kinds of houses loaded on demand by the card
Object.assign(HA_OTHERS, looks);

test("every room, day and night, its light on and off, its shutter and its window", () => {
  for (const type of HC_ROOM_TYPES) {
    for (const night of [false, true]) {
      for (const on of [false, true]) {
        for (const more of [{}, { openings: [{ t: "window", open: 1, covers: [["roller", 0.5]] }] }, { heat: true }, { openings: [{ t: "bay", open: 1, covers: [] }], fans: [{ k: "ceiling", on: true }] }, { fx: { kind: "haze", tint: "stale", level: 1 } }]) check(hmRoomPicture({ type, w: 130, h: 120, lamps: [{ k: "ceiling", b: on ? 1 : 0 }], night, ...more }), `${type} ${JSON.stringify({ night, on, ...more })}`);
        check(hmOutsidePicture({ type, w: 212, h: 128, lamps: [{ k: "outdoor", b: on ? 1 : 0 }], night }), `${type} outside`);
      }
    }
  }
});

test("someone in every room, as each face, lit or not", () => {
  const seen = new Set();
  for (const type of HC_ROOM_TYPES) {
    for (const look of [undefined, "man", "woman", "boy", "girl", "grandfather", "grandmother"]) {
      const svg = hmRoomPicture({ type, w: 130, h: 118, fx: { kind: "motion", look } });
      check(svg, `${type} ${look}`);
      if (!look) seen.add(svg.slice(svg.indexOf('<ellipse rx="17"')));
    }
    check(hmRoomPicture({ type, w: 60, h: 118, night: true, fx: { kind: "motion", aside: true } }), `${type} by night`);
  }
  assert.equal(seen.size, HC_ROOM_TYPES.length, "each kind of room has its own");
  const lit = (b) => hmRoomPicture({ type: "kitchen", w: 190, h: 118, night: true, lamps: [{ k: "ceiling", b }], fx: { kind: "motion" } });
  assert.ok(lit(1).includes("#fbfbf8") && lit(1).includes("#e5484d") && !lit(0).includes("#e5484d"), "dimmed when the lamps are off");
});

test("a drawing depends on its state alone, not on the one before", () => {
  const plain = hmRoomPicture({ type: "living", w: 130, h: 120 });
  hmRoomPicture({ type: "bedroom", w: 130, h: 120, openings: [{ t: "window", open: 1, covers: [] }], gear: [{ k: "washer", on: true }], lamps: [{ k: "ceiling", b: 1 }] });
  assert.equal(hmRoomPicture({ type: "living", w: 130, h: 120 }), plain);
});

test("the shell and the yard", () => {
  const plan = hmPlan({ floors: [{ rooms: ["a", "b"] }, { under: true, rooms: ["c"] }], loft: "d", yard: { id: "e", x: 580, w: 212, h: 128 }, w: 800, x0: 96, x1: 566, rh: 136 });
  for (const night of [false, true]) {
    for (const on of [false, true]) check(hmShellPicture(plan, { night, loft: { lamps: [{ k: "pendant", b: on ? 1 : 0 }], fx: null }, solar: on }), `shell ${night} ${on}`);
    for (const count of [1, 4]) check(hmYardPicture({ count, w: 390, h: 104, night, sun: count === 1 }), "yard");
  }
});

test("more sky over the house: the same house lower, a sky that holds something, by any weather", () => {
  const of = (look, air) => hmPlan({ floors: [{ rooms: ["a", "b"] }], loft: "d", w: 800, x0: 96, x1: 566, rh: 136, look, air });
  for (const look of [null, "country", "coastal", "modern", "apartment", "chalet", "cabin"]) {
    const [low, high] = [of(look, 0), of(look, 240)];
    assert.equal(high.height - low.height, 240, `${look}`);
    assert.equal(high.top - low.top, 240, `${look}`);
    for (const weather of [null, "cloudy", "rain", "storm", "snow", "fog"]) for (const night of [false, true]) {
      const svg = hmShellPicture(high, { night, weather });
      check(svg, `${look} ${weather} ${night}`);
      if (weather !== "fog") assert.ok(svg.length > hmShellPicture(low, { night, weather }).length, `${look} ${weather} ${night}`);
    }
  }
});
