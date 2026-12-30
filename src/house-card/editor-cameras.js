// ── The settings of the cameras in the visual editor ──
// The same fields for the house, for a room and for all the cameras on the whole screen: each shows what it has from the one
// before, and writes only what differs.
export const HC_CAMERA_HELPED = new Set(["quality_entity", "fullscreen_quality", "overlay_timeout", "aspect_ratio"]);
const HC_CAMERA_USUAL = { fullscreen_quality: "hd", overlay_timeout: 0, columns: 2, show_badges: true, show_motion: true, recordings_admin_only: false };
const hcRows = (...schema) => ({ name: "", type: "grid", schema });

/** `of`: "house", "room", "baby" (a room with nothing but a baby monitor) or "wall". */
export const hcCameraFields = (of, t) => {
  const quality = { name: "fullscreen_quality", selector: { select: { mode: "dropdown", options: [{ value: "hd", label: "HD" }, { value: "sd", label: "SD" }, { value: "same", label: t("ed_fullscreen_same") }] } } };
  const timeout = { name: "overlay_timeout", selector: { number: { min: 0, max: 300, step: 1, mode: "box", unit_of_measurement: "s" } } };
  const admins = of === "room" || of === "baby" ? [{ name: "recordings_admin_only", selector: { boolean: {} } }] : [];
  if (of === "baby") return [hcRows(quality, timeout), ...admins];
  const shape = { name: "aspect_ratio", selector: { text: {} } };
  const motion = { name: "show_motion", selector: { boolean: {} } };
  return [
    { name: "quality_entity", selector: { entity: { filter: { domain: ["input_select", "select"] } } } },
    hcRows(...["hd_option", "sd_option"].map((name) => ({ name, selector: { text: {} } }))),
    hcRows(quality, timeout),
    // The wall has as many columns as make the cameras the largest, and none of the badges
    ...(of === "wall" ? [shape, motion] : [hcRows({ name: "columns", selector: { number: { min: 1, max: 4, step: 1, mode: "box" } } }, shape), hcRows({ name: "show_badges", selector: { boolean: {} } }, motion)]),
    ...admins,
  ];
};
/** What a form shows: what is set, from the least precise to the most. */
export const hcCameraShown = (...sets) => Object.assign({}, HC_CAMERA_USUAL, ...sets);
/** `own` with what the form says, without what it has already from `below`. What only YAML says stays, and what was not touched. */
export const hcCameraWritten = (value, own, below, schema) => {
  const usual = hcCameraShown(below);
  const names = schema.flatMap((s) => s.schema || [s]).map((s) => s.name);
  return Object.fromEntries(Object.entries({ ...own, ...Object.fromEntries(names.map((k) => [k, value[k] === (own?.[k] ?? usual[k]) ? own?.[k] : value[k] === usual[k] ? undefined : value[k]])) }).filter(([, v]) => v != null && v !== ""));
};
