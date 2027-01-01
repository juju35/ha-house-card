// ── The card ──
import { hcFace, HC_LOOKS } from "./people.js";
import { HC_I18N } from "./i18n/hc-i18n.js";
import { HC_STYLES } from "./styles.js";
import { hcCall, hcEsc, hcLang, hcList, hcMoreInfo, hcName, hcPlain, hcPluralKey, hcT } from "./helpers.js";
import { HC_ROOM_LAYOUT, hcCardOrder, hcDetail, hcSenses, hcUnfold } from "./families.js";
import { hcChanged, hcInventory, hcRead } from "./model.js";
import { hcGlassed } from "./opening-kinds.js";
import { hcFill, hcFillParts } from "./redraw.js";
import { HA_TURNING } from "../house-art/fans.js";
import { HA_LOOKS } from "../house-art/kinds.js";
import { ccCarKey } from "./catalogue.js";
import { hcLayout } from "./layout.js";
import { HC_GLAZED } from "./room-types.js";
import { hcInfoList } from "./info-view.js";
import { hcOnlyParcel } from "./info.js";
import { hcBell, hcViewBar, hcViewList } from "./view-parts.js";
import { hcCable, hcCamera, hcHouseOver, hcYardOver } from "./signs-art.js";
import { HcFeeds } from "./feeds.js";
import { HC_VIEWS, hcViewRead } from "./views.js";
import { hcRobotsOver } from "./robots.js";
import { HcCleaning } from "./cleaning.js";
import { hcHour, hcMoon, hcTrees } from "./moment.js";
import { HcTrends, hcTrend, hcTrendCard } from "./trends.js";
import { hcLeave, hcLeaving, hcLeavingList } from "./leaving.js";
import { hcSeason, hcSeasonOver } from "./seasons.js";
import { HC_STEPS, HcReplay, hcReplayBar } from "./replay.js";
import { HC_THUMB, hcKeepWhole, hcStripOrder, hcStripRoom, hcWholeKept } from "./strip.js";
import { HcTablet } from "./tablet.js";
import { HcWayBack } from "./way-back.js";
import { hcAwaitWall, hcOpenWall, hcWallCameras, hcWallConfig } from "./camera-wall.js";
import { hcArt, hcArtComing, hcAwaitArt, hcPart } from "./parts.js";
import { hcOutsidePicture, hcRoomPicture, hcShellPicture, hcYardPicture } from "./pictures.js";

// More than so many inventories in so long is a start of Home Assistant: then one at each pause
const HC_RECOUNTS = 4;
const HC_BURST = 3000;
const HC_PAUSE = 800;
const HC_DEFAULTS = { open_after: 10, default_view: "house", animations: true, show_people: true, show_actions: true, show_lists: true, show_leaving: true, show_night: true, show_replay: true, show_history: true, show_cameras: true, show_remote: true, recordings_admin_only: false, tablet: false, full_height: "auto", season: "auto", illustration_theme: "auto", house_style: "juju35", card_style: "none", group_lights: true, group_covers: true, use_cards: true };
// From this width the lists stand beside the house. Below the second one they go back under it: between the two nothing
// moves, or a scrollbar coming and going would switch the layout for ever.
const HC_WIDE = 900;
const HC_NARROW = 870;
// Between a phone and a wide screen (a phone held sideways, a small tablet), the house is the one of a wide screen: more
// rooms side by side, fewer floors, the lists under it. The same way, two widths.
const HC_BROAD = 560;
const HC_SLIM = 530;
// The screen of a phone: a narrow card in a column of a wider one is not on a phone, and stays as it is
const HC_PHONE = 600;
// A phone lying on its side: a touch screen whose short side is under this. The house stands beside what is read, as high as the
// screen lets it be, within these: its width in pixels at least, its share of the card at most, and by how much the bars of a browser change the height.
const HC_SHORT_SIDE = 500;
const HC_BESIDE = { least: 260, most: 0.42, bars: 0.25 };
// The sides of a window that is almost a square: the bars of a browser turn it from wide to high and back as the page scrolls
const HC_SQUARE = 1.15;
// Rooms this high, in the units of the plan, have a name on two lines when it needs them
const HC_TWO_LINES = 100;
// A room of the house, or of the strip
const HC_ROOM = ".room, .cell[data-act='room']";
// On a wide screen: the part of the house in the width (the columns of `.body`), the height of its header and of the bar of the views
const HC_HOME = 1.62 / 2.62;
const HC_BARS = 134;
const HC_HEAD = 73;
// How much a floor is lowered at most for the house to stand in the screen: its rooms still look like rooms
const HC_SINK = -28;
// Then the house is narrower, down to this share of the card: its rooms are still read
const HC_LEAST = 0.4;
const HC_LATE = 1500;
const HC_WALL_LEFT = 300;
// The borders of the card
const HC_EDGES = 2;
// What must be left over on a phone for a building to have its other floors back: the bars of its browser come and go with a scroll
const HC_SLACK = 120;
const HC_MINUTE = 60000;
const HC_SECOND = 1000;
// A finger that stays this long on a room turns its lights on or off
const HC_HOLD = 500;
const HC_SLIP = 10;
// On a wide screen, a list longer than this is folded: the column would push the card out of the screen
const HC_FOLD = 3;
// The machines to empty: known by the page, whatever the card or its view
const HC_DONE = new Map();
// How long the height of an open room is held while its cards are changed
const HC_SETTLE = 600;
const HC_OPENING = 3000;
const HC_UNDER = { script: "turn_on", scene: "turn_on", button: "press", input_button: "press", automation: "trigger" };
// Setting `hidden` writes the attribute again even when nothing changes
const hcHide = (el, hidden) => {
  if (el.hidden !== hidden) el.hidden = hidden;
};
const hcIcon = (name) => `<ha-icon icon="${hcEsc(name)}"></ha-icon>`;

// Does it stand in a window over the page, or in a part of it that scrolls by itself?
const hcBoxed = (el) => {
  for (let node = el.assignedSlot || el.parentNode; node && node !== document.body && node !== document.documentElement; node = node.assignedSlot || node.parentNode || node.host) {
    if (!(node instanceof Element)) continue;
    const { position, overflowY } = getComputedStyle(node);
    if (position === "fixed" || node.localName === "dialog" || (/auto|scroll/.test(overflowY) && node.scrollHeight > node.clientHeight)) return true;
  }
  return false;
};

// Is there anything in it? Without listing thousands of states
const hcAny = (o) => {
  for (const _ in o) return true;
  return false;
};

export class HouseCard extends HTMLElement {
  _spared = new Set();
  // The cards of the open room: `{ node, card }`, by their config
  _slots = new Map();
  // The lines of the open room, by card, and those folded or unfolded there
  _lineSlots = new Map();
  _folds = new Map();
  // The view « Info »: its families folded or not, the tile whose card is open, and these cards
  _infoFolds = new Map();
  _infoSeen = new Map();
  _infoAt = 0;
  _tile = null;
  _infoSlots = new Map();
  _wayBack = new HcWayBack(() => this._go(null), () => this._leaveWall());
  // The levels reached and the machines at work: they outlive the inventory, made again whenever an area or a device changes
  _levels = new Map();

  static i18n = HC_I18N;
  static tag = "house-card";
  static defaults = HC_DEFAULTS;
  static anchored = globalThis.CSS?.supports?.("overflow-anchor", "auto") ?? true;

  static getStubConfig() {
    return {};
  }

  // The editor is a file of its own, fetched as it opens
  static async getConfigElement() {
    await hcPart("editor");
    // biome-ignore lint/complexity/noThisInStatic: the mini card opens its own editor.
    const tag = `${this.tag}-editor`;
    await customElements.whenDefined(tag);
    return document.createElement(tag);
  }

  setConfig(config) {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    const layout = (c) => JSON.stringify(HC_ROOM_LAYOUT.map((k) => [c?.[k], c?.rooms?.[this._open]?.[k]]));
    const before = layout(this._config);
    const info = JSON.stringify(this._config?.info);
    this._config = { ...HC_DEFAULTS, ...config };
    // Set from the visual editor, with the room open beside it
    if (layout(this._config) !== before) this._folds = new Map();
    if (JSON.stringify(this._config.info) !== info) this._leaveInfo();
    this._inventory = null;
    this._shown = null;
    if (!this.shadowRoot) this._attach();
    this._watchTablet();
    this._render();
  }

  set hass(hass) {
    const before = this._hass;
    this._hass = hass;
    this._follow(before);
    if (this._wall) this._wall.hass = hass;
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
    if (!hcAny(h.states)) return false;
    if (["entities", "devices", "areas", "floors", "panels"].some((k) => before[k] !== h[k])) return this._recount();
    const what = hcChanged(this._inventory, before.states, h.states, this._view, this._open);
    if (what === "inventory") return this._recount();
    if (hcHour(before) !== hcHour(h)) return true;
    // Left alone on the wall, it dims when the night falls
    if (this._resting && before.states["sun.sun"]?.state !== h.states["sun.sun"]?.state) return true;
    return !!what || before.locale !== h.locale || before.language !== h.language || before.themes !== h.themes || before.formatEntityState !== h.formatEntityState;
  }

  // The inventory is to be made again: at once, or, when Home Assistant starts and its entities come back by hundreds, once they
  // pause. Made at each of them, it would hold the page for seconds
  _recount() {
    const now = Date.now();
    this._recounts = (this._recounts || []).filter((at) => now - at < HC_BURST);
    if (this._recounting || this._recounts.length >= HC_RECOUNTS) {
      this._recounting ??= setTimeout(() => {
        this._recounting = null;
        this._recounts.push(Date.now());
        this._inventory = null;
        this._render();
      }, HC_PAUSE);
      return false;
    }
    this._recounts.push(now);
    this._inventory = null;
    return true;
  }

