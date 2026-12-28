// ── The visual editor ──
// Lists and maps (`rooms`, `actions`) stay in YAML. The mini card has the same options: they are those of the card it
// unfolds into.
import { HC_I18N } from "./i18n/hc-i18n.js";
import { HouseCard } from "./card.js";
import { hcLang, hcList, hcT } from "./helpers.js";

const HC_LANGUAGES = { en: "English", fr: "Français", de: "Deutsch", es: "Español", sr: "Српски", "sr-Latn": "Srpski (latinica)", it: "Italiano", nl: "Nederlands", pt: "Português (Portugal)", pl: "Polski", ro: "Română", da: "Dansk", sv: "Svenska", bg: "Български", ru: "Русский", uk: "Українська", hu: "Magyar", sk: "Slovenčina", cs: "Čeština", sl: "Slovenščina", lv: "Latviešu", el: "Ελληνικά" };
const HC_HELPED = new Set(["exclude", "open_after", "solar"]);
const hcSelect = (name, options) => ({ name, selector: { select: { mode: "dropdown", options } } });

export class HouseCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config;
    this._update();
  }

  set hass(hass) {
    this._hass = hass;
    this._update();
  }

  // People written with their options in YAML show as their entity, and keep these options when the list changes.
  _data() {
    const { people, solar, ...config } = this._config;
    return { ...HouseCard.defaults, ...config, solar: solar == null ? "auto" : solar ? "yes" : "no", ...(people ? { people: hcList(people).map((p) => p?.entity ?? p) } : {}) };
  }

  _schema(lang) {
    const t = (key) => hcT(HC_I18N, lang, key);
    return [
      { name: "title", selector: { text: {} } },
      { name: "exclude", selector: { area: { multiple: true } } },
      { name: "people", selector: { entity: { multiple: true, filter: { domain: "person" } } } },
      ...["show_people", "show_actions", "show_lists"].map((name) => ({ name, selector: { boolean: {} } })),
      { name: "open_after", selector: { number: { min: 0, max: 240, mode: "box", unit_of_measurement: "min" } } },
      hcSelect("illustration_theme", ["auto", "day", "night"].map((value) => ({ value, label: t(`theme_${value}`) }))),
      hcSelect("solar", ["auto", "yes", "no"].map((value) => ({ value, label: t(`solar_${value}`) }))),
      hcSelect("language", [{ value: "", label: t("language_auto") }, ...Object.entries(HC_LANGUAGES).map(([value, label]) => ({ value, label }))]),
    ];
  }

  _changed(value) {
    const { solar, ...config } = value;
    if (config.people) config.people = config.people.map((id) => hcList(this._config.people).find((p) => p?.entity === id) ?? id);
    if (solar === "yes" || solar === "no") config.solar = solar === "yes";
    for (const [k, v] of Object.entries(config)) if (v === "" || v == null || v === HouseCard.defaults[k] || (Array.isArray(v) && !v.length)) delete config[k];
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }

  _update() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        this._changed(ev.detail.value);
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    // The form draws itself again with each new object: only for a new config, or a language just loaded
    const lang = hcLang(HC_I18N, this._hass, this._config);
    const words = `${lang}${Object.keys(HC_I18N[lang]).length}`;
    if (this._shown === this._config && this._words === words) return;
    this._shown = this._config;
    if (this._words !== words) {
      this._words = words;
      this._form.computeLabel = (s) => hcT(HC_I18N, lang, `ed_${s.name}`);
      this._form.computeHelper = (s) => (HC_HELPED.has(s.name) ? hcT(HC_I18N, lang, `ed_${s.name}_helper`) : undefined);
      this._form.schema = this._schema(lang);
    }
    this._form.data = this._data();
  }
}

export class HouseMiniCardEditor extends HouseCardEditor {}
