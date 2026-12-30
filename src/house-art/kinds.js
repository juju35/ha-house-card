// ── The kinds of houses ──
// The first is the one of shell.js, with its loft. The others (looks.js, look-shells.js) are a part of their own, loaded when one
// is chosen (src/house-card/parts.js): until then HA_OTHERS is empty, and the card asks for none of them.
export const HA_LOOKS = ["juju35", "country", "modern", "apartment", "chalet", "coastal", "cabin"];
/** `haLookPlan`, `haLookPicture` and `haLookOutline` of looks.js, once they are in. */
export const HA_OTHERS = {};
export const haN = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join("");
/** The line of the roof, in the measures of the plan, for what is hung from it. */
export const haOutline = (plan) => {
  if (plan.look) return HA_OTHERS.haLookOutline(plan);
  const { x0, x1, top, air = 0 } = plan;
  return [[x0 - 34, top + 2], [(x0 + x1) / 2, 34 + air], [x1 + 34, top + 2]];
};
