// ── The rooms in the visual editor ──
// Every room on a line, by floor: its drawing, its order, left out or not. A room opens on what the card found there, in tabs:
// each opening, lamp, fan or appliance and its kind, and the card that shows them. Only what is corrected is written, what was
// written in YAML stays. The windows are native <dialog>: they stand over the one of Home Assistant.
import { HA_BLOWERS, HA_COOLERS } from "../house-art/fans.js";
import { HA_COVERINGS } from "../house-art/openings.js";
import { HC_APPLIANCES } from "./appliances.js";
import { hcDragRow } from "./editor-drag.js";
import { HC_CAMERA_HELPED, hcCameraFields, hcCameraShown, hcCameraWritten } from "./editor-cameras.js";
import { HC_EDITOR_STYLES, HC_MODEL_STYLES } from "./editor-styles.js";
import { HC_CAMERA_KINDS } from "./cameras.js";
import { HC_CARD_FAMILY, HC_CARD_ICONS, HC_GROUPED, HC_ROOM_LAYOUT, HC_STYLES_OF, HC_TABS, hcCan, hcCardName, hcCardOrder, hcChoice, hcFamily, hcInstalled, hcLook, hcMinis, hcModels, hcPlugPictures, hcUnfold } from "./families.js";
import { hcEsc, hcList, hcPlain, hcT } from "./helpers.js";
import { HC_I18N } from "./i18n/hc-i18n.js";
import { HC_LAMPS } from "./lamp-kinds.js";
import { hcChanged, hcHasTv, hcInventory, hcIsTv, hcStrays, hcTrendKinds } from "./model.js";
import { HC_LOOKS } from "./people.js";
import { ccCarKey, ccCarOf, ccWritten } from "./catalogue.js";
import { hcRoomPicture } from "./pictures.js";
import { hcFuelNames } from "./info-around.js";
import { HC_INFO, hcInfoConfig, hcInfoOrder, hcInfoShown } from "./info.js";
import { hcFill } from "./redraw.js";
import { hcRoomPlace, hcRoomPlaces, hcRoomType } from "./room-types.js";

// The families of the window of drawings
const HC_DRAWINGS = {
  living: ["living", "lounge", "open_plan", "kitchen", "dining", "office", "games", "cinema", "gym"],
  bedrooms: ["bedroom", "baby", "kids", "teen", "guest"],
  water: ["bathroom", "toilet", "laundry"],
  passages: ["hall", "corridor", "garage", "workshop", "cellar", "attic"],
  outside: ["facade", "garden", "pool", "terrace", "balcony", "veranda"],
};
// The tabs of a room and their families, the kinds an entity can be given: under which key, and its texts
const HC_ROOM_TABS = { openings: HC_TABS.openings, lights: HC_TABS.lights, devices: [...HC_TABS.environment, ...HC_TABS.air, ...HC_TABS.devices] };
const HC_OPENING_KINDS = { windows: ["window", "window_single", "bay", "french", "french_single", "roof"], doors: ["entry", "inner", "garage", "gate"], covers: HA_COVERINGS };
const HC_KINDS_OF = {
  openings: { key: "opening", text: "op_", groups: HC_OPENING_KINDS },
  covers: { key: "opening", text: "op_", groups: HC_OPENING_KINDS },
  lights: { key: "lamp", text: "lamp_", groups: { "": HC_LAMPS } },
  air: { key: "fan", text: "fan_", groups: { "": HA_BLOWERS } },
  heating: { key: "fan", text: "fan_", groups: { "": HA_COOLERS } },
  cameras: { key: "camera", text: "camera_", groups: { "": HC_CAMERA_KINDS } },
  media: { key: "as", text: "gear_", groups: { "": ["tv", "player"] } },
  appliances: { key: "as", text: "gear_", groups: { "": Object.keys(HC_APPLIANCES) } },
};
// What an added entity becomes when nothing tells it
const HC_ADDED = { openings: { opening: "window" }, lights: { as: "light" }, devices: { as: "washer" } };
const HC_STYLE_ICONS = { none: "mdi:view-agenda-outline", neutral: "mdi:image-outline", scene: "mdi:sofa-outline" };
const hcIco = (name) => `<ha-icon icon="${hcEsc(name)}"></ha-icon>`;
const hcObject = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const hcFixOf = (config, id) => (config.entities?.[id] === "hidden" ? { hidden: true } : hcObject(config.entities?.[id]));
/** `o` with `more`, without what is then empty. */
const hcWith = (o, more) => Object.fromEntries(Object.entries({ ...o, ...more }).filter(([, v]) => v !== undefined && v !== ""));

