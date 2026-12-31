// ── What is heard: a baby who cries, a pane that breaks, someone at the door ──
// The sounds a camera or a detector tells apart, by the name of its sensor, and the rings of a doorbell. They last a few seconds:
// what was heard stays said for a while, or it would come and go and move the page.
import { hcPlain } from "./helpers.js";

const HC_CRY = /pleur|\bcry|schrei|\bwein(en|t)\b|\bllor|\bllant|\bpiant|\bpiang|\bhuil|\bchor[oa]|\bp[lł]acz|\bplac\b|\bplansu?l?\b|\bgrad\b|\bgrat|\bsiras|\bjok\b|\braud|плач|κλαμα/;
const HC_BROKEN = /\bglas|\bverre|\bvitre|vetr[io]|\bvidrio|\bcristal|\bvidro|\bszyb|\bszk[lł]|\bgeam|\bsticl|\buveg|\bskl[aou]|\bstek|\bstikl|стъкл|стекл|\bскло|розбит|стакл|τζαμ|γυαλ|υαλ/;
const HC_BELL = /(^| )(ding|visitor|door ?bell)( |$)|sonnette|klingel|\btimbre\b|campanello|deurbel|campainha|dzwonek|sonerie|dorklokke|dorrklock|csengo|\bzvon(ek|cek|ec|o)\b|durvju zvan|звонок|дзвінок|звънец|звоно|κουδουνι/;
const HC_PRESS = /^(action|button|bouton|taste|press|pressed|ring|click)( |$)/;
// What sets a doorbell, or silences it, does not ring
const HC_NO_BELL = /mute|muet|silen|disturb|chime|carillon|volume|motion|mouvement|batter|person|package|colis|vehicle|animal|dark|tamper/;

// What an entity is called without the name of its device: all the sensors of a doorbell have « doorbell » in theirs
const hcOwnWords = (id, name, key, device) => {
  const maker = hcPlain(device).trim();
  const bare = [id.slice(id.indexOf(".") + 1), name].map(hcPlain).map((words) => (maker ? words.replace(maker, " ") : words).trim());
  return `${bare.join(" ")} ${hcPlain(key)}`.trim();
};
/** "bells", "sounds" or null: what the entity `id` hears. `key`: its translation key, the same in every language; `device`: the name of its device. */
export const hcHeardRole = (id, st, key = "", device = "") => {
  const event = id.startsWith("event.");
  if (!event && !id.startsWith("binary_sensor.")) return null;
  const { device_class: dc, friendly_name: name } = st.attributes;
  if (event && dc === "doorbell") return "bells";
  if (event || !dc || dc === "sound") {
    const own = hcOwnWords(id, name, key, device);
    // The device itself, or the button of one named so
    const words = !own || (event && (dc === "button" || HC_PRESS.test(own))) ? `${own} ${hcPlain(device)}` : own;
    if (HC_BELL.test(words) && !HC_NO_BELL.test(own)) return "bells";
  }
  return !event && hcSoundKind(id, st, key, device) ? "sounds" : null;
};
/** "cry", "glass" or null: a dog that barks is nobody's alert. */
export const hcSoundKind = (id, st, key = "", device = "") => {
  const { device_class: dc, friendly_name: name } = st.attributes;
  // Without a class, the key alone is sure
  if (dc !== "sound") return !dc && /^(baby_)?cry/.test(key || "") ? "cry" : !dc && /^glass_break/.test(key || "") ? "glass" : null;
  const words = hcOwnWords(id, name, key, device) || hcPlain(device);
  return HC_CRY.test(words) ? "cry" : HC_BROKEN.test(words) ? "glass" : null;
};

// How long each stays said once it is no longer heard
const HC_ECHO = { cry: 120000, glass: 600000, ring: 90000 };
/** Since when `kind` is heard at `key`, or null. `on`: the times of the sensors that hear it now. */
export const hcHeard = (levels, key, kind, on, now) => {
  const was = levels.get(key);
  const echo = was && now - was.last < HC_ECHO[kind];
  if (!on.length) {
    if (!echo) levels.delete(key);
    return echo ? was.from : null;
  }
  const from = echo ? was.from : Math.min(...on);
  levels.set(key, { from, last: now });
  return from;
};
const HC_NOT_A_RING = /motion|person|face|package|vehicle|animal/;
/** When the doorbell `id` rang, or null when it does not ring now. An event is the time of its last ring. */
export const hcRang = (id, st, now) => {
  if (!st) return null;
  if (!id.startsWith("event.")) return st.state === "on" ? Date.parse(st.last_changed) || now : null;
  const at = Date.parse(st.state);
  return now - at < HC_ECHO.ring && !HC_NOT_A_RING.test(st.attributes.event_type || "") ? at : null;
};
