// ── Helpers ──
// The full tag when the card has it (sr-Latn), else its base language (fr-CA: fr), else English.
export const hcLang = (i18n, hass, config) => {
  const l = config?.language || hass?.locale?.language || hass?.language || "en";
  const base = l.split("-")[0];
  return Object.hasOwn(i18n, l) ? l : Object.hasOwn(i18n, base) ? base : "en";
};

export const hcT = (i18n, lang, key, vars = {}) => (i18n[lang]?.[key] ?? i18n.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

// The key of a plural: `<base>_one`, `<base>_few` (optional) or `<base>_many`, from the plural rules of the language.
export const hcPluralKey = (i18n, lang, base, n) => {
  const cat = new Intl.PluralRules(lang).select(n);
  if (cat === "one") return `${base}_one`;
  if (cat === "few" && i18n[lang]?.[`${base}_few`] != null) return `${base}_few`;
  return `${base}_many`;
};

const HC_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const hcEsc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => HC_ESCAPES[c]);

// For matching names: lower case, the separators of an entity ID as spaces
export const hcFolded = (s) => String(s || "").toLowerCase().replace(/[._-]+/g, " ");

// The same without its accents
export const hcPlain = (s) => hcFolded(s).normalize("NFD").replace(/\p{M}/gu, "");

export const hcList = (v) => (Array.isArray(v) ? v : v == null || v === "" ? [] : [v]);

export const hcMoreInfo = (node, entityId) => {
  node.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId } }));
};

// Home Assistant shows its own message when an action fails, then rejects: nothing is left to do here.
export const hcCall = (hass, domain, service, data) => Promise.resolve(hass.callService(domain, service, data)).catch(() => {});

// A click in a dialog the card opened (more-info) is not a click elsewhere.
export const hcInDialog = (ev) => ev.composedPath().some((n) => ["ha-more-info-dialog", "ha-dialog", "dialog"].includes(n.localName));

const HC_FORMATS = new Map();
const hcFormat = (lang, options) => {
  const key = `${lang}|${JSON.stringify(options)}`;
  if (!HC_FORMATS.has(key)) HC_FORMATS.set(key, new Intl.NumberFormat(lang, options));
  return HC_FORMATS.get(key);
};
// `+ 0`: -0.3 rounds to minus zero, shown "-0"
export const hcNumber = (n, lang, digits = 1) => hcFormat(lang, { maximumFractionDigits: digits }).format(Math.round(n * 10 ** digits) / 10 ** digits + 0);

// A time gone by as it is shown, to the minute: "38 min", "2 h", "3 d".
export const hcDuration = (ms, lang) => {
  const minutes = Math.max(0, Math.floor(ms / 60000));
  const [n, unit] = minutes < 60 ? [minutes, "minute"] : minutes < 1440 ? [Math.floor(minutes / 60), "hour"] : [Math.floor(minutes / 1440), "day"];
  return hcFormat(lang, { style: "unit", unit, unitDisplay: "short" }).format(n);
};

// The time of an end, to five minutes: machines change their mind.
export const hcClock = (at, hass, lang) => new Date(Math.round(at / 3e5) * 3e5).toLocaleTimeString(lang, { hour: "numeric", minute: "2-digit", ...(hass.locale?.time_zone === "server" && hass.config?.time_zone ? { timeZone: hass.config.time_zone } : {}), ...({ 12: { hour12: true }, 24: { hour12: false } }[hass.locale?.time_format] || {}) });

// A state as Home Assistant words it, in its language.
export const hcStateText = (hass, st) => hass.formatEntityState?.(st) ?? st.state;

export const hcName = (st, id) => st?.attributes.friendly_name || id;

// The name of an entity without the name of its room, which the card already shows ("Kitchen Ceiling": "Ceiling").
export const hcShortName = (name, room) => {
  if (!room || name.toLowerCase() === room.toLowerCase()) return name;
  const from = name.toLowerCase().indexOf(`${room.toLowerCase()} `);
  const short = from === 0 ? name.slice(room.length + 1) : name.toLowerCase().endsWith(` ${room.toLowerCase()}`) ? name.slice(0, -room.length - 1) : name;
  return short.charAt(0).toUpperCase() + short.slice(1);
};
