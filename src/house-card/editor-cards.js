// ── The other cards of a room, in the visual editor ──
// Home Assistant's own editor of a stack of cards: its picker to add one, then the form of the card or its YAML, moved, copied or
// deleted. It is only fetched once unfolded. Without it, the cards of the config are counted and kept.
import { HC_EDITOR_STYLES } from "./editor-styles.js";
import { hcEsc } from "./helpers.js";
import { hcFill } from "./redraw.js";

/** The editor of Home Assistant for several cards, or null when it cannot be had. */
const hcStackEditor = async () => {
  const helpers = await window.loadCardHelpers?.();
  // Its code comes with the first card of the kind
  helpers?.createCardElement({ type: "vertical-stack", cards: [] });
  if (!helpers) return null;
  await customElements.whenDefined("hui-vertical-stack-card");
  const editor = await customElements.get("hui-vertical-stack-card").getConfigElement();
  // Its only field of its own, the title of the stack, which there is none of here
  editor._schema = [];
  return editor;
};

export class HouseCardsEditor extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${HC_EDITOR_STYLES}</style><details class="box"><summary><ha-icon icon="mdi:card-plus-outline"></ha-icon><span></span><ha-icon icon="mdi:chevron-down"></ha-icon></summary><p></p><div class="stack"></div></details>`;
    this._box = root.querySelector("details");
    this._box.addEventListener("toggle", () => this._box.open && this._load());
    // What the fields of these cards say is theirs, not the room's
    for (const type of ["value-changed", "input", "change", "click", "pointerdown"]) root.addEventListener(type, (ev) => ev.stopPropagation());
    root.addEventListener("config-changed", (ev) => {
      ev.stopPropagation();
      this._took(ev.detail.config?.cards);
    });
  }

  /** `room`: whose cards they are, `t`: the texts, `help`: the one under the title. */
  setup({ hass, lovelace, room, cards, t, help = "ed_other_cards_help" }) {
    this._help = help;
    if (room !== this._of) {
      this._of = room;
      this._box.open = false;
      this._drop();
    }
    this._t = t;
    this._hass = hass;
    this._lovelace = lovelace;
    const now = JSON.stringify(cards);
    if (now !== this._now) {
      this._now = now;
      this._cards = cards;
      this._editor?.setConfig({ type: "vertical-stack", cards });
    }
    this._words();
    this.hass = hass;
  }

  set hass(hass) {
    this._hass = hass;
    if (this._editor) Object.assign(this._editor, { hass, lovelace: this._lovelace });
  }

  _words(failed = this._failed) {
    this._failed = failed;
    const n = this._cards.length;
    hcFill(this._box.querySelector("summary span"), `${hcEsc(this._t("ed_other_cards"))}${n ? ` <i>${n}</i>` : ""}`);
    hcFill(this._box.querySelector("p"), hcEsc(failed ? this._t("ed_yaml_cards", { n }) : this._t(this._help)));
  }

  _drop() {
    this._editor?.remove();
    this._editor = this._loading = null;
  }

  async _load() {
    if (this._loading) return;
    const mine = {};
    this._loading = mine;
    const editor = await hcStackEditor().catch(() => null);
    // Another room meanwhile
    if (this._loading !== mine) return;
    this._words(!editor);
    if (!editor) return;
    editor.setConfig({ type: "vertical-stack", cards: this._cards });
    this._editor = editor;
    this.hass = this._hass;
    this._box.querySelector(".stack").append(editor);
  }

  _took(cards) {
    // A YAML being typed is not a card yet
    if (!Array.isArray(cards) || cards.some((c) => !c || typeof c !== "object" || !c.type)) return;
    this._cards = cards;
    this._now = JSON.stringify(cards);
    this._words();
    this.dispatchEvent(new CustomEvent("cards-changed", { detail: { cards }, bubbles: true, composed: true }));
  }
}
