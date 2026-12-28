// ── What a view asks Home Assistant for, only while it is open ──
// The energy: the flow of Energy Hub (its power is in no sensor), followed while the view is shown. The comfort: the hourly
// means of the day, read once and again after ten minutes.
import { hcClock, hcNumber } from "./helpers.js";

const HC_AGAIN = 600000;
const HC_DAY = 86400000;

// Two curves in a box of 100 by 50. `lines`: { level, name, points: [[time, value]] }
const hcCurves = (lines, now, hass, lang, floor) => {
  const kept = lines.filter((l) => l.points.length > 1);
  if (!kept.length) return null;
  const start = new Date(now).setHours(0, 0, 0, 0);
  const all = kept.flatMap((l) => l.points.map(([, v]) => v));
  const low = floor ?? Math.min(...all) - 1;
  const high = Math.max(...all, low + 0.5);
  const x = (at) => Math.min(100, Math.max(0, ((at - start) / HC_DAY) * 100)).toFixed(1);
  return {
    now: x(now),
    hours: [0, 6, 12, 18].map((h) => hcClock(start + h * 3600000, hass, lang)),
    lines: kept.map((l) => ({ level: l.level, name: l.name, from: x(l.points[0][0]), to: x(l.points.at(-1)[0]), d: l.points.map(([at, v], i) => `${i ? "L" : "M"}${x(at)} ${(48 - ((v - low) / (high - low)) * 44).toFixed(1)}`).join("") })),
  };
};

export class HcFeeds {
  constructor(redraw) {
    this._redraw = redraw;
    this._view = null;
    this._own = {};
  }

  /** What the view has received: `{ data, chart }`, or null. */
  read(view) {
    return this._own[view] ?? null;
  }

  /** The view shown now, null when the card has left the page: the others are let go. */
  follow(view, hass, ctx) {
    this._hass = hass;
    this._ctx = ctx;
    if (view !== this._view) {
      this._leave?.();
      this._leave = null;
      this._view = view;
      if (view === "energy") this._energy();
    }
    if (view === "comfort" && !(this._ctx.now - (this._read ?? 0) < HC_AGAIN)) this._comfort();
  }

  _energy() {
    let left = false;
    let stop = null;
    this._leave = () => {
      left = true;
      stop?.();
      delete this._own.energy;
    };
    const told = (data) => {
      if (left || !data) return;
      const { t, lang } = this._ctx;
      const now = Date.now();
      const start = new Date(now).setHours(0, 0, 0, 0);
      const line = (key, level, name, kwh) => ({ level, name: Number.isFinite(kwh) ? `${name} ${hcNumber(kwh, lang)} kWh` : name, points: (data.curve || []).filter((p) => Number.isFinite(p[key]) && p.t * 1000 >= start).map((p) => [p.t * 1000, Math.max(0, p[key])]) });
      this._own.energy = { data, chart: hcCurves([line("pv", "amber", t("solar"), data.today?.pv_kwh), line("load", "blue", t("title"), data.today?.load_kwh)], now, this._hass, lang, 0) };
      this._redraw();
    };
    // Refused (a user kept from an entity) or too old: the view goes on with the power of the rooms
    Promise.resolve(this._hass.connection?.subscribeMessage?.(told, { type: "energy_hub/subscribe" })).then((off) => {
      if (left) off?.();
      else stop = off ?? null;
    }, () => {});
  }

  _comfort() {
    const { now, inside, outside, t, lang } = this._ctx;
    this._read = now;
    const ids = [...inside, ...outside];
    if (!ids.length || !this._hass.callWS) return;
    Promise.resolve(this._hass.callWS({ type: "recorder/statistics_during_period", start_time: new Date(new Date(now).setHours(0, 0, 0, 0)).toISOString(), statistic_ids: ids, period: "hour", types: ["mean"] })).then((found) => {
      const mean = (own) => {
        const by = new Map();
        for (const id of own) for (const p of found?.[id] || []) if (Number.isFinite(p.mean)) by.set(p.start, [...(by.get(p.start) || []), p.mean]);
        return [...by].sort((a, b) => a[0] - b[0]).map(([at, v]) => [at + 1800000, v.reduce((x, y) => x + y, 0) / v.length]);
      };
      this._own.comfort = { chart: hcCurves([{ level: "amber", name: t("inside"), points: mean(inside) }, { level: "blue", name: t("outside"), points: mean(outside) }], now, this._hass, lang) };
      this._redraw();
    }).catch(() => {});
  }
}
