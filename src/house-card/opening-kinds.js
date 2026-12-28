// ── What kind of opening, of shutter, of fan an entity is ──
// Its class says a part of it, its name the rest, in the languages of the card. `entities.<id>.opening` and
// `entities.<id>.fan` correct them.
import { HA_COVERINGS, HA_OPENINGS } from "../house-art/openings.js";
import { HA_FANS } from "../house-art/fans.js";
import { hcPlain } from "./helpers.js";

const HC_FRENCH = /porte fenetre|french (door|window)|balcony door|balkontur|terrassentur|fenstertur|porta ?finestra|puerta balcon|puerta ventana|balcondeur|terrasdeur|balkondeur|drzwi balkonowe|terrassedor|altandorr|balkonsk|terasov|erkelyajto|балконн|μπαλκονοπορτα/;
const HC_ONE_LEAF = /\b(1|un|one|single|simple|seul) ?(vantail|battant|leaf|sash)?\b|einflugel|einfach|un'? ?anta|una hoja|enkel|jednoskrzydl|одностворч|одностулк|jednokrid|egyszarny|μονοφυλλ/;
const HC_BAY = /\bbaies?\b|coulissant|sliding|patio door|schiebet|scorrevol|corredera|\bcorrer\b|schuif(deur|pui)|przesuwn|skydedor|skjutdorr|posuvn|toloajto|раздвижн|розсувн|συρομεν/;
const HC_ROOF = /velux|fenetre de toit|lucarne|roof window|sky ?light|dachfenster|lucernario|ventana de tejado|claraboya|dakraam|okno dachowe|ovenlys|takfonster|stresni okno|мансардн/;
const HC_GARAGE = /garage ?(door|tor)|porte (de|du) garage|garagentor|puerta (de|del) garaje|(porta|portone) (del )?garage|porta da garagem|garagedeur|brama garazowa|garageport|garazova vrata|гаражн/;
const HC_GATE = /\bgate\b|portail|portillon|gartentor|hoftor|cancello|portao|\bpoort\b|\bbrama\b|\bport\b|\bbrana\b|kapu\b|ворота|καγκελοπορτα/;
const HC_ENTRY = /entree|front ?door|main door|entrance|haustur|eingang|wohnungstur|ingresso|portoncino|puerta principal|entrada|voordeur|drzwi wejsciowe|hoveddor|ytterdorr|entredorr|vchod|vhod|bejarat|входн|вхідн|εισοδο/;
const HC_WINDOW = /fenetre|window|fenster|finestra|ventana|janela|\braam|\bokno|vindue|fonster|ablak|logs\b|прозор|окно|вікно|παραθυρ/;
const HC_DOOR = /porte|\bdoor|\btur\b|\bporta\b|puerta|deur|drzwi|\bdor\b|dorr\b|dvere|\bvrata\b|ajto|врата|дверь|двері|πορτα/;

const hcNames = (names) => hcPlain(names.join(" "));
/** The kind of an opening, from its class (`dc`) and its names. */
export const hcOpeningKind = ({ wanted, dc, names, room }) => {
  if (HA_OPENINGS.includes(wanted)) return wanted;
  const words = hcNames(names);
  if (dc === "garage" || dc === "garage_door" || HC_GARAGE.test(words)) return "garage";
  if (dc === "gate" || (dc !== "window" && HC_GATE.test(words))) return "gate";
  if (HC_ROOF.test(words)) return "roof";
  if (HC_BAY.test(words)) return "bay";
  if (HC_FRENCH.test(words)) return HC_ONE_LEAF.test(words) ? "french_single" : "french";
  const pane = HC_ONE_LEAF.test(words) ? "window_single" : "window";
  if (dc === "window") return pane;
  if (dc === "door" || HC_DOOR.test(words)) return HC_ENTRY.test(words) || (room === "hall" && !HC_WINDOW.test(words)) ? "entry" : "inner";
  return pane;
};

