// ── The rooms in a strip ──
// On a phone, a view is read for its list: the house over it gives way to its rooms, side by side in one row that slides. Those
// with something to say come first. The house comes back with a button, and this browser remembers which one is wanted.
import { hcEsc } from "./helpers.js";

const HC_STRIP_KEY = "ha-house-card.whole";
/** The size a room is drawn at in the strip; it is shown at two thirds of it, or so. */
export const HC_THUMB = { w: 144, h: 108 };

export const hcWholeKept = () => {
  try {
    return localStorage.getItem(HC_STRIP_KEY) === "1";
  } catch {
    return false;
  }
};
export const hcKeepWhole = (on) => {
  try {
    localStorage.setItem(HC_STRIP_KEY, on ? "1" : "0");
  } catch {
    // A browser that keeps nothing: only for this time
  }
};

const hcLoud = (s) => (s.alert ? ({ red: 0 }[s.alert.level] ?? 1) : ["red", "amber"].includes(s.level) ? 2 : s.chip?.text ? 3 : 4);
/** The IDs of the rooms, what they say first, then as they stand in the house. */
export const hcStripOrder = (ids, says) => ids.map((id, i) => [id, i, hcLoud(says(id))]).sort((a, b) => a[2] - b[2] || a[1] - b[1]).map(([id]) => id);

/** A room of the strip. `s`: what it says; `faces`: who is there, drawn. */
export const hcStripRoom = ({ id, name, src, s, faces, icon, label }) => {
  const { alert, chip } = s;
  const [text, level] = alert ? [alert.short, alert.level] : chip?.text ? [chip.text, chip.level] : [s.value, s.level ?? ""];
  return `<button class="cell${alert ? ` at-${alert.level}` : ""}" data-id="${hcEsc(id)}" data-act="room" aria-label="${hcEsc(label)}"><span class="thumb"><img alt="" src="${src}">${s.wash ? `<span class="wash ${s.wash}"></span>` : ""}${faces ? `<span class="who">${faces}</span>` : ""}${chip && !chip.text ? `<span class="chip ${chip.level}">${icon(chip.icon)}</span>` : ""}</span><b>${hcEsc(name)}</b><span class="said ${level}">${hcEsc(text ?? "")}</span></button>`;
};
