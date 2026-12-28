// ── The parts of a view: the bar under the house, the bell, the list with its curve or its line of time ──
import { hcEsc } from "./helpers.js";
import { HC_VIEWS } from "./views.js";

const hcSvgIcon = (name) => `<ha-icon icon="${hcEsc(name)}"></ha-icon>`;
const hcCount = (n) => (n ? `<i class="count">${n > 99 ? "99+" : n}</i>` : "");

/** The bar: the house, then each project installed. Nothing without any. */
export const hcViewBar = (views, view, { counts, t }) => {
  const list = views.filter((v) => !HC_VIEWS[v].bell && !HC_VIEWS[v].foot);
  if (!list.length) return "";
  return ["home", ...list].map((v) => `<button class="view" data-id="${v}" data-act="view" aria-pressed="${v === view}"><span>${hcSvgIcon(HC_VIEWS[v]?.icon ?? "mdi:home-variant")}${hcCount(counts[v])}</span><b>${hcEsc(t(v === "home" ? "title" : `view_${v}`))}</b></button>`).join("");
};
export const hcBell = (view, { counts, t }) => `<button class="bell" data-id="notify" data-act="view" aria-pressed="${view === "notify"}" aria-label="${hcEsc(t("view_notify"))}">${hcSvgIcon("mdi:bell")}${hcCount(counts.notify)}</button>`;

const hcCurve = (chart) =>
  `<div class="day" aria-hidden="true"><div class="keys">${chart.lines.map((l) => `<span class="${l.level}">${hcEsc(l.name)}</span>`).join("")}</div><svg viewBox="0 0 100 50" preserveAspectRatio="none">${chart.lines.map((l, i) => `${i ? "" : `<path class="${l.level} area" d="${l.d}L${l.to} 50L${l.from} 50Z"/>`}<path class="${l.level} trace" d="${l.d}"/>`).join("")}<path class="now" d="M${chart.now} 0V50"/></svg><div class="quarters">${chart.hours.map((h) => `<i>${hcEsc(h)}</i>`).join("")}</div></div>`;
const hcTimes = (line) =>
  `<div class="day times" aria-hidden="true"><div class="track">${line.marks.map((m) => `<span class="mark ${m.level}" style="left:${m.at}%">${hcSvgIcon(m.icon)}</span>`).join("")}</div><div class="hours">${line.hours.map((h) => `<i>${hcEsc(h)}</i>`).join("")}</div></div>`;

/** The list of a view. `row`: how the card writes a line; `open`: does the panel of the project exist? */
export const hcViewList = (v, { t, row, open }) => {
  const { project, path } = HC_VIEWS[v.id];
  const list = (rows) => `<div class="rows">${rows.map(row).join("")}</div>`;
  const go = open ? `<a class="goto ghost" href="/${path}" data-act="goto" aria-label="${hcEsc(t("open_project", { name: project }))}">${hcEsc(project)}${hcSvgIcon("mdi:open-in-new")}</a>` : "";
  const figures = v.figures?.length ? `<div class="figures">${v.figures.map(([level, icon, value, name]) => `<div class="figure ${level}">${hcSvgIcon(icon)}<b>${hcEsc(value)}</b><span>${hcEsc(name)}</span></div>`).join("")}</div>` : "";
  const empty = v.none && !v.rows.length ? `<div class="empty">${hcEsc(v.none)}</div>` : "";
  const more = v.more ? `<section class="list" data-id="more"><div class="line"><h2>${hcEsc(v.more.title)}</h2></div>${list(v.more.rows)}</section>` : "";
  return `<section class="list" data-id="view-${v.id}"><div class="line viewhead"><h2>${hcEsc(t(`title_${v.id}`))}</h2>${go}</div>${v.chart ? hcCurve(v.chart) : ""}${v.line ? hcTimes(v.line) : ""}${figures}${list(v.rows)}${empty}</section>${more}`;
};
