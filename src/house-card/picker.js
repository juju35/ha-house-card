// ── Card picker: light previews ──────────────────────────────────────────────
// Home Assistant's card picker builds a live preview of every card that registers with `preview: true`, all at once
// and with no lazy loading. A preview here is drawn only once it scrolls into view: the picker calls getStubConfig()
// right before it creates the preview, which marks the next instance of that card; once connected under
// <hui-card-picker>, that instance holds Home Assistant's state (no render, no history, no animation) until it is
// visible. Anywhere else (a dashboard, the editor's preview) the card behaves as before.
import { HC_URL, HC_VERSION } from "./core.js";
import { HouseCard } from "./card.js";
import { HouseCardsEditor } from "./editor-cards.js";
import { HouseRoomsEditor } from "./editor-rooms.js";
import { HouseCardEditor, HouseMiniCardEditor } from "./editor.js";
import { HouseMiniCard } from "./mini-card.js";

export const pickerLazy = (Card) => {
  if (typeof IntersectionObserver !== "function") return Card;
  let marks = [];
  const STALE_MS = 5000;
  return class extends Card {
    static getStubConfig(...args) {
      marks.push(Date.now());
      return Card.getStubConfig ? Card.getStubConfig(...args) : {};
    }

    constructor() {
      super();
      const now = Date.now();
      marks = marks.filter((t) => now - t < STALE_MS);
      if (marks.length) {
        marks.shift();
        this._plHold = true;
      }
    }

    set hass(hass) {
      if (this._plHold) this._plHass = hass;
      else super.hass = hass;
    }

    get hass() {
      return this._plHold ? this._plHass : super.hass;
    }

    connectedCallback() {
      if (!this._plHold) return super.connectedCallback?.();
      if (this.getRootNode()?.host?.localName !== "hui-card-picker") return this._plRelease();
      if (this._plIo) return;
      // A custom element is inline until its styles arrive: a block of a card's height keeps the cells apart, so
      // that only the previews actually on screen intersect.
      this.style.display = "block";
      this.style.minHeight = "120px";
      this._plIo = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) this._plRelease();
        },
        { rootMargin: "200px" },
      );
      this._plIo.observe(this);
    }

    disconnectedCallback() {
      if (this._plHold) return;
      super.disconnectedCallback?.();
    }

    _plRelease() {
      this._plIo?.disconnect();
      this._plIo = null;
      this._plHold = false;
      this.style.display = "";
      this.style.minHeight = "";
      if (this._plHass !== undefined) super.hass = this._plHass;
      this._plHass = undefined;
      if (this.isConnected) super.connectedCallback?.();
    }
  };
};

const pickerDefine = (Card, Editor, name, description) => {
  if (customElements.get(Card.tag)) return;
  customElements.define(Card.tag, pickerLazy(Card));
  customElements.define(`${Card.tag}-editor`, Editor);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: Card.tag, name, description, preview: true, documentationURL: HC_URL });
};

if (!customElements.get(HouseCard.tag)) console.info(`%c HA-HOUSE-CARD %c v${HC_VERSION} `, "background:#e5531f;color:#fff;font-weight:700", "");
if (!customElements.get("house-cards-editor")) customElements.define("house-cards-editor", HouseCardsEditor);
if (!customElements.get("house-rooms-editor")) customElements.define("house-rooms-editor", HouseRoomsEditor);
pickerDefine(HouseCard, HouseCardEditor, "House", "Your home cut in half, a room per area: lights, shutters, open windows, who is home, and a tap to open a room");
pickerDefine(HouseMiniCard, HouseMiniCardEditor, "House mini", "The house in one header, which unfolds into the whole card");
