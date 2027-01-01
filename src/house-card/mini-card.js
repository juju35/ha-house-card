// ── The mini card: the header alone, which unfolds into the whole card ──
import { HouseCard } from "./card.js";
import { hcEsc, hcInDialog } from "./helpers.js";
import { hcFill } from "./redraw.js";

export class HouseMiniCard extends HouseCard {
  static tag = "house-mini-card";

  _kind = "mini";

  constructor() {
    super();
    // A click elsewhere folds the card back
    this._outside = (ev) => {
      if (this._kind === "full" && !ev.composedPath().includes(this) && !hcInDialog(ev)) this._unfold(false);
    };
  }

  connectedCallback() {
    super.connectedCallback();
    if (this._kind === "full") document.addEventListener("click", this._outside);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener("click", this._outside);
    if (this._kind === "full") this._unfold(false);
  }

  _unfold(open) {
    this._kind = open ? "full" : "mini";
    this._open = null;
    this._wayBack.drop();
    this._view = null;
    this._landing = open;
    this._leaving = false;
    this._replay?.play(false);
    this._replay = null;
    this._feeds?.follow(null);
    this._mounted = "";
    this._roomOf = null;
    this._slots = new Map();
    this._roomCard = null;
    this._watchTablet();
    document[open ? "addEventListener" : "removeEventListener"]("click", this._outside);
    this._render();
    if (open) return;
    this.classList.remove("spread");
    this.style.removeProperty("--spread");
  }

  _parts() {
    const fold = `<button class="fold" data-act="fold"><span><ha-icon icon="mdi:arrow-${this._kind === "mini" ? "expand" : "collapse"}"></ha-icon></span></button>`;
    return this._kind === "mini" ? `<div class="mini" data-act="fold"></div>${fold}` : super._parts() + fold;
  }

  _act(act, data) {
    if (act === "fold") {
      this._wayBack.follow(false);
      if (this._tablet?.spread) this._tablet.spreadOut(false);
      return this._unfold(this._kind === "mini");
    }
    return super._act(act, data);
  }

  _draw() {
    const fold = this.shadowRoot.querySelector(".fold");
    const label = this._t(this._kind === "mini" ? "unfold" : "fold");
    if (fold && fold.getAttribute("aria-label") !== label) fold.setAttribute("aria-label", label);
    if (this._kind === "full") return super._draw();
    this._classes();
    this._fillMini(this._model);
  }

  _fillMini(m) {
    const { plan } = this._plan("mini");
    const by = new Map(m.rooms.map((r) => [r.id, r]));
    const rooms = plan?.places.filter((p) => !p.loft).map((p) => `<span class="room" data-id="${hcEsc(p.id)}" style="left:${p.left.toFixed(3)}%;top:${p.top.toFixed(3)}%;width:${p.width.toFixed(3)}%;height:${p.height.toFixed(3)}%"><img alt="" src="${this._picture(by.get(p.id), p.pw, p.ph, false)}"></span>`);
    const strip = plan ? `<div class="strip" style="width:${(90 * plan.ratio).toFixed(1)}px"><img class="shell" alt="" src="${this._shell(plan, m)}">${rooms.join("")}</div>` : "";
    hcFill(this._el.mini, `${strip}<div class="ground"></div><div class="head">${this._miniHead(m)}</div>`);
  }

  _miniHead(m) {
    const s = this._status(m);
    const chip = (level, icon, text) => (text ? `<span class="${level}"><ha-icon icon="${icon}"></ha-icon>${hcEsc(text)}</span>` : "");
    return `<span class="badge ${s.level}"><ha-icon icon="mdi:home-variant"></ha-icon></span><div class="titles"><div class="line"><span class="title">${hcEsc(this._config.title || this._t("title"))}</span><span class="pill ${s.level}">${hcEsc(s.text)}</span></div><div class="chips">${chip("green", "mdi:account", m.people.length ? `${m.people.filter((p) => p.home).length}/${m.people.length}` : "")}${chip("amber", "mdi:lightbulb", m.lit.length ? String(m.lit.length) : "")}${chip("blue", "mdi:thermometer", m.temp)}</div></div>`;
  }

  getCardSize() {
    return this._kind === "mini" ? 2 : super.getCardSize();
  }
}
