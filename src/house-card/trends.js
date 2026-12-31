// ── The last 24 hours of a room ──
// Its temperature, its air, its humidity, its noise: a curve over the colours of their limits. Asked for once it is unfolded: the
// statistics of Home Assistant, by five minutes, else the history of a sensor that has none.
import { HC_DAY, HC_AGAIN } from "./feeds.js";
import { hcClock, hcEsc, hcNumber } from "./helpers.js";
import { hcBands, hcTrendKinds } from "./model.js";

const HC_HEIGHT = 100;
// What a curve covers at least: a room at 20.1° all day is a flat line, not mountains
const HC_SPANS = { temperature: 3, humidity: 12, noise: 12, co2: 300 };

export class HcTrends {
  _kept = new Map();
  // The last curve drawn: the same until its points, its limits or its words change
  _drawn = {};

  constructor(redraw) {
    this._redraw = redraw;
  }

  /** The day of a sensor: `end`, when it was asked for, and its `points`, `[time, value]`, null until they are in. */
  read(hass, id, now) {
    const own = this._kept.get(id);
    if (hass.callWS && !(own && now - own.at < HC_AGAIN)) {
      // What was there stays until the answer, with its own hours
      this._kept.set(id, { points: null, end: now, ...own, at: now });
      this._ask(hass, id, now)
        .then((points) => ({ points, end: now }), () => (own?.points ? { points: own.points, end: own.end } : { points: [], end: now }))
        .then((day) => {
          this._kept.set(id, { ...day, at: now });
          this._redraw();
        });
    }
    return this._kept.get(id) ?? null;
  }

  /** What `make` gives for `key`, made once. */
  keep(key, make) {
    if (this._drawn.key !== key) this._drawn = { key, made: make() };
    return this._drawn.made;
  }

  async _ask(hass, id, now) {
    const time = { start_time: new Date(now - HC_DAY).toISOString() };
    const means = async () => (await hass.callWS({ type: "recorder/statistics_during_period", ...time, statistic_ids: [id], period: "5minute", types: ["mean"] }))?.[id] || [];
    const found = (hass.states[id]?.attributes.state_class ? await means().catch(() => []) : []).filter((p) => Number.isFinite(p.mean)).map((p) => [p.start + 150000, p.mean]);
    if (found.length > 1) return found;
    const past = await hass.callWS({ type: "history/history_during_period", ...time, end_time: new Date(now).toISOString(), entity_ids: [id], minimal_response: true, no_attributes: true });
    const all = (past?.[id] || []).map((e) => [(e.lc ?? e.lu) * 1000, Number.parseFloat(e.s)]).filter(([at, v]) => Number.isFinite(at) && Number.isFinite(v));
    // Thousands of values make no better a line
    const step = Math.ceil(all.length / 300);
    return all.filter((_, i) => i % step === 0 || i === all.length - 1);
  }
}

