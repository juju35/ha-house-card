// ── Every camera of the house on the whole screen ──
// The wall of the Cameras panel (ha-camera): it knows how many columns fit, leaves out the cameras in privacy mode, and has its
// own button and Escape to leave. It is made on the press, over the card, and goes away with its streams once left.
export const HC_WALL = "hc-camera-wall";

/** The cameras of the wall, in the order of the rooms; none without ha-camera, for a lone camera, or when all are hidden. */
export const hcWallCameras = ({ rooms, fixes }, read) => {
  if (!globalThis.customElements?.get(HC_WALL)) return [];
  const list = rooms.flatMap((r) => r.cameras).map((camera) => ({ camera, ...(fixes.get(camera)?.name && { name: fixes.get(camera).name }) }));
  return list.length > 1 && read.some((r) => r.cameras.some((state) => state !== "hidden")) ? list : [];
};

export const hcWallConfig = (cameras, { recordings_admin_only: admins, rooms, language }) => ({
  cameras,
  ...((admins || Object.values(rooms || {}).some((r) => r?.cameras?.recordings_admin_only)) && { recordings_admin_only: true }),
  ...(language && { language }),
});

/** Opens the wall in `root`, within the press: a browser gives its whole screen to nothing else. `left`: called once it is left. */
export const hcOpenWall = (root, config, hass, left) => {
  const wall = document.createElement(HC_WALL);
  wall.setConfig(config);
  wall.hass = hass;
  wall.className = "wall";
  // It says it is on the whole screen, the browser's or the page's (iPhone), by its attribute `full`
  const watch = new MutationObserver(() => {
    if (wall.hasAttribute("full")) return;
    watch.disconnect();
    wall.remove();
    left();
  });
  root.append(wall);
  watch.observe(wall, { attributeFilter: ["full"] });
  wall.toggleWall();
  return wall;
};
