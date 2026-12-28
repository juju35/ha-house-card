// ── The visual editor ──
// A short form: the title, the kind of house, and two folded sections; then the rooms (editor-rooms.js), with all that can be
// corrected in them. The buttons (`actions`) and the added cards of a room stay in YAML. The mini card has the same options: those
// of the card it unfolds into.
import { HC_I18N } from "./i18n/hc-i18n.js";
import { HA_LOOKS } from "../house-art/looks.js";
import { HouseCard } from "./card.js";
import { hcLang, hcList, hcT } from "./helpers.js";
import { HC_STYLES_OF } from "./families.js";
import { HC_VIEWS } from "./views.js";

const HC_LANGUAGES = { en: "English", fr: "Français", de: "Deutsch", es: "Español", sr: "Српски", "sr-Latn": "Srpski (latinica)", it: "Italiano", nl: "Nederlands", pt: "Português (Portugal)", pl: "Polski", ro: "Română", da: "Dansk", sv: "Svenska", bg: "Български", ru: "Русский", uk: "Українська", hu: "Magyar", sk: "Slovenčina", cs: "Čeština", sl: "Slovenščina", lv: "Latviešu", el: "Ελληνικά" };
const HC_HELPED = new Set(["hide", "open_after", "solar", "use_cards", "car"]);
// Without a name, a group or a section leaves its fields where they are in the config
const hcGrid = (...schema) => ({ name: "", type: "grid", schema });
const hcSection = (title, icon, ...schema) => ({ name: "", type: "expandable", title, icon, schema });
const hcHidden = (v) => v === "hidden" || !!v?.hidden;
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

  // People written with their options in YAML show as their entity, and keep these options when the list changes. What is
  // left to the card shows as automatic.
  _data() {
    const { people, solar, rooms, entities = {}, views, car, bins, alarm, ...config } = this._config;
    return {
      ...HouseCard.defaults,
      ...config,
      solar: solar == null ? "auto" : solar ? "yes" : "no",
      ...(people ? { people: hcList(people).map((p) => p?.entity ?? p) } : {}),
      views: views === false ? [] : (views ?? Object.keys(HC_VIEWS)),
      ...(typeof car === "string" ? { car } : {}),
      ...(bins ? { bins: hcList(bins) } : {}),
      ...(alarm ? { alarm } : {}),
      hide: Object.keys(entities).filter((id) => hcHidden(entities[id])),
    };
  }

  _schema(lang) {
    const t = (key) => hcT(HC_I18N, lang, key);
    const texts = (prefix, ...values) => values.map((value) => ({ value, label: t(prefix + value) }));
    return [
      { name: "title", selector: { text: {} } },
      hcSelect("house_style", texts("house_", ...HA_LOOKS)),
      hcSection(
        t("ed_display"),
        "mdi:eye-outline",
        ...["show_people", "show_actions", "show_lists"].map((name) => ({ name, selector: { boolean: {} } })),
        { name: "views", selector: { select: { multiple: true, mode: "list", options: texts("view_", ...Object.keys(HC_VIEWS)) } } },
        { name: "open_after", selector: { number: { min: 0, max: 240, mode: "box", unit_of_measurement: "min" } } },
        { name: "weather", selector: { entity: { filter: { domain: "weather" } } } },
        hcSelect("card_style", texts("style_", ...HC_STYLES_OF)),
        ...["use_cards", "group_lights", "group_covers"].map((name) => ({ name, selector: { boolean: {} } })),
        hcGrid(hcSelect("illustration_theme", texts("theme_", "auto", "day", "night")), hcSelect("solar", texts("solar_", "auto", "yes", "no"))),
      ),
      hcSection(
        t("ed_advanced"),
        "mdi:tune",
        { name: "people", selector: { entity: { multiple: true, filter: { domain: "person" } } } },
        { name: "alarm", selector: { entity: { filter: { domain: "alarm_control_panel" } } } },
        { name: "bins", selector: { entity: { multiple: true, filter: { domain: ["sensor", "calendar"] } } } },
        { name: "car", selector: { entity: { filter: { domain: ["device_tracker", "sensor", "binary_sensor"] } } } },
        { name: "hide", selector: { entity: { multiple: true } } },
        hcSelect("language", [{ value: "", label: t("language_auto") }, ...Object.entries(HC_LANGUAGES).map(([value, label]) => ({ value, label }))]),
      ),
    ];
  }

  _changed(value) {
    const { solar, hide = [], rooms: _, ...config } = value;
    if (this._config.rooms) config.rooms = this._config.rooms;
    const others = Object.entries(this._config.entities || {}).filter(([, v]) => !hcHidden(v));
    config.entities = { ...Object.fromEntries(others.filter(([id]) => !hide.includes(id))), ...Object.fromEntries(hide.map((id) => [id, hcHidden(this._config.entities?.[id]) ? this._config.entities[id] : "hidden"])) };
    if (!Object.keys(config.entities).length) delete config.entities;
    if (config.people) config.people = config.people.map((id) => hcList(this._config.people).find((p) => p?.entity === id) ?? id);
    // What YAML says and the form cannot show stays: a sign left out (`false`), a car by its entities
    for (const k of ["car", "bins", "alarm"]) if (config[k] == null && (this._config[k] === false || (k === "car" && typeof this._config.car === "object"))) config[k] = this._config[k];
    if (config.views?.length === Object.keys(HC_VIEWS).length) delete config.views;
    else if (config.views && !config.views.length) config.views = false;
    if (solar === "yes" || solar === "no") config.solar = solar === "yes";
    for (const [k, v] of Object.entries(config)) if (v === "" || v == null || v === HouseCard.defaults[k] || (Array.isArray(v) && !v.length)) delete config[k];
    this._pass(config);
  }

  _pass(config) {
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
      this._rooms = document.createElement("house-rooms-editor");
      this._rooms.addEventListener("rooms-changed", (ev) => this._pass(ev.detail.config));
      this.append(this._form, this._rooms);
    }
    this._form.hass = this._hass;
    // The form draws itself again with each new object: only for a new config, or a language just loaded
    const lang = hcLang(HC_I18N, this._hass, this._config);
    const words = `${lang}${Object.keys(HC_I18N[lang]).length}`;
    this._rooms.update(this._hass, this._config, lang, words);
    if (this._shown === this._config && this._words === words) return;
    this._shown = this._config;
    this._words = words;
    this._form.computeLabel = (s) => hcT(HC_I18N, lang, `ed_${s.name}`);
    this._form.computeHelper = (s) => (HC_HELPED.has(s.name) ? hcT(HC_I18N, lang, `ed_${s.name}_helper`) : undefined);
    this._form.schema = this._schema(lang);
    this._form.data = this._data();
  }
}

export class HouseMiniCardEditor extends HouseCardEditor {}
