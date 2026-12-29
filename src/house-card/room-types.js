// ── The kinds of rooms ──
// Each has its picture (src/house-art/rooms.js). The names and icons that tell one come from ha-room-card.
import { HA_KINDS } from "../house-art/rooms.js";

export const HC_ROOM_TYPES = Object.keys(HA_KINDS);
// The kind of a room from the name of its area (any language the card speaks), else from its icon.
const HC_KITCHEN = String.raw`cuisine|kitchen|k[üu]che|cocina|cucina|cozinha|keuken|kuchni|k[øo]kken|\bk[öo]k(\s|$)|buc[ăa]t[ăa]r|konyh|kuchy[nň]|kuhinj|virtuv|кухн|кухињ|κουζ[ίι]ν`;
const HC_LIVING = String.raw`salon|s[ée]jour|living|wohnzimmer|soggiorno|woonkamer|\bsala\b(?! (de jantar|da pranzo))|\bestar\b|dnevn|\bstue|vardagsrum|дневн|гостин|вітал|(^|\s)хол(\s|$)|nappali|ob[ýy]va|viesist|σαλ[όο]ν`;
const HC_ROOM_NAMES = [
  [/\bl[oó]gg?i[ae]\b|loggja|lod[žz]|\blo[žđ]a\b|лод[жђ]|лођ|λ[οό]τζ/i, "balcony"],
  // A kitchen and a living room under one name, whichever comes first, or a word that says both
  [new RegExp(`pi[èe]ce (de vie|[àa] vivre)|open.?(plan|space)|great ?room|wohnk[üu]che|woonkeuken|k[øo]kkenalrum|open keuken|cuisine (ouverte|am[ée]ricaine)|cocina (abierta|americana)|(${HC_KITCHEN}).*(${HC_LIVING})|(${HC_LIVING}).*(${HC_KITCHEN})`, "i"), "open_plan"],
  [/nursery|\bbaby|b[ée]b[ée]|neonat|cameretta/i, "baby"],
  [/enfant|kids?\b|child|playroom|jeux|kinder/i, "kids"],
  [/salle (de |d.)?(bains?|eau)|bath|douche|shower|bad\b|badezimmer|ba[ñn]o/i, "bathroom"],
  [/toilettes?|\bw\.?c\b|toilet|lavabo/i, "toilet"],
  [/\bado(s|lescente?s?)?\b|\bteen|jugendzimmer/i, "teen"],
  [/\bamis?\b|invit[ée]|\bguest|g[äa]stezimmer|hu[ée]sped|ospiti|logeer/i, "guest"],
  [/(sala (de |da )?|home ?)cin[eé]|home ?theat|heimkino/i, "cinema"],
  [/salle de (sport|gym|muscu)|sala (de )?(fitness|gimnasio)|fitness|\bgym\b|palestra|gimnasio/i, "gym"],
  [/billard|billiard|game ?room|games room|sala (de |da )?(juegos|jogos|giochi)/i, "games"],
  [/salle [àa] manger|dining|esszimmer|comedor/i, "dining"],
  [/buanderie|cellier|laundry|utility|waschk/i, "laundry"],
  [/cuisine|kitchen|k[üu]che|cocina|cucina|keuken/i, "kitchen"],
  [/entr[ée]e|entrance|entry|foyer|vestibul|eingang/i, "hall"],
  [/couloir|hall|corridor|palier|landing|flur|pasillo/i, "corridor"],
  [/chambre|bedroom|schlafzimmer|dormitorio|camera da letto|slaapkamer/i, "bedroom"],
  [/s[ée]jour/i, "lounge"],
  [/salon|living|lounge|wohnzimmer|sala/i, "living"],
  [/bureau|office|study|b[üu]ro|despacho|ufficio/i, "office"],
  [/garage|carport/i, "garage"],
  [/atelier|workshop|werkstatt|\btaller\b|officina|werkplaats/i, "workshop"],
  [/cin[ée]ma/i, "cinema"],
  [/\bcaves?\b|cellar|basement|sous-?sol|keller|cantina|bodega|s[óo]tano/i, "cellar"],
  [/grenier|combles|attic|\bloft\b|dachboden|desv[áa]n|\b[áa]tico\b|soffitta|zolder/i, "attic"],
  [/v[ée]randa|conservatory|sun ?room|winter ?g[aä]rten|winter ?garden|jardin d.hiver|jard[ií]n de invierno|serre\b/i, "veranda"],
  [/balc[oó]n|balk[oó]n|\bvaranda|\baltan|erk[ée]ly|балкон|μπαλκ[οό]ν/i, "balcony"],
  [/piscine|\bpool|swimming|schwimmbad|piscina|zwembad/i, "pool"],
  [/terra[cs]|terraza|terraz|\bpatio\b/i, "terrace"],
  [/jard[ií][nm]|garden|\bgarten|giardin|\btuin\b|back ?yard|\byard\b|potager/i, "garden"],
];
const HC_ROOM_ICONS = [
  [/balcony/, "balcony"],
  [/baby|cradle/, "baby"],
  [/teddy|toy|human-child/, "kids"],
  [/theater|projector/, "cinema"],
  [/dumbbell|weight-lifter/, "gym"],
  [/billiards|bullseye/, "games"],
  [/bed/, "bedroom"],
  [/sofa|television|tv/, "living"],
  [/silverware|stove|fridge|chef|pot-steam|kitchen/, "kitchen"],
  [/table-chair|table-furniture/, "dining"],
  [/shower|bathtub|bath/, "bathroom"],
  [/toilet/, "toilet"],
  [/washing-machine|tumble-dryer|hanger/, "laundry"],
  [/door/, "hall"],
  [/desk|laptop|monitor|briefcase/, "office"],
  [/garage|car\b|car-/, "garage"],
  [/hammer|toolbox|saw-blade/, "workshop"],
  [/barrel|bottle-wine/, "cellar"],
  [/home-roof/, "attic"],
  [/mdi:pool/, "pool"],
  [/umbrella-beach|grill|table-picnic/, "terrace"],
  [/tree|flower|grass|sprout|shovel/, "garden"],
];
const HC_OUTDOOR_NAMES = /ext[ée]rieur|cour(\s|$)|all[ée]e|porche|portail|parking|outdoor|outside|driveway|porch|gate/i;
const HC_OUTSIDE = new Set(["facade", "garden", "pool", "terrace", "balcony", "veranda"]);

