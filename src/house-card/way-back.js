// ── The gesture back, on a phone ──
// A swipe from the left edge leaves an open room for the house, as in any app. Only then: on the house, the gesture is left as it is.
// The app of Home Assistant asks for its sidebar on that gesture; a browser, and Android, go back in the history. So an open room
// takes the first for itself, and is a step of the second, at the same address: Home Assistant has nothing to do then.
const HC_ROOM_STEP = "houseRoom";
const hcAtStep = () => !!history.state?.[HC_ROOM_STEP];
// The menu button says nothing more than its name: only the gesture asks for the sidebar to open
const HC_MENU_EVENT = "hass-toggle-menu";

/** `leave`: goes back to the house. `free`: may the gesture be taken now? */
export class HcWayBack {
  constructor(leave, free) {
    this._leave = leave;
    this._free = free;
    this._on = false;
    this._menu = (ev) => {
      if (!this._on || ev.detail?.open !== true || !this._free()) return;
      ev.stopImmediatePropagation();
      this._leave();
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
      this._on = false;
      this._leave();
    };
  }

  start() {
    window.addEventListener(HC_MENU_EVENT, this._menu, true);
    window.addEventListener("popstate", this._pop);
  }

  stop() {
    this.drop();
    this._leaving = false;
    window.removeEventListener(HC_MENU_EVENT, this._menu, true);
    window.removeEventListener("popstate", this._pop);
  }

  /** A room is open, or none is any more. */
  follow(open) {
    if (open === this._on) return;
    this._on = open;
    if (open) {
      if (!this._leaving) this._step();
    } else if (hcAtStep()) {
      this._leaving = true;
      history.back();
    }
  }

  /** Closed by something else than a press in the card, which may be going to another page: the history is not moved. */
  drop() {
    if (this._on && hcAtStep()) history.replaceState({ ...history.state, [HC_ROOM_STEP]: undefined }, "");
    this._on = false;
  }

  _step() {
    this._href = location.href;
    if (!hcAtStep()) history.pushState({ ...history.state, [HC_ROOM_STEP]: true }, "");
  }
}
