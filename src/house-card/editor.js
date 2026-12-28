// ── The visual editor ──
// Short when it opens: the title, the hidden rooms, and three folded sections. The section of the rooms says on each line
// what the card made of it, so that only a wrong one has to be opened; it then shows the two choices that matter, the rest
// under "More". The other lists and maps (`actions`, `entities`, the cards of a room) stay in YAML. The mini card has the
// same options: those of the card it unfolds into.
import { HC_I18N } from "./i18n/hc-i18n.js";
import { HA_LOOKS } from "../house-art/looks.js";
import { HouseCard } from "./card.js";
import { hcLang, hcList, hcT } from "./helpers.js";
import { HC_PLACES, HC_ROOM_TYPES, hcRoomPlace, hcRoomType } from "./room-types.js";

const HC_LANGUAGES = { en: "English", fr: "Français", de: "Deutsch", es: "Español", sr: "Српски", "sr-Latn": "Srpski (latinica)", it: "Italiano", nl: "Nederlands", pt: "Português (Portugal)", pl: "Polski", ro: "Română", da: "Dansk", sv: "Svenska", bg: "Български", ru: "Русский", uk: "Українська", hu: "Magyar", sk: "Slovenčina", cs: "Čeština", sl: "Slovenščina", lv: "Latviešu", el: "Ελληνικά" };
const HC_HELPED = new Set(["exclude", "hide", "open_after", "solar"]);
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
    const { people, solar, rooms = {}, entities = {}, ...config } = this._config;
    return {
      ...HouseCard.defaults,
      ...config,
      solar: solar == null ? "auto" : solar ? "yes" : "no",
      ...(people ? { people: hcList(people).map((p) => p?.entity ?? p) } : {}),
      hide: Object.keys(entities).filter((id) => hcHidden(entities[id])),
      rooms: Object.fromEntries([...new Set([...Object.keys(this._hass.areas || {}), ...Object.keys(rooms)])].map((id) => [id, { type: "auto", place: "auto", ...rooms[id] }])),
    };
  }

  // One line per room: "Kitchen · Kitchen · In the house", and its choices once opened.
  _rooms(t) {
    const { areas = {}, floors = {} } = this._hass;
    const out = new Set(hcList(this._config.exclude));
    return Object.values(areas).filter((area) => !out.has(area.area_id)).map((area) => {
      const own = this._config.rooms?.[area.area_id] || {};
      const type = hcRoomType(area, own.type);
      const level = own.floor ?? floors[area.floor_id]?.level ?? null;
      const choice = (name, values, prefix, guess) => hcSelect(name, [{ value: "auto", label: `${t("solar_auto")} (${t(prefix + guess)})` }, ...values.map((value) => ({ value, label: t(prefix + value) }))]);
      const number = (name, min) => ({ name, selector: { number: { min, max: 50, mode: "box" } } });
      const sensor = (name) => ({ name, selector: { entity: { filter: { domain: "sensor", device_class: name } } } });
      return {
        name: area.area_id,
        type: "expandable",
        title: [own.name || area.name, t(`room_${type}`), t(`place_${hcRoomPlace(type, level, own.place)}`)].join(" · "),
        schema: [
          hcGrid(choice("type", HC_ROOM_TYPES, "room_", hcRoomType(area)), choice("place", HC_PLACES, "place_", hcRoomPlace(type, level))),
          hcSection(t("ed_more"), "mdi:dots-horizontal", { name: "name", selector: { text: {} } }, hcGrid(number("floor", -5), number("order", 1), sensor("temperature"), sensor("humidity"))),
        ],
      };
    });
  }

  _schema(lang) {
    const t = (key) => hcT(HC_I18N, lang, key);
    const texts = (prefix, ...values) => values.map((value) => ({ value, label: t(prefix + value) }));
    return [
      { name: "title", selector: { text: {} } },
      hcSelect("house_style", texts("house_", ...HA_LOOKS)),
      { name: "exclude", selector: { area: { multiple: true } } },
      { name: "rooms", type: "expandable", title: t("ed_rooms"), icon: "mdi:floor-plan", schema: this._rooms(t) },
      hcSection(
        t("ed_display"),
        "mdi:eye-outline",
        ...["show_people", "show_actions", "show_lists"].map((name) => ({ name, selector: { boolean: {} } })),
        { name: "open_after", selector: { number: { min: 0, max: 240, mode: "box", unit_of_measurement: "min" } } },
        { name: "weather", selector: { entity: { filter: { domain: "weather" } } } },
        hcGrid(hcSelect("illustration_theme", texts("theme_", "auto", "day", "night")), hcSelect("solar", texts("solar_", "auto", "yes", "no"))),
      ),
      hcSection(
        t("ed_advanced"),
        "mdi:tune",
        { name: "people", selector: { entity: { multiple: true, filter: { domain: "person" } } } },
        { name: "hide", selector: { entity: { multiple: true } } },
        hcSelect("language", [{ value: "", label: t("language_auto") }, ...Object.entries(HC_LANGUAGES).map(([value, label]) => ({ value, label }))]),
      ),
    ];
  }

  _changed(value) {
    const { solar, hide = [], rooms = {}, ...config } = value;
    // Only what was corrected is written, and what the form does not show (the cards of a room) is kept
    const kept = Object.entries(rooms).map(([id, room]) => [id, Object.fromEntries(Object.entries(room).filter(([k, v]) => v !== "auto" && v !== "" && v != null && (v !== false || k === "card")))]);
    config.rooms = Object.fromEntries(kept.filter(([, room]) => Object.keys(room).length));
    const others = Object.entries(this._config.entities || {}).filter(([, v]) => !hcHidden(v));
    config.entities = { ...Object.fromEntries(others.filter(([id]) => !hide.includes(id))), ...Object.fromEntries(hide.map((id) => [id, hcHidden(this._config.entities?.[id]) ? this._config.entities[id] : "hidden"])) };
    for (const k of ["rooms", "entities"]) if (!Object.keys(config[k]).length) delete config[k];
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
    if (this._shown === this._config && this._words === words && this._areas === this._hass.areas) return;
    this._areas = this._hass.areas;
    this._shown = this._config;
    this._words = words;
    this._form.computeLabel = (s) => hcT(HC_I18N, lang, `ed_${s.name}`);
    this._form.computeHelper = (s) => (HC_HELPED.has(s.name) ? hcT(HC_I18N, lang, `ed_${s.name}_helper`) : undefined);
    this._form.schema = this._schema(lang);
    this._form.data = this._data();
  }
}

export class HouseMiniCardEditor extends HouseCardEditor {}
