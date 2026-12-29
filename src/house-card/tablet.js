// ── On a tablet on the wall ──
// `tablet: true`: a button spreads the card over the whole screen, and this browser remembers it. Left alone for a minute, the
// card comes back on the house; by night it is then dimmed, and the first touch only wakes it.
const HC_IDLE = 60000;
const HC_SPREAD = "ha-house-card.spread";

/** `rest`: called with `true` once the card is left alone, with `false` when it is touched. */
export class HcTablet {
  constructor(card, rest) {
    this._card = card;
    this._rest = rest;
    this._heard = () => this.touched();
    try {
      this.spread = localStorage.getItem(HC_SPREAD) === "1";
    } catch {
      this.spread = false;
    }
  }

  start() {
    if (this._on) return;
    this._on = true;
    for (const type of ["pointerdown", "keydown"]) this._card.addEventListener(type, this._heard, true);
    this.touched();
  }

  stop() {
    this._on = false;
    clearTimeout(this._timer);
    for (const type of ["pointerdown", "keydown"]) this._card.removeEventListener(type, this._heard, true);
  }

  touched() {
    clearTimeout(this._timer);
    this._rest(false);
    if (this._on) this._timer = setTimeout(() => this._rest(true), HC_IDLE);
  }

  /** The browser gives its whole screen only on a press; without it, the card still covers the page. */
  spreadOut(on) {
    this.spread = on;
    try {
      localStorage.setItem(HC_SPREAD, on ? "1" : "0");
    } catch {
      // A browser that keeps nothing: only for this time
    }
    const page = document.documentElement;
    if (on) page.requestFullscreen?.()?.catch?.(() => {});
    else if (document.fullscreenElement) document.exitFullscreen?.()?.catch?.(() => {});
  }
}
