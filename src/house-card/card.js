// ── The card ──
import { hcFace, HC_LOOKS } from "./people.js";
import { HC_I18N } from "./i18n/hc-i18n.js";
import { HC_STYLES } from "./styles.js";
import { hcCall, hcEsc, hcLang, hcList, hcMoreInfo, hcName, hcPluralKey, hcT } from "./helpers.js";
import { hcDetail } from "./families.js";
import { hcChanged, hcInventory, hcRead } from "./model.js";
import { hcGlassed } from "./opening-kinds.js";
import { hcFill, hcFillParts } from "./redraw.js";
import { HA_TURNING } from "../house-art/fans.js";
import { HA_LOOKS } from "../house-art/looks.js";
import { ccCarKey } from "./catalogue.js";
import { hcLayout } from "./layout.js";
import { HC_GLAZED } from "./room-types.js";
import { hcBell, hcViewBar, hcViewList } from "./view-parts.js";
import { hcCable, hcCamera, hcHouseOver, hcYardOver } from "./signs-art.js";
import { HcFeeds } from "./feeds.js";
import { HC_VIEWS, hcViewRead } from "./views.js";
import { hcOutsidePicture, hcRoomPicture, hcShellPicture, hcYardPicture } from "./pictures.js";

const HC_DEFAULTS = { open_after: 10, show_people: true, show_actions: true, show_lists: true, illustration_theme: "auto", house_style: "juju35", card_style: "none", group_lights: true, group_covers: true, use_cards: true };
// From this width the lists stand beside the house. Below the second one they go back under it: between the two nothing
// moves, or a scrollbar coming and going would switch the layout for ever.
const HC_WIDE = 900;
const HC_NARROW = 870;
// On a wide screen: the part of the house in the width (the columns of `.body`), the height of its header and of the bar of the views
const HC_HOME = 1.62 / 2.62;
const HC_BARS = 134;
const HC_MINUTE = 60000;
const HC_SECOND = 1000;
const HC_UNDER = { script: "turn_on", scene: "turn_on", button: "press", input_button: "press", automation: "trigger" };
// Setting `hidden` writes the attribute again even when nothing changes
const hcHide = (el, hidden) => {
  if (el.hidden !== hidden) el.hidden = hidden;
};
const hcIcon = (name) => `<ha-icon icon="${hcEsc(name)}"></ha-icon>`;

export class HouseCard extends HTMLElement {
  static i18n = HC_I18N;
  static tag = "house-card";
  static defaults = HC_DEFAULTS;
  static anchored = globalThis.CSS?.supports?.("overflow-anchor", "auto") ?? true;

  static getStubConfig() {
    return {};
  }

  static getConfigElement() {
    // biome-ignore lint/complexity/noThisInStatic: the mini card opens its own editor.
    return document.createElement(`${this.tag}-editor`);
  }

  setConfig(config) {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    this._config = { ...HC_DEFAULTS, ...config };
    this._inventory = null;
    this._shown = null;
    if (!this.shadowRoot) this._attach();
    this._render();
  }

  set hass(hass) {
    const before = this._hass;
    this._hass = hass;
    this._follow(before);
    if (this._stale(before)) this._render();
  }

  get hass() {
    return this._hass;
  }

  // Is there anything to draw again? Most updates are about entities the card does not show.
  _stale(before) {
    const h = this._hass;
    if (!this._config || !h) return false;
    if (!before || !this._inventory) return true;
    if (["entities", "devices", "areas", "floors", "panels"].some((k) => before[k] !== h[k])) {
      this._inventory = null;
      return true;
    }
    const what = hcChanged(this._inventory, before.states, h.states, this._view);
    if (what === "inventory") this._inventory = null;
    return !!what || before.locale !== h.locale || before.language !== h.language || before.themes !== h.themes || before.formatEntityState !== h.formatEntityState;
  }

