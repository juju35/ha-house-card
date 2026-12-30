// ── The gesture back, on a phone ──
// A swipe from the left edge leaves an open room for the house, as in any app. Only then: on the house, the gesture is left as it is.
// The app of Home Assistant asks for its sidebar on that gesture; a browser, and Android, go back in the history. So an open room
// takes the first for itself, and is a step of the second, at the same address: Home Assistant has nothing to do then.
const HC_ROOM_STEP = "houseRoom";
const hcAtStep = () => !!history.state?.[HC_ROOM_STEP];
// The menu button says nothing more than its name: only the gesture asks for the sidebar to open
const HC_MENU_EVENT = "hass-toggle-menu";

// The cards of the page with a room open: each its own step
const HC_AWAY = new Set();
let hcUndoing = false;
// Longer than what a press on a link takes to go to another page, or a browser to go back
const HC_STEP_WAIT = 500;

/** `leave`: goes back to the house. `over`: leaves what covers the room, and says whether there was anything. */
export class HcWayBack {
  constructor(leave, over) {
    this._on = false;
    this._menu = (ev) => {
      if (!this._on || ev.detail?.open !== true) return;
      ev.stopImmediatePropagation();
      if (!over()) leave();
    };
    this._pop = (ev) => {
      // Back from a dialog opened over the room
      if (ev.state?.[HC_ROOM_STEP]) return;
      const left = this._leaving;
      this._leaving = false;
      if (!(left || this._on) || location.href !== this._href) return;
      // Another room was opened before the browser was done
      if (left && this._on) return this._step();
      if (!this._on) return;
      if (over()) return this._step();
      this._turn(false);
      leave();
    };
  }

  start() {
    this._live = true;
    window.addEventListener(HC_MENU_EVENT, this._menu, true);
    window.addEventListener("popstate", this._pop);
    // Back from another page, on the step of a room closed since: it leads nowhere
    this._tidy();
  }

  stop() {
    this._live = false;
    this._turn(false);
    this._leaving = false;
    window.removeEventListener(HC_MENU_EVENT, this._menu, true);
    window.removeEventListener("popstate", this._pop);
  }

  /** A room is open, or none is any more. */
  follow(open) {
    if (open === this._on) return;
    this._turn(open);
    if (open) {
      if (!this._leaving) this._step();
    } else if (hcAtStep()) {
      this._undo();
    }
  }

  _turn(on) {
    this._on = on;
    HC_AWAY[on ? "add" : "delete"](this);
  }

  // Any card of the page may be the one that hears of it: one goes back, once
  _undo() {
    if (hcUndoing) return;
    hcUndoing = true;
    this._leaving = true;
    this._href = location.href;
    const done = () => (hcUndoing = false);
    addEventListener("popstate", done, { once: true });
    // A tab restored without what was before has nowhere to go back to
    setTimeout(() => {
      done();
      this._leaving = false;
    }, HC_STEP_WAIT);
    history.back();
  }

  _tidy() {
    if (this._live && hcAtStep() && !HC_AWAY.size) this._undo();
  }

  /** Closed by something else than a press in the card, which may be going to another page: its step is undone if the page stays. */
  drop() {
    if (!this._on) return;
    this._turn(false);
    setTimeout(() => this._tidy(), HC_STEP_WAIT);
  }

  _step() {
    this._href = location.href;
    if (!hcAtStep()) history.pushState({ ...history.state, [HC_ROOM_STEP]: true }, "");
  }
}