export const hcRoomType = (area, wanted) => {
  if (HC_ROOM_TYPES.includes(wanted)) return wanted;
  const name = `${area.name || ""} ${area.area_id || ""}`;
  const known = HC_ROOM_NAMES.find(([re]) => re.test(name)) || (HC_OUTDOOR_NAMES.test(name) ? [null, "facade"] : null) || HC_ROOM_ICONS.find(([re]) => re.test(area.icon || ""));
  return known ? known[1] : "lounge";
};

// Those whose picture shows the sky or the hills: they are drawn again when the weather changes, the others not
export const HC_GLAZED = new Set(["living", "lounge", "open_plan", "dining", "bedroom", "baby", "kids", "guest", "toilet", "attic", "facade", "garden", "pool", "terrace", "balcony", "veranda"]);

export const HC_PLACES = ["house", "attic", "basement", "outside"];
// Where a room stands: as set, else outside for what is in the open air, under the roof for the attic, under the ground
// on a floor below 0, or for a cellar without a floor.
export const hcRoomPlace = (type, level, wanted) => {
  if (HC_PLACES.includes(wanted)) return wanted;
  if (HC_OUTSIDE.has(type)) return "outside";
  if (type === "attic") return "attic";
  return level < 0 || (level == null && type === "cellar") ? "basement" : "house";
};
// Where a room can really be: some are never in the house, others can be under the ground or out of it
const HC_NEVER_IN = new Set(["facade", "garden", "terrace", "balcony"]);
const HC_CELLARS = new Set(["bedroom", "kids", "teen", "guest", "games", "cinema", "gym", "office", "bathroom", "toilet", "laundry", "corridor", "garage", "workshop", "cellar", "pool"]);
const HC_OUT = new Set([...HC_OUTSIDE, "kitchen", "office", "guest", "gym", "toilet", "garage", "workshop"]);
const HC_LOFT = new Set(["attic", "bedroom", "kids", "teen", "guest", "games", "office", "gym"]);
/** The places that make sense for a kind of room; `now`: where it goes by itself, always one of them. */
export const hcRoomPlaces = (type, now) => HC_PLACES.filter((p) => p === now || (p === "house" ? !HC_NEVER_IN.has(type) : { attic: HC_LOFT, basement: HC_CELLARS, outside: HC_OUT }[p].has(type)));
// Upstairs in a home whose areas have no floor
export const HC_UPSTAIRS = new Set(["bedroom", "baby", "kids", "teen", "guest", "bathroom"]);
