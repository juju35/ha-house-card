// ── The pictures of the house ──
// Each drawing becomes the address of a picture, kept by what it shows: the same state is never drawn twice, whatever the
// number of cards. In the page a room is then one <img>, not five hundred SVG nodes.
import { ccCarIn } from "./catalogue.js";
import { hmOutsidePicture, hmRoomPicture, hmShellPicture, hmYardPicture } from "../house-art/house.js";
import { hcArt } from "./parts.js";

const HC_KEPT = 240;
const hcPictures = new Map();
const hcPicture = (kind, draw, params, plan) => {
  const key = kind + JSON.stringify(params);
  let url = hcPictures.get(key);
  // Last used, last dropped
  if (url) hcPictures.delete(key);
  else url = URL.createObjectURL(new Blob([plan ? draw(plan, params) : draw(params)], { type: "image/svg+xml" }));
  hcPictures.set(key, url);
  if (hcPictures.size > HC_KEPT) {
    const [oldest, gone] = hcPictures.entries().next().value;
    hcPictures.delete(oldest);
    URL.revokeObjectURL(gone);
  }
  return url;
};

// The car of the catalogue goes in once the room is painted: its drawing is left as it is. `car`: see ccCarKey
const HC_CAR = "<!--car-->";
const hcWithCar = (draw) => (params) => {
  if (params.car === undefined) return draw(params);
  return draw({ ...params, car: HC_CAR }).replace(HC_CAR, () => params.car && ccCarIn(params.car, 687, 143, 296, 137));
};
// `swept`: the home has robots of its own, drawn where they are: the one of the living room goes
const hcSwept = (draw) => (params) => (params.swept ? draw(params).replace(/<g class="h-robot">.*?<\/g>/, "") : draw(params));
export const hcRoomPicture = (params) => hcPicture("room", hcSwept(hcWithCar(hmRoomPicture)), params);
export const hcOutsidePicture = (params) => hcPicture("outside", hcWithCar(hmOutsidePicture), params);
export const hcYardPicture = (params) => hcPicture("yard", hmYardPicture, params);
/** null until the tree is in (parts.js). */
export const hcTreePicture = () => {
  const art = hcArt("tree");
  return art && hcPicture("tree", art.haChristmasTree, {});
};
/** `plan.key` tells one plan from another. */
export const hcShellPicture = (plan, params) => hcPicture(`shell${plan.key}`, hmShellPicture, params, plan);
