// ── The view « Info » as it is drawn: a list of families that fold on their header, like the cards of an open room ──
import { hcEsc } from "./helpers.js";

const hiIcon = (name) => `<ha-icon icon="${hcEsc(name)}"></ha-icon>`;

const hiPicture = ({ icon, date, badge }) => {
  if (date) return `<span class="pic date"><i>${hcEsc(date[0])}</i><b>${hcEsc(date[1])}</b></span>`;
  // The colours were checked as they were read
  if (badge) return `<span class="pic"><b class="line-no"${badge.color ? ` style="background:${badge.color};color:${badge.ink || "#fff"}"` : ""}>${hcEsc(badge.text)}</b></span>`;
  return `<span class="pic">${hiIcon(icon)}</span>`;
};

// One alone in its row takes it all
const hiTile = (x, open, whole) =>
  `<button class="info-tile ${x.level}${whole ? " whole" : ""}" data-id="${hcEsc(x.id)}" data-act="tile"${x.full ? ' aria-haspopup="dialog"' : ` aria-expanded="${open}"`}>${hiPicture(x)}<span class="words"><span class="name">${hcEsc(x.name)}</span><span class="state">${hcEsc(x.state)}</span></span>${open ? hiIcon("mdi:close") : ""}</button>`;

/**
 * `unfolded(f)`: is this family unfolded? `tile`: the one whose card is open, under its row. The places of the cards
 * (`data-keep`) are never written again: the card puts them there itself.
 */
export const hcInfoList = (families, { t, tile, unfolded }) =>
  `<div class="info">${families.map((f) => {
    if (f.cards) return `<div class="own" data-id="f-cards">${f.cards.map((_, i) => `<div class="host" data-id="own-${i}" data-keep></div>`).join("")}</div>`;
    const at = f.tiles.findIndex((x) => x.id === tile && !x.full);
    // The last of its row
    const end = at < 0 ? -1 : Math.min(at | 1, f.tiles.length - 1);
    const under = `<div class="under-tile" data-id="under"><div class="host" data-id="host" data-keep></div></div>`;
    // The name day: a line alone, which opens its card
    if (f.line) return `<section class="fam ${f.level}" data-id="f-${f.id}"><button class="feast" data-act="tile" data-id="${hcEsc(f.tiles[0].id)}" aria-label="${hcEsc([f.title, ...f.line].filter(Boolean).join(", "))}" aria-expanded="${end === 0}">${hiIcon(f.icon)}<b>${hcEsc(f.line[0])}</b><span>${hcEsc(f.line[1])}</span></button>${end === 0 ? under : ""}</section>`;
    const open = unfolded(f);
    return `<section class="fam ${f.level}" data-id="f-${f.id}"><button class="fam-head" data-act="fam" data-id="${f.id}" aria-expanded="${open}"><span class="ball">${hiIcon(f.icon)}</span><span class="words"><span class="line"><b class="name">${hcEsc(f.title)}</b>${f.pill ? `<span class="fam-pill ${f.pill.level}">${hcEsc(f.pill.text)}</span>` : ""}</span><span class="state">${hcEsc(f.sub)}</span></span>${hiIcon(open ? "mdi:chevron-up" : "mdi:chevron-down")}</button>${open ? `<div class="info-tiles">${f.tiles.map((x, i) => hiTile(x, x.id === tile, i === f.tiles.length - 1 && !(i % 2)) + (i === end ? under : "")).join("")}</div>` : ""}</section>`;
  }).join("")}${families.length ? "" : `<div class="empty">${hcEsc(t("nothing_planned"))}</div>`}</div>`;
