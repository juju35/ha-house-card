// The card picker of Home Assistant builds a preview of every card at once: ours waits to be seen.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { makeHass } from "../scripts/screenshots/mock.mjs";
import * as harness from "../scripts/screenshots/harness.mjs";

const browser = await harness.launch().catch(() => null);
after(() => browser?.close());

test("both cards are registered with a preview, drawn once it is seen, and at once anywhere else", { skip: !browser && "no Chromium" }, async () => {
  const page = await harness.openPage(browser, { theme: "light", width: 390, icons: {}, lit: true });
  const seen = await page.evaluate(async (hass) => {
    const wait = () => new Promise((r) => setTimeout(r, 200));
    const picker = document.createElement("hui-card-picker");
    picker.attachShadow({ mode: "open" });
    document.getElementById("root").appendChild(picker);
    const spacer = document.createElement("div");
    spacer.style.height = "5000px";
    picker.shadowRoot.appendChild(spacer);
    const out = { cards: window.customCards.map((c) => [c.type, c.preview]) };
    for (const { type } of window.customCards) {
      const Card = customElements.get(type);
      const make = (parent) => {
        const el = document.createElement(type);
        el.setConfig({ type: `custom:${type}`, ...Card.getStubConfig() });
        el.hass = hass;
        parent.appendChild(el);
        return el;
      };
      const drawn = (el) => !!el.shadowRoot?.querySelector(".head");
      Card.getStubConfig();
      const el = make(picker.shadowRoot);
      await wait();
      const hidden = drawn(el);
      el.scrollIntoView();
      await wait();
      out[type] = { hidden, visible: drawn(el), elsewhere: drawn(make(document.body)), editor: (await Card.getConfigElement()).localName };
      scrollTo(0, 0);
      await wait();
    }
    return out;
  }, makeHass());
  await page.close();
  assert.deepEqual(seen, {
    cards: [["house-card", true], ["house-mini-card", true]],
    "house-card": { hidden: false, visible: true, elsewhere: true, editor: "house-card-editor" },
    "house-mini-card": { hidden: false, visible: true, elsewhere: true, editor: "house-mini-card-editor" },
  });
});
