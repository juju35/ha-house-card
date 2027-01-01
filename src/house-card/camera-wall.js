// ── Every camera of the house on the whole screen ──
// The wall of the Cameras panel (ha-camera): it knows how many columns fit, leaves out the cameras in privacy mode, and has its
// own button and Escape to leave. It is made on the press, over the card, and goes away with its streams once left.
import { hcCameraSets } from "./cameras.js";

export const HC_WALL = "hc-camera-wall";

/** An older ha-camera has the wall, without its whole screen. */
const hcHasWall = () => !!globalThis.customElements?.get(HC_WALL)?.prototype.toggleWall;

// The cards load in any order. One wait for all of them: a promise that never ends would keep every card ever made
const HC_WAITING = new Set();
let hcWaits = false;
/** Calls `tell` once the wall is there; the function returned gives up. */
export const hcAwaitWall = (tell) => {
  if (hcHasWall()) return () => {};
  if (!hcWaits) {
    hcWaits = true;
    globalThis.customElements?.whenDefined?.(HC_WALL).then(() => {
      for (const f of HC_WAITING) f();
      HC_WAITING.clear();
    });
  }
  HC_WAITING.add(tell);
  return () => HC_WAITING.delete(tell);
};

/** The cameras of the wall, in the order of the rooms; none without ha-camera, for a lone camera, or when all are hidden. */
export const hcWallCameras = ({ rooms, fixes }, read) => {
  if (!hcHasWall()) return [];
  const list = rooms.flatMap((r) => r.cameras).map((camera) => ({ camera, ...(fixes.get(camera)?.name && { name: fixes.get(camera).name }) }));
  return list.length > 1 && read.some((r) => r.cameras.some((state) => state !== "hidden")) ? list : [];
};

export const hcWallConfig = (cameras, { recordings_admin_only: admins, rooms, language, animations, cameras: house, camera_wall: own }) => ({
  cameras,
  ...hcCameraSets("home", house, own),
  ...((admins || Object.values(rooms || {}).some((r) => r?.cameras?.recordings_admin_only)) && { recordings_admin_only: true }),
  ...(language && { language }),
  ...(animations === false && { animations }),
});

/** Opens the wall in `root`, within the press: a browser gives its whole screen to nothing else. `turned`: called with true once it is on, false once
 * it is left, never when the card takes it away. */
export const hcOpenWall = (root, config, hass, turned) => {
  const wall = document.createElement(HC_WALL);
  wall.setConfig(config);
  wall.hass = hass;
  wall.className = "wall";
  // It says it is on the whole screen, the browser's or the page's (iPhone), by its attribute `full`
  const watch = new MutationObserver(() => {
    const on = wall.hasAttribute("full");
    if (!on || !wall.isConnected) watch.disconnect();
    if (!wall.isConnected) return;
    if (!on) wall.remove();
    turned(on);
  });
  root.append(wall);
  watch.observe(wall, { attributeFilter: ["full"] });
  wall.toggleWall();
  return wall;
};