  // The shadow root and its listeners, once: they read what the card shows at the time of the click.
  _attach() {
    // A car of the catalogue is there: the same function every time, drawn again once
    this._redraw = () => {
      this._shown = null;
      this._render();
    };
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${HC_STYLES}</style><ha-card></ha-card>`;
    this._frame = root.querySelector("ha-card");
    root.addEventListener("click", (ev) => {
      const el = ev.target.closest?.("[data-act]");
      if (!el || !root.contains(el) || el.disabled) return;
      // The link to a project: another tab when the visitor asks for it
      if (el.dataset.act === "goto") return this._goto(ev, el.getAttribute("href"));
      this._act(el.dataset.act, el.dataset);
    });
    if (typeof ResizeObserver === "function") {
      this._sizes = new ResizeObserver((entries) => this._sized(entries.at(-1).contentRect.width));
      if (this.isConnected) this._sizes.observe(this);
    }
  }

  connectedCallback() {
    this._sizes?.observe(this);
    this._onResize ||= () => this._sized(this.clientWidth);
    globalThis.addEventListener?.("resize", this._onResize);
    this._render();
  }

  // Left: the timer stops, and the card comes back on the house.
  disconnectedCallback() {
    this._sizes?.disconnect();
    globalThis.removeEventListener?.("resize", this._onResize);
    clearInterval(this._timer);
    this._timer = null;
    this._feeds?.follow(null);
    this._view = null;
    if (this._open) this._show(null);
  }

  _sized(width) {
    const wide = width >= (this._wide ? HC_NARROW : HC_WIDE);
    if (!width) return;
    const was = [!!this._wide, !!this._short].join();
    this._wide = wide;
    this._short = this._tooTall(width);
    if (was === [this._wide, this._short].join()) return;
    // Drawn in the next frame: drawn at once, the new height would call the observer again (Safari says so)
    requestAnimationFrame(() => this.isConnected && this._render());
  }

  // A building whose other floors would push the bottom of the card out of the screen is drawn without them. From the top of
  // the page when the card is on its first screen, else from under the bar of Home Assistant.
  _tooTall(width) {
    if (!this._wide || this._look !== "apartment" || !this._inventory) return false;
    const { plan, yards } = this._plan("wide");
    if (!plan) return false;
    const home = width * HC_HOME;
    const tall = home / plan.ratio + yards.reduce((sum, { w, h }) => sum + (home * h) / w, 0) + HC_BARS;
    const top = this.getBoundingClientRect().top + (globalThis.scrollY || 0);
    return tall > innerHeight - (top > 0 && top < innerHeight / 2 ? top : 56);
  }

  // The times gone by ("38 min") move on by themselves, each minute, only while one is shown or about to be.
  _clock() {
    const wanted = !!this._model?.timed && this.isConnected !== false;
    if (wanted === !!this._timer) return;
    clearInterval(this._timer);
    this._timer = wanted ? setInterval(() => this._render(), HC_MINUTE) : null;
  }

  _t(key, vars) {
    return hcT(HC_I18N, this._lang, key, vars);
  }

  _tn(base, n) {
    return this._t(hcPluralKey(HC_I18N, this._lang, base, n), { n });
  }

  get _night() {
    const forced = this._config.illustration_theme;
    return forced === "night" || (forced !== "day" && this._dark);
  }

  // The kind of house
  get _look() {
    return HA_LOOKS.includes(this._config.house_style) ? this._config.house_style : HA_LOOKS[0];
  }

  // The weather outside, null under a clear sky
  get _sky() {
    return this._model?.weather?.sky ?? null;
  }

  get _dark() {
    return !!this._hass.themes?.darkMode;
  }

  _mode() {
    return this._wide ? "wide" : "narrow";
  }

  _render() {
    const h = this._hass;
    if (!this._config || !h?.states) return;
    if (!this._drawn) {
      // The first drawing waits for the page, and so for the width of the card: Home Assistant gives the states before,
      // and the house would be drawn once for a phone, then again for a wide screen
      if (!this.isConnected) return;
      this._wide = this.clientWidth >= HC_WIDE;
    }
    this._lang = hcLang(HC_I18N, h, this._config);
    if (!this._inventory) {
      this._inventory = hcInventory(h, this._config);
      this._shown = null;
      this._layouts = {};
      this._short = this._tooTall(this.clientWidth);
    }
    const t = (key, vars) => this._t(key, vars);
    const { family } = this._inventory.views.found || {};
    if (family) {
      this._feeds ||= new HcFeeds(() => this.isConnected && this._render());
      this._feeds.know(h);
    }
    this._inventory.family = family && this._feeds.familyIds;
    this._model = hcRead(h, this._inventory, this._config, { lang: this._lang, t, now: Date.now(), family: family && this._feeds.family });
    if (this._open && !this._model.rooms.some((r) => r.id === this._open)) this._open = null;
    if (this._view && !this._inventory.views.found?.[this._view]) this._view = null;
    const now = Date.now();
    this._model.view = this._view ? hcViewRead(this._view, h, this._inventory, { m: this._model, lang: this._lang, t, tn: (base, n) => this._tn(base, n), now, feed: this._feeds?.read(this._view) }) : null;
    this._model.timed ||= !!this._model.view?.timed;
    this._listen(t, now);
    this._model.own = this._own().map((a) => a.name || (a.entity ? hcName(h.states[a.entity], a.entity) : a.action));
    this._model.detail = this._open ? this._detail(t) : null;
    // Nothing to write when all that is shown is the same
    const shown = JSON.stringify([this._model, this._lang, this._wide, this._short, this._open, this._dark, this._night, this._kind]);
    if (shown !== this._shown) {
      this._shown = shown;
      this._skeleton();
      this._draw();
    }
    this._clock();
  }

  // What the view follows, only while it is shown
  _listen(t, now) {
    if (!this._view && !this._feeds) return;
    this._feeds ||= new HcFeeds(() => this.isConnected && this._render());
    const degrees = (test) => this._inventory.rooms.filter(test).flatMap((r) => r.temperatures.slice(0, 1));
    this._feeds.follow(this._view, this._hass, { t, now, lang: this._lang, inside: degrees((r) => r.place === "house" && r.type !== "garage"), outside: degrees((r) => r.place === "outside") });
  }

  _parts() {
    return '<div class="body"><div class="home"><div class="head"></div><div class="scene"></div><div class="views"></div></div><div class="side"><div class="people"></div><div class="actions"></div><div class="lists"></div><div class="sheet"><div class="about"></div><div class="cards"></div><div class="lines"></div></div></div></div>';
  }

  // The parts of the card are written once, and again when the mini card unfolds (`_kind`), always in the same <ha-card>:
  // a new one is empty for an instant, and the page, shorter, would move up.
  _skeleton() {
    const kind = this._kind ?? "full";
    if (this._drawn === kind) return;
    this._drawn = kind;
    this._frame.innerHTML = this._parts();
    this._framed = null;
    this._el = Object.fromEntries(["head", "scene", "views", "people", "actions", "lists", "sheet", "about", "cards", "lines", "mini"].map((k) => [k, this.shadowRoot.querySelector(`.${k}`)]));
  }

  _classes(extra = "") {
    const name = `${this._dark ? "dark " : ""}${this._night ? "night " : ""}${this._wide ? "wide " : ""}${this._sky ? `sky-${this._sky} ` : ""}${extra}`.trim();
    if (this._frame.className !== name) this._frame.className = name;
  }

  _draw() {
    const m = this._model;
    const c = this._config;
    const el = this._el;
    this._classes([this._open && "roomed", m.view && "viewed"].filter(Boolean).join(" "));
    const bar = hcViewBar(Object.keys(this._inventory.views.found || {}), this._view ?? "home", { counts: m.counts, t: (key) => this._t(key) });
    hcFill(el.views, bar);
    hcHide(el.views, !bar);
    el.head.classList.toggle("folds", this._kind === "full");
    hcFill(el.head, this._head(m));
    this._scene(m);
    hcFill(el.people, m.people.map((p) => this._person(p)).join(""));
    hcHide(el.people, !m.people.length);
    hcFill(el.actions, c.show_actions === false ? "" : this._actions(m));
    hcHide(el.actions, c.show_actions === false);
    const room = this._open && m.rooms.find((r) => r.id === this._open);
    this._steady(el.lists, room || (c.show_lists === false && !m.view) ? "" : this._lists(m));
    hcFill(el.about, room ? this._about(m, room) : "");
    hcFill(el.lines, room ? this._lines(m.detail) : "");
    hcHide(el.sheet, !room);
    this._mount(room);
  }

  // A line of the lists comes or goes while the page is read under the card: what is read must not move. Browsers hold it
  // themselves (overflow-anchor), but not every Safari: there the page is moved by as much, when the card is above it.
  _steady(el, html) {
    if (HouseCard.anchored || el.hcHtml === html || this.getBoundingClientRect().bottom > 0) return hcFill(el, html);
    const before = this.offsetHeight;
    hcFill(el, html);
    const moved = this.offsetHeight - before;
    if (moved) window.scrollBy(0, moved);
  }

  _status(m) {
    const n = m.see.length;
    return { level: n ? (m.see[0].level === "red" ? "red" : "amber") : "green", text: n ? this._tn("to_see_to", n) : this._t("all_clear") };
  }

  _home(m) {
    return m.people.length ? this._t("home_count", { n: m.people.filter((p) => p.home).length, total: m.people.length }) : null;
  }

  _head(m) {
    const bell = this._inventory.views.found?.notify ? hcBell(this._view, { counts: m.counts, t: (key) => this._t(key) }) : "";
    if (m.view) {
      const { id, pill, under } = m.view;
      return `<span class="badge ${pill?.level ?? "grey"}">${hcIcon(HC_VIEWS[id].icon)}</span><div class="titles"><div class="line"><span class="title">${hcEsc(this._t(`view_${id}`))}</span>${pill?.text ? `<span class="pill ${pill.level}">${hcEsc(pill.text)}</span>` : ""}</div><div class="under"><span>${hcEsc(under)}</span></div></div>${bell}`;
    }
    const s = this._status(m);
    const { weather } = m;
    const out = weather?.temp ? `<span title="${hcEsc(weather.text)}">${hcIcon(weather.icon)}${hcEsc(weather.temp)}</span>` : "";
    const inside = m.temp ? `<span>${hcIcon("mdi:home-thermometer-outline")}${hcEsc(m.temp)}</span>` : "";
    const home = this._home(m);
    return `<span class="badge ${s.level}">${hcIcon("mdi:home-variant")}</span><div class="titles"><div class="line"><span class="title">${hcEsc(this._config.title || this._t("title"))}</span><span class="pill ${s.level}">${hcEsc(s.text)}</span></div><div class="under">${out}${inside}${home ? `<span>${hcIcon("mdi:account")}${hcEsc(home)}</span>` : ""}${m.signs.alarm ? `<span title="${hcEsc(m.signs.alarm.text)}">${hcIcon({ red: "mdi:alarm-light", grey: "mdi:shield-off-outline" }[m.signs.alarm.level] || "mdi:shield-lock")}${this._wide ? hcEsc(m.signs.alarm.text) : ""}</span>` : ""}</div></div>${bell}`;
  }

  // ── The house ──
  _plan(mode, short = false) {
    return (this._layouts[short ? "short" : mode] ||= hcLayout(this._inventory.rooms, mode, this._look, short));
  }

  _picture(room, pw, ph, outside, low = 0) {
    const { type, lamps, openings } = room;
    // An opening drawn open in its wall needs no other sign
    const fx = openings.some((o) => o.open) && ["window", "door", "garage"].includes(room.fx?.kind) ? null : room.fx;
    // `low`: the lamps hang under the name of the room, written at the top of its picture
    const car = room.parked?.how === "away" ? "" : room.car ? ccCarKey(room.car, this._redraw) : undefined;
    const look = { type, ...(car !== undefined && { car }), w: pw, h: ph, lamps, low, night: this._night, fx, weather: HC_GLAZED.has(type) || openings.some((o) => o.open || hcGlassed(o.t)) ? this._sky : null };
    return outside ? hcOutsidePicture(look) : hcRoomPicture({ ...look, heat: room.heat, openings, tv: room.tv, gear: room.gear, fans: room.fans, ...(room.fans.some((f) => f.on && HA_TURNING.has(f.k)) && globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? { still: true } : {}) });
  }

  _shell(plan, m) {
    const loft = plan.places.find((p) => p.loft);
    const kept = loft && m.rooms.find((r) => r.id === loft.id);
    return hcShellPicture(plan, { loft: kept ? { lamps: kept.lamps, fx: kept.fx } : null, night: this._night, solar: this._inventory.solar, weather: this._sky });
  }

  // The house and the rows outside are laid out once per plan, then filled room by room.
  _scene(m) {
    const { plan, yards } = this._plan(this._mode(), this._wide && this._short);
    const by = new Map(m.rooms.map((r) => [r.id, r]));
    const frame = plan || yards.length ? `${plan ? `<div class="house" style="aspect-ratio:${plan.ratio.toFixed(4)}"></div>` : ""}${yards.map(({ w, h }) => `<div class="yard" style="aspect-ratio:${w}/${h}"></div>`).join("")}` : `<div class="empty">${hcEsc(this._t("no_rooms"))}</div>`;
    if (this._framed !== frame) {
      this._framed = frame;
      this._el.scene.innerHTML = frame;
    }
    const shell = (src) => `<img class="shell" alt="" src="${src}">`;
    const boxes = [...this._el.scene.children];
    if (plan) hcFillParts(boxes.shift(), [shell(this._shell(plan, m)), ...plan.places.map((p) => this._room(m, by.get(p.id), p)), hcHouseOver(plan, { signs: m.signs, view: m.view, solar: this._inventory.solar, yard: !!yards.length }), this._coming(m, !yards.length)]);
    yards.forEach(({ w, h, ids }, i) => {
      const width = 100 / ids.length;
      hcFillParts(boxes[i], [shell(hcYardPicture({ count: ids.length, w, h, night: this._night, weather: this._sky })), ...ids.map((id, k) => this._room(m, by.get(id), { yard: true, left: k * width, top: 0, width, height: 100, pw: Math.round(w / ids.length), ph: h })), hcYardOver({ w, h }, i ? { bins: [] } : m.signs), this._coming(m, !i)]);
    });
  }

  // Those away, on their way or not: outside, in the view of the family. On a phone in the first row under the house.
  _coming(m, here) {
    const list = here ? m.people.filter((p) => m.view?.coming?.includes(p.id)) : [];
    return `<div class="coming"${list.length ? "" : " hidden"}>${list.map((p) => `<span>${this._face(p)}<span><b>${hcEsc(p.name)}</b>${hcEsc(p.place)}</span></span>`).join("")}</div>`;
  }

  // What a room says: of the house, or of the view shown.
  _says(m, r) {
    if (m.view) {
      const s = m.view.says[r.id] || {};
      return { alert: s.alert && { level: s.level, text: s.alert, short: s.alert }, value: s.value ?? (m.view.id === "comfort" ? r.temp : null), level: s.level, chip: s.chip, wash: s.wash };
    }
    const { parked } = r;
    const car = parked && !r.chip && (parked.battery || parked.how === "away") ? { level: { charging: "green", away: "blue" }[parked.how] || "grey", icon: { charging: "mdi:ev-station", away: "mdi:car-arrow-right" }[parked.how] || "mdi:car", text: parked.how === "away" ? this._t("car_away") : parked.battery } : null;
    return { alert: r.alert, value: r.temp, chip: r.chip || car };
  }

  _room(m, r, p) {
    const says = this._says(m, r);
    const here = m.view && !["family", "security"].includes(m.view.id) ? [] : m.people.filter((q) => q.room === r.id);
    const label = [r.name, says.value, says.alert?.text, says.chip?.text, r.lit.length ? this._tn("lights_on", r.lit.length) : "", ...here.map((q) => q.name)].filter(Boolean).join(", ");
    const at = [p.left, p.top, p.width, p.height].map((v) => v.toFixed(3));
    const { alert, chip } = says;
    const cable = r.parked?.how === "charging" && !p.loft && !p.yard ? hcCable(r.type, p.pw, p.ph, r.openings) : "";
    const camera = p.yard && m.view?.says[r.id]?.camera ? hcCamera(p.pw, p.ph, says.chip?.level === "red") : "";
    return `<button class="room${p.loft ? " loft" : ""}${alert ? ` at-${alert.level}` : ""}" data-id="${hcEsc(r.id)}" data-act="room" aria-expanded="${this._open === r.id}" aria-label="${hcEsc(label)}" style="left:${at[0]}%;top:${at[1]}%;width:${at[2]}%;height:${at[3]}%">${p.loft ? "" : `<img alt="" src="${this._picture(r, p.pw, p.ph, p.yard, 0.3)}">`}${says.wash && !p.loft && !p.yard ? `<span class="wash ${says.wash}"></span>` : ""}${cable}${camera}<span class="tag ${alert?.level ?? says.level ?? ""}"><span class="what"><span>${hcEsc(r.name)}</span>${says.value ? `<i${says.level && !alert ? ' class="said"' : ""}>${hcEsc(says.value)}</i>` : ""}</span>${alert ? `<b>${hcEsc(this._wide ? alert.text : alert.short)}</b>` : ""}</span>${here.length ? `<span class="who">${here.map((q) => this._face(q)).join("")}</span>` : ""}${chip && !p.loft ? `<span class="chip ${chip.level}${chip.text ? " said" : ""}">${hcIcon(chip.icon)}${chip.text ? `<b>${hcEsc(chip.text)}</b>` : ""}</span>` : ""}</button>`;
  }

  // ── The people ──
  _face(p) {
    const inner = HC_LOOKS.includes(p.look) ? hcFace(p.look) : p.picture ? `<img alt="" src="${hcEsc(p.picture)}">` : hcIcon("mdi:account");
    return `<span class="face ${p.level}">${inner}</span>`;
  }

  _person(p) {
    return `<button class="person ${p.level}" data-id="${hcEsc(p.id)}" data-act="more" data-entity="${hcEsc(p.id)}">${this._face(p)}<span class="words"><span class="name">${hcEsc(p.name)}</span><span class="state"><b>${hcEsc(p.place)}</b></span></span></button>`;
  }

  // ── The buttons ──
  _actions(m) {
    const button = (act, level, icon, text, off = false) => `<button class="action ghost ${level}" data-id="${hcEsc(act)}" data-act="${hcEsc(act)}"${off ? " disabled" : ""}>${hcIcon(icon)}<span>${hcEsc(text)}</span></button>`;
    const lit = m.lit.length;
    return [
      m.rooms.some((r) => r.lights) ? button("lights", lit ? "amber" : "grey", lit ? "mdi:lightbulb-off-outline" : "mdi:lightbulb-outline", lit ? this._tn("lights_off", lit) : this._t("lights_none"), !lit) : "",
      m.shades.length ? button("shades", "blue", m.closed ? "mdi:window-shutter-open" : "mdi:window-shutter", this._t(m.closed ? "open_shutters" : "close_shutters")) : "",
      ...this._own().map((a, i) => button(`own-${i}`, "blue", a.icon || "mdi:play", m.own[i])),
    ].join("");
  }

  // ── The lists ──
  _row(r, sub, open = "room") {
    const words = `<span class="ball">${hcIcon(r.icon)}</span><span class="words"><span class="name">${hcEsc(r.title)}</span><span class="state"><b>${hcEsc(r.state)}</b>${sub ? ` · ${hcEsc(sub)}` : ""}</span></span>`;
    // A line leads to its room, else to its entity, else to its project
    const entity = r.entity ?? (this._hass.states[r.id] ? r.id : null);
    const project = !entity && this._link(r.go);
    const press = open === "room" && r.room ? `<button class="open" data-act="room" data-room="${hcEsc(r.room)}">${words}</button>` : entity ? `<button class="open" data-act="more" data-entity="${hcEsc(entity)}">${words}</button>` : project ? `<a class="open" href="/${project}" data-act="goto">${words}</a>` : `<div class="open">${words}</div>`;
    const known = r.act && ({ media: { icon: "mdi:pause", id: "pause" }, vacuum: { icon: "mdi:home-import-outline", id: "dock" }, mower: { icon: "mdi:home-import-outline", id: "dock" } }[r.kind] || (r.act.id ? r.act : null));
    return `<div class="row ${r.level}" data-id="${hcEsc(r.id)}">${press}${known ? `<button class="round ghost" data-act="${known.id}" data-entity="${hcEsc(r.notice ?? r.id)}" aria-label="${hcEsc(known.label ?? this._t(known.id))}">${hcIcon(known.icon)}</button>` : ""}</div>`;
  }

  // Under the lists, what Starter would add to this home.
  _foot(m) {
    const path = m.more.length && this._link("starter");
    return path ? `<section class="list" data-id="starter"><div class="line viewhead"><h2>${hcEsc(this._t("more_for_house"))}</h2><a class="goto ghost" href="/${path}" data-act="goto">${hcIcon(HC_VIEWS.starter.icon)}${HC_VIEWS.starter.project}</a></div><div class="rows">${m.more.map((r) => this._row(r, r.sub)).join("")}</div></section>` : "";
  }

  // The panel of a project, when it is in the sidebar of this user.
  _link(view) {
    const { path } = HC_VIEWS[view] || {};
    return path && (!this._hass.panels || this._hass.panels[path]) ? path : null;
  }

  _lists(m) {
    if (m.view) return hcViewList(m.view, { t: (key, vars) => this._t(key, vars), row: (r) => this._row(r, r.sub), open: !!this._link(m.view.id) });
    const list = (id, title, rows, none) => `<section class="list" data-id="${id}"><div class="line"><h2>${hcEsc(this._t(title))}</h2>${rows.length ? "" : `<span class="note ${id === "see" ? "green" : "grey"}">${hcEsc(this._t(none))}</span>`}</div>${rows.length ? `<div class="rows">${rows.map((r) => this._row(r, r.sub)).join("")}</div>` : ""}</section>`;
    return list("see", "see_to", m.see, "nothing_to_see") + list("running", "running", m.running, "nothing_running") + (m.today.length ? list("today", "today", m.today) : "") + this._foot(m);
  }

  // ── A room, open ──
  _about(m, r) {
    const outside = r.place === "outside";
    const fact = (level, icon, text) => (text ? `<span class="${level}">${hcIcon(icon)}${hcEsc(text)}</span>` : "");
    const facts = fact("amber", "mdi:thermometer", r.temp) + fact("cyan", "mdi:water-percent", r.humidity) + m.people.filter((p) => p.room === r.id).map((p) => fact("green", "mdi:account", p.name)).join("");
    // The Room card has no section for the robots: they are shown here. The tabs have it all, but for what is wrong
    const rows = m.detail ? m.see.filter((s) => s.kind !== "open").map((s) => ({ ...s, act: false })) : [...m.see.map((s) => ({ ...s, act: false })), ...m.running.filter((s) => s.kind !== "media")];
    const own = rows.filter((s) => s.room === r.id);
    const ground = outside ? `<img alt="" src="${hcYardPicture({ count: 1, w: 400, h: 150, night: this._night, sun: true, weather: this._sky })}">` : "";
    return `<div class="art">${ground}<img alt="" src="${this._picture(r, 400, 150, outside)}"><button class="back" data-act="back" aria-label="${hcEsc(this._t("back"))}"><span>${hcIcon("mdi:arrow-left")}</span></button></div><div class="roomhead"><h2>${hcEsc(r.name)}</h2>${r.alert ? `<span class="pill ${r.alert.level}">${hcEsc(r.alert.text)}</span>` : ""}</div><div class="facts">${facts}</div>${own.length ? `<div class="rows">${own.map((s) => this._row(s, "", "more")).join("")}</div>` : ""}${this._tabs(m.detail)}`;
  }

  // What the room holds, by tabs: the lights, the openings… One kind of things needs no tab.
  _tabs(detail) {
    if (!detail) return "";
    if (!detail.tabs.length) return `<div class="empty">${hcEsc(this._t("no_entities"))}</div>`;
    if (detail.tabs.length < 2) return "";
    return `<div class="tabs" role="tablist">${detail.tabs.map(({ id, n }) => `<button class="tab" role="tab" data-id="${id}" data-act="tab" aria-selected="${id === detail.tab}">${hcEsc(this._t(`tab_${id}`))} <i>${n}</i></button>`).join("")}</div>`;
  }

  // The simple lines: what no installed card shows.
  _lines(detail) {
    if (!detail?.lines.length) return "";
    const round = (act, icon, id, lit = false) => `<button class="round ghost${lit ? " lit" : ""}" data-act="${act}" data-entity="${hcEsc(id)}" aria-label="${hcEsc(this._t(act))}">${hcIcon(icon)}</button>`;
    const rows = detail.lines.map((c) => {
      const words = `<span class="ball">${hcIcon(c.icon)}</span><span class="words"><span class="name">${hcEsc(c.title)}</span><span class="state">${hcEsc(c.state)}</span></span>`;
      if (c.group) return `<div class="row ${c.level}" data-id="c-${c.id}"><button class="open" data-act="unfold" aria-expanded="${c.unfolded}">${words}${hcIcon(c.unfolded ? "mdi:chevron-up" : "mdi:chevron-down")}</button>${c.lit.length ? `<button class="round ghost lit" data-act="all_off" aria-label="${hcEsc(this._t("all_off"))}">${hcIcon("mdi:power")}</button>` : ""}</div>`;
      const act = c.family === "lights" || c.family === "air" ? round("toggle", "mdi:power", c.id, c.on) : c.family === "covers" ? round("up", "mdi:arrow-up", c.id) + round("down", "mdi:arrow-down", c.id) : c.act ? round(c.act, c.act === "pause" ? "mdi:pause" : "mdi:home-import-outline", c.id) : "";
      return `<div class="row ${c.level}${c.inner ? " inner" : ""}" data-id="c-${hcEsc(c.id)}"><button class="open" data-act="more" data-entity="${hcEsc(c.id)}">${words}</button>${act}</div>`;
    });
    return `<div class="rows">${rows.join("")}</div>${detail.rich || !detail.missing.length ? "" : `<div class="hint">${hcEsc(this._t("need_cards", { names: detail.missing.join(", ") }))}</div>`}`;
  }

  _hasRoomCard() {
    return !!customElements.get("room-card");
  }

  // The families of the open room, or null when the Room card shows it: when it is asked for (`rooms.<id>.card`), or
  // when no mini card has something to show there.
  _detail(t) {
    const { card } = this._config.rooms?.[this._open] || {};
    const detail = hcDetail(this._hass, this._inventory, this._config, this._open, { t, tab: this._tab, unfolded: !!this._unfolded });
    const wanted = card == null ? !detail.rich && this._config.use_cards !== false : card !== false;
    return wanted && this._hasRoomCard() && this._hass.areas?.[this._open] ? null : detail;
  }

  // The cards of the open room: the Room card without its header, or the mini cards of the tab, then those of the config
  // (`rooms.<area>.cards`). Made when the room opens, kept while it stays open, dropped with it: a closed room costs nothing.
  _mount(room) {
    const own = room && (this._config.rooms?.[room.id] || {});
    const { detail } = this._model;
    const known = room && !detail;
    const configs = room ? [...(detail?.cards || []), ...(known ? [{ show_environment: false, illustration: false, ...(own.card === true ? {} : own.card), type: "custom:room-card", area: room.id, embedded: true, ...(this._config.language ? { language: this._config.language } : {}) }] : []), ...hcList(own.cards)] : [];
    const key = room ? JSON.stringify([room.id, configs]) : "";
    if (key === (this._mounted ?? "")) return;
    this._mounted = key;
    this._cards = [];
    this._roomCard = null;
    clearTimeout(this._late);
    this._late = null;
    this._el.cards.replaceChildren();
    configs.forEach((config, i) => {
      if (known && i === 0) {
        const el = document.createElement("room-card");
        try {
          el.setConfig(config);
          this._roomIds = this._idsOf(room.id, config);
          this._roomCard = el;
          this._keep(el);
        } catch (err) {
          // A wrong option in `rooms.<area>.card`: the rest of the room still shows
          console.error("ha-house-card: the Room card refused its options:", err.message);
        }
        return;
      }
      const slot = document.createElement("div");
      slot.className = "extra";
      this._el.cards.appendChild(slot);
      Promise.resolve(window.loadCardHelpers?.()).then((helpers) => {
        // The room was closed, or another opened, meanwhile
        if (!helpers || this._mounted !== key) return;
        // A card whose code comes late asks to be made again
        const make = () => {
          const el = helpers.createCardElement(config);
          el.addEventListener("ll-rebuild", (ev) => {
            ev.stopPropagation();
            if (this._mounted !== key) return;
            this._cards = this._cards.filter((c) => c !== el);
            slot.replaceChildren();
            make();
          }, { once: true });
          this._keep(el, slot);
        };
        make();
      }).catch((err) => console.error("ha-house-card: a card of the room failed:", err.message));
    });
  }

  _keep(el, slot = this._el.cards) {
    el.hass = this._hass;
    this._cards.push(el);
    slot.appendChild(el);
  }

  // The cards of the config get every update, as from a dashboard. The Room card, which looks through its whole room each
  // time, gets at once what changes in its room, and the rest of the house once a second at most.
  _follow(before) {
    if (!this._cards?.length) return;
    const h = this._hass;
    for (const el of this._cards) if (el !== this._roomCard) el.hass = h;
    if (!this._roomCard) return;
    const same = before && Object.keys(h).every((k) => k === "states" || h[k] === before[k]);
    if (same && this._roomIds.every((id) => h.states[id] === before.states[id])) {
      this._late ??= setTimeout(() => this._tellRoom(), HC_SECOND);
      return;
    }
    this._tellRoom();
  }

  _tellRoom() {
    clearTimeout(this._late);
    this._late = null;
    if (this._roomCard) this._roomCard.hass = this._hass;
  }

  // Every entity of the room, and those named in the options of its card
  _idsOf(room, config) {
    const { entities = {}, devices = {} } = this._hass;
    const inside = Object.keys(entities).filter((id) => {
      const device = devices[entities[id].device_id];
      return (entities[id].area_id ?? device?.area_id ?? devices[device?.parent_device_id]?.area_id) === room;
    });
    return [...new Set([...inside, ...(JSON.stringify(config).match(/\b[a-z_]+\.[a-z0-9_]+\b/g) || [])])];
  }

  // ── What a press does ──
  _show(id) {
    if (id !== this._open) this._tab = this._unfolded = null;
    this._open = id;
    this._render();
  }

  _act(act, { entity, room, id }) {
    const h = this._hass;
    const m = this._model;
    if (act.startsWith("own-")) return this._run(this._own()[Number(act.slice(4))]);
    switch (act) {
      case "room": {
        const next = room || id;
        return this._go(this._open === next ? null : next);
      }
      case "view":
        return this._turn(id === "home" || (id === this._view && HC_VIEWS[id].bell) ? null : id);
      case "done":
        return hcCall(h, "maintenance", "done", { item: entity });
      case "lock":
        return hcCall(h, "lock", "lock", { entity_id: entity });
      case "seen":
        return hcCall(h, "notify_hub", "acknowledge", { id: entity });
      case "back":
        return this._go(null);
      case "tab":
        this._tab = id;
        return this._render();
      case "unfold":
        this._unfolded = !this._unfolded;
        return this._render();
      case "all_off":
        return hcCall(h, "homeassistant", "turn_off", { entity_id: m.detail.lines.find((c) => c.group).lit });
      case "more":
        return hcMoreInfo(this, entity);
      case "lights":
        return hcCall(h, "homeassistant", "turn_off", { entity_id: m.lit });
      case "shades":
        return hcCall(h, "cover", m.closed ? "open_cover" : "close_cover", { entity_id: m.shades });
      case "toggle":
        return hcCall(h, "homeassistant", "toggle", { entity_id: entity });
      case "up":
        return hcCall(h, "cover", "open_cover", { entity_id: entity });
      case "down":
        return hcCall(h, "cover", "close_cover", { entity_id: entity });
      case "pause":
        return hcCall(h, "media_player", "media_pause", { entity_id: entity });
      case "dock":
        return entity.startsWith("vacuum.") ? hcCall(h, "vacuum", "return_to_base", { entity_id: entity }) : hcCall(h, "lawn_mower", "dock", { entity_id: entity });
    }
  }

  // Another view of the house: an open room closes.
  _turn(view) {
    this._view = view;
    this._show(null);
  }

  // A page of Home Assistant, without loading it all again.
  _goto(ev, href) {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
    ev.preventDefault();
    history.pushState(null, "", href);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  }

  // On a phone the room takes the place of the house: when the top of the card is above the screen, it is brought back,
  // or the room would open on its middle. Only then, and only on a press: an update never moves the page.
  _go(id) {
    const left = this._open;
    this._show(id);
    if (!this._wide && this.getBoundingClientRect().top < 0) this.scrollIntoView({ block: "start" });
    // The focus goes in the room, then back to it
    const to = id ? this.shadowRoot.querySelector(".back") : [...this.shadowRoot.querySelectorAll(".room")].find((el) => el.dataset.id === left);
    to?.focus({ preventScroll: true });
  }

  // The buttons of the config: an entity (a script, a scene…) or an action.
  _own() {
    return hcList(this._config.actions).map((a) => (typeof a === "string" ? { entity: a } : a)).filter((a) => a?.entity || a?.action);
  }

  _run(a) {
    if (a.action) {
      const [domain, service] = a.action.split(".");
      hcCall(this._hass, domain, service, { ...a.data, ...(a.entity ? { entity_id: a.entity } : {}) });
    } else {
      const domain = a.entity.split(".")[0];
      const service = HC_UNDER[domain];
      hcCall(this._hass, service ? domain : "homeassistant", service || "toggle", { entity_id: a.entity });
    }
  }

  getCardSize() {
    return this._wide ? 14 : 12;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }
}