/** What the card of the last 24 hours shows, or null for a room that measures nothing: `kinds`, the one `picked`, its `chart`. */
export const hcTrend = (hass, inventory, config, room, { trends, wanted, unfolded, now, lang, t }) => {
  const kinds = hcTrendKinds(hass, inventory, room, t);
  if (!kinds.length) return null;
  // What is out of its limits comes first
  const rank = { red: 0, amber: 1 };
  const picked = kinds.find((k) => k.kind === wanted) ?? [...kinds].sort((a, b) => (rank[a.level] ?? 2) - (rank[b.level] ?? 2))[0];
  const { points, end } = (unfolded && trends.read(hass, picked.id, now)) || {};
  const out = { kinds: kinds.map(({ kind, name }) => ({ kind, name })), picked: picked.kind, level: picked.level, unfolded, text: kinds.map((k) => k.name).join(", "), wait: unfolded && !points, chart: null };
  if (!points) return out;
  const bands = hcBands(hass, inventory, config, room, picked);
  return { ...out, ...trends.keep([picked.id, end, points.length, lang, hass.locale?.time_format, ...bands.flat()].join(), () => hcDayCurve(hass, picked, points, end, bands, { lang, t })) };
};
// Its words and its drawing, over the day that ends at `end`: a curve that followed the clock would be drawn at each update
const hcDayCurve = (hass, picked, points, end, bands, { lang, t }) => {
  const start = end - HC_DAY;
  const kept = points.filter(([at]) => at >= start && at <= end);
  if (kept.length < 2) return { text: t("replay_none") };
  const values = kept.map(([, v]) => v);
  const [least, most] = [Math.min(...values), Math.max(...values)];
  const say = (v) => `${hcNumber(v, lang, picked.kind === "temperature" ? 1 : 0)}${picked.unit}`;
  const spare = Math.max(0, (HC_SPANS[picked.kind] ?? 10) - (most - least)) / 2;
  let [low, high] = [least - spare, most + spare];
  const span = high - low;
  // A limit not far is shown with the curve, one far away would flatten it
  const limits = [...new Set(bands.flatMap(([from, to]) => [from, to]))].filter((v) => Number.isFinite(v) && v > low - span * 0.6 && v < high + span * 0.6);
  low = Math.min(low, ...limits) - span * 0.08;
  high = Math.max(high, ...limits) + span * 0.08;
  const y = (v) => Number((HC_HEIGHT - ((Math.min(high, Math.max(low, v)) - low) / (high - low)) * HC_HEIGHT).toFixed(1));
  const x = (at) => (((at - start) / HC_DAY) * 100).toFixed(1);
  return {
    text: t("trend_range", { name: picked.name, a: say(least), b: say(most) }),
    chart: {
      d: kept.map(([at, v], i) => `${i ? "L" : "M"}${x(at)} ${y(v)}`).join(""),
      end: [x(kept.at(-1)[0]), y(kept.at(-1)[1])],
      bands: bands.map(([from, to, level]) => [y(to), y(from), level]).filter(([a, b]) => b > a),
      limits: limits.map((v) => [y(v), hcNumber(v, lang, 0)]),
      hours: [0, 6, 12, 18, 24].map((h) => hcClock(start + h * 3600000, hass, lang)),
    },
  };
};

/** Its card, folded on its header. */
export const hcTrendCard = ({ kinds, picked, level, unfolded, text, wait, chart }, { t }) => {
  const icon = (name) => `<ha-icon icon="${name}"></ha-icon>`;
  const head = `<div class="row ${level}" data-id="history"><button class="open" data-act="unfold" data-id="history" aria-expanded="${unfolded}"><span class="ball">${icon("mdi:chart-line")}</span><span class="words"><span class="name">${hcEsc(t("fam_history"))}</span><span class="state">${hcEsc(wait ? t("loading") : text)}</span></span>${icon(unfolded ? "mdi:chevron-up" : "mdi:chevron-down")}</button></div>`;
  if (!unfolded) return `<div class="rows">${head}</div>`;
  const choice = kinds.length > 1 ? `<div class="kinds" role="group" aria-label="${hcEsc(t("fam_history"))}">${kinds.map((k) => `<button class="kind ghost" data-id="${k.kind}" data-act="trend" aria-pressed="${k.kind === picked}">${hcEsc(k.name)}</button>`).join("")}</div>` : "";
  const curve = chart
    ? `<div class="plot"><svg viewBox="0 0 100 ${HC_HEIGHT}" preserveAspectRatio="none" aria-hidden="true">${chart.bands.map(([a, b, l]) => `<rect class="band ${l}" y="${a}" width="100" height="${(b - a).toFixed(1)}"/>`).join("")}<path class="trace" d="${chart.d}"/></svg>${chart.limits.map(([top, v]) => `<i style="top:${top}%">${hcEsc(v)}</i>`).join("")}<span style="left:${chart.end[0]}%;top:${chart.end[1]}%"></span></div><div class="hours">${chart.hours.map((h) => `<i>${hcEsc(h)}</i>`).join("")}</div>`
    : wait
      ? '<div class="plot"></div><div class="hours"><i>&nbsp;</i></div>'
      : "";
  return `<div class="rows"><div class="trend ${level}">${head}${choice}${curve}</div></div>`;
};
