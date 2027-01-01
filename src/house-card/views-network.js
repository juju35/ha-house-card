// ── The view of the network ──
// Network Panel publishes no sensor: it gives its inventory (feeds.js), which entity is which, to the administrators, as it does
// for its panel. What is offline comes from Home Assistant: a device none of whose entities answers.
import { hcClean, hcList, hcName, hcStateText } from "./helpers.js";

const HC_MUTE = new Set(["unavailable", "unknown"]);
// The entities that tell best whether a device answers, and change the least
const HC_TELL = ["update", "button", "switch", "light", "cover", "lock", "climate", "fan", "vacuum", "camera", "media_player", "select", "number", "binary_sensor", "sensor"];
const HC_GEAR_ICONS = { box: "mdi:router-wireless", router: "mdi:router-network", ap: "mdi:access-point", switch: "mdi:switch" };

/** The devices that are often offline (`expected_offline`), by their ID; an entity stands for its device. */
export const hcExpected = (hass, config) => new Set(hcList(config.expected_offline).map((id) => hass.entities?.[id]?.device_id ?? id));
/** The devices of the home and the entities they are known by: `{ id, name, room, ids }`. */
export const hcDevicesFound = (hass, roomOf) => {
  const { devices = {}, entities = {}, states } = hass;
  const by = new Map();
  for (const [id, e] of Object.entries(entities)) {
    const rank = HC_TELL.indexOf(id.slice(0, id.indexOf(".")));
    if (!e.device_id || e.hidden || rank < 0 || !states[id] || devices[e.device_id]?.entry_type === "service") continue;
    if (!by.has(e.device_id)) by.set(e.device_id, []);
    by.get(e.device_id).push([rank, id]);
  }
  return [...by].map(([id, list]) => {
    const ids = list.sort((a, b) => a[0] - b[0]).slice(0, 3).map(([, e]) => e);
    return { id, name: devices[id]?.name_by_user || devices[id]?.name || hcName(states[ids[0]], ids[0]), room: roomOf(hass, ids[0]), ids };
  });
};
/** The entities of the inventory of Network Panel the view reads. */
export const hcNetworkIds = (inventory) => [inventory?.box, ...(inventory?.routers || []), ...(inventory?.switches || [])].filter(Boolean).flatMap((d) => Object.values(d.entities || {})).filter((id) => typeof id === "string");

export const hcNetworkView = (hass, { devices }, { rooms, t, feed, expected }) => {
  const found = feed?.inventory;
  const offline = (ids) => ids.length > 0 && ids.every((id) => hass.states[id]?.state === "unavailable");
  const alive = (id) => (id && hass.states[id] && !HC_MUTE.has(hass.states[id].state) ? hass.states[id] : null);
  const text = (id) => (alive(id) ? hcStateText(hass, alive(id)) : null);
  const named = (id) => rooms.find((r) => r.id === id)?.name ?? "";
  const box = found?.box ? [{ ...found.box, kind: "box" }] : [];
  const gear = [...box, ...(found?.routers || []), ...(found?.switches || []).map((d) => ({ ...d, kind: "switch" }))].map((d) => {
    const { wan, link, connection, clients, rate_down: down, rate_up: up, device_state: state } = d.entities || {};
    const ids = Object.values(d.entities || {}).filter((id) => hass.states[id]);
    const away = offline(ids) && expected.has(d.id);
    // Its line may be cut while it answers
    const lost = (!away && offline(ids)) || alive(wan)?.state === "off" || /^(disconnected|down|offline)$/i.test(alive(state)?.state ?? "");
    const device = hass.devices?.[d.id];
    return { id: d.id, name: hcClean(d.name, 40), room: device?.area_id ?? null, kind: d.kind, lost, away, entity: [wan, link, connection, state, clients, ...ids].find((id) => hass.states[id]) ?? null, clients: text(clients), down: text(down), up: text(up) };
  });
  const known = new Set(gear.map((g) => g.id));
  const silent = devices.filter((d) => !known.has(d.id) && offline(d.ids));
  const mute = silent.filter((d) => !expected.has(d.id));
  // Those whose silence is normal: told last and in grey, never counted
  const away = silent.filter((d) => expected.has(d.id));
  const says = new Map();
  for (const room of rooms) {
    const all = devices.filter((d) => d.room === room.id).length;
    const out = mute.filter((d) => d.room === room.id).length;
    const own = gear.find((g) => g.room === room.id);
    if (!all && !own) continue;
    says.set(room.id, {
      level: own?.lost ? "red" : out ? "amber" : "green", wash: own?.lost ? "red" : out ? "amber" : null, alert: own?.lost ? t("offline") : out ? t("offline_n", { n: out }) : null,
      chip: own ? { level: own.lost ? "red" : own.away ? "grey" : "green", icon: HC_GEAR_ICONS[own.kind] || HC_GEAR_ICONS.router } : null,
    });
  }
  const cut = gear.find((g) => g.lost);
  const main = gear.find((g) => g.kind === "box") || gear[0];
  const speed = gear.find((g) => g.down);
  const clients = gear.find((g) => g.clients);
  const row = (d, level, state) => ({ id: `d-${d.id}`, entity: d.ids[0], room: rooms.some((r) => r.id === d.room) ? d.room : null, level, icon: "mdi:lan-disconnect", title: hcClean(d.name, 40), state: t(state), sub: named(d.room) });
  return {
    pill: cut ? { level: "red", text: t("offline") } : mute.length ? { level: "amber", text: t("offline_n", { n: mute.length }) } : { level: "green", text: t(away.length || gear.some((g) => g.away) ? "nothing_to_see" : "all_online") },
    under: main ? `${main.name} · ${t(main.lost || main.away ? "offline" : "online")}` : "",
    figures: [
      ...(speed ? [["blue", "mdi:arrow-down", speed.down, t("download")], ...(speed.up ? [["violet", "mdi:arrow-up", speed.up, t("upload")]] : [])] : []),
      ...(clients ? [["green", "mdi:devices", clients.clients, t("connected")]] : []),
      [mute.length ? "amber" : "green", "mdi:lan-disconnect", String(mute.length), t("offline")],
    ],
    rows: [
      ...[...gear].sort((a, b) => b.lost - a.lost).slice(0, 8).map((g) => ({ id: `g-${g.id}`, entity: g.entity, level: g.lost ? "red" : g.away ? "grey" : "green", icon: HC_GEAR_ICONS[g.kind] || HC_GEAR_ICONS.router, title: g.name, state: t(g.lost ? "offline" : g.away ? "offline_expected" : "online"), sub: named(g.room) })),
      ...mute.slice(0, 12).map((d) => row(d, "amber", "offline")),
      ...away.slice(0, 12).map((d) => row(d, "grey", "offline_expected")),
    ],
    none: t("all_online"),
    says,
  };
};
