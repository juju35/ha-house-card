// ── The pictures of the house ──
// Each drawing becomes the address of a picture, kept by what it shows: the same state is never drawn twice, whatever the
// number of cards. In the page a room is then one <img>, not five hundred SVG nodes.
import { hmOutsidePicture, hmRoomPicture, hmShellPicture, hmYardPicture } from "../house-art/house.js";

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

export const hcRoomPicture = (params) => hcPicture("room", hmRoomPicture, params);
export const hcOutsidePicture = (params) => hcPicture("outside", hmOutsidePicture, params);
export const hcYardPicture = (params) => hcPicture("yard", hmYardPicture, params);
/** `plan.key` tells one plan from another. */
export const hcShellPicture = (plan, params) => hcPicture(`shell${plan.key}`, hmShellPicture, params, plan);