const HC_COVER_NAMES = [
  [/banne|awning|markise|tenda da sole|toldo|zonnescherm|markiza|markis|markiz|napellenzo|маркиз|τεντ/, "awning"],
  [/rideau|voilage|curtain|vorhang|gardin|\btend[ae]\b|cortina|gordijn|zaslon|zaves|fuggony|штор|завіс|κουρτιν/, "curtains"],
  [/venitien|venetian|jalousie|raffstore|\bbso\b|lamell|veneziana|veneciana|lamelas|zaluzj|persienne|жалюзи|жалюзі|περσιδ/, "venetian"],
  [/volets? battant|swing|hinged|klappladen|fensterladen|(persian|contraventana)|postigo|\bluik|okiennic|okenic/, "swing"],
  [/store enrouleur|roller blind|\brollo\b|roller shade|\bshade\b|tenda a rullo|estor|rolgordijn|roleta wewnetrzna|rullegardin|rullgardin/, "shade"],
];
const HC_COVER_CLASSES = { shutter: "roller", blind: "venetian", shade: "shade", curtain: "curtains", awning: "awning" };
export const hcCoverKind = ({ wanted, dc, names }) => {
  if (HA_COVERINGS.includes(wanted)) return wanted;
  const words = hcNames(names);
  const named = HC_COVER_NAMES.find(([re]) => re.test(words))?.[1];
  // A shutter is one, whatever its name says: only the way it opens is read there
  if (dc === "shutter") return named === "swing" ? "swing" : "roller";
  return (dc === "blind" ? (named === "shade" ? named : "venetian") : HC_COVER_CLASSES[dc]) || named || (/\bstores?\b/.test(words) ? "shade" : "roller");
};

const HC_FAN_NAMES = [
  [/purif|luftreinig|air ?clean|zuivera|luchtreinig|oczyszcz|luftrens|luftrenare|cistick|legtisztit|очист|καθαριστ/, "purifier"],
  // Neither in the room nor to be seen: the extractor of the bathroom, the hood of the kitchen
  [/\bvmc\b|\bmvhr\b|ventilation|extract|exhaust|\bhotte\b|\bhood\b|abluft|dunstabzug|luftung|\bcappa\b|campana|afzuig|okap|recuperat|вытяж|витяж/, null],
  [/plafon|ceiling|decken|soffitto|techo|\bteto\b|sufit|\bloft|\btak|strop|mennyezet|потол|стель|οροφ/, "ceiling"],
  [/de[sz]?h?umid|entfeucht|ontvochtig|osuszacz|affugt|avfukt|odvlhc|odvlaz|paramentesit|dezumidific|осуш|αφυγραν/, "dehumidifier"],
  [/h?umidific|humidif|befeucht|bevochtig|nawilzacz|luftfugt|luftfukt|zvlhc|ovlaz|vlazil|parasit|увлажн|зволож|овлажн|υγραντ/, "humidifier"],
  [/colonne|tower|\bturm|torre|toren|wiez|kolumn|sloup|колон/, "tower"],
];
/** Does this thermostat cool too? */
export const hcCools = (st) => (st?.attributes.hvac_modes || []).some((m) => m === "cool" || m === "dry");
/** What the air conditioner, the humidifier or the fan `id` is drawn as, or null. */
export const hcAirKind = ({ id, st, wanted, icon, names }) => {
  if (HA_FANS.includes(wanted)) return wanted;
  const words = hcNames(names);
  if (id.startsWith("climate.")) return hcCools(st) ? (/portab|mobil|monobloc|monoblock/.test(words) ? "portable" : "split") : null;
  if (id.startsWith("humidifier.")) return st?.attributes.device_class === "dehumidifier" || HC_FAN_NAMES.find(([re]) => re.test(words))?.[1] === "dehumidifier" ? "dehumidifier" : "humidifier";
  return hcFanKind({ wanted, icon, names });
};
/** At work: "cool" or "heat" for an air conditioner that tells it, else true. */
export const hcAirOn = (id, st) => {
  if (!id.startsWith("climate.")) return st.state === "on";
  if (st.state === "off") return false;
  const doing = st.attributes.hvac_action || st.state;
  return /^(cool|dry)/.test(doing) ? "cool" : /heating|^heat$/.test(doing) ? "heat" : doing !== "idle" && doing !== "off";
};
/** The kind of a fan, or null for one that is not drawn. */
export const hcFanKind = ({ wanted, icon, names }) => {
  if (HA_FANS.includes(wanted)) return wanted;
  if (/ceiling-fan/.test(icon)) return "ceiling";
  if (/air-purifier/.test(icon)) return "purifier";
  const words = hcNames(names);
  const found = HC_FAN_NAMES.find(([re]) => re.test(words));
  return found ? found[1] : "stand";
};