  // The shadow root and its listeners, once: they read what the card shows at the time of the click.
  _attach() {
    // A car of the catalogue is there: the same function every time, drawn again once
    this._redraw = () => {
      this._shown = null;
      this._render();
    };
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${HC_STYLES}</style><ha-card></ha-card><dialog class="code"><button class="round shut" data-act="uncode">${hcIcon("mdi:close")}</button><div></div></dialog>`;
    this._frame = root.querySelector("ha-card");
    // A code to scan, large; a press beside it closes it
    this._code = root.querySelector("dialog");
    this._code.addEventListener("click", (ev) => ev.target === this._code && this._code.close());
    this._code.addEventListener("close", () => {
      this._scanned = null;
      this._mountInfo();
    });
    root.addEventListener("keydown", (ev) => {
      // A card may have an Escape of its own
      if (ev.key !== "Escape" || this._wall || !this._tile || this._code.open || ev.composedPath().some((n) => n.classList?.contains("host"))) return;
      ev.stopPropagation();
      this._act("untile", {});
    });
    root.addEventListener("click", (ev) => {
      const el = ev.target.closest?.("[data-act]");
      if (!el || !root.contains(el) || el.disabled) return;
      // The click that ends a long press
      if (this._held) {
        this._held = false;
        return;
      }
      // The link to a project: another tab when the visitor asks for it
      if (el.dataset.act === "goto") return this._goto(ev, el.getAttribute("href"));
      this._acting = true;
      try {
        this._act(el.dataset.act, el.dataset);
      } finally {
        this._acting = false;
      }
    });
    root.addEventListener("pointerdown", (ev) => this._press(ev));
    // Touched: what is looked at is no longer changed for the view it opens on
    for (const type of ["pointerdown", "keydown"]) root.addEventListener(type, () => (this._landing = false), true);
    for (const type of ["pointerup", "pointercancel", "pointermove"]) root.addEventListener(type, (ev) => this._release(ev));
    // A long press on a room must not open the menu of the browser over its picture
    root.addEventListener("contextmenu", (ev) => ev.target.closest?.(HC_ROOM) && ev.pointerType !== "mouse" && ev.preventDefault());
    // Nor the mouse take the picture away
    root.addEventListener("dragstart", (ev) => ev.target.closest?.(HC_ROOM) && ev.preventDefault());
    root.addEventListener("input", (ev) => {
      if (!this._replay || ev.target.type !== "range") return;
      this._replay.play(false);
      this._replay.move(Number(ev.target.value));
      this._render();
    });
    if (typeof ResizeObserver === "function") {
      this._sizes = new ResizeObserver((entries) => this._sized(entries.at(-1).contentRect.width));
      if (this.isConnected) this._sizes.observe(this);
    }
  }

  connectedCallback() {
    this._landing = true;
    this._whole ??= hcWholeKept();
    this._wayBack.start();
    this._sizes?.observe(this);
    this._onResize ||= () => this._sized(this.clientWidth);
    globalThis.addEventListener?.("resize", this._onResize);
    // What hides the bar of Home Assistant does it once the page is there
    setTimeout(this._onResize, HC_LATE);
    this._watchTablet();
    // A link of the page pressed; an address only touched up (the edit mode) asks for nothing new
    this._onPlace ||= (ev) => {
      const id = this._found(this._askedRoom());
      if (!id || (ev.detail?.replace && id === this._visited)) return;
      this._visited = id;
      this._leaveInfo();
      this._view = null;
      this._leaving = false;
      this._replay?.play(false);
      this._replay = null;
      this._go(id);
    };
    globalThis.addEventListener?.("location-changed", this._onPlace);
    // Put elsewhere in the page, it stays as it was left
    if (this._placed !== globalThis.location?.href) this._asked = this._askedRoom();
    this._noWall = hcAwaitWall(this._redraw);
    // Another kind of house may be higher: its plan and its room on the screen too
    this._noArt = hcAwaitArt((name) => {
      if (name === "houses" ? !this._config || this._askedLook === HA_LOOKS[0] : this._model?.season !== "christmas" || !hcArt(name)) return;
      if (name === "houses") this._inventory = null;
      this._redraw();
    });
    this._render();
  }

  // Left: the timer stops, and the card comes back on the house.
  disconnectedCallback() {
    this._wayBack.stop();
    if (this._recounting) this._inventory = null;
    clearTimeout(this._recounting);
    this._recounting = null;
    this._noWall?.();
    this._noArt?.();
    this._wall?.remove();
    this._wall = null;
    this._cover(false);
    this._sizes?.disconnect();
    globalThis.removeEventListener?.("resize", this._onResize);
    globalThis.removeEventListener?.("location-changed", this._onPlace);
    clearInterval(this._timer);
    this._timer = null;
    this._feeds?.follow(null);
    this._view = null;
    this._leaveInfo();
    this._leaving = false;
    clearTimeout(this._holding);
    this._unpress();
    this._replay?.play(false);
    this._replay = null;
    this._tablet?.stop();
    if (this._open) this._show(null);
  }

  _sized(width) {
    const lying = this._onSide(width);
    const wide = !lying && width >= (this._wide ? HC_NARROW : HC_WIDE);
    // The screen given to the cameras is not the one of the house
    if (!width || this._wall) return;
    const was = [!!this._wide, !!this._broad, !!this._phone, !!this._lying, !!this._short, this._rise].join();
    this._wide = wide;
    this._lying = lying;
    this._broad = !lying && width >= (this._broad ? HC_SLIM : HC_BROAD);
    this._phone = lying || this._onPhone();
    this._short = this._tooTall(width);
    if (this._inventory) this._beside(true);
    this._rise = this._toFill(width);
    // Over the whole screen, the house is as wide as the height of the screen lets it be
    if (was === [this._wide, this._broad, this._phone, this._lying, this._short, this._rise].join()) return this._drawn && this._kind !== "mini" && this._stretch();
    // Drawn in the next frame: drawn at once, the new height would call the observer again (Safari says so)
    requestAnimationFrame(() => {
      if (!this.isConnected) return;
      // Beside the house, the open room leaves it the gesture
      this._wayBack.follow(!!this._open && this._handheld);
      this._render();
    });
  }

  // A building whose other floors would push the bottom of the card out of the screen is drawn without them. From the top of
  // the page when the card is on its first screen, else from under the bar of Home Assistant.
  _tooTall(width) {
    if (this._look !== "apartment" || !this._inventory) return false;
    const { plan, yards } = this._plan(this._mode());
    if (!plan) return false;
    const home = this._wide ? width * HC_HOME : width;
    const tall = home / plan.ratio + yards.reduce((sum, { w, h }) => sum + (home * h) / w, 0) + HC_BARS;
    const top = this.getBoundingClientRect().top + (globalThis.scrollY || 0);
    const kept = this._short && !this._wide ? HC_SLACK : 0;
    return tall > innerHeight - kept - (this._spread ? 0 : top > 0 && top < innerHeight / 2 ? top : 56);
  }

  // Alone in its view (a panel), the card goes down to the bottom of the screen, whatever Home Assistant shows above it: a wall
  // screen has no empty strip under the house. `full_height` says so anywhere else, or never.
  get _full() {
    const { full_height: full } = this._config;
    if (this._kind === "mini" || this.preview || full === false) return false;
    if (full === true || this._spread) return true;
    let node = this;
    while (node && node.localName !== "hui-panel-view") node = node.assignedSlot || node.parentNode || node.host;
    return !!node;
  }

  // The height from the top of the card to the bottom of the screen, once the page is back at its top
  _below() {
    return this._spread ? innerHeight : innerHeight - Math.max(0, this.getBoundingClientRect().top + (globalThis.scrollY || 0));
  }

  // For the house and its bars to be as high as the screen, the lists beside them: the sky over the house takes what is left,
  // or each floor is a little lower (under 0), then the house narrower.
  _toFill(width) {
    const full = this._inventory && this._full ? this._below() : 0;
    // A card far down a page has no screen to fill
    const fits = full > innerHeight / 2;
    if (this.classList.contains("full") !== fits) this.classList.toggle("full", fits);
    if (fits && this.style.getPropertyValue("--full") !== `${full}px`) this.style.setProperty("--full", `${full}px`);
    const { plan, yards } = fits && this._wide ? this._plan("wide", this._short) : {};
    if (!plan) this._narrow("");
    if (this._lying && this._inventory) return this._beside();
    if (fits && !this._wide) return this._above(full);
    if (!plan) return 0;
    const home = width * HC_HOME;
    const tall = home / plan.ratio + yards.reduce((sum, { w, h }) => sum + (home * h) / w, 0);
    const bars = this._drawn && this._el.views.hidden ? HC_HEAD : HC_BARS;
    const left = Math.floor(((full - bars - tall) / home) * plan.w);
    const rise = left >= 0 ? left : Math.max(HC_SINK, Math.floor(left / (plan.levels.length + yards.length)));
    const low = this._plan("wide", this._short, rise);
    const most = Math.floor((full - bars - HC_EDGES) / (1 / low.plan.ratio + low.yards.reduce((sum, { w, h }) => sum + h / w, 0)));
    this._narrow(rise === HC_SINK && most < home ? `${Math.max(Math.round(width * HC_LEAST), most)}px` : "");
    return rise;
  }

  _narrow(home) {
    if (this.style.getPropertyValue("--home") !== home) this.style.setProperty("--home", home);
  }

  // The lists under the house: the sky takes what they leave. It stays as it is while something is unfolded, a room open or
  // a view shown: what is pressed would move under the finger.
  _above(full) {
    if (!this._drawn || this._laid !== this._mode()) return 0;
    if (this._open || this._view || this._leaving || this._replay || this._unfoldedLists) return this._rise || 0;
    const { plan } = this._plan(this._mode(), this._short);
    const { width } = this._el.scene.getBoundingClientRect();
    if (!plan || !width) return 0;
    const [home, side] = [this._el.scene, this._el.people].map((el) => el.parentNode.getBoundingClientRect().height);
    const kept = home + side - ((this._rise || 0) * width) / plan.w;
    const rise = Math.max(0, Math.floor(((full - HC_EDGES - kept) * plan.w) / width));
    // A pixel more or less is a rounding: not worth another drawing
    return Math.abs(rise - (this._rise || 0)) < 2 ? this._rise || 0 : rise;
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
    const past = this._replay?.night(this._pastHass);
    if (past != null) return past;
    const forced = this._config.illustration_theme;
    return forced === "night" || (forced !== "day" && this._dark);
  }

  // The kind of house asked for, and the one to draw: the first until the drawings of the others are in
  get _askedLook() {
    return HA_LOOKS.includes(this._config.house_style) ? this._config.house_style : HA_LOOKS[0];
  }

  get _look() {
    return this._askedLook === HA_LOOKS[0] || hcArt("houses") ? this._askedLook : HA_LOOKS[0];
  }

  // The sky of now: the hour of the sun and the moon show in a clear one alone, and the past says neither. One picture kept
  // whatever the theme (`illustration_theme`) has no hours
  get _moment() {
    const h = this._hass;
    const latitude = h.config?.latitude ?? 0;
    const clear = !this._sky && !this._replay && !["day", "night"].includes(this._config.illustration_theme);
    const now = Date.now();
    return { at: clear ? hcHour(h) : null, season: hcTrees(this._config.season, now, latitude), ...(clear && this._night ? { moon: hcMoon(now), ...(latitude < 0 && { south: true }) } : {}) };
  }

  // The weather outside, null under a clear sky
  get _sky() {
    return this._model?.weather?.sky ?? null;
  }

  get _dark() {
    return !!this._hass.themes?.darkMode;
  }

  _mode() {
    return this._broad ? "wide" : this._phone ? "phone" : "narrow";
  }

  _onPhone() {
    return !this._broad && !this.preview && globalThis.innerWidth < HC_PHONE;
  }

  // The short side of the screen, not of the window: the keyboard of a tablet makes the window as low as a phone
  _onSide(width) {
    const { width: w = 0, height: h = 0 } = globalThis.screen || {};
    return width >= HC_BROAD && !this.preview && this._turned() && Math.min(w, h) < HC_SHORT_SIDE && !!globalThis.matchMedia?.("(pointer: coarse)").matches;
  }

  // Wider than high. Almost a square, it stays as it was first told for this width
  _turned() {
    const { innerWidth: w, innerHeight: h } = globalThis;
    if (this._facing?.w !== w || Math.max(w / h, h / w) > HC_SQUARE) this._facing = { w, on: w > h };
    return this._facing.on;
  }

  // The rooms in a strip in place of the house: on a phone held upright, over the list of a view
  get _stripped() {
    return !!this._phone && !this._lying && !!this._view && !this._whole && this._inventory.rooms.length > 0;
  }

  _render() {
    const h = this._hass;
    if (!this._config || !h?.states || this._covered) return;
    // Home Assistant has lost all its states for a moment: what is shown stays, the room open too
    if (this._drawn && this._inventory && !hcAny(h.states)) return;
    if (!this._drawn) {
      // The first drawing waits for the page, and so for the width of the card: Home Assistant gives the states before,
      // and the house would be drawn once for a phone, then again for a wide screen
      if (!this.isConnected) return;
      // Never the wrong house first
      if (this._askedLook !== HA_LOOKS[0] && hcArtComing("houses")) {
        this._waited = true;
        return;
      }
      this._lying = this._onSide(this.clientWidth);
      this._wide = !this._lying && this.clientWidth >= HC_WIDE;
      this._broad = !this._lying && this.clientWidth >= HC_BROAD;
      this._phone = this._lying || this._onPhone();
    }
    this._lang = hcLang(HC_I18N, h, this._config);
    if (!this._inventory) {
      this._inventory = hcInventory(h, this._config);
      this._inventory.done = HC_DONE;
      this._inventory.levels = this._levels;
      this._inventory.swept = this._inventory.rooms.some((r) => r.robots.some((id) => id.startsWith("vacuum.")));
      this._shown = null;
      this._layouts = {};
      this._short = this._tooTall(this.clientWidth);
      this._rise = this._toFill(this.clientWidth);
    }
    this._openAsked();
    if (this._inventory.cleaned.size && this._kind !== "mini") {
      this._cleaning ||= new HcCleaning(() => this.isConnected && this._open && this._render());
      this._cleaning.know(h, this._inventory);
    }
    const t = (key, vars) => this._t(key, vars);
    const { family } = this._inventory.views.found || {};
    if (family) {
      this._feeds ||= new HcFeeds(() => this.isConnected && this._render());
      this._feeds.know(h);
    }
    this._inventory.family = family && this._feeds.familyIds;
    this._inventory.network = this._feeds?.networkIds;
    // A moment of the day replayed is a home like the one of now
    this._pastHass = this._replay?.hass(h) ?? null;
    this._model = this._pastHass ? hcRead(this._pastHass, this._replay.inventory, this._config, { lang: this._lang, t, now: this._replay.at }) : hcRead(h, this._inventory, this._config, { lang: this._lang, t, now: Date.now(), family: family && this._feeds.family });
    if (this._open && !this._model.rooms.some((r) => r.id === this._open)) {
      this._open = null;
      this._wayBack.drop();
    }
    this._land(h);
    if (this._view && !this._inventory.views.found?.[this._view]) this._view = null;
    const now = Date.now();
    this._model.view = this._view ? hcViewRead(this._view, h, this._inventory, { m: this._model, lang: this._lang, t, tn: (base, n) => this._tn(base, n), now, language: this._config.language, tile: this._tile, feed: this._feeds?.read(this._view) }) : null;
    if (this._model.view?.families) this._steady(this._model.view.families);
    this._model.timed ||= !!this._model.view?.timed;
    this._listen(t, now);
    this._model.season = this._pastHass ? null : hcSeason(this._config.season, now, h.config?.latitude ?? 0);
    this._model.leaving = this._leaving ? hcLeaving(h, this._inventory, this._model, { t, night: this._leaving === "night" }) : null;
    this._model.replay = this._replay ? [this._replay.step, this._replay.playing, this._replay.ready, this._replay.empty] : null;
    this._model.folds = [this._unfoldedLists, [...this._spared], [...this._infoFolds], this._tile];
    this._model.own = this._own().map((a) => a.name || (a.entity ? hcName(h.states[a.entity], a.entity) : a.action));
    this._model.detail = this._open ? this._detail(t) : null;
    this._model.moment = this._moment;
    this._openMore(h, t, now);
    const sun = h.states["sun.sun"];
    this._dim = !!this._resting && this._spread && (sun ? sun.state === "below_horizon" : this._dark);
    // Nothing to write when all that is shown is the same
    const shown = JSON.stringify([this._model, this._lang, this._wide, this._broad, this._phone, this._lying, this._whole, this._short, this._rise, this._open, this._dark, this._night, this._kind, this._tablet?.spread, this._dim]);
    if (shown !== this._shown) {
      this._shown = shown;
      this._still(() => {
        this._skeleton();
        this._draw();
      });
    }
    this._clock();
  }

  // What an open room has beside its cards: a robot to clean it, its last 24 hours
  _openMore(h, t, now) {
    const room = this._open && this._inventory.rooms.find((r) => r.id === this._open);
    if (!room) return;
    this._model.clean = this._cleaning?.read(h, this._inventory, this._config, room, now) ?? [];
    this._model.timed ||= this._model.clean.some((x) => x.how === "sent");
    // At work as the room opens, it comes first; sent from there, it stays under the finger until the room is opened again
    this._ahead ??= this._model.clean.some((x) => x.how !== "ready");
    this._trends ||= new HcTrends(() => this.isConnected && this._render());
    const unfolded = this._folds.get("history") ?? hcUnfold(this._config, room.id, "history") === true;
    this._model.trend = this._config.show_history === false ? null : hcTrend(h, this._inventory, this._config, room, { trends: this._trends, wanted: this._trend, unfolded, now, lang: this._lang, t });
  }

  // The view it opens on (`default_view`, #50), when its project is there; null for the house.
  get _homeView() {
    const view = this._config.default_view;
    return Object.hasOwn(HC_VIEWS, view) && this._inventory?.views.found?.[view] ? view : null;
  }

  // As it opens, once: a room asked for in the address comes first. While Home Assistant starts, its projects come later.
  _land(h) {
    if (!this._landing || this._kind === "mini") return;
    const view = this._homeView;
    if (!view && h.config?.state && h.config.state !== "RUNNING" && !this._asked) return;
    this._landing = false;
    if (!view || this._asked || this._open || this._leaving || this._replay) return;
    // As after a press: what concerns today unfolds
    this._leaveInfo();
    this._view = view;
  }

  // The room named in the address of the page (`?room=kitchen`), its ID or its name, or null
  _askedRoom() {
    return this._kind === "mini" || this.preview ? null : new URLSearchParams(globalThis.location?.search || "").get("room");
  }

  // Its ID, or null for a room that is not in the house
  _found(asked) {
    const rooms = (asked && this._inventory?.rooms) || [];
    return (rooms.find((r) => r.id === asked) ?? rooms.find((r) => hcPlain(r.name) === hcPlain(asked)))?.id ?? null;
  }

  _openAsked() {
    const asked = this._asked;
    // Home Assistant starts: its rooms come later
    if (!asked || !this._inventory.rooms.length) return;
    this._asked = null;
    this._placed = globalThis.location.href;
    const found = this._found(asked);
    if (!found || found === this._open) return;
    this._visited = found;
    this._folds = new Map();
    this._ahead = null;
    this._open = found;
    this._wayBack.follow(this._handheld);
  }

  // What the view follows, only while it is shown
  _listen(t, now) {
    if (!this._view && !this._feeds) return;
    this._feeds ||= new HcFeeds(() => this.isConnected && this._render());
    const degrees = (test) => this._inventory.rooms.filter(test).flatMap((r) => r.temperatures.slice(0, 1));
    this._feeds.follow(this._view, this._hass, { info: this._inventory.views.found?.info, t, now, lang: this._lang, inside: degrees((r) => r.place === "house" && r.type !== "garage"), outside: degrees((r) => r.place === "outside") });
  }

  _parts() {
    return '<div class="body"><div class="home"><div class="head"></div><div class="scene"></div><div class="bar"></div><div class="views"></div></div><div class="side"><div class="people"></div><div class="actions"></div><div class="lists"></div><div class="sheet"><div class="about"></div><div class="cards"></div></div></div></div><button class="dim" data-act="wake" hidden></button>';
  }

  // The parts of the card are written once, and again when the mini card unfolds (`_kind`), always in the same <ha-card>:
  // a new one is empty for an instant, and the page, shorter, would move up.
  _skeleton() {
    const kind = this._kind ?? "full";
    if (this._drawn === kind) return;
    this._drawn = kind;
    this._frame.innerHTML = this._parts();
    this._framed = null;
    this._slide = null;
    this._el = Object.fromEntries(["head", "scene", "bar", "views", "people", "actions", "lists", "sheet", "about", "cards", "mini", "dim"].map((k) => [k, this.shadowRoot.querySelector(`.${k}`)]));
  }

  _classes(extra = "") {
    const name = `${this._dark ? "dark " : ""}${this._night ? "night " : ""}${this._wide ? "wide " : ""}${this._phone ? "phone " : ""}${this._lying ? "lying " : ""}${this._lying && this._plan("phone", this._short, this._rise).tall >= HC_TWO_LINES ? "roomy " : ""}${this._sky ? `sky-${this._sky} ` : ""}${this._model?.moment.at ? `${this._model.moment.at} ` : ""}${extra}`.trim();
    if (this._frame.className !== name) this._frame.className = name;
  }

  _draw() {
    const m = this._model;
    const c = this._config;
    const el = this._el;
    const room = this._open && m.rooms.find((r) => r.id === this._open);
    const cards = this._wanted(room);
    this._hold(room, cards.key);
    this._classes([this._open && "roomed", m.view && (m.view.id !== "info" || !this._wide) && "viewed", m.leaving && "leaves", this._replay && "past"].filter(Boolean).join(" "));
    const bar = hcViewBar(Object.keys(this._inventory.views.found || {}), this._view ?? "home", { counts: m.counts, t: (key) => this._t(key) });
    hcFill(el.views, bar);
    hcHide(el.views, !bar || !!this._replay);
    this._drawReplay();
    hcHide(el.dim, !this._dim);
    if (this._dim) el.dim.setAttribute("aria-label", this._t("title"));
    this._stretch();
    el.head.classList.toggle("folds", this._kind === "full");
    hcFill(el.head, this._head(m));
    this._scene(m);
    hcFill(el.people, m.people.map((p) => this._person(p)).join(""));
    hcHide(el.people, !m.people.length || (!!m.leaving && !this._wide));
    hcFill(el.actions, c.show_actions === false ? "" : this._actions(m));
    hcHide(el.actions, c.show_actions === false || !!m.leaving || !!this._replay);
    hcFill(el.lists, room || (c.show_lists === false && !m.view && !m.leaving) ? "" : this._lists(m));
    this._mountInfo();
    hcFill(el.about, room ? this._about(m, room) : "");
    hcHide(el.sheet, !room);
    this._mount(room, cards);
    for (const x of (room && m.detail?.blocks) || []) if (x.id !== "robots") hcFill(this._lineSlots.get(x.id), this._lines(x));
    if (room && this._lineSlots.has("robots")) hcFill(this._lineSlots.get("robots"), this._robots(m));
    if (room && m.trend) hcFill(this._lineSlots.get("history"), hcTrendCard(m.trend, { t: (key, vars) => this._t(key, vars) }));
    if (this._hint) hcFill(this._hint, room && m.detail && !m.detail.rich && m.detail.missing.length ? `<div class="hint">${hcEsc(this._t("need_cards", { names: m.detail.missing.join(", ") }))}</div>` : "");
    this._laid = this._mode();
    if (this._wide || !this._full) return;
    const rise = this._toFill(this.clientWidth);
    if (rise === this._rise) return;
    this._rise = rise;
    this._scene(m);
  }

  // A line comes or goes above what is read, in the card or under it: what is read must not move. Browsers hold it themselves
  // (overflow-anchor), but not every Safari: there the page is moved by as much. What a press changes is left as it falls.
  _still(draw) {
    // The first drawing moves nothing, unless it had to wait: the page was there before it
    const late = !this._el && this._waited;
    this._waited = false;
    if (HouseCard.anchored || this._acting || (!this._el && !late)) return draw();
    // The column of a card as high as the screen scrolls by itself
    const column = [this._el?.lists, this._el?.sheet].find((x) => x?.scrollTop > 0);
    if (!column && !(this.getBoundingClientRect().top < 0)) return draw();
    const top = column?.getBoundingClientRect().top ?? 0;
    const seen = [...(column ?? this.shadowRoot).querySelectorAll(".views, .person, .action, .list, .row, .extra, .fam, .info-tile, .feast")].map((el) => [el, el.getBoundingClientRect()]);
    const [el] = seen.find(([, box]) => box.height && box.top >= top) || [];
    const at = () => (el ? el.getBoundingClientRect().top : this.getBoundingClientRect().bottom);
    const before = at();
    draw();
    const moved = !el || (el.isConnected && el.offsetHeight) ? at() - before : 0;
    if (!moved) return;
    if (column) column.scrollTop += moved;
    else window.scrollBy(0, moved);
  }

  _status(m) {
    const n = m.see.length;
    return { level: n ? m.see[0].level : "green", text: n ? this._tn("to_see_to", n) : this._t("all_clear") };
  }

  _home(m) {
    return m.people.length ? this._t("home_count", { n: m.people.filter((p) => p.home).length, total: m.people.length }) : null;
  }

  _head(m) {
    const spread = this._config.tablet && this._kind !== "mini" ? `<button class="bell" data-id="spread" data-act="spread" aria-label="${hcEsc(this._t(this._spread ? "full_exit" : "full_screen"))}">${hcIcon(this._spread ? "mdi:fullscreen-exit" : "mdi:fullscreen")}</button>` : "";
    const wall = this._config.show_cameras !== false && this._kind !== "mini" && !this._replay && hcWallCameras(this._inventory, m.rooms).length ? `<button class="bell" data-id="cameras" data-act="cameras" title="${hcEsc(this._t("all_cameras"))}" aria-label="${hcEsc(this._t("all_cameras"))}">${hcIcon("mdi:cctv")}</button>` : "";
    const bell = spread + wall + (this._inventory.views.found?.notify && !this._replay ? hcBell(this._view, { counts: m.counts, t: (key) => this._t(key) }) : "");
    if (m.view) {
      const { id, pill, under } = m.view;
      return `<span class="badge ${pill?.level ?? "grey"}">${hcIcon(HC_VIEWS[id].icon)}</span><div class="titles"><div class="line"><span class="title">${hcEsc(this._t(`view_${id}`))}</span>${pill?.text ? `<span class="pill ${pill.level}">${hcEsc(pill.text)}</span>` : ""}</div><div class="under"><span>${hcEsc(under)}</span></div></div>${bell}`;
    }
    const s = this._status(m);
    const { weather } = m;
    const out = weather?.temp ? `<span title="${hcEsc(weather.text)}">${hcIcon(weather.icon)}${hcEsc(weather.temp)}</span>` : "";
    const inside = m.temp ? `<span>${hcIcon("mdi:home-thermometer-outline")}${hcEsc(m.temp)}</span>` : "";
    const home = this._home(m);
    return `<span class="badge ${s.level}">${hcIcon("mdi:home-variant")}</span><div class="titles"><div class="line"><span class="title">${hcEsc(this._config.title || this._t("title"))}</span><span class="pill ${s.level}">${hcEsc(s.text)}</span></div><div class="under">${out}${inside}${home ? `<span title="${hcEsc(home)}">${hcIcon("mdi:account")}${hcEsc(wall && !this._broad ? `${m.people.filter((p) => p.home).length}/${m.people.length}` : home)}</span>` : ""}${m.signs.alarm ? `<span title="${hcEsc(m.signs.alarm.text)}">${hcIcon({ red: "mdi:alarm-light", grey: "mdi:shield-off-outline" }[m.signs.alarm.level] || "mdi:shield-lock")}${this._wide ? hcEsc(m.signs.alarm.text) : ""}</span>` : ""}</div></div>${bell}`;
  }

  // ── The house ──
  _plan(mode, short = false, rise = 0) {
    return (this._layouts[`${this._look} ${mode}${short ? " short" : ""}${rise ? ` ${rise}` : ""}`] ||= hcLayout(this._inventory.rooms, mode, this._look, short, rise));
  }

  _picture(room, pw, ph, outside, low = 0) {
    const { type, lamps, openings } = room;
    // An opening drawn open in its wall needs no other sign
    const fx = openings.some((o) => o.open) && ["window", "door", "garage"].includes(room.fx?.kind) ? null : room.fx;
    // `low`: the lamps hang under the name of the room, written at the top of its picture
    const car = room.parked?.how === "away" ? "" : room.car ? ccCarKey(room.car, this._redraw) : undefined;
    const look = { type, ...(car !== undefined && { car }), w: pw, h: ph, lamps, low, night: this._night, fx, weather: HC_GLAZED.has(type) || openings.some((o) => o.open || hcGlassed(o.t)) ? this._sky : null };
    return outside ? hcOutsidePicture({ ...look, season: this._model.moment.season }) : hcRoomPicture({ ...look, heat: room.heat, openings, tv: room.tv, gear: room.gear, fans: room.fans, ...(this._inventory.swept ? { swept: true } : {}), ...(room.fans.some((f) => f.on && HA_TURNING.has(f.k)) && (this._config.animations === false || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) ? { still: true } : {}) });
  }

  _shell(plan, m) {
    const loft = plan.places.find((p) => p.loft);
    const kept = loft && m.rooms.find((r) => r.id === loft.id);
    return hcShellPicture(plan, { loft: kept ? { lamps: kept.lamps, fx: kept.fx } : null, night: this._night, solar: this._inventory.solar, weather: this._sky, ...this._model.moment });
  }

  // The house and the rows outside are laid out once per plan, then filled room by room.
  _scene(model) {
    // What comes from outside says nothing of the rooms: the house stays as it is
    const m = model.view?.id === "info" ? { ...model, view: null } : model;
    // The house and its strip stay in the page, one of them hidden: a phone would draw every room again at each change of view
    this._el.scene.classList.toggle("stripped", this._stripped);
    if (this._stripped) return this._strip(m);
    const { plan, yards } = this._plan(this._mode(), this._short, this._rise);
    const by = new Map(m.rooms.map((r) => [r.id, r]));
    const frame = plan || yards.length ? `${plan ? `<div class="house" style="aspect-ratio:${plan.ratio.toFixed(4)}"></div>` : ""}${yards.map(({ w, h }) => `<div class="yard" style="aspect-ratio:${w}/${h}"></div>`).join("")}` : `<div class="empty">${hcEsc(this._t("no_rooms"))}</div>`;
    if (this._framed !== frame) {
      this._framed = frame;
      for (const el of this._el.scene.querySelectorAll(":scope > :not(.strip)")) el.remove();
      this._el.scene.insertAdjacentHTML("afterbegin", frame);
    }
    const shell = (src) => `<img class="shell" alt="" src="${src}">`;
    const boxes = [...this._el.scene.querySelectorAll(":scope > :is(.house, .yard)")];
    // The season first: the bins stand before the tree
    if (plan) hcFillParts(boxes.shift(), [shell(this._shell(plan, m)), ...plan.places.map((p) => this._room(m, by.get(p.id), p)), hcSeasonOver(plan, m.season, { bins: m.signs.bins.length > 0 && !yards.length, night: this._night }), hcHouseOver(plan, { signs: m.signs, view: m.view, solar: this._inventory.solar, yard: !!yards.length }), this._coming(m, !yards.length)]);
    yards.forEach(({ w, h, ids }, i) => {
      const width = 100 / ids.length;
      hcFillParts(boxes[i], [shell(hcYardPicture({ count: ids.length, w, h, night: this._night, weather: this._sky, at: this._model.moment.at, season: this._model.moment.season })), ...ids.map((id, k) => this._room(m, by.get(id), { yard: true, left: k * width, top: 0, width, height: 100, pw: Math.round(w / ids.length), ph: h })), hcYardOver({ w, h }, i ? { bins: [] } : m.signs), this._coming(m, !i)]);
    });
    const upright = this._phone && !this._lying && model.view;
    const folder = upright ? this._refold() : this._folder;
    if (!upright) folder?.remove();
    else if (folder.parentNode !== this._el.scene) this._el.scene.append(folder);
  }

  // The button that puts the house back in its strip, over the sky: one element, kept
  _refold() {
    if (!this._folder) {
      this._folder = document.createElement("button");
      this._folder.className = "refold";
      this._folder.dataset.act = "whole";
      this._folder.innerHTML = hcIcon("mdi:arrow-collapse-vertical");
    }
    const text = this._t("house_strip");
    if (this._folder.title !== text) {
      this._folder.title = text;
      this._folder.setAttribute("aria-label", text);
    }
    return this._folder;
  }

  // The order is the one of the moment the view opens: a room never moves under the finger
  _strip(m) {
    const { plan, yards } = this._plan("phone", this._short);
    const by = new Map(m.rooms.map((r) => [r.id, r]));
    const says = (id) => this._says(m, by.get(id));
    const ids = [...(plan?.places.map((p) => p.id) || []), ...yards.flatMap((y) => y.ids)].filter((id) => by.has(id));
    if (this._ranks?.length !== ids.length || this._ranks.some((id) => !ids.includes(id))) this._ranks = hcStripOrder(ids, says);
    if (!this._slide) this._el.scene.append(Object.assign((this._slide = document.createElement("div")), { className: "strip" }));
    const all = this._t("house_whole");
    hcFillParts(this._slide, [
      `<button class="cell whole" data-id="/whole" data-act="whole" title="${hcEsc(all)}" aria-label="${hcEsc(all)}"><span class="thumb">${hcIcon("mdi:home-search-outline")}</span><b>${hcEsc(this._t("title"))}</b><span class="said"></span></button>`,
      ...this._away(m, true).map((p) => `<button class="cell away" data-id="${hcEsc(p.id)}" data-act="more" data-entity="${hcEsc(p.id)}"><span class="thumb">${this._face(p)}</span><b>${hcEsc(p.name)}</b><span class="said ${p.level}">${hcEsc(p.place)}</span></button>`),
      ...this._ranks.map((id) => {
        const r = by.get(id);
        const here = this._here(m, id);
        return hcStripRoom({ id, name: r.name, src: this._picture(r, HC_THUMB.w, HC_THUMB.h, r.place === "outside"), s: says(id), faces: here.map((q) => this._face(q)).join(""), icon: hcIcon, label: this._label(m, r, says(id), here) });
      }),
    ]);
  }

  _here(m, id) {
    return m.view && !["family", "security"].includes(m.view.id) ? [] : m.people.filter((q) => q.room === id);
  }

  _label(m, r, says, here) {
    return [r.name, says.value, says.alert?.text, says.chip?.text, r.lit.length ? this._tn("lights_on", r.lit.length) : "", ...here.map((q) => q.name)].filter(Boolean).join(", ");
  }

  _away(m, here) {
    return here ? m.people.filter((p) => m.view?.coming?.includes(p.id)) : [];
  }

  // Those away, on their way or not: outside, in the view of the family. On a phone in the first row under the house.
  _coming(m, here) {
    const list = this._away(m, here);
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
    const here = this._here(m, r.id);
    const label = this._label(m, r, says, here);
    const at = [p.left, p.top, p.width, p.height].map((v) => v.toFixed(3));
    const { alert, chip } = says;
    const cable = r.parked?.how === "charging" && !p.loft && !p.yard ? hcCable(r.type, p.pw, p.ph, r.openings) : "";
    const robots = p.loft || m.view ? "" : hcRobotsOver(r.robots, p.pw, p.ph);
    // Drawn as it is; what it sees, outside only: a room would be all red
    const camera = !p.loft && r.cameras.length && (!m.view || m.view.id === "security") ? hcCamera(p.pw, p.ph, ["on", "idle", "hidden", "lost"].find((s) => r.cameras.includes(s)), p.yard) : "";
    return `<button class="room${p.loft ? " loft" : ""}${alert ? ` at-${alert.level}` : ""}" data-id="${hcEsc(r.id)}" data-act="room" aria-expanded="${this._open === r.id}" aria-label="${hcEsc(label)}" style="left:${at[0]}%;top:${at[1]}%;width:${at[2]}%;height:${at[3]}%">${p.loft ? "" : `<img alt="" src="${this._picture(r, p.pw, p.ph, p.yard, 0.3)}">`}${says.wash && !p.loft && !p.yard ? `<span class="wash ${says.wash}"></span>` : ""}${cable}${camera}${robots}<span class="tag ${alert?.level ?? says.level ?? ""}"><span class="what"><span>${hcEsc(r.name)}</span>${says.value ? `<i${says.level && !alert ? ' class="said"' : ""}>${hcEsc(says.value)}</i>` : ""}</span>${alert ? `<b>${hcEsc(this._wide ? alert.text : alert.short)}</b>` : ""}</span>${here.length ? `<span class="who">${here.map((q) => this._face(q)).join("")}</span>` : ""}${chip && !p.loft ? `<span class="chip ${chip.level}${chip.text ? " said" : ""}">${hcIcon(chip.icon)}${chip.text ? `<b>${hcEsc(chip.text)}</b>` : ""}</span>` : ""}</button>`;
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
      this._config.show_leaving === false ? "" : button("leaving", "green", "mdi:exit-run", this._t("leaving")),
      this._config.show_night === false ? "" : button("night", "blue", "mdi:weather-night", this._t("night")),
      this._config.show_replay === false ? "" : button("replay", "violet", "mdi:history", this._t("replay")),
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
    const known = r.act && !this._replay && ({ media: { icon: "mdi:pause", id: "pause" }, vacuum: { icon: "mdi:home-import-outline", id: "dock" }, mower: { icon: "mdi:home-import-outline", id: "dock" } }[r.kind] || (r.act.id ? r.act : null));
    return `<div class="row ${r.level}" data-id="${hcEsc(r.id)}">${press}${known ? `<button class="round ghost" data-act="${known.id}" data-entity="${hcEsc(r.act.entity ?? r.notice ?? r.id)}" aria-label="${hcEsc(known.label ?? this._t(known.id))}">${hcIcon(known.icon)}</button>` : ""}</div>`;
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
    if (m.leaving) return hcLeavingList(m.leaving, { t: (key, vars) => this._t(key, vars), row: (r) => this._row(r, r.sub, "more"), spared: this._spared, lang: this._lang });
    if (m.view?.id === "info") return hcInfoList(m.view.families, { t: (key, vars) => this._t(key, vars), tile: this._tile, unfolded: (f) => this._infoFolds.get(f.id) ?? f.unfolded });
    if (m.view) return hcViewList(m.view, { t: (key, vars) => this._t(key, vars), row: (r) => this._row(r, r.sub), open: !!this._link(m.view.id) });
    // On a wide screen what is long is folded, never what is serious
    const kept = (rows) => Math.max(HC_FOLD, rows.filter((r) => r.level === "red").length);
    const long = (rows) => this._wide && rows.length > kept(rows);
    const fold = (rows) => (long(rows) && !this._unfoldedLists ? rows.slice(0, kept(rows)) : rows);
    const more = (id, rows) => (long(rows) ? `<button class="more" data-id="more-${id}" data-act="lists" aria-expanded="${!!this._unfoldedLists}">${hcEsc(this._unfoldedLists ? this._t("less") : this._t("more_n", { n: rows.length - kept(rows) }))}${hcIcon(this._unfoldedLists ? "mdi:chevron-up" : "mdi:chevron-down")}</button>` : "");
    const list = (id, title, rows, none) => `<section class="list" data-id="${id}"><div class="line"><h2>${hcEsc(this._t(title))}</h2>${rows.length ? "" : `<span class="note ${id === "see" ? "green" : "grey"}">${hcEsc(this._t(none))}</span>`}</div>${rows.length ? `<div class="rows">${fold(rows).map((r) => this._row(r, r.sub)).join("")}${more(id, rows)}</div>` : ""}</section>`;
    return list("see", "see_to", m.see, "nothing_to_see") + list("running", "running", m.running, "nothing_running") + (m.today.length ? list("today", "today", m.today) : "") + this._foot(m);
  }

  // ── A room, open ──
  _about(m, r) {
    const outside = r.place === "outside";
    const fact = (icon, text) => (text ? `<span>${hcIcon(icon)}${hcEsc(text)}</span>` : "");
    const facts = fact("mdi:thermometer", r.temp) + fact("mdi:water-percent", r.humidity) + m.people.filter((p) => p.room === r.id).map((p) => fact("mdi:account", p.name)).join("");
    // The Room card has no section for the robots: they are shown here. The cards have it all, but for what is wrong
    const wrong = [...m.see.filter((s) => s.room === r.id), ...r.felt].map((s) => ({ ...s, act: false }));
    const own = [...wrong, ...(m.detail ? [] : m.running.filter((s) => s.room === r.id && s.kind !== "media" && !(s.kind === "vacuum" && m.clean.some((x) => x.id === s.id))))];
    // The gravest beside the name, how many others, and each under the header
    const others = wrong.filter((s) => s.kind !== "done").length - 1;
    const pills = r.alert ? `<span class="pill ${r.alert.level}">${hcEsc(r.alert.text)}</span>${others > 0 ? `<span class="pill others">+${others}</span>` : ""}` : "";
    const ground = outside ? `<img alt="" src="${hcYardPicture({ count: 1, w: 400, h: 150, night: this._night, sun: true, weather: this._sky, at: m.moment.at, season: m.moment.season })}">` : "";
    return `<div class="roomtop"><div class="art">${ground}<img alt="" src="${this._picture(r, 400, 150, outside)}"></div><button class="back" data-act="back" aria-label="${hcEsc(this._t("back"))}"><span>${hcIcon("mdi:arrow-left")}</span></button><div class="roomtext"><div class="roomhead"><h2>${hcEsc(r.name)}</h2>${pills}</div><div class="facts">${facts}</div></div></div>${own.length ? `<div class="rows tiles">${own.map((s) => this._row(s, "", "more")).join("")}</div>` : ""}${m.detail && !m.detail.blocks.length && !m.trend && !m.clean.length && !hcList(this._config.rooms?.[r.id]?.cards).length ? `<div class="empty">${hcEsc(this._t("no_entities"))}</div>` : ""}`;
  }

  // The robots of the open room, then those that may clean it, each told once. With several, each has its own button: the choice is
  // made there.
  _robots(m) {
    const { clean, detail } = m;
    const { lines = [], cards = [] } = detail?.blocks.find((x) => x.id === "robots") || {};
    const told = JSON.stringify(cards);
    // A card names it by its entity or by its device
    const shown = (id) => [id, this._hass.entities?.[id]?.device_id].some((x) => x && told.includes(JSON.stringify(x)));
    return this._lines({ lines: lines.filter((c) => !clean.some((x) => x.id === c.id)) }) + clean.map((c) => this._clean(c, shown(c.id), clean.length > 1)).join("");
  }

  // The robot that cleans the open room, among its robots: its row, with its buttons, or the one that sends it. Shown by a card of its
  // own just above, which says what it does, only the button; one of several says its name there again.
  _clean(c, shown, several) {
    const asks = ["ready", "sent"].includes(c.how);
    const send = (kind) => `<button class="${kind} ghost cyan" data-act="clean" data-entity="${hcEsc(c.id)}"${c.how === "sent" ? " disabled" : ""}>${kind === "action" ? hcIcon("mdi:robot-vacuum") : ""}<span>${hcEsc(this._t(c.how === "sent" ? "clean_sent" : "clean_room"))}</span></button>`;
    if (shown && !(asks && several)) return asks ? `<div class="does">${send("action")}</div>` : "";
    const round = (act, icon) => `<button class="round ghost" data-act="${act}" data-entity="${hcEsc(c.id)}" aria-label="${hcEsc(this._t(act === "halt" ? "pause" : act))}">${hcIcon(icon)}</button>`;
    const words = asks ? hcEsc(c.state) : [`<b>${hcEsc(c.state)}</b>`, ...c.done.map(hcEsc)].join(" · ");
    const acts = asks ? send("send") : `${c.how === "work" ? round("halt", "mdi:pause") : c.how === "still" ? round("resume", "mdi:play") : ""}${c.how === "back" ? "" : round("dock", "mdi:home-import-outline")}`;
    return `<div class="rows"><div class="row cyan" data-id="clean"><button class="open" data-act="more" data-entity="${hcEsc(c.id)}"><span class="ball">${hcIcon("mdi:robot-vacuum")}</span><span class="words"><span class="name">${hcEsc(c.name)}</span><span class="state">${words}</span></span></button>${acts}</div></div>`;
  }

  // The simple lines: what no installed card shows.
  _lines(detail) {
    if (!detail.lines.length) return "";
    const round = (act, icon, id, lit = false) => `<button class="round ghost${lit ? " lit" : ""}" data-act="${act}" data-entity="${hcEsc(id)}" aria-label="${hcEsc(this._t(act))}">${hcIcon(icon)}</button>`;
    const rows = detail.lines.map((c) => {
      const words = `<span class="ball">${hcIcon(c.icon)}</span><span class="words"><span class="name">${hcEsc(c.title)}</span><span class="state">${hcEsc(c.state)}</span></span>`;
      if (c.group) return `<div class="row ${c.level}" data-id="c-${c.id}"><button class="open" data-act="unfold" data-id="${c.id}" aria-expanded="${c.unfolded}">${words}${hcIcon(c.unfolded ? "mdi:chevron-up" : "mdi:chevron-down")}</button>${c.lit.length ? `<button class="round ghost lit" data-act="all_off" aria-label="${hcEsc(this._t("all_off"))}">${hcIcon("mdi:power")}</button>` : ""}</div>`;
      const act = ["lights", "air", "plugs"].includes(c.family) ? round("toggle", "mdi:power", c.id, c.on) : c.family === "covers" ? round("up", "mdi:arrow-up", c.id) + round("down", "mdi:arrow-down", c.id) : c.act ? round(c.act, c.act === "pause" ? "mdi:pause" : "mdi:home-import-outline", c.id) : "";
      return `<div class="row ${c.level}${c.inner ? " inner" : ""}" data-id="c-${hcEsc(c.id)}"><button class="open" data-act="more" data-entity="${hcEsc(c.id)}">${words}</button>${act}</div>`;
    });
    return `<div class="rows">${rows.join("")}</div>`;
  }

  _hasRoomCard() {
    return !!customElements.get("room-card");
  }

  // The families of the open room, or null when the Room card shows it: when it is asked for (`rooms.<id>.card`), or
  // when no mini card has something to show there.
  _detail(t) {
    const { card } = this._config.rooms?.[this._open] || {};
    const detail = hcDetail(this._hass, this._inventory, this._config, this._open, { t, tn: (base, n) => this._tn(base, n), lang: this._lang, folds: this._folds, running: this._model.running.filter((x) => x.room === this._open) });
    const wanted = card == null ? !detail.rich && this._config.use_cards !== false : card !== false;
    return wanted && this._hasRoomCard() && this._hass.areas?.[this._open] ? null : detail;
  }

  // The cards of the open room: the Room card without its header, or those of its families, with those of the config
  // (`rooms.<area>.cards`).
  _wanted(room) {
    if (!room) return { key: "", blocks: [] };
    const own = this._config.rooms?.[room.id] || {};
    const { detail } = this._model;
    const known = detail ? null : { show_environment: hcSenses(this._inventory.rooms.find((r) => r.id === room.id)), illustration: false, ...(this._config.animations === false ? { animations: false } : {}), ...(own.card === true ? {} : own.card), type: "custom:room-card", area: room.id, embedded: true, ...(this._config.language ? { language: this._config.language } : {}) };
    const blocks = (detail?.blocks || []).map(({ id, cards }) => ({ id, cards: cards.map((c) => this._calm(c)) }));
    // Those of the config, at their place among the others
    const order = hcCardOrder(this._config, room.id);
    if (this._model.trend) blocks.push({ id: "history", cards: [] });
    if (this._model.clean.length && !blocks.some((x) => x.id === "robots")) blocks.push({ id: "robots", cards: [] });
    blocks.push({ id: "cards", cards: hcList(own.cards) });
    const rank = (id) => (id === "robots" && this._ahead ? -1 : order.indexOf(id));
    blocks.sort((a, b) => rank(a.id) - rank(b.id));
    return { key: JSON.stringify([room.id, known, blocks]), known, blocks };
  }

  // Emptied, then filled a moment later, an open room would be shorter in between and the page would move up: its height is held
  _hold(room, key) {
    const { sheet } = this._el;
    if (room && this._roomOf === room.id && key === this._mounted) return;
    clearTimeout(this._settling);
    const held = room && this._roomOf === room.id ? `${sheet.offsetHeight}px` : "";
    if (sheet.style.minHeight !== held) sheet.style.minHeight = held;
    if (held) this._settling = setTimeout(() => sheet.style.removeProperty("min-height"), HC_SETTLE);
  }

  // Made when the room opens, kept while it stays open, each as long as its config is the same, dropped with the room: a
  // closed room costs nothing.
  _mount(room, { key, known, blocks }) {
    if (key === (this._mounted ?? "")) return;
    this._mounted = key;
    const same = room && this._roomOf === room.id;
    const before = same ? this._slots : new Map();
    const parts = same ? this._lineSlots : new Map();
    this._roomOf = room?.id ?? null;
    this._slots = new Map();
    this._roomCard = null;
    clearTimeout(this._late);
    this._late = null;
    const wanted = new Set(blocks.flatMap((b) => b.cards).map((c) => JSON.stringify(c)));
    // The card of the cameras takes other options without starting its streams again
    const told = (config) => {
      if (config.type !== "custom:home-camera-card") return null;
      const [id, slot] = [...before].find(([was, s]) => !wanted.has(was.trimEnd()) && ![...this._slots.values()].includes(s) && s.card?.localName === "home-camera-card") || [];
      if (!slot) return null;
      before.delete(id);
      try {
        slot.card.setConfig(config);
        return slot;
      } catch {
        return null;
      }
    };
    const keep = (config, make) => {
      let id = JSON.stringify(config);
      // The same card written twice
      while (this._slots.has(id)) id += " ";
      const slot = before.get(id) ?? told(config) ?? make(config);
      if (slot) this._slots.set(id, slot);
      return slot;
    };
    if (known) this._roomCard = keep(known, (config) => this._makeRoomCard(room, config))?.card ?? null;
    const nodes = [...this._slots.values()].map((s) => s.node);
    const add = (config) => nodes.push(keep(config, (c) => this._makeCard(c)).node);
    const part = (name) => Object.assign(document.createElement("div"), { className: name });
    this._lineSlots = new Map();
    for (const { id, cards } of blocks) {
      if (id === "cards") {
        cards.forEach(add);
        continue;
      }
      const own = parts.get(id) || part("lines");
      this._lineSlots.set(id, own);
      cards.forEach(add);
      // Before the Room card too
      if (known && id === "robots" && this._ahead) nodes.unshift(own);
      else nodes.push(own);
    }
    if (room) nodes.push((this._hint = (same && this._hint) || part("lines")));
    const { cards } = this._el;
    for (const node of [...cards.childNodes]) if (!nodes.includes(node)) node.remove();
    // A card that stays is not taken out of the page
    nodes.forEach((node, i) => {
      if (cards.childNodes[i] !== node) cards.insertBefore(node, cards.childNodes[i] ?? null);
    });
  }

  _makeRoomCard(room, config) {
    const el = document.createElement("room-card");
    try {
      el.setConfig(config);
    } catch (err) {
      // A wrong option in `rooms.<area>.card`: the rest of the room still shows
      console.error("ha-house-card: the Room card refused its options:", err.message);
      return null;
    }
    this._roomIds = this._idsOf(room.id, config);
    el.hass = this._hass;
    return { node: el, card: el };
  }

  // `animations: false` holds the cards the house opens still too. Those of the config keep their own options.
  _calm(config) {
    return this._config.animations === false && /^custom:/.test(config?.type) ? { animations: false, ...config } : config;
  }

  _makeCard(config, only = null) {
    const node = document.createElement("div");
    node.className = "extra";
    const slot = { node, card: null, only };
    // The room was closed, or the card left it, meanwhile
    const gone = () => ![...this._slots.values(), ...this._infoSlots.values()].includes(slot);
    Promise.resolve(window.loadCardHelpers?.()).then((helpers) => {
      if (!helpers || gone()) return;
      // A card whose code comes late asks to be made again
      const make = () => {
        const el = helpers.createCardElement(config);
        el.addEventListener("ll-rebuild", (ev) => {
          ev.stopPropagation();
          if (gone()) return;
          slot.card = null;
          node.replaceChildren();
          make();
        }, { once: true });
        el.hass = only ? hcOnlyParcel(this._hass, only) : this._hass;
        slot.card = el;
        node.appendChild(el);
      };
      make();
    }).catch((err) => console.error("ha-house-card: a card failed:", err.message));
    return slot;
  }

  // The cards of the view « Info »: the one its tile opened, those of the config, the code shown large
  _mountInfo() {
    const before = this._infoSlots;
    this._infoSlots = new Map();
    const families = this._model?.view?.id === "info" ? this._model.view.families : [];
    const hosts = new Map([...(this._el?.lists.querySelectorAll(".host") || [])].map((el) => [el.dataset.id, el]));
    const put = (key, host, config, only) => {
      const id = `${key}|${JSON.stringify(config)}`;
      const slot = before.get(id) ?? this._makeCard(config, only);
      this._infoSlots.set(id, slot);
      if (host.lastChild !== slot.node) host.replaceChildren(slot.node);
    };
    const tile = families.flatMap((f) => f.tiles || []).find((x) => x.id === this._tile);
    if (tile && hosts.has("host")) put(tile.id, hosts.get("host"), this._calm(tile.card), tile.only);
    families.find((f) => f.cards)?.cards.forEach((config, i) => {
      if (hosts.has(`own-${i}`)) put(`own-${i}`, hosts.get(`own-${i}`), config);
    });
    if (this._scanned) put("code", this._code.lastChild, this._scanned);
    else this._code?.lastChild.replaceChildren();
  }

  // The cards of the config get every update, as from a dashboard. The Room card, which looks through its whole room each
  // time, gets at once what changes in its room, and the rest of the house once a second at most.
  _follow(before) {
    const h = this._hass;
    // One parcel alone: its sensor, else what is no state (the theme, the language)
    const told = (id) => !before || h.states[id] !== before.states[id] || Object.keys(h).some((k) => k !== "states" && h[k] !== before[k]);
    for (const { card, only } of this._infoSlots.values()) {
      if (card && (!only || told(only.entity))) card.hass = only ? hcOnlyParcel(h, only) : h;
    }
    if (!this._slots.size) return;
    for (const { card } of this._slots.values()) if (card && card !== this._roomCard) card.hass = h;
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

  // ── The day again ──
  // The slider follows the time while it plays, and is left alone while a finger moves it.
  _drawReplay() {
    const { bar } = this._el;
    hcHide(bar, !this._replay);
    hcFill(bar, this._replay ? hcReplayBar(this._replay, { t: (key) => this._t(key), hass: this._hass, lang: this._lang }) : "");
    const slider = bar.querySelector("input");
    if (slider && Number(slider.value) !== this._replay.step) slider.value = this._replay.step;
    if (slider) slider.style.setProperty("--at", `${(this._replay.step / HC_STEPS) * 100}%`);
  }

  _startReplay() {
    this._leaving = false;
    this._view = null;
    this._replay = new HcReplay(this._hass, this._inventory, Date.now(), () => this.isConnected && this._replay && this._render());
    this._show(null);
    // On a phone the button is far under the house, which is what is looked at, with the slider under it
    this._toTop();
    this._el.bar.scrollIntoView({ block: "nearest" });
  }

  // On a phone, when the top of the card is above the screen, it is brought back. Only on a press: an update never moves the page.
  _toTop() {
    if (!this._wide && this.getBoundingClientRect().top < 0) this.scrollIntoView({ block: "start" });
  }

  // ── A long press ──
  _press(ev) {
    this._held = false;
    clearTimeout(this._holding);
    const room = ev.target.closest?.(HC_ROOM);
    if (!room || ev.button || this._replay) return;
    const { id } = room.dataset;
    this._from = [ev.clientX, ev.clientY];
    if (!this._inventory.rooms.find((r) => r.id === id)?.lights.length) return;
    room.classList.add("pressed");
    this._pressed = room;
    this._holding = setTimeout(() => {
      this._held = true;
      this._unpress();
      const { lit } = this._model.rooms.find((r) => r.id === id) || { lit: [] };
      const { lights } = this._inventory.rooms.find((r) => r.id === id) || { lights: [] };
      hcCall(this._hass, "homeassistant", lit.length ? "turn_off" : "turn_on", { entity_id: lit.length ? lit : lights });
      window.dispatchEvent(new CustomEvent("haptic", { detail: "medium" }));
    }, HC_HOLD);
  }

  _release(ev) {
    // The click of a long press comes just after the finger leaves, never after a gesture given up: the next one is another press
    if (this._held && ev.type === "pointercancel") this._held = false;
    else if (this._held && ev.type === "pointerup") setTimeout(() => (this._held = false), HC_HOLD - 100);
    if (!this._pressed || (ev.type === "pointermove" && Math.hypot(ev.clientX - this._from[0], ev.clientY - this._from[1]) < HC_SLIP)) return;
    clearTimeout(this._holding);
    this._unpress();
  }

  _unpress() {
    this._pressed?.classList.remove("pressed");
    this._pressed = null;
  }

  // ── On a wall tablet ──
  _watchTablet() {
    if (!this._config?.tablet || this._kind === "mini") {
      this._tablet?.stop();
      this._tablet = null;
      this._resting = false;
      return;
    }
    this._tablet ||= new HcTablet(this, (left) => this._rest(left));
    if (this.isConnected) this._tablet.start();
  }

  // Not in the editor of the dashboard, which it would cover
  get _spread() {
    return !!this._tablet?.spread && !this.preview;
  }

  // Over the whole screen, the card is as wide as lets the house stand in its height
  _stretch() {
    const spread = this._spread;
    if (this.classList.contains("spread") !== spread) this.classList.toggle("spread", spread);
    const { plan, yards } = spread && this._wide ? this._plan("wide", this._short) : {};
    const width = plan ? `${Math.max(HC_WIDE, Math.floor((innerHeight - (this._el.views.hidden && !this._replay ? HC_HEAD : HC_BARS)) / HC_HOME / (1 / plan.ratio + yards.reduce((sum, { w, h }) => sum + h / w, 0))))}px` : "";
    if (this.style.getPropertyValue("--spread") !== width) this.style.setProperty("--spread", width);
    this._beside();
  }

  // A phone on its side: the house as wide as the height of the screen lets it be, under the bar of Home Assistant. Measured when the
  // plan or the screen changes, not at each drawing, and never for the bars of the browser, that come and go with a scroll. A screen higher
  // than that, a phone unfolded, has its floors higher: what is left, in the units of the plan, is returned.
  _beside(measured = false) {
    const { plan, yards } = this._lying ? this._plan("phone", this._short) : {};
    const key = plan ? `${innerWidth} ${this.clientWidth} ${plan.key}` : "";
    const same = key === (this._sideOf ?? "");
    if (same && (!plan || !measured)) return this._spare || 0;
    this._sideOf = key;
    if (!same || Math.abs(innerHeight - this._sideTall) > this._sideTall * HC_BESIDE.bars) this._sideTall = innerHeight;
    const top = plan ? this.getBoundingClientRect().top + scrollY : 0;
    const under = top >= 0 && top < innerHeight / 2 ? top : 56;
    const shape = plan ? 1 / plan.ratio + yards.reduce((sum, { w, h }) => sum + h / w, 0) : 1;
    const wide = plan ? Math.round(Math.min(this.clientWidth * HC_BESIDE.most, Math.max(HC_BESIDE.least, (this._sideTall - under) / shape))) : 0;
    const spare = plan ? Math.max(0, Math.floor(((this._sideTall - under) / wide - shape) * plan.w)) : 0;
    // A pixel more or less is a rounding: not worth another drawing
    if (!same || Math.abs(spare - this._spare) > 2) this._spare = spare;
    for (const [name, value] of [["--beside", plan ? `${wide}px` : ""], ["--under", plan ? `${Math.round(under)}px` : ""]]) if (this.style.getPropertyValue(name) !== value) this.style.setProperty(name, value);
    return this._spare;
  }

  _openWall() {
    const cameras = hcWallCameras(this._inventory, this._model.rooms);
    if (this._wall || !cameras.length) return;
    this._wall = hcOpenWall(this.shadowRoot, hcWallConfig(cameras, this._config), this._hass, (on) => {
      if (!on) this._wall = null;
      this._cover(on);
      if (on) return;
      this._render();
      // The window has its size back a little later
      setTimeout(this._onResize, HC_WALL_LEFT);
      this._el?.head.querySelector('[data-act="cameras"]')?.focus({ preventScroll: true });
    });
  }

  /** Was the wall on? It is left then. */
  _leaveWall() {
    if (!this._wall) return false;
    this._wall.toggleWall();
    return true;
  }

  // Under the wall the house is not drawn, moves nothing, and its own cameras stop: one stream a camera. It keeps its place in
  // the page, which must not move
  _cover(on) {
    this._covered = on;
    if (!this._frame) return;
    if (on) this._frame.style.setProperty("contain-intrinsic-height", `${this._frame.clientHeight}px`);
    else this._frame.style.removeProperty("contain-intrinsic-height");
    this._frame.style.contentVisibility = on ? "hidden" : "";
    // Before Safari 18: out of the screen, where the cameras stop too, without moving the page
    if (!globalThis.CSS?.supports?.("content-visibility", "hidden")) this._frame.style.transform = on ? "translateY(-99999px)" : "";
  }

  // Left alone: back on the house, dimmed by night
  _rest(left = true) {
    this._resting = left;
    if (!left) return;
    this._leaving = false;
    this._replay?.play(false);
    this._replay = null;
    if ((this._view ?? null) !== this._homeView || this._open) this._turn(this._homeView);
    else this._render();
  }

  // Where an open room takes the place of the house, under a finger
  get _handheld() {
    return !this._wide && !this.preview && !!globalThis.matchMedia?.("(pointer: coarse)").matches;
  }

  // ── What a press does ──
  _show(id) {
    if (id) {
      this._leaving = false;
      this._landing = false;
    }
    if (id !== this._open) {
      this._folds = new Map();
      this._ahead = null;
      this._trend = null;
    }
    this._open = id;
    if (this.isConnected) this._wayBack.follow(!!id && this._handheld);
    this._render();
    // The column of a wide card scrolls by itself: what comes is read from its top
    if (this._drawn) for (const el of [this._el.lists, this._el.sheet]) if (el.scrollTop) el.scrollTop = 0;
  }

  _act(act, { entity, room, id }) {
    const h = this._hass;
    const m = this._model;
    if (act.startsWith("own-")) return this._run(this._own()[Number(act.slice(4))]);
    switch (act) {
      case "lists":
        this._unfoldedLists = !this._unfoldedLists;
        return this._render();
      case "emptied":
        HC_DONE.set(entity, { emptied: Date.now() });
        return this._render();
      case "leaving":
        this._spared.clear();
        this._leaving = true;
        return this._turn(null, true);
      case "night":
        // The alarm is offered, never taken for granted
        this._spared = new Set(["alarm"]);
        return this._turn(null, "night");
      case "stay":
        this._leaving = false;
        return this._render();
      case "spare":
        if (!this._spared.delete(id.slice(2))) this._spared.add(id.slice(2));
        return this._render();
      case "leave":
        return hcLeave(h, m.leaving, this._spared);
      case "replay":
        return this._startReplay();
      case "now":
        this._replay.play(false);
        this._replay = null;
        return this._render();
      case "play":
        this._replay.play(!this._replay.playing);
        return this._render();
      case "cameras":
        return this._openWall();
      case "spread":
        this._tablet.spreadOut(!this._tablet.spread);
        return this._render();
      case "wake":
        this._resting = false;
        return this._render();
      case "room": {
        // The past is looked at: its rooms do not open
        if (this._replay) return;
        const next = room || id;
        return this._go(this._open === next ? null : next);
      }
      case "view":
        return this._turn(id === "home" || (id === this._view && HC_VIEWS[id].bell) ? null : id);
      case "whole":
        this._whole = !this._whole;
        hcKeepWhole(this._whole);
        this._lower(() => this._render());
        // What was pressed is gone: its counterpart takes the focus
        return this._el.scene.querySelector(this._stripped ? ".whole" : ".refold")?.focus({ preventScroll: true });
      case "done":
        return hcCall(h, "maintenance", "done", { item: entity });
      case "lock":
        return hcCall(h, "lock", "lock", { entity_id: entity });
      case "seen":
        return hcCall(h, "notify_hub", "acknowledge", { id: entity });
      case "back":
        return this._go(null);
      case "fam": {
        const f = m.view.families.find((x) => x.id === id);
        const open = !(this._infoFolds.get(id) ?? f.unfolded);
        this._infoFolds.set(id, open);
        if (!open && this._tile?.startsWith(`${id}:`)) this._tile = null;
        return this._render();
      }
      case "tile": {
        const x = m.view.families.flatMap((f) => f.tiles || []).find((y) => y.id === id);
        if (!x) return;
        // Without its card, what Home Assistant knows of it
        if (!x.card || (x.entity && !customElements.get(x.card.type.slice(7)))) return x.entity && hcMoreInfo(this, x.entity);
        if (x.full) {
          this._scanned = x.card;
          this._mountInfo();
          this._code.firstChild.setAttribute("aria-label", this._t("ed_close"));
          this._code.setAttribute("aria-label", x.name);
          return this._code.showModal();
        }
        this._tile = this._tile === id ? null : id;
        return this._render();
      }
      case "uncode":
        return this._code.close();
      case "untile": {
        const from = this._tile;
        this._tile = null;
        this._render();
        // The focus goes back to what opened it
        return [...this.shadowRoot.querySelectorAll(".info-tile, .feast")].find((el) => el.dataset.id === from)?.focus({ preventScroll: true });
      }
      case "unfold":
        this._folds.set(id, !(this._folds.get(id) ?? (id === "history" && !!this._model.trend?.unfolded)));
        return this._render();
      case "all_off":
        return hcCall(h, "homeassistant", "turn_off", { entity_id: m.detail.blocks.find((x) => x.id === "lights").lines.find((c) => c.group).lit });
      case "trend":
        this._trend = id;
        return this._render();
      case "clean":
        this._cleaning.send(entity, this._open, Date.now());
        this._render();
        // Refused, which Home Assistant says, it can be asked again at once
        return Promise.resolve(h.callService("vacuum", "clean_area", { entity_id: entity, cleaning_area_id: [this._open] })).catch(() => {
          this._cleaning.forget(entity);
          if (this.isConnected) this._render();
        });
      case "halt":
        return hcCall(h, "vacuum", "pause", { entity_id: entity });
      case "resume":
        return hcCall(h, "vacuum", "start", { entity_id: entity });
      case "watch":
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
  _turn(view, leaving = false) {
    this._landing = false;
    this._leaveInfo();
    const other = view !== this._view;
    if (other) this._ranks = null;
    this._lower(() => {
      this._view = view;
      this._leaving = leaving;
      this._show(null);
    });
    // What the new view has to say comes first
    if (other && this._stripped) this._slide?.scrollTo({ left: 0 });
  }

  // The house gives way to its strip: the bar of the views stays under the finger as long as there is a page above it, never its
  // list alone. The other way nothing moves: the house is what is looked at. Nor when a tablet left alone comes back by itself.
  _lower(change) {
    const at = () => this._el?.views.getBoundingClientRect().top ?? 0;
    const before = at();
    change();
    const moved = this._phone && this._stripped && !this._resting ? at() - before : 0;
    if (moved < 0) window.scrollBy(0, moved);
  }

  // The next time, it opens on what counts then
  _leaveInfo() {
    this._infoFolds = new Map();
    this._infoSeen = new Map();
    this._infoAt = Date.now();
    this._tile = null;
    if (this._code?.open) this._code.close();
  }

  // What a family is as the view opens stays, whatever comes later: nothing folds nor unfolds by itself under the finger. The first
  // moment is left to the calendars and the forecast, which answer then; even there, nothing folds.
  _steady(families) {
    const opening = Date.now() - this._infoAt < HC_OPENING;
    for (const f of families) {
      if (!f.auto) continue;
      const was = this._infoSeen.get(f.id) ?? false;
      f.unfolded = was || (opening && f.unfolded);
      this._infoSeen.set(f.id, f.unfolded);
    }
  }

  // A page of Home Assistant, without loading it all again.
  _goto(ev, href) {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
    ev.preventDefault();
    history.pushState(null, "", href);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  }

  // On a phone the room takes the place of the house, and would open on its middle.
  _go(id) {
    const left = this._open;
    if (id && !left) this._slid = (this._stripped && this._slide?.scrollLeft) || 0;
    this._show(id);
    // Hidden behind the room, the strip went back to its start
    if (!id && this._slid && this._stripped && this._slide) this._slide.scrollLeft = this._slid;
    this._toTop();
    // On a phone, back on the house: from the top of the page, when the card is on its first screen. Not from a window over the page
    if (!id && this._handheld && scrollY && this.getBoundingClientRect().top + scrollY < innerHeight / 2 && !hcBoxed(this)) scrollTo({ top: 0 });
    // The focus goes in the room, then back to it
    const to = id ? this.shadowRoot.querySelector(".back") : [...this.shadowRoot.querySelectorAll(HC_ROOM)].find((el) => el.dataset.id === left && el.offsetParent);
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
