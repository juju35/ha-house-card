// ── What kind of lamp a light is ──
// Its icon says it, else its name in the languages of the card; a light that says nothing hangs from the ceiling, or
// stands outside. `entities.<id>.lamp` corrects it.
import { HA_LAMPS } from "../house-art/lamps.js";
import { hcPlain } from "./helpers.js";

export const HC_LAMPS = HA_LAMPS;
const HC_LAMP_ICONS = [
  [/string-lights/, "string"],
  [/led-strip|light-strip/, "strip"],
  [/spotlight|track-light|recessed/, "spot"],
  [/floor-lamp|torchiere/, "floor"],
  [/chandelier/, "pendant"],
  [/ceiling/, "ceiling"],
  [/sconce|vanity-light/, "wall"],
  [/desk-lamp/, "desk"],
  [/outdoor|post-lamp|coach-lamp|flood/, "outdoor"],
  [/mdi:lamps?(-|$)/, "table"],
];
/** A night light: the Light card has a drawing of its own for it, and tells it by its name. */
export const HC_NIGHT_LIGHT = /veilleuse|night ?light|nachtlicht|nachtlamp|luz nocturna|luz de noche|quitamiedos|(luce|lucina) notturna|luz (noturna|de presen)|swiatelko nocne|ноћно светло|nocno svetlo|(lumina|lampa) de veghe|natlys|nattl(ampa|ykta|jus)|нощна светлин|ночник|н[иі]чник|ej(jeli|szakai) feny|nocne svetl|nocni svet|nocna luc|nakts ?(lamp|gaism)|φωτακι νυκτ|φως νυκτ|νυχτεριν/;
const HC_LAMP_NAMES = [
  [HC_NIGHT_LIGHT, "table"],
  [/guirlande|string light|fairy|lichterkette|ghirland|guirnald|grinalda|slinger|girland|гирлянд|гірлянд|γιρλαντ/, "string"],
  [/ruban|strip|bandeau|leiste|streifen|neon|reglette|striscia|\btira\b|fita|tasma|banda led|pasek|лента|стрічк|ταινια/, "strip"],
  [/\bspots?\b|downlight|strahler|encastr|farett|\bfocos?\b|reflektor|bodovk|спот/, "spot"],
  [/lampadaire|floor lamp|floor light|stehl|piantana|lampara de pie|candeeiro de pe|staande|gulvlampe|golvlampa|stojac|торшер|allolampa/, "floor"],
  [/suspension|pendant|hangel|pendel|sospension|colgante|lustre|chandelier|kronleuchter|wiszac|zaves|люстра/, "pendant"],
  [/plafon|ceiling|decken|soffitto|techo|\bteto\b|loftlampe|taklampa|sufit|strop|потол|стель|οροφ/, "ceiling"],
  [/applique|\bwall\b|wandl|\bmiroir\b|mirror|spiegel|parete|\bpared\b|parede|vaeg|vagglampa|kinkiet|nasten|настен|настін|τοιχ/, "wall"],
  [/desk|lampe de bureau|schreibtisch|scrivania|escritorio|secretaria|bureaulamp|skrivebord|skrivbord|biurk|настольн/, "desk"],
  [/chevet|bedside|nachttisch|nachtlamp|nachtlicht|table lamp|lampe de table|tischl|tafellamp|comodino|da tavolo|mesita|de mesa|cabeceira|natlampe|sanglampa|bordlampe|bordslampa|nocn|ночник|прикроватн|\blampes?\b|\blamps?\b/, "table"],
  [/exterieur|outdoor|porch|lantern|aussen|esterno|exterior|buiten|udendors|utomhus|zewn|vonkajs|venkov|уличн|вуличн/, "outdoor"],
];
export const hcLampKind = ({ name, icon, outside, wanted }) => {
  if (HA_LAMPS.includes(wanted)) return wanted;
  const words = hcPlain(name);
  const found = (icon && HC_LAMP_ICONS.find(([re]) => re.test(icon))) || HC_LAMP_NAMES.find(([re]) => re.test(words));
  if (!found) return outside ? "outdoor" : "ceiling";
  // A bedside lamp on the lawn is a lamp outside
  return outside && ["ceiling", "table", "desk", "floor"].includes(found[1]) ? "outdoor" : found[1];
};

// The hues a picture can have: twelve, so that a slow change of colour is a few pictures, not hundreds
const hcHue = (r, g, b) => {
  const max = Math.max(r, g, b);
  const span = max - Math.min(r, g, b);
  if (!span) return 0;
  const h = max === r ? ((g - b) / span + 6) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4;
  return Math.round(h * 2) % 12;
};
const HC_HUES = ["#ff4d4d", "#ff8a3d", "#ffd43d", "#b4f03d", "#5fe35f", "#3de3a4", "#3dd9f0", "#4aa3ff", "#4a6bff", "#8f5bff", "#d44dff", "#ff4fa3"];
/** The light of a lamp, by quarters, and its colour: null for a warm white. */
export const hcGlow = (st) => {
  if (st?.state !== "on") return { b: 0 };
  const { brightness, rgb_color: rgb, color_mode: mode, color_temp_kelvin: kelvin } = st.attributes;
  const b = Number.isFinite(brightness) ? Math.max(1, Math.ceil((brightness / 255) * 4)) / 4 : 1;
  if (mode === "color_temp" || (kelvin && !rgb)) return { b, c: kelvin >= 5000 ? "#cfe4ff" : kelvin >= 3500 ? "#fff1d6" : null };
  if (!Array.isArray(rgb) || rgb.length < 3) return { b, c: null };
  const max = Math.max(...rgb);
  const pale = max ? Math.min(...rgb) / max : 1;
  if (pale > 0.6) return { b, c: rgb[2] > rgb[0] ? "#cfe4ff" : pale > 0.8 ? "#fff1d6" : null };
  const hue = hcHue(...rgb);
  // Orange, barely: the white of an old bulb
  return { b, c: hue === 1 && pale > 0.35 ? null : HC_HUES[hue] };
};
