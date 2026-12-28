// The modules of the card, read as they are (the browser tests take the built bundle), and the mock home at a fixed time.
import { hcInventory, hcRead } from "../src/house-card/model.js";
import { makeHass, NOW } from "../scripts/screenshots/mock.mjs";
import { HC_I18N } from "../src/house-card/i18n/hc-i18n.js";
import { hcT } from "../src/house-card/helpers.js";

export { makeHass };
export const now = Date.parse(NOW);
export const read = (hass, config = {}, at = now) => {
  const inventory = hcInventory(hass, config);
  return { inventory, ...hcRead(hass, inventory, config, { lang: "en", t: (key, vars) => hcT(HC_I18N, "en", key, vars), now: at }) };
};
// `hass` after an update: the states changed are new objects, the others the same ones, as Home Assistant does.
export const update = (hass, changes) => ({
  ...hass,
  states: { ...hass.states, ...Object.fromEntries(Object.entries(changes).map(([id, c]) => [id, { ...hass.states[id], entity_id: id, ...c, attributes: { ...hass.states[id]?.attributes, ...c.attributes } }])) },
});