export class HouseRoomsEditor extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${HC_EDITOR_STYLES}</style><div class="rooms"></div><dialog></dialog>`;
    this._list = root.querySelector(".rooms");
    this._window = root.querySelector("dialog");
    root.addEventListener("click", (ev) => {
      const el = ev.target.closest?.("[data-do]");
      if (el && !el.disabled) this._do(el.dataset, el);
      else if (ev.target === this._window) this._window.close();
    });
    root.addEventListener("input", (ev) => ev.target.matches(".search") && this._search(ev.target.value));
    root.addEventListener("change", (ev) => {
      const { stray, unfold, room, info } = ev.target.dataset;
      if (info) this._infoAs(info, ev.target.value);
      if (stray) this._settle(stray, ev.target.value);
      if (unfold) this._unfold(room, unfold, ev.target.value);
    });
    root.addEventListener("value-changed", (ev) => {
      ev.stopPropagation();
      this._form(ev.target.dataset.id, ev.detail.value);
    });
    root.addEventListener("car-changed", (ev) => {
      ev.stopPropagation();
      this._send({ rooms: this._rooms(this._room, { model: undefined, paint: undefined, ...ccWritten(ev.detail.value) }) });
    });
    root.addEventListener("cards-changed", (ev) => {
      ev.stopPropagation();
      const { cards } = ev.detail;
      if (ev.target.dataset.of) return this._sendInfo({ cards });
      this._send({ rooms: this._rooms(this._room, { cards: cards.length ? cards : undefined }) });
    });
    this._redraw = () => this._render();
    root.addEventListener("pointerdown", (ev) => {
      if (this._dragging) return;
      const over = () => {
        this._dragging = false;
        if (this._waiting) this._render();
      };
      this._dragging = hcDragRow(ev, (ids, kind) => this._moved(ids, kind), over);
    });
    // With the arrow keys as well, on the handle
    root.addEventListener("keydown", (ev) => {
      const by = { ArrowUp: -1, ArrowDown: 1 }[ev.key];
      const row = by && ev.target.matches?.("button.grip") && ev.target.closest("[data-drag]");
      if (!row) return;
      ev.preventDefault();
      const ids = [...row.parentElement.children].map((el) => el.dataset.id);
      const at = ids.indexOf(row.dataset.id);
      if (ids[at + by] === undefined) return;
      [ids[at], ids[at + by]] = [ids[at + by], ids[at]];
      const { id, drag } = row.dataset;
      this._moved(ids, drag);
      this._list.querySelector(`[data-drag="${drag}"][data-id="${CSS.escape(id)}"] .grip`)?.focus();
    });
    // Escape closes this window alone, not the editor under it
    this._window.addEventListener("keydown", (ev) => ev.key === "Escape" && ev.stopPropagation());
    this._window.addEventListener("close", () => {
      this._choice = null;
      this._back?.isConnected && this._back.focus({ preventScroll: true });
    });
  }

  /** `lang`: the language of the texts, `words`: how many are loaded. */
  update(hass, config, lang, words, lovelace) {
    this._lovelace = lovelace;
    const same = this._config === config && this._words === words && this._hass && ["areas", "floors", "devices", "entities"].every((k) => this._hass[k] === hass[k]);
    const before = this._hass;
    Object.assign(this, { _hass: hass, _config: config, _lang: lang, _words: words });
    if (!same) this._inventory = this._strays = null;
    // The states of the entities are shown in an open room alone
    else {
      for (const cards of this._list.querySelectorAll("house-cards-editor")) cards.hass = hass;
      const what = this._room && hcChanged(this._inventory, before.states, hass.states);
      if (!what) return;
      if (what === "inventory") this._inventory = null;
    }
    this._render();
  }

  _t(key, vars) {
    return hcT(HC_I18N, this._lang, key, vars);
  }

  // The rooms and what they hold, those left out and hidden included
  _all(config = this._config) {
    const rooms = Object.fromEntries(Object.entries(config.rooms || {}).map(([id, r]) => [id, { ...hcObject(r), hidden: false }]));
    const entities = Object.fromEntries(Object.entries(config.entities || {}).map(([id, v]) => [id, v === "hidden" ? {} : { ...hcObject(v), hidden: false }]));
    // An area without anything in it can be drawn as well
    for (const id of Object.keys(this._hass.areas || {})) rooms[id] ||= {};
    return hcInventory(this._hass, { ...config, rooms, entities, exclude: [] });
  }

  _own(id) {
    return hcObject(this._config.rooms?.[id]);
  }

  _isOut(id) {
    return hcList(this._config.exclude).includes(id) || !!this._own(id).hidden;
  }

  _level(room) {
    const floor = Object.values(this._hass.floors || {}).find((f) => f.level === room.level);
    return room.place === "house" && room.level != null ? floor?.name || `${this._t("ed_floor")} ${room.level}` : this._t(`place_${room.place}`);
  }

  // The rooms as they are drawn: by floor from top to bottom, then outside, and those left out
  _groups() {
    const rank = (r) => (r.place === "attic" ? 1e3 : r.place === "outside" ? -1e4 : r.place === "basement" ? -1e3 + (r.level ?? 0) : (r.level ?? 0));
    const groups = new Map();
    for (const room of this._inventory.rooms.filter((r) => !this._isOut(r.id)).sort((a, b) => rank(b) - rank(a))) {
      const name = this._level(room);
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(room);
    }
    const out = this._inventory.rooms.filter((r) => this._isOut(r.id));
    return [...[...groups].map(([name, rooms]) => ({ name, rooms })), ...(out.length ? [{ name: this._t("ed_left_out"), rooms: out, out: true }] : [])];
  }

  _render() {
    this._inventory ||= this._all();
    // A state that changes would put the row held back in its place, under the finger
    this._waiting = !!this._dragging;
    if (this._waiting) return;
    if (!this._inventory.rooms.some((r) => r.id === this._room && !this._isOut(r.id))) this._room = null;
    const night = !!this._hass.themes?.darkMode;
    const fixed = Object.values(hcObject(this._config.rooms)).some((r) => r && ["type", "place", "order"].some((k) => r[k] !== undefined));
    hcFill(this._list, `<details class="box"${this._list.firstElementChild?.open ? " open" : ""}><summary>${hcIco("mdi:floor-plan")}<span>${hcEsc(this._t("ed_rooms"))}</span>${hcIco("mdi:chevron-down")}</summary><p>${hcEsc(this._t("ed_rooms_help"))}</p>${this._groups().map(({ name, rooms, out }) => `<h3 data-id="t-${hcEsc(name)}">${hcEsc(name)}</h3><div class="group" data-id="g-${hcEsc(name)}">${rooms.map((r, i) => this._row(r, { out, night, first: !i, last: i === rooms.length - 1 })).join("")}</div>`).join("")}${fixed ? `<button class="text" data-id="reset" data-do="reset">${hcIco("mdi:restore")}${hcEsc(this._t("ed_reset_all"))}</button>` : ""}</details>${this._sectionsBox()}${this._straysBox()}${this._infoBox()}`);
    this._fields();
  }

  // The cards of an open room: their order, and how each is as the room opens. For the house, or for a room (`id`)
  _roomCards(ids, id) {
    const rows = ids.map((x) => {
      const name = this._t(hcCardName(x));
      const now = String(hcUnfold(this._config, id, x));
      const options = [["auto", "solar_auto"], ["true", "ed_unfolded"], ["false", "ed_folded"]].map(([v, key]) => `<option value="${v}"${v === now ? " selected" : ""}>${hcEsc(this._t(key))}</option>`).join("");
      const box = x === "cards" ? "" : `<select data-unfold="${x}"${id ? ` data-room="${hcEsc(id)}"` : ""} aria-label="${hcEsc(name)}">${options}</select>`;
      return `<div class="entity" data-drag="${id ? "section" : "house"}" data-id="${x}">${this._grip(name)}<span class="ball">${hcIco(HC_CARD_ICONS[x])}</span><div class="words"><b>${hcEsc(name)}</b></div>${box}</div>`;
    });
    return `<div class="group" data-id="g-sections">${rows.join("")}</div>`;
  }

  _sectionsBox() {
    return `<details class="box sections" data-id="sections"${this._list.querySelector(".sections")?.open ? " open" : ""}><summary>${hcIco("mdi:format-list-bulleted")}<span>${hcEsc(this._t("ed_sections"))}</span>${hcIco("mdi:chevron-down")}</summary><p>${hcEsc(this._t("ed_sections_help"))}</p>${this._roomCards(hcCardOrder(this._config))}</details>`;
  }

  // The view « Info »: its families in their order, each unfolded, folded or left out, what is not found by itself, the other cards
  _infoBox() {
    const rows = hcInfoOrder(this._config).map((x) => {
      const { icon, text } = HC_INFO[x];
      const name = this._t(text);
      const now = String(hcInfoShown(this._config, x));
      const kinds = [["auto", "solar_auto"], ...(x === "cards" ? [] : [["true", "ed_unfolded"], ["false", "ed_folded"]]), ["hidden", "ed_hidden"]];
      return `<div class="entity" data-drag="info" data-id="${x}">${this._grip(name)}<span class="ball">${hcIco(icon)}</span><div class="words"><b>${hcEsc(name)}</b></div><select data-info="${x}" aria-label="${hcEsc(name)}">${kinds.map(([v, key]) => `<option value="${v}"${v === now ? " selected" : ""}>${hcEsc(this._t(key))}</option>`).join("")}</select></div>`;
    });
    return `<details class="box sections" data-id="info"${this._list.querySelector('.sections[data-id="info"]')?.open ? " open" : ""}><summary>${hcIco("mdi:information-variant")}<span>${hcEsc(this._t("ed_info"))}</span>${hcIco("mdi:chevron-down")}</summary><p>${hcEsc(this._t("ed_info_help"))}</p><div class="group" data-id="g-info">${rows.join("")}</div><ha-form data-id="f-info"></ha-form><house-cards-editor data-id="info-cards" data-of="info"></house-cards-editor></details>`;
  }

  _infoFields() {
    const own = hcInfoConfig(this._config);
    // Not in the page yet, as Home Assistant sets an editor up: what was just written is still bare elements
    customElements.upgrade(this._list);
    this._list.querySelector('[data-of="info"]').setup({ hass: this._hass, lovelace: this._lovelace, room: "info", cards: hcList(own.cards), help: "ed_info_cards_help", t: (key, vars) => this._t(key, vars) });
    const several = (name, domain) => ({ name, selector: { entity: { multiple: true, filter: { domain } } } });
    const text = (name, type = "text") => ({ name, selector: { text: { type } } });
    // Those followed, and those written by hand, whatever their case
    const names = hcFuelNames(this._hass);
    const chosen = hcList(own.fuels).map((x) => names.find((name) => name.toLowerCase() === String(x).trim().toLowerCase()) ?? String(x));
    const fuels = names.length ? [{ name: "fuels", selector: { select: { multiple: true, reorder: true, mode: "dropdown", options: [...new Set([...names, ...chosen])] } } }] : [];
    return [
      [text("city"), several("calendars", "calendar"), several("lists", "todo"), ...fuels, text("wero", "url"), text("wifi"), text("wifi_password", "password")],
      { city: typeof own.city === "string" ? own.city : "", calendars: hcList(own.calendars), lists: hcList(own.lists), ...(names.length ? { fuels: chosen } : {}), wero: hcObject(own.wero).url ?? "", wifi: hcObject(own.wifi).ssid ?? "", wifi_password: hcObject(own.wifi).password ?? "" },
    ];
  }

  // Without what is empty; the options written in YAML stay
  _sendInfo(more) {
    const own = Object.fromEntries(Object.entries({ ...hcInfoConfig(this._config), ...more }).filter(([, v]) => v !== undefined && v !== "" && !(Array.isArray(v) && !v.length) && !(v && typeof v === "object" && !Object.keys(v).length)));
    this._send({ info: Object.keys(own).length ? own : undefined });
  }

  _infoAs(id, to) {
    const own = hcInfoConfig(this._config);
    const { [id]: _, ...unfold } = hcObject(own.unfold);
    const hide = hcList(own.hide).filter((x) => x !== id);
    this._sendInfo({ hide: to === "hidden" ? [...hide, id] : hide, unfold: to === "true" || to === "false" ? { ...unfold, [id]: to === "true" } : unfold });
  }

  // Those the room has something for
  _roomSections(room) {
    const ids = hcCardOrder(this._config, room.id).filter((x) => (x === "cards" ? hcList(this._own(room.id).cards).length : x === "history" ? this._config.show_history !== false && hcTrendKinds(this._hass, this._inventory, room, (key) => key).length : hcFamily(this._hass, this._inventory, room, HC_CARD_FAMILY[x]).length));
    if (!ids.length) return "";
    const own = this._own(room.id);
    const back = HC_ROOM_LAYOUT.some((k) => own[k] != null) ? `<button class="text" data-id="unsection" data-do="unsection">${hcIco("mdi:restore")}${hcEsc(this._t("ed_like_house"))}</button>` : "";
    return `<h4 data-id="h-sections">${hcEsc(this._t("ed_sections"))}</h4>${this._roomCards(ids, room.id)}${back}`;
  }

  _grip(name) {
    return `<button class="grip" aria-label="${hcEsc(this._t("ed_move", { name }))}" title="${hcEsc(this._t("ed_move", { name }))}">${hcIco("mdi:drag-vertical")}</button>`;
  }

  // What Home Assistant has in no area: a line each, and the room it goes to in this card
  _straysBox() {
    this._strays ??= hcStrays(this._hass, this._config);
    if (!this._strays.length) return "";
    const rooms = this._inventory.rooms.filter((r) => !this._isOut(r.id));
    const lines = this._strays.map(({ key, name, maker, room }) => {
      const options = [["", this._t("ed_no_room")], ...rooms.map((r) => [r.id, r.name])];
      return `<div class="entity" data-id="s-${hcEsc(key)}"><div class="words"><b>${hcEsc(name)}</b>${maker ? `<small>${hcEsc(maker)}</small>` : ""}</div><select data-stray="${hcEsc(key)}" aria-label="${hcEsc(name)}">${options.map(([v, text]) => `<option value="${hcEsc(v)}"${v === (room ?? "") ? " selected" : ""}>${hcEsc(text)}</option>`).join("")}</select></div>`;
    });
    return `<details class="box strays" data-id="strays"${this._list.querySelector(".strays")?.open ? " open" : ""}><summary>${hcIco("mdi:help-rhombus-outline")}<span>${hcEsc(this._t("ed_strays"))} <i>${this._strays.length}</i></span>${hcIco("mdi:chevron-down")}</summary><p>${hcEsc(this._t("ed_strays_help"))}</p><div class="group">${lines.join("")}</div></details>`;
  }

  _settle(key, room) {
    const { ids } = this._strays.find((s) => s.key === key);
    this._send({ entities: ids.reduce((all, id) => ({ ...all, [id]: hcWith(hcFixOf(this._config, id), { room: room || undefined }) }), { ...this._config.entities }) });
  }

  // The names on the map of the robots, when one says where it is
  _mapNames() {
    return [...new Set([...this._inventory.where.values()].flatMap((id) => hcList(this._hass.states[id]?.attributes.options)))].filter((n) => typeof n === "string");
  }

  _tool(icon, act, id, label, off = false, more = "") {
    return `<button class="tool" data-do="${act}" data-room="${hcEsc(id)}" aria-label="${hcEsc(label)}" title="${hcEsc(label)}"${off ? " disabled" : ""}${more}>${hcIco(icon)}</button>`;
  }

  _row(room, { out, night, first, last }) {
    const { id, name, type } = room;
    const open = id === this._room;
    const car = room.car ? ccCarKey(room.car, this._redraw) : undefined;
    const picture = `<img alt="" src="${hcRoomPicture({ type, ...(car !== undefined && { car }), w: 160, h: 96, night, lamps: [{ k: "ceiling", b: 1 }] })}">`;
    const tools = out
      ? `<button class="text" data-do="show" data-room="${hcEsc(id)}">${hcEsc(this._t("ed_show"))}</button>`
      : this._tool("mdi:chevron-up", "up", id, this._t("ed_up", { name }), first) + this._tool("mdi:chevron-down", "down", id, this._t("ed_down", { name }), last) + this._tool("mdi:eye-off-outline", "hide", id, this._t("ed_leave_out", { name })) + this._tool(open ? "mdi:chevron-up" : "mdi:dots-vertical", "room", id, this._t("ed_settings", { name }), false, ` aria-expanded="${open}"`);
    const fixed = this._own(id).type !== undefined ? '<i class="dot"></i>' : "";
    return `<section class="room${open ? " on" : ""}${out ? " out" : ""}" data-drag="room" data-id="${hcEsc(id)}"><div class="line">${out ? "" : `<span class="grip" aria-hidden="true">${hcIco("mdi:drag-vertical")}</span>`}${picture}<div class="words"><b>${hcEsc(name)}</b><button class="link" data-do="drawing" data-room="${hcEsc(id)}" aria-haspopup="dialog">${hcEsc(this._t(`room_${type}`))} · ${hcEsc(this._t("ed_change"))}</button>${fixed}</div><div class="tools">${tools}</div></div>${open ? this._panel(room) : ""}</section>`;
  }

  // ── A room, open ──
  _panel(room) {
    const families = Object.fromEntries(Object.entries(HC_ROOM_TABS).map(([tab, list]) => [tab, list.map((family) => [family, hcFamily(this._hass, this._inventory, room, family)])]));
    const tab = this._tab in families ? this._tab : "room";
    const tabs = ["room", ...Object.keys(families)].map((k) => {
      const n = families[k]?.reduce((sum, [, list]) => sum + list.length, 0);
      return `<button role="tab" data-id="tab-${k}" data-do="tab" data-tab="${k}" aria-selected="${k === tab}">${hcEsc(this._t(`tab_${k}`))}${n ? ` <i>${n}</i>` : ""}</button>`;
    });
    return `<div class="tabs" role="tablist">${tabs.join("")}</div><div class="panel" data-id="p-${tab}">${tab === "room" ? this._roomTab(room) : this._entities(room, tab, families[tab])}</div>`;
  }

  _roomTab(room) {
    const own = this._own(room.id);
    const area = this._hass.areas?.[room.id] || {};
    const places = hcRoomPlaces(room.type, hcRoomPlace(room.type, room.level));
    if (!places.includes(room.place)) places.push(room.place);
    const place = places.length > 1 ? `<div class="field"><span>${hcEsc(this._t("ed_place"))}</span><div class="choice">${places.map((p) => `<button data-do="place" data-room="${hcEsc(area.area_id)}" data-to="${p}" aria-pressed="${p === room.place}">${hcEsc(this._t(`place_${p}`))}</button>`).join("")}</div></div>` : "";
    const car = room.type === "garage" ? '<house-card-car-picker data-id="car"></house-card-car-picker>' : "";
    return `${place}<ha-form data-id="f-room"></ha-form>${car}<h4>${hcEsc(this._t("ed_when_open"))}</h4>${this._styles(own.style, "style")}<ha-form data-id="f-style"></ha-form>${own.style || own.scene ? `<button class="text" data-id="unstyle" data-do="style" data-to="">${hcIco("mdi:restore")}${hcEsc(this._t("ed_like_house"))}</button>` : ""}${this._roomSections(room)}<house-cards-editor data-id="cards"></house-cards-editor>`;
  }

  _styles(now, act) {
    return `<div class="styles">${HC_STYLES_OF.map((s) => `<button data-do="${act}" data-to="${s}" aria-pressed="${s === now}">${hcIco(HC_STYLE_ICONS[s])}<span>${hcEsc(this._t(`style_${s}`))}</span></button>`).join("")}</div>`;
  }

  _entities(room, tab, families) {
    const many = families.filter(([, list]) => list.length).length > 1;
    const parts = families.filter(([, list]) => list.length).map(([family, list]) => {
      const kinds = HC_KINDS_OF[family];
      const rows = list.map((c, i) => {
        const fix = hcFixOf(this._config, c.id);
        const [icon] = hcLook(family, c);
        const text = kinds ? (c.sort == null ? this._t("fan_none") : this._t(`${kinds.text}${c.sort}`)) : "";
        const known = hcModels(this._hass, this._config, room, family, c);
        const plugs = known?.plug && this._plugPictures();
        const model = plugs ? plugs.find((p) => p.value === fix.plug)?.label || this._t("solar_auto") : known?.read && this._modelName(known, c);
        const picture = model ? `<button class="link" data-do="${plugs ? "plug" : "model"}" data-entity="${hcEsc(c.id)}" data-family="${family}" aria-haspopup="dialog">${hcEsc(kinds ? this._t("ed_model", { name: model }) : model)} · ${hcEsc(this._t("ed_change"))}</button>` : "";
        const change = kinds ? `<button class="link" data-do="kind" data-entity="${hcEsc(c.id)}" data-family="${family}" aria-haspopup="dialog">${hcEsc(text)} · ${hcEsc(this._t("ed_change"))}</button>` : "";
        const fixed = (kinds && fix[kinds.key] !== undefined) || (plugs && fix.plug !== undefined) || (known?.read && (fix.picture ?? fix.finish) !== undefined) ? '<i class="dot"></i>' : "";
        // Those two have an order of their own in their cards
        const grip = list.length > 1 && family !== "measures" && family !== "safety" ? this._grip(c.title) : "";
        return `<div class="entity${fix.hidden ? " out" : ""}" data-drag="${family}" data-id="${hcEsc(c.id)}">${grip}<span class="ball">${hcIco(icon)}</span><div class="words"><b>${hcEsc(c.title)}</b>${change}${picture}${fixed}${family === "covers" ? this._windowOf(room, c.id) : ""}</div><span class="state">${hcEsc(fix.hidden ? this._t("ed_hidden") : c.state)}</span><button class="tool" data-do="${fix.hidden ? "unveil" : "veil"}" data-entity="${hcEsc(c.id)}" aria-label="${hcEsc(this._t(fix.hidden ? "ed_show" : "ed_leave_out", { name: c.title }))}">${hcIco(fix.hidden ? "mdi:eye-outline" : "mdi:eye-off-outline")}</button></div>`;
      });
      return `${many ? `<h4 data-id="h-${family}">${hcEsc(this._t(`fam_${family}`))}</h4>` : ""}<div class="group" data-id="e-${family}">${rows.join("")}</div>`;
    });
    const shown = families.filter(([, list]) => list.length).map(([family, list]) => {
      const choice = hcChoice(this._config, room, family);
      const group = HC_GROUPED.includes(family) && list.length > 1 ? `<label class="field"><span>${hcEsc(this._t(`ed_group_${family}`))}</span><input type="checkbox" data-do="group" data-family="${family}"${choice.group ? " checked" : ""}></label>` : "";
      return `${group}${family === "cameras" ? this._camerasForm(choice, list) : ""}<div class="field" data-id="c-${family}"><span>${hcEsc(this._t(`fam_${family}`))}</span><button class="pick" data-do="card" data-family="${family}" aria-haspopup="dialog">${hcEsc(this._cardName(family, choice.card))}${hcIco("mdi:chevron-down")}</button></div>`;
    });
    return `${parts.join("")}<ha-form data-id="f-add"></ha-form>${shown.length ? `<h4 data-id="h-shown">${hcEsc(this._t("ed_when_open"))}</h4>${shown.join("")}` : ""}`;
  }

  // Nothing to set on a line; a room with nothing but a baby monitor has fewer settings
  _camerasOf({ card }, list) {
    if (card === "lines" || card === "none") return null;
    return !card.startsWith("home-camera") && hcInstalled("baby-monitor") && list.every((c) => c.sort === "baby") ? "baby" : "room";
  }

  _camerasForm(choice, list) {
    return this._camerasOf(choice, list) ? '<ha-form data-id="f-cameras"></ha-form>' : "";
  }

  // The fields of the cameras of the open room, what it has set and what it has from the house
  _cameras() {
    const room = this._inventory.rooms.find((r) => r.id === this._room);
    const of = this._camerasOf(hcChoice(this._config, room, "cameras"), hcFamily(this._hass, this._inventory, room, "cameras")) || "room";
    const { cameras } = this._own(room.id);
    return { schema: hcCameraFields(of, (key) => this._t(key)), own: typeof cameras === "string" ? { card: cameras } : hcObject(cameras), below: { ...hcObject(this._config.cameras), recordings_admin_only: !!this._config.recordings_admin_only } };
  }

  // The window a cover is drawn on
  _windowOf(room, id) {
    const on = room.wall.find((o) => o.covers.some((c) => c.id === id));
    const name = on?.id && hcFamily(this._hass, this._inventory, room, "openings").find((o) => o.id === on.id)?.title;
    if (!on || !room.wall.some((o) => o.id)) return "";
    return `<button class="link" data-do="window" data-entity="${hcEsc(id)}" aria-haspopup="dialog">${hcIco("mdi:link-variant")}${hcEsc(name ? this._t("ed_covers", { name }) : this._t("ed_own_window"))}</button>`;
  }

  _cardName(family, card) {
    return hcMinis(family).find((m) => m.card === card)?.name || this._t(card === "lines" || card === "none" ? `card_${card}` : "solar_auto");
  }

  // The fields of Home Assistant in what was just written: they get their data once there
  _fields() {
    const info = this._infoFields();
    const room = this._inventory.rooms.find((r) => r.id === this._room);
    if (!room) return this._fill({ "f-info": info });
    const own = this._own(room.id);
    this._list.querySelector("house-card-car-picker")?.setup({ t: (key, vars) => this._t(key, vars), lang: this._lang, value: ccCarOf(own) });
    this._list.querySelector("house-cards-editor:not([data-of])")?.setup({ hass: this._hass, lovelace: this._lovelace, room: room.id, cards: hcList(own.cards), t: (key, vars) => this._t(key, vars) });
    const cameras = this._cameras();
    const sensor = (name) => ({ name, selector: { entity: { filter: { domain: "sensor", device_class: name } } } });
    const forms = {
      "f-room": [[{ name: "", type: "grid", schema: [{ name: "name", selector: { text: {} } }, { name: "floor", selector: { number: { min: -5, max: 50, mode: "box" } } }, sensor("temperature"), sensor("humidity")] }, { name: "character", selector: { select: { mode: "dropdown", options: [["auto", "solar_auto"], ...HC_LOOKS.map((look) => [look, `look_${look}`]), ["none", "card_none"]].map(([value, key]) => ({ value, label: this._t(key) })) } } }, { name: "tv", selector: { boolean: {} } }, ...(this._mapNames().length ? [{ name: "map_name", selector: { select: { mode: "dropdown", custom_value: true, options: this._mapNames() } } }] : [])], { ...own, character: own.character === false ? "none" : own.character || "auto", tv: own.tv ?? this._usualTv(room), map_name: hcList(own.map_name)[0] }],
      "f-style": [
        [...((own.style ?? this._config.card_style) === "scene" ? [{ name: "scene", selector: { select: { mode: "dropdown", options: [{ value: "auto", label: this._t("solar_auto") }, ...Object.values(HC_DRAWINGS).flat().map((value) => ({ value, label: this._t(`room_${value}`) }))] } } }] : []), { name: "room_card", selector: { boolean: {} } }],
        { scene: own.scene || "auto", room_card: own.card != null && own.card !== false },
      ],
      "f-cameras": [cameras.schema, hcCameraShown(cameras.below, cameras.own)],
      "f-add": [[{ name: "add", selector: { entity: {} } }], {}],
      "f-info": info,
    };
    this._fill(forms);
  }

  _fill(forms) {
    for (const el of this._list.querySelectorAll("ha-form")) {
      const [schema, data] = forms[el.dataset.id];
      el.hass = this._hass;
      const key = JSON.stringify([schema, data, this._words, this._room, this._config.entities]);
      if (el.hcKey === key) continue;
      el.hcKey = key;
      el.computeLabel = (s) => this._t(`ed_${s.name}`);
      if (el.dataset.id === "f-cameras") el.computeHelper = (s) => (HC_CAMERA_HELPED.has(s.name) ? this._t(`ed_${s.name}_helper`) : undefined);
      el.schema = schema;
      el.data = { ...data };
    }
  }

  // ── What a press does ──
  _do({ do: act, room, to, tab, entity, family, value }, el) {
    const id = room || this._room;
    switch (act) {
      case "room":
        this._room = this._room === id ? null : id;
        this._tab = "room";
        return this._render();
      case "tab":
        this._tab = tab;
        return this._render();
      case "up":
      case "down":
        return this._swap(id, act === "up" ? -1 : 1);
      case "hide":
        return this._send({ exclude: [...hcList(this._config.exclude), id] });
      case "show":
        return this._send({ exclude: hcList(this._config.exclude).filter((x) => x !== id), rooms: this._rooms(id, { hidden: undefined }) });
      case "reset":
        return this._send({ rooms: Object.fromEntries(Object.entries(this._config.rooms).map(([k, r]) => [k, hcWith(hcObject(r), { type: undefined, place: undefined, order: undefined })])) });
      case "place":
        return this._send({ rooms: this._rooms(id, { place: this._going(id) === to ? undefined : to }) });
      case "style":
        return this._send({ rooms: this._rooms(id, to ? { style: to } : { style: undefined, scene: undefined }) });
      case "group":
        return this._setFamily(family, { group: el.checked === (this._config[`group_${family}`] ?? true) ? undefined : el.checked });
      case "veil":
        return this._send({ entities: this._entity(entity, { hidden: true }) });
      case "unveil":
        return this._send({ entities: this._entity(entity, { hidden: undefined }) });
      case "unsection":
        return this._send({ rooms: this._rooms(id, Object.fromEntries(HC_ROOM_LAYOUT.map((k) => [k, undefined]))) });
      case "drawing":
        return this._drawings(id, el);
      case "kind":
        return this._kinds(entity, family, el);
      case "plug":
        return this._plugs(entity, family, el);
      case "model":
        return this._models(entity, family, el);
      case "window":
        return this._windows(entity, el);
      case "card":
        return this._cards(family, el);
      case "choose":
        this._choice.picked = value;
        return this._mark();
      case "dress":
        this._choice.style = value;
        return this._mark();
      case "close":
        return this._window.close();
      case "apply": {
        const { apply, picked, style } = this._choice;
        this._window.close();
        return apply(picked, style);
      }
    }
  }

  _form(form, value) {
    if (form === "f-info") {
      const { wero, wifi, city, fuels } = hcInfoConfig(this._config);
      return this._sendInfo({ city: value.city || (city === false ? false : undefined), calendars: value.calendars, lists: value.lists, fuels: value.fuels ?? fuels, wero: hcWith(hcObject(wero), { url: value.wero || undefined }), wifi: hcWith(hcObject(wifi), { ssid: value.wifi || undefined, password: value.wifi_password || undefined }) });
    }
    const id = this._room;
    if (form === "f-add") {
      if (value.add) this._add(value.add);
      return;
    }
    if (form === "f-cameras") {
      const { schema, own, below } = this._cameras();
      const cameras = hcCameraWritten(value, own, below, schema);
      return this._send({ rooms: this._rooms(id, { cameras: Object.keys(cameras).length ? cameras : undefined }) });
    }
    if (form === "f-room") {
      const usual = this._usualTv(this._inventory.rooms.find((r) => r.id === id));
      const tv = value.tv === usual ? undefined : value.tv;
      const character = { auto: undefined, none: false };
      return this._send({ rooms: this._rooms(id, { character: value.character in character ? character[value.character] : value.character, ...("map_name" in value && value.map_name !== hcList(this._own(id).map_name)[0] ? { map_name: value.map_name || undefined } : {}), ...Object.fromEntries(["name", "floor", "temperature", "humidity"].map((k) => [k, value[k] ?? undefined])), tv }) });
    }
    const { card } = this._own(id);
    const on = card != null && card !== false;
    this._send({ rooms: this._rooms(id, { scene: value.scene === "auto" ? undefined : value.scene, ...(value.room_card === on ? {} : { card: value.room_card || undefined }) }) });
  }

  // Is there a television in this room when nothing is set: one of Home Assistant, or the usual one
  _usualTv(room) {
    return hcHasTv(room.type, {}) || room.players.some((id) => hcIsTv(id, this._hass.states[id], this._inventory.fixes.get(id)));
  }

  // An entity of another room, or of none, or one the card did not know
  _add(entity) {
    const with1 = this._entity(entity, { room: this._room, hidden: undefined });
    const room = this._all({ ...this._config, entities: with1 }).rooms.find((r) => r.id === this._room);
    const found = HC_ROOM_TABS[this._tab].some((family) => hcFamily(this._hass, this._inventory, room, family).some((c) => c.id === entity));
    this._send({ entities: found ? with1 : this._entity(entity, { room: this._room, hidden: undefined, ...(this._tab === "devices" && entity.startsWith("switch.") ? { as: "plug" } : HC_ADDED[this._tab]) }) });
  }

  _rooms(id, more) {
    return { ...this._config.rooms, [id]: hcWith(this._own(id), more) };
  }

  _entity(id, more) {
    return { ...this._config.entities, [id]: hcWith(hcFixOf(this._config, id), more) };
  }

  _setFamily(family, more) {
    const own = this._own(this._room)[family];
    const next = hcWith(typeof own === "string" ? { card: own } : hcObject(own), more);
    this._send({ rooms: this._rooms(this._room, { [family]: Object.keys(next).length ? next : undefined }) });
  }

  // The config with these changes, without what is empty, for the editor to pass on
  _send(changes) {
    const config = { ...this._config, ...changes };
    for (const k of ["rooms", "entities"]) {
      if (!config[k]) continue;
      // What was written empty stays: a room named in YAML is drawn even without anything in it
      config[k] = Object.fromEntries(Object.entries(config[k]).filter(([id, v]) => v === "hidden" || Object.keys(hcObject(v)).length || JSON.stringify(v) === JSON.stringify(this._config[k]?.[id])).map(([id, v]) => [id, k === "entities" && v !== this._config[k]?.[id] && v?.hidden && Object.keys(v).length === 1 ? "hidden" : v]));
      if (!Object.keys(config[k]).length) delete config[k];
    }
    if (!hcList(config.exclude).length) delete config.exclude;
    for (const k of [...HC_ROOM_LAYOUT, "info"]) if (config[k] === undefined) delete config[k];
    this.dispatchEvent(new CustomEvent("rooms-changed", { detail: { config } }));
  }

  // Where a room goes by itself
  _going(id) {
    const room = this._inventory.rooms.find((r) => r.id === id);
    return hcRoomPlace(room.type, room.level);
  }

  // The rooms of a floor in their new order
  _reorder(ids) {
    const rooms = { ...this._config.rooms };
    ids.forEach((id, i) => {
      rooms[id] = { ...hcObject(rooms[id]), order: i + 1 };
    });
    this._send({ rooms });
  }

  _swap(id, by) {
    const ids = this._groups().find((g) => g.rooms.some((r) => r.id === id)).rooms.map((r) => r.id);
    const at = ids.indexOf(id);
    [ids[at], ids[at + by]] = [ids[at + by], ids[at]];
    this._reorder(ids);
  }

  // The rows of a list in their new order: rooms, sections of the house or of the room open, entities of a family of it
  _moved(ids, kind) {
    if (kind === "room") return this._reorder(ids);
    if (kind === "info") return this._sendInfo({ order: ids.join() === Object.keys(HC_INFO).join() ? undefined : ids });
    if (kind !== "house" && kind !== "section") {
      const entities = { ...this._config.entities };
      ids.forEach((id, i) => {
        entities[id] = { ...hcFixOf(this._config, id), order: i + 1 };
      });
      return this._send({ entities });
    }
    const room = kind === "section" ? this._room : undefined;
    // Those the room does not show keep their place
    const left = [...ids];
    this._layOut(room, { card_order: hcCardOrder(this._config, room).map((id) => (ids.includes(id) ? left.shift() : id)) });
  }

  _unfold(room, id, to) {
    const now = Object.fromEntries(Object.keys(HC_CARD_FAMILY).map((x) => [x, hcUnfold(this._config, room, x)]));
    this._layOut(room, { unfold: { ...now, [id]: to === "auto" ? to : to === "true" } });
  }

  // Only what differs is written: from the house for a room, from the card for the house. The names of before 1.12 go
  _layOut(room, { card_order: order = hcCardOrder(this._config, room), unfold = Object.fromEntries(Object.keys(HC_CARD_FAMILY).map((x) => [x, hcUnfold(this._config, room, x)])) }) {
    const above = room ? this._config : {};
    const own = Object.entries(unfold).filter(([x, v]) => v !== hcUnfold(above, undefined, x));
    const next = {
      section_order: undefined,
      open_sections: undefined,
      card_order: order.join() === hcCardOrder(above).join() ? undefined : order,
      unfold: own.length ? Object.fromEntries(own) : undefined,
    };
    this._send(room ? { rooms: this._rooms(room, next) } : next);
  }

  // ── The windows ──
  _ask(el, title, body, choice) {
    this._back = el;
    this._choice = choice;
    // The same window again: without what was looked for the last time
    this._window.hcHtml = null;
    hcFill(this._window, `<div class="head"><h2>${hcEsc(title)}</h2><button class="tool" data-do="close" aria-label="${hcEsc(this._t("ed_close"))}">${hcIco("mdi:close")}</button></div>${body}<div class="foot"><button class="plain" data-do="close">${hcEsc(this._t("ed_cancel"))}</button><button class="plain main" data-do="apply">${hcEsc(this._t("ed_apply"))}</button></div>`);
    const search = this._window.querySelector(".search");
    if (search) search.value = "";
    this._mark();
    this._window.showModal();
    this._window.querySelector('[data-do="choose"][aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
  }

  _mark() {
    for (const b of this._window.querySelectorAll("[data-value]")) b.setAttribute("aria-pressed", String(b.dataset.value === (b.dataset.do === "dress" ? this._choice.style : this._choice.picked)));
    this._choice.marked?.();
  }

  _auto(text, icon = "mdi:auto-fix") {
    return this._wide("", icon, this._t("solar_auto"), text);
  }

  _wide(value, icon, name, text, off = false) {
    return `<button class="wide" data-do="choose" data-value="${hcEsc(value)}"${off ? " disabled" : ""}>${hcIco(icon)}<span><b>${hcEsc(name)}</b>${text ? `<small>${hcEsc(text)}</small>` : ""}</span></button>`;
  }

  _drawings(id, el) {
    const area = this._hass.areas[id];
    const night = !!this._hass.themes?.darkMode;
    const tile = (kind) => `<button class="tile" data-do="choose" data-value="${kind}"><img alt="" src="${hcRoomPicture({ type: kind, w: 160, h: 96, night, lamps: [{ k: "ceiling", b: 1 }] })}"><span>${hcEsc(this._t(`room_${kind}`))}</span></button>`;
    const body = `<input class="search" type="search" placeholder="${hcEsc(this._t("ed_search"))}" aria-label="${hcEsc(this._t("ed_search"))}"><div class="body">${this._auto(this._t("ed_told", { kind: this._t(`room_${hcRoomType(area)}`) }))}${Object.entries(HC_DRAWINGS).map(([group, kinds]) => `<div class="family"><h3>${hcEsc(this._t(`draw_${group}`))}</h3><div class="tiles pictures">${kinds.map(tile).join("")}</div></div>`).join("")}<p class="nothing" hidden>${hcEsc(this._t("ed_none"))}</p></div>`;
    this._ask(el, this._t("ed_pick", { name: this._own(id).name || area.name }), body, { picked: this._own(id).type || "", apply: (type) => this._send({ rooms: this._rooms(id, { type }) }) });
  }

  _search(text) {
    const wanted = hcPlain(text.trim());
    let any = false;
    for (const family of this._window.querySelectorAll(".family")) {
      const tiles = [...family.querySelectorAll(".tile")];
      for (const b of tiles) b.hidden = !hcPlain(`${family.firstElementChild.textContent} ${b.textContent}`).includes(wanted);
      family.hidden = tiles.every((b) => b.hidden);
      any ||= !family.hidden;
    }
    this._window.querySelector(".nothing").hidden = any;
  }

  // The drawings of the Power Device card, which draws the plugs of a room: none without it, or before its version 1.18
  _plugPictures() {
    const language = this._hass.locale?.language || this._hass.language;
    const night = !!this._hass.themes?.darkMode;
    const key = `${language}${night}`;
    if (this._pluggedAt !== key || !this._plugged) {
      this._pluggedAt = key;
      this._plugged = hcPlugPictures(language, night);
    }
    return this._plugged;
  }

  _held(entity, family) {
    const room = this._inventory.rooms.find((r) => r.id === this._room);
    return { room, c: hcFamily(this._hass, this._inventory, room, family).find((x) => x.id === entity) };
  }

  // What the card of a device says of its models: read when one is set, or its window opened, then kept
  _read({ read, project }, c) {
    const language = this._config.language || this._hass.locale?.language || this._hass.language;
    const key = JSON.stringify([project, c.id, c.sort, language, !!this._hass.themes?.darkMode]);
    this._modelled ||= new Map();
    if (!this._modelled.has(key)) this._modelled.set(key, read(language));
    return this._modelled.get(key);
  }

  _modelName(known, c) {
    if (!c.picture && !c.finish) return this._t("solar_auto");
    const { models, colours } = this._read(known, c);
    const label = (list, value) => value && (list.find((x) => x.value === value)?.label || value);
    return [label(models, c.picture), label(colours, c.finish)].filter(Boolean).join(" · ");
  }

  // The drawings of its card, each in a shadow root: their styles are those of another project
  _models(entity, family, el) {
    const { room, c } = this._held(entity, family);
    const { auto, styles, models, colours } = this._read(hcModels(this._hass, this._config, room, family, c), c);
    const tile = (act) => ({ value, label }) => `<button class="tile" data-id="${hcEsc(`${act}-${entity}-${value}`)}" data-do="${act}" data-value="${hcEsc(value)}">${value ? '<span class="art model"></span>' : hcIco("mdi:auto-fix")}<span>${hcEsc(label)}</span></button>`;
    const search = `<input class="search" type="search" placeholder="${hcEsc(this._t("ed_search"))}" aria-label="${hcEsc(this._t("ed_search"))}">`;
    const colour = colours.length ? `<h3>${hcEsc(this._t("ed_finish"))}</h3><div class="tiles pictures">${[{ value: "", label: this._t("solar_auto") }, ...colours].map(tile("dress")).join("")}</div>` : "";
    const body = `${search}<div class="body">${this._auto(auto ? this._t("ed_told", { kind: auto }) : "")}${colour}<div class="family"><h3 hidden></h3><div class="tiles pictures">${models.map(tile("choose")).join("")}</div></div><p class="nothing" hidden>${hcEsc(this._t("ed_none"))}</p></div>`;
    this._ask(el, this._t("ed_pick", { name: c.title }), body, {
      picked: c.picture || "",
      style: c.finish || "",
      apply: (picture, finish) => this._send({ entities: this._entity(entity, { picture, finish }) }),
    });
    const arts = [...colours, ...models].map((x) => x.art);
    this._window.querySelectorAll(".model").forEach((box, i) => {
      (box.shadowRoot || box.attachShadow({ mode: "open" })).innerHTML = `<style>${styles}${HC_MODEL_STYLES}</style><div class="fit">${arts[i]}</div>`;
    });
  }

  _plugs(entity, family, el) {
    const { c } = this._held(entity, family);
    const tile = ({ value, label, art }) => `<button class="tile" data-do="choose" data-value="${hcEsc(value)}"><span class="art">${art}</span><span>${hcEsc(label)}</span></button>`;
    const body = `<input class="search" type="search" placeholder="${hcEsc(this._t("ed_search"))}" aria-label="${hcEsc(this._t("ed_search"))}"><div class="body">${this._auto("")}<div class="family"><h3 hidden></h3><div class="tiles pictures">${this._plugPictures().map(tile).join("")}</div></div><p class="nothing" hidden>${hcEsc(this._t("ed_none"))}</p></div>`;
    this._ask(el, this._t("ed_pick", { name: c.title }), body, { picked: hcFixOf(this._config, entity).plug || "", apply: (plug) => this._send({ entities: this._entity(entity, { plug }) }) });
  }

  // The kind of an opening, of a lamp, of a fan, of an appliance
  _kinds(entity, family, el) {
    const { key, text, groups } = HC_KINDS_OF[family];
    const find = (inventory) => {
      const room = inventory.rooms.find((r) => r.id === this._room);
      for (const f of Object.values(HC_ROOM_TABS).flat()) {
        const c = room && HC_KINDS_OF[f] && hcFamily(this._hass, inventory, room, f).find((x) => x.id === entity);
        if (c) return { c, f };
      }
      return null;
    };
    const { c } = find(this._inventory);
    const guess = find(this._all({ ...this._config, entities: this._entity(entity, { [key]: undefined }) }));
    const told = guess && guess.c.sort != null ? this._t("ed_told", { kind: this._t(`${HC_KINDS_OF[guess.f].text}${guess.c.sort}`) }) : "";
    const tile = (kind) => {
      const f = HA_COVERINGS.includes(kind) ? "covers" : family === "covers" ? "openings" : family;
      const st = { state: "off", attributes: { device_class: kind } };
      return `<button class="tile" data-do="choose" data-value="${kind}">${hcIco(family === "lights" ? HC_LAMP_LOOKS[kind] : hcLook(f, { sort: kind, id: "", st, on: false })[0])}<span>${hcEsc(this._t(`${text}${kind}`))}</span></button>`;
    };
    const body = `<div class="body">${this._auto(told)}${Object.entries(groups).map(([group, kinds]) => `${group ? `<h3>${hcEsc(this._t(group === "covers" ? "fam_covers" : `kinds_${group}`))}</h3>` : ""}<div class="tiles">${kinds.map(tile).join("")}</div>`).join("")}</div>`;
    this._ask(el, this._t("ed_kind_of", { name: c.title }), body, { picked: hcFixOf(this._config, entity)[key] || "", apply: (kind) => this._send({ entities: this._entity(entity, { [key]: kind }) }) });
  }

  _windows(entity, el) {
    const room = this._inventory.rooms.find((r) => r.id === this._room);
    const glazed = new Set(room.wall.filter((o) => o.id && HC_OPENING_KINDS.windows.includes(o.t)).map((o) => o.id));
    const list = hcFamily(this._hass, this._inventory, room, "openings").filter((o) => glazed.has(o.id));
    const c = hcFamily(this._hass, this._inventory, room, "covers").find((x) => x.id === entity);
    const { window: now } = hcFixOf(this._config, entity);
    const body = `<div class="body">${this._auto("")}${list.map((o) => this._wide(o.id, hcLook("openings", o)[0], o.title, this._t(`op_${o.sort}`))).join("")}${this._wide("own", "mdi:window-closed-variant", this._t("ed_own_window"), "")}</div>`;
    this._ask(el, this._t("ed_window_of", { name: c.title }), body, { picked: now === false ? "own" : now || "", apply: (id) => this._send({ entities: this._entity(entity, { window: id === "own" ? false : id }) }) });
  }

  // The card of a family, and its style
  _cards(family, el) {
    const room = this._inventory.rooms.find((r) => r.id === this._room);
    const own = this._own(this._room)[family];
    const set = typeof own === "string" ? { card: own } : hcObject(own);
    const { style } = hcChoice({ ...this._config, rooms: this._rooms(this._room, { [family]: undefined }) }, room, family);
    const minis = hcMinis(family);
    const one = (m) => this._wide(m.card, hcInstalled(m.card) ? "mdi:card-outline" : "mdi:tray-arrow-down", m.name, this._t(hcInstalled(m.card) ? "ed_installed" : "ed_not_installed"), !hcInstalled(m.card));
    const dress = [["", "mdi:cog-outline", this._t("solar_auto")], ...HC_STYLES_OF.map((s) => [s, HC_STYLE_ICONS[s], this._t(`style_${s}`)])];
    const body = `<div class="body">${this._auto("")}${minis.map(one).join("")}${this._wide("lines", "mdi:format-list-bulleted", this._t("card_lines"), "")}${this._wide("none", "mdi:eye-off-outline", this._t("card_none"), "")}<h3>${hcEsc(this._t("ed_card_style"))}</h3><div class="styles four">${dress.map(([s, icon, name]) => `<button data-do="dress" data-value="${s}">${hcIco(icon)}<span>${hcEsc(name)}</span></button>`).join("")}</div><p class="note warn" hidden>${hcIco("mdi:information-outline")}<span>${hcEsc(this._t("ed_unsupported"))}</span></p></div>`;
    this._ask(el, this._t(`fam_${family}`), body, {
      picked: set.card && set.card !== "auto" ? set.card : "",
      style: set.style || "",
      marked: () => {
        const { picked, style: chosen } = this._choice;
        const used = minis.filter((m) => hcInstalled(m.card) && (!picked || m.card === picked));
        this._window.querySelector(".warn").hidden = !used.length || used.some((m) => hcCan(m, chosen || style));
      },
      apply: (card, chosen) => this._setFamily(family, { card, style: chosen }),
    });
  }
}
const HC_LAMP_LOOKS = { ceiling: "mdi:ceiling-light", pendant: "mdi:lightbulb-outline", spot: "mdi:light-recessed", floor: "mdi:floor-lamp", table: "mdi:lamp", desk: "mdi:desk-lamp", wall: "mdi:wall-sconce", strip: "mdi:led-strip-variant", string: "mdi:string-lights", outdoor: "mdi:outdoor-lamp" };
