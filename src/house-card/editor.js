// ── The visual editor ──
// A short form: the title, the kind of house, and folded sections; then the rooms (editor-rooms.js), with all that can be
// corrected in them. The buttons (`actions`) stay in YAML. The mini card has the same options: those
// of the card it unfolds into.
import { HC_I18N } from "./i18n/hc-i18n.js";
import { HA_LOOKS } from "../house-art/kinds.js";
import { HouseCard } from "./card.js";
import { HC_CAMERA_HELPED, hcCameraFields, hcCameraShown, hcCameraWritten } from "./editor-cameras.js";
import { hcLang, hcList, hcT } from "./helpers.js";
import { HC_STYLES_OF } from "./families.js";
import { hcUsualLimits } from "./model.js";
import { HC_SEASONS } from "./seasons.js";
import { HC_VIEWS } from "./views.js";
import { hcExpected } from "./views-network.js";

const HC_LANGUAGES = { en: "English", fr: "Français", de: "Deutsch", es: "Español", sr: "Српски", "sr-Latn": "Srpski (latinica)", it: "Italiano", nl: "Nederlands", pt: "Português (Portugal)", pl: "Polski", ro: "Română", da: "Dansk", sv: "Svenska", bg: "Български", ru: "Русский", uk: "Українська", hu: "Magyar", sk: "Slovenčina", cs: "Čeština", sl: "Slovenščina", lv: "Latviešu", el: "Ελληνικά" };
const HC_HELPED = new Set(["hide", "expected_offline", "open_after", "solar", "use_cards", "car", "tablet", ...HC_CAMERA_HELPED]);
// The limits of the form: a measure, its two fields and their unit. The noise has one, the serious level follows it
const HC_LIMITED = {
  co2: ["CO₂", ["warn", "alert"], "ppm"], pm25: ["PM2.5", ["warn", "alert"], "µg/m³"], pm10: ["PM10", ["warn", "alert"], "µg/m³"], voc: ["VOC", ["warn", "alert"], "µg/m³"],
  temperature: ["lim_temperature", ["low", "high"], null], humidity: ["humidity", ["low", "high"], "%"], noise: ["lim_noise", ["warn"], "dB"],
};
const hcField = (kind, end) => `lim_${kind}_${end}`;
const HC_LIMIT_FIELDS = new Map(Object.entries(HC_LIMITED).flatMap(([kind, [, ends]]) => ends.map((end, i) => [hcField(kind, end), { kind, end, i }])));
// The two values of a measure in the config, whether it has two or the four of the Environment card
const hcPair = (kind, own) => (!Array.isArray(own) || own.length < 2 ? [] : kind === "temperature" || kind === "humidity" ? [own[0], own.at(-1)] : own.slice(-2));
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
    const { people, solar, rooms, entities = {}, views, car, bins, alarm, thresholds, ...config } = this._config;
    return {
      ...HouseCard.defaults,
      ...config,
      solar: solar == null ? "auto" : solar ? "yes" : "no",
      ...(people ? { people: hcList(people).map((p) => p?.entity ?? p) } : {}),
      views: views === false ? [] : (views ?? Object.keys(HC_VIEWS)),
      ...(typeof car === "string" ? { car } : {}),
      ...(bins ? { bins: hcList(bins) } : {}),
      ...(alarm ? { alarm } : {}),
      ...Object.fromEntries([...HC_LIMIT_FIELDS].map(([name, { kind, i }]) => [name, hcPair(kind, thresholds?.[kind])[i] ?? undefined]).filter(([, v]) => Number.isFinite(v))),
      expected_offline: [...hcExpected(this._hass, this._config)],
      hide: Object.keys(entities).filter((id) => hcHidden(entities[id])),
      cameras: hcCameraShown(config.cameras),
      camera_wall: hcCameraShown(config.cameras, config.camera_wall),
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
        ...["show_people", "show_actions", "show_leaving", "show_night", "show_replay", "show_history", "show_cameras", "show_lists"].map((name) => ({ name, selector: { boolean: {} } })),
        { name: "views", selector: { select: { multiple: true, mode: "list", options: texts("view_", ...Object.keys(HC_VIEWS)) } } },
        hcSelect("default_view", [{ value: "house", label: t("title") }, ...texts("view_", ...Object.keys(HC_VIEWS))]),
        { name: "open_after", selector: { number: { min: 0, max: 240, mode: "box", unit_of_measurement: "min" } } },
        { name: "weather", selector: { entity: { filter: { domain: "weather" } } } },
        hcSelect("card_style", texts("style_", ...HC_STYLES_OF)),
        ...["animations", "use_cards", "show_remote", "recordings_admin_only", "group_lights", "group_covers"].map((name) => ({ name, selector: { boolean: {} } })),
        hcGrid(hcSelect("illustration_theme", texts("theme_", "auto", "day", "night")), hcSelect("solar", texts("solar_", "auto", "yes", "no"))),
        hcSelect("season", HC_SEASONS.map((value) => ({ value, label: t(value === "auto" ? "solar_auto" : `season_${value}`) }))),
        { name: "tablet", selector: { boolean: {} } },
      ),
      { ...hcSection(t("fam_cameras"), "mdi:cctv", ...hcCameraFields("house", t)), name: "cameras" },
      { ...hcSection(t("all_cameras"), "mdi:fullscreen", ...hcCameraFields("wall", t)), name: "camera_wall" },
      hcSection(
        t("ed_limits"),
        "mdi:gauge",
        ...Object.entries(HC_LIMITED).map(([kind, [, ends, unit]]) => hcGrid(...ends.map((end) => ({ name: hcField(kind, end), selector: { number: { mode: "box", step: "any", min: kind === "temperature" ? -50 : 0, unit_of_measurement: unit ?? this._hass.config?.unit_system?.temperature ?? "°C" } } })))),
      ),
      hcSection(
        t("ed_advanced"),
        "mdi:tune",
        { name: "people", selector: { entity: { multiple: true, filter: { domain: "person" } } } },
        { name: "alarm", selector: { entity: { filter: { domain: "alarm_control_panel" } } } },
        { name: "bins", selector: { entity: { multiple: true, filter: { domain: ["sensor", "calendar"] } } } },
        { name: "car", selector: { entity: { filter: { domain: ["device_tracker", "sensor", "binary_sensor"] } } } },
        { name: "hide", selector: { entity: { multiple: true } } },
        { name: "expected_offline", selector: { device: { multiple: true } } },
        hcSelect("language", [{ value: "", label: t("language_auto") }, ...Object.entries(HC_LANGUAGES).map(([value, label]) => ({ value, label }))]),
      ),
    ];
  }

  get _fahrenheit() {
    return /F$/.test(this._hass.config?.unit_system?.temperature || "");
  }

  // The limits as the form has them. What was not touched stays as it was written; a measure with one value gets the other
  _limits(value) {
    const thresholds = { ...this._config.thresholds };
    for (const [kind, [, ends]] of Object.entries(HC_LIMITED)) {
      const before = hcPair(kind, thresholds[kind]);
      const now = ends.map((end) => value[hcField(kind, end)]);
      if (now.every((v, i) => (v ?? null) === (before[i] ?? null))) continue;
      if (now.every((v) => v == null)) {
        delete thresholds[kind];
        continue;
      }
      const [low, high] = hcUsualLimits(kind, this._fahrenheit);
      if (kind === "noise") thresholds[kind] = [now[0], Math.max(now[0] + 15, before[1] ?? 0)];
      else if (kind === "temperature" || kind === "humidity") thresholds[kind] = [now[0] ?? low, now[1] ?? high];
      else thresholds[kind] = [now[0] ?? Math.min(low, Math.round((now[1] * low) / high)), now[1] ?? Math.max(high, Math.round((now[0] * high) / low))];
    }
    return Object.keys(thresholds).length ? thresholds : undefined;
  }

  // What stands for an empty field: the limits of Smart Comfort differ from a room to another
  _limitHelp(lang, { kind, i }) {
    const comfort = Object.values(this._hass.entities || {}).some((e) => e.platform === "smart_comfort");
    const usual = kind === "noise" ? hcUsualLimits(kind)[1] : hcUsualLimits(kind, this._fahrenheit)[i];
    if (comfort) return kind === "co2" && !i ? hcT(HC_I18N, lang, "ed_limits_comfort") : undefined;
    return `${usual}`;
  }

  _changed(value) {
    const { solar, hide = [], rooms: _, ...all } = value;
    const config = Object.fromEntries(Object.entries(all).filter(([k]) => !HC_LIMIT_FIELDS.has(k)));
    config.thresholds = this._limits(value);
    // What the whole screen had from the house goes on following it
    const { cameras, camera_wall: wall } = this._config;
    for (const [k, own, below, of] of [["cameras", cameras, {}, "house"], ["camera_wall", wall, cameras, "wall"]]) {
      const set = value[k] ? hcCameraWritten(value[k], own, below, hcCameraFields(of, String)) : own;
      config[k] = Object.keys(set || {}).length ? set : undefined;
    }
    if (this._config.rooms) config.rooms = this._config.rooms;
    const others = Object.entries(this._config.entities || {}).filter(([, v]) => !hcHidden(v));
    config.entities = { ...Object.fromEntries(others.filter(([id]) => !hide.includes(id))), ...Object.fromEntries(hide.map((id) => [id, hcHidden(this._config.entities?.[id]) ? this._config.entities[id] : "hidden"])) };
    if (!Object.keys(config.entities).length) delete config.entities;
    // A device written by one of its entities stays so
    if (config.expected_offline) config.expected_offline = config.expected_offline.map((id) => hcList(this._config.expected_offline).find((x) => this._hass.entities?.[x]?.device_id === id) ?? id);
    if (config.people) config.people = config.people.map((id) => hcList(this._config.people).find((p) => p?.entity === id) ?? id);
    // What YAML says and the form cannot show stays: a sign left out (`false`), a car by its entities
    for (const k of ["car", "bins", "alarm"]) if (config[k] == null && (this._config[k] === false || (k === "car" && typeof this._config.car === "object"))) config[k] = this._config[k];
    if (config.views?.length === Object.keys(HC_VIEWS).length) delete config.views;
    else if (config.views && !config.views.length) config.views = false;
    if (solar === "yes" || solar === "no") config.solar = solar === "yes";
    // No section unfolded at all is a choice too
    for (const [k, v] of Object.entries(config)) if (v === "" || v == null || v === HouseCard.defaults[k] || (Array.isArray(v) && !v.length)) delete config[k];
    this._pass(config);
  }

  // Home Assistant gives the dashboard to an editor that knows the word: the picker of cards asks for it
  set lovelace(lovelace) {
    this._lovelace = lovelace;
    this._update();
  }

  get lovelace() {
    return this._lovelace;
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
    this._rooms.update(this._hass, this._config, lang, words, this._lovelace);
    if (this._shown === this._config && this._words === words) return;
    this._shown = this._config;
    this._words = words;
    const measured = ({ kind, end }) => {
      const [name] = HC_LIMITED[kind];
      return `${/^[a-z]/.test(name) ? hcT(HC_I18N, lang, name) : name} · ${hcT(HC_I18N, lang, `lim_${end}`)}`;
    };
    this._form.computeLabel = (s) => (HC_LIMIT_FIELDS.has(s.name) ? measured(HC_LIMIT_FIELDS.get(s.name)) : hcT(HC_I18N, lang, `ed_${s.name}`));
    this._form.computeHelper = (s) => (HC_LIMIT_FIELDS.has(s.name) ? this._limitHelp(lang, HC_LIMIT_FIELDS.get(s.name)) : HC_HELPED.has(s.name) ? hcT(HC_I18N, lang, `ed_${s.name}_helper`) : undefined);
    this._form.schema = this._schema(lang);
    this._form.data = this._data();
  }
}

export class HouseMiniCardEditor extends HouseCardEditor {}
