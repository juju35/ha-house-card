// ── What a view asks Home Assistant for, only while it is open ──
// The energy: the flow of Energy Hub (its power is in no sensor), followed while the view is shown. The comfort: the hourly
// means of the day, read once and again after ten minutes. The family: its inventory once, for the house too, then the calendars
// and the vote while its view is open. The network: its inventory, once. The info: the forecast and the calendars, every ten
// minutes, and what is in the lists, again when their count changes.
import { hcClock, hcList, hcNumber } from "./helpers.js";
import { hcNetworkIds } from "./views-network.js";
import { hcEvents, hcFamilyIds } from "./views-home.js";

export const HC_AGAIN = 600000;
export const HC_DAY = 86400000;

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
    return view === "family" ? { ...this._own.family, inventory: this.family } : (this._own[view] ?? null);
  }

  /** The inventory of Family Panel, asked for again when the registry of Home Assistant changes. */
  know(hass) {
    if (this._registry === hass.entities || !hass.callWS) return;
    this._registry = hass.entities;
    Promise.resolve(hass.callWS({ type: "family_panel/inventory" })).then((found) => {
      this.family = found;
      this.familyIds = new Set(hcFamilyIds(found));
      this._planned = null;
      this._redraw();
    }, () => {});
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
      if (view === "family") this._vote();
    }
    if (view === "family" && this.family && !(this._ctx.now - (this._planned ?? 0) < HC_AGAIN)) this._plans();
    if (view === "info" && ctx.info) this._info(ctx.info);
    if (view === "network" && this._netRegistry !== hass.entities) this._network();
    if (view === "comfort" && !(this._ctx.now - (this._read ?? 0) < HC_AGAIN)) this._comfort();
  }

  // The inventory of Network Panel, asked for again when the registry changes. Refused to who is no administrator
  _network() {
    this._netRegistry = this._hass.entities;
    if (!this._hass.callWS) return;
    Promise.resolve(this._hass.callWS({ type: "network_panel/inventory" })).then((inventory) => {
      this._own.network = { inventory };
      this.networkIds = new Set(hcNetworkIds(inventory));
      this._redraw();
    }, () => {});
  }

  // Told by Home Assistant as long as `heard` listens
  _hear(type, heard, forget) {
    let left = false;
    let stop = null;
    this._leave = () => {
      left = true;
      stop?.();
      forget();
    };
    // Refused, or not known of this version: the view goes on without
    Promise.resolve(this._hass.connection?.subscribeMessage?.((data) => !left && data && heard(data), { type })).then((off) => {
      if (left) off?.();
      else stop = off ?? null;
    }, () => {});
  }

  _vote() {
    this._hear("family_panel/vote/subscribe", ({ vote }) => {
      this._own.family = { ...this._own.family, vote };
      this._redraw();
    }, () => {});
  }

  // The rest of the day in the calendars and the meal plans
  _plans() {
    const { now } = this._ctx;
    this._planned = now;
    const ids = [...(this.family.calendars || []), ...(this.family.meals || [])];
    if (!ids.length || !this._hass.callWS) return;
    const midnight = new Date(now).setHours(24, 0, 0, 0);
    Promise.resolve(this._hass.callWS({ type: "call_service", domain: "calendar", service: "get_events", service_data: { start_date_time: new Date(now).toISOString(), end_date_time: new Date(midnight).toISOString() }, target: { entity_id: ids }, return_response: true })).then((answer) => {
      this._own.family = { ...this._own.family, events: hcEvents(answer?.response, this.family) };
      this._redraw();
    }, () => {});
  }

  _ask(domain, service, ids, data) {
    return Promise.resolve(this._hass.callWS({ type: "call_service", domain, service, service_data: data, target: { entity_id: ids }, return_response: true })).then((answer) => answer?.response || {});
  }

  // Each answer is drawn as it comes: one that fails or is slow holds nothing back
  _info(own) {
    if (!this._hass.callWS) return;
    const keep = (more) => {
      this._own.info = { ...this._own.info, ...more };
      this._redraw();
    };
    for (const id of own.todos) {
      const st = this._hass.states[id];
      if (this._listed?.get(id) === st?.last_updated && this._listed?.has(id)) continue;
      this._listed = new Map(this._listed).set(id, st?.last_updated);
      Promise.resolve(this._hass.callWS({ type: "todo/item/list", entity_id: id })).then((found) => {
        keep({ items: { ...this._own.info?.items, [id]: hcList(found?.items).filter((i) => i.status !== "completed").slice(0, 2).map((i) => i.summary) } });
      }, () => {});
    }
    const { now } = this._ctx;
    // Asked again at once when the config names others
    const what = JSON.stringify([own.weather, own.diaries, own.outings, own.school, own.holidays]);
    if (this._told === what && now - this._toldAt < HC_AGAIN) return;
    this._told = what;
    this._toldAt = now;
    if (own.weather) {
      for (const type of ["daily", "hourly"]) this._ask("weather", "get_forecasts", [own.weather], { type }).then((r) => keep({ forecast: { ...this._own.info?.forecast, [type]: hcList(r[own.weather]?.forecast) } }), () => {});
    }
    const far = [own.school, own.holidays].filter(Boolean);
    const days = (ids, n) => (ids.length ? this._ask("calendar", "get_events", ids, { start_date_time: new Date(now).toISOString(), end_date_time: new Date(now + n * HC_DAY).toISOString() }) : Promise.resolve({}));
    // One calendar refused must not hide the others
    Promise.allSettled([days(own.diaries, 8), days(own.outings, 8), days(far, 180)]).then((all) => {
      const told = all.filter((r) => r.status === "fulfilled");
      if (told.length) keep({ events: hcEvents(Object.assign({}, ...told.map((r) => r.value))) });
    });
  }

  _energy() {
    const told = (data) => {
      const { t, lang } = this._ctx;
      const now = Date.now();
      const start = new Date(now).setHours(0, 0, 0, 0);
      const line = (key, level, name, kwh) => ({ level, name: Number.isFinite(kwh) ? `${name} ${hcNumber(kwh, lang)} kWh` : name, points: (data.curve || []).filter((p) => Number.isFinite(p[key]) && p.t * 1000 >= start).map((p) => [p.t * 1000, Math.max(0, p[key])]) });
      this._own.energy = { data, chart: hcCurves([line("pv", "amber", t("solar"), data.today?.pv_kwh), line("load", "blue", t("title"), data.today?.load_kwh)], now, this._hass, lang, 0) };
      this._redraw();
    };
    this._hear("energy_hub/subscribe", told, () => {
      delete this._own.energy;
    });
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
