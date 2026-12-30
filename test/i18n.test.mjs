import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { HC_I18N } from "../src/house-card/i18n/hc-i18n.js";
import { hcDuration, hcLang, hcPluralKey, hcT } from "../src/house-card/helpers.js";

const LANGS = ["en", "fr", "de", "es", "sr", "sr-Latn", "it", "nl", "pt", "pl", "ro", "da", "sv", "bg", "ru", "uk", "hu", "sk", "cs", "sl", "lv", "el"];
const vars = (s) => s.match(/\{\w+\}/g)?.sort() ?? [];

test("every language has the texts of English, with the same placeholders", () => {
  assert.deepEqual(Object.keys(HC_I18N).sort(), [...LANGS].sort());
  for (const lang of LANGS) {
    assert.deepEqual(Object.keys(HC_I18N[lang]), Object.keys(HC_I18N.en), lang);
    for (const [k, v] of Object.entries(HC_I18N[lang])) {
      assert.ok(v.trim(), `${lang}.${k}`);
      assert.deepEqual(vars(v), vars(HC_I18N.en[k]), `${lang}.${k}`);
    }
  }
});

test("every text the card asks for exists, and none is left over", () => {
  const dir = new URL("../src/house-card/", import.meta.url);
  const code = readdirSync(dir).filter((f) => f.endsWith(".js")).map((f) => readFileSync(new URL(f, dir), "utf8")).join("\n");
  for (const key of Object.keys(HC_I18N.en)) {
    if (["cold", "hot", "humid", "dry"].includes(key)) continue; // said by the state itself (HC_COMFORT)
    const stem = key.replace(/^ed_|_(one|many)$/g, "").replace(/_helper$/, "").replace(/^(theme|solar)_(auto|day|night|yes|no)$|^(room|place|house|tab|fam|op|look|fan|lamp|gear|camera|kinds|draw|style|card|ed_group|view|title|leave|season|lim)_\w+$/, (_, a, b, c) => `${a || c}_`);
    assert.ok(code.includes(stem) || code.includes(key), `${key} is not used`);
  }
  for (const [, key] of code.matchAll(/(?:_t|\bt)\("(\w+)"/g)) assert.ok(key in HC_I18N.en, key);
  for (const [, key] of code.matchAll(/_tn\("(\w+)"/g)) assert.ok(`${key}_one` in HC_I18N.en && `${key}_many` in HC_I18N.en, key);
});

test("the language, the plurals and the times", () => {
  const lang = (language) => hcLang(HC_I18N, { locale: { language } }, {});
  assert.deepEqual(["fr-FR", "sr-Latn", "pt-BR", "ja"].map(lang), ["fr", "sr-Latn", "pt", "en"]);
  assert.equal(hcT(HC_I18N, "fr", hcPluralKey(HC_I18N, "fr", "lights_off", 3), { n: 3 }), "3 lumières · Éteindre");
  assert.equal(hcT(HC_I18N, "ru", hcPluralKey(HC_I18N, "ru", "lights_off", 21), { n: 21 }), "Выключить свет: 21");
  assert.deepEqual([0, 59, 60, 1439, 1440].map((m) => hcDuration(m * 60000, "en")), ["0 min", "59 min", "1 hr", "23 hr", "1 day"]);
});