// ── Which window a cover belongs to ──
const HC_GLASS = new Set(["window", "window_single", "bay", "french", "french_single", "roof"]);
const HC_OUTER = new Set(["roller", "swing", "awning"]);
const HC_COMMON = /^(volets?|stores?|rideaux?|voilages?|fenetres?|windows?|shutters?|blinds?|curtains?|shades?|covers?|rollladen|rolladen|rollo|fenster|jalousien?|finestr[ae]|tapparell[ae]|tend[ae]|ventanas?|persianas?|janelas?|raam|rolluik|okno|roleta|sensor|contact|capteur|ouverture|opening|roulants?|roller|battants?|enrouleurs?|venitiens?|venetian|motor|de|du|des|la|le|les|l|d|the|of|state|door)$/;
const hcTokens = (name, room) => {
  const own = new Set(hcPlain(room).split(/[^\p{L}\d]+/u));
  return hcPlain(name).split(/[^\p{L}\d]+/u).filter((w) => w && !own.has(w) && !HC_COMMON.test(w));
};
/**
 * The wall of a room: its openings, each with its covers. `openings`: `{ id, t, name, device }`; `covers`: `{ id, k, name, device, window }`, `window` the
 * opening it was given (false: one of its own). A cover goes to the opening of its device, of its name, else to the next one without; with none
 * left, a window is drawn for it. The curtains come after the shutters: they can share a window.
 */
export const hcWall = (openings, covers, room) => {
  const wall = openings.map((o) => ({ ...o, covers: [], words: hcTokens(o.name, room) }));
  for (const outer of [true, false]) {
    const free = new Set(wall.filter((o) => HC_GLASS.has(o.t)));
    const layer = covers.filter((c) => HC_OUTER.has(c.k) === outer).map((c) => ({ ...c, words: hcTokens(c.name, room) }));
    const give = (cover, opening) => {
      opening.covers.push({ id: cover.id, k: cover.k });
      free.delete(opening);
      layer.splice(layer.indexOf(cover), 1);
    };
    const common = (cover, opening) => opening.words.filter((w) => cover.words.includes(w)).length;
    for (const c of [...layer]) {
      const own = c.window && wall.find((o) => o.id === c.window);
      if (own) give(c, own);
    }
    for (const c of [...layer]) {
      if (c.window === false) continue;
      const best = [...free].map((o) => [o, c.device && c.device === o.device ? 9 : common(c, o)]).sort((a, b) => b[1] - a[1])[0];
      if (best?.[1]) give(c, best[0]);
    }
    for (const c of [...layer]) {
      const [next] = c.window === false ? [] : free;
      if (next) give(c, next);
      else {
        const t = hcOpeningKind({ names: [c.name] });
        const own = { id: null, t: HC_GLASS.has(t) ? t : "window", name: c.name, covers: [], words: c.words, order: c.order };
        wall.push(own);
        give(c, own);
      }
    }
  }
  return wall.sort((a, b) => (a.order ?? 1e3) - (b.order ?? 1e3)).map(({ id, t, covers: own }) => ({ id, t, covers: own }));
};
/** What an entity is by the kind it was given: its role, and the class it then stands for. */
export const hcOpeningRole = (kind, id) => {
  if (HA_COVERINGS.includes(kind)) return [kind === "awning" ? "awnings" : "shades"];
  if (!HA_OPENINGS.includes(kind)) return [];
  const dc = HC_GLASS.has(kind) ? "window" : kind === "garage" ? "garage" : kind === "gate" ? "gate" : "door";
  return id.startsWith("cover.") ? ["doors", dc] : ["openings", dc];
};
export const hcGlassed = (kind) => HC_GLASS.has(kind);
