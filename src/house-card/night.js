// ── "Good night" ──
// The list of leaving, for who stays: the night lights and the rooms of the children are left as they are, and the alarm can be
// armed for the night.
import { HC_NIGHT_LIGHT } from "./lamp-kinds.js";
import { hcName, hcPlain } from "./helpers.js";

const HC_CHILDREN = new Set(["baby", "kids", "teen"]);
const HC_ARM_NIGHT = 4;
/** `{ rooms, lights, names }`: what is left alone, and its names when it is on. */
export const hcAsleep = (hass, inventory) => {
  const rooms = inventory.rooms.filter((r) => HC_CHILDREN.has(r.type));
  const own = new Set(rooms.flatMap((r) => [...r.lights, ...r.players, ...r.shades]));
  const night = inventory.rooms.flatMap((r) => r.lights).filter((id) => !own.has(id) && HC_NIGHT_LIGHT.test(hcPlain(`${id} ${inventory.fixes.get(id)?.name || hcName(hass.states[id], id)}`)));
  const lit = night.filter((id) => hass.states[id]?.state === "on").map((id) => inventory.fixes.get(id)?.name || hcName(hass.states[id], id));
  return { left: new Set([...own, ...night]), names: [...rooms.map((r) => r.name), ...lit] };
};
/** The alarm to arm for the night, or null: only one that is off, knows how, and asks for no code. */
export const hcNightAlarm = (hass, id) => {
  const st = hass.states[id];
  return st?.state === "disarmed" && (st.attributes.supported_features & HC_ARM_NIGHT) !== 0 && !st.attributes.code_arm_required ? id : null;
};
