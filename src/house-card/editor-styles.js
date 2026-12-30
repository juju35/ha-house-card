// ── The styles of the rooms in the visual editor ──
export const HC_EDITOR_STYLES = `
  :host { display: block; margin-top: 24px; color: var(--primary-text-color); --on: var(--primary-color); --soft: color-mix(in srgb, var(--primary-color) 14%, transparent); }
  * { box-sizing: border-box; }
  [hidden] { display: none !important; }
  button, input { font: inherit; color: inherit; margin: 0; }
  button { cursor: pointer; }
  button:disabled { cursor: default; opacity: .4; }
  :is(button, input, summary):focus-visible { outline: 2px solid var(--on); outline-offset: 2px; }
  .box { border: 1px solid var(--divider-color); border-radius: 6px; padding: 0 12px; }
  .box[open] { padding-bottom: 12px; }
  .strays { margin-top: 12px; }
  summary i { font-style: normal; color: var(--secondary-text-color); }
  .strays small { display: block; font-size: 12px; line-height: 16px; color: var(--secondary-text-color); }
  select { font: inherit; font-size: 14px; color: inherit; flex: 0 1 46%; min-width: 0; height: 44px; padding: 0 8px; border: 1px solid var(--divider-color); border-radius: 8px; background: var(--card-background-color); }
  select:focus-visible { outline: 2px solid var(--on); outline-offset: 2px; }
  summary { display: flex; align-items: center; gap: 12px; min-height: 52px; font-weight: 500; cursor: pointer; list-style: none; }
  summary::-webkit-details-marker { display: none; }
  summary > span { flex: 1; }
  summary > ha-icon:first-child { color: var(--secondary-text-color); }
  .box[open] > summary > ha-icon:last-child { transform: rotate(180deg); }
  p { margin: 0 0 4px; font-size: 13px; line-height: 18px; color: var(--secondary-text-color); }
  h3, h4 { margin: 14px 0 6px; font-size: 13px; line-height: 18px; font-weight: 600; color: var(--secondary-text-color); }
  .group { display: grid; gap: 6px; }
  .room { min-width: 0; border-radius: 12px; border: 1px solid transparent; background: var(--secondary-background-color); }
  .room.on { border-color: var(--on); background: color-mix(in srgb, var(--on) 7%, var(--card-background-color)); }
  [data-drag].drag { position: relative; z-index: 3; background: var(--card-background-color); box-shadow: 0 0 0 2px var(--on), 0 10px 24px rgb(10 20 50 / .3); }
  .line { display: flex; align-items: center; gap: 10px; padding: 8px 10px 8px 4px; }
  .out .line { padding-left: 10px; }
  button.grip { border: 0; background: none; }
  .check { flex: none; display: flex; align-items: center; gap: 8px; min-height: 40px; font-size: 13px; color: var(--secondary-text-color); cursor: pointer; }
  .check input { width: 22px; height: 22px; margin: 0; accent-color: var(--on); }
  .sections { margin-top: 12px; }
  .sections .entity { background: var(--soft); }
  .grip { flex: none; padding: 10px 0; color: var(--secondary-text-color); cursor: grab; touch-action: none; }
  .drag .grip { cursor: grabbing; }
  .line > img { flex: none; width: 76px; aspect-ratio: 5 / 3; border-radius: 8px; }
  .out img, .out .ball { filter: grayscale(1); opacity: .55; }
  .words { flex: 1; min-width: 0; }
  .words b { display: block; font-size: 15px; line-height: 20px; font-weight: 500; overflow-wrap: anywhere; }
  .link { padding: 2px 0; border: 0; background: none; font-size: 13px; line-height: 18px; text-align: start; color: var(--secondary-text-color); text-decoration: underline; text-underline-offset: 3px; }
  .words .link + .link, .dot + .link { display: block; }
  .link ha-icon { --mdc-icon-size: 15px; margin-inline-end: 4px; vertical-align: -3px; }
  .dot { display: inline-block; width: 8px; height: 8px; margin-inline-start: 6px; border-radius: 50%; background: #e4572e; }
  .tools { flex: none; display: flex; gap: 4px; }
  .tool { flex: none; width: 40px; height: 40px; padding: 0; border: 1px solid var(--divider-color); border-radius: 50%; display: grid; place-items: center; background: var(--card-background-color); --mdc-icon-size: 20px; }
  .text { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 6px; border: 0; background: none; font-size: 14px; font-weight: 500; color: var(--on); --mdc-icon-size: 20px; }
  .tabs { display: flex; gap: 4px; padding: 0 10px; overflow-x: auto; scrollbar-width: none; border-bottom: 1px solid var(--divider-color); }
  .tabs button { flex: none; min-height: 44px; padding: 0 10px; border: 0; border-bottom: 3px solid transparent; background: none; font-size: 14px; font-weight: 500; }
  .tabs [aria-selected="true"] { border-color: var(--on); color: var(--on); }
  .tabs i { font-style: normal; font-size: 12px; padding: 1px 7px; border-radius: 9px; background: var(--soft); }
  .panel { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; padding: 12px 10px; }
  .panel h4 { margin: 6px 0 0; }
  .field { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; font-size: 14px; }
  .field > span { min-width: 0; }
  .field input { width: 22px; height: 22px; accent-color: var(--on); }
  .choice { display: flex; overflow: hidden; border: 1px solid var(--divider-color); border-radius: 20px; }
  .choice button { min-height: 38px; padding: 0 12px; border: 0; background: var(--card-background-color); font-size: 13px; font-weight: 500; }
  .choice [aria-pressed="true"] { background: var(--soft); }
  .styles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .styles.four { grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); }
  .styles button { display: grid; justify-items: center; gap: 4px; min-height: 68px; padding: 8px 4px; font-size: 13px; line-height: 16px; }
  .styles button, .wide, .tile { border: 1px solid var(--divider-color); border-radius: 10px; background: var(--card-background-color); }
  .styles ha-icon, .wide > ha-icon, .tile > ha-icon, .ball { color: var(--on); }
  :is(.styles, .body) button:not(:disabled):hover { border-color: var(--on); }
  .styles [aria-pressed="true"], .body [aria-pressed="true"] { border-color: var(--on); background: color-mix(in srgb, var(--on) 12%, var(--card-background-color)); }
  .note { display: flex; align-items: center; gap: 8px; --mdc-icon-size: 18px; }
  .entity { display: flex; align-items: center; gap: 8px; padding: 8px 8px 8px 10px; border-radius: 10px; background: var(--card-background-color); }
  .ball { flex: none; width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; background: var(--soft); --mdc-icon-size: 20px; }
  .entity .state { flex: 0 1 auto; max-width: 30%; font-size: 13px; color: var(--secondary-text-color); text-align: end; overflow-wrap: anywhere; }
  .entity b { font-size: 14px; }
  .pick { display: flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 8px 0 14px; border: 1px solid var(--divider-color); border-radius: 20px; background: var(--card-background-color); font-size: 14px; font-weight: 500; --mdc-icon-size: 18px; }
  dialog { width: min(720px, calc(100vw - 32px)); max-height: calc(100dvh - 48px); padding: 0; border: 0; border-radius: 16px; background: var(--card-background-color); color: inherit; overflow: hidden; }
  dialog[open] { display: flex; flex-direction: column; }
  dialog::backdrop { background: rgb(0 0 0 / .45); }
  .head { display: flex; align-items: center; gap: 12px; padding: 14px 14px 10px 18px; }
  .head h2 { flex: 1; margin: 0; font-size: 18px; line-height: 24px; font-weight: 500; overflow-wrap: anywhere; }
  .search { min-height: 44px; margin: 0 18px 12px; padding: 0 16px; border: 1px solid var(--divider-color); border-radius: 22px; background: var(--secondary-background-color); font-size: 16px; }
  .body { overflow: auto; min-height: 0; padding: 2px 18px 16px; }
  .wide { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 56px; margin-bottom: 8px; padding: 6px 14px; text-align: start; }
  .wide b { display: block; font-size: 14px; font-weight: 600; }
  .wide small { font-size: 12.5px; color: var(--secondary-text-color); }
  .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 8px; }
  .tile { display: grid; justify-items: center; align-content: center; gap: 6px; min-height: 76px; padding: 10px 6px; font-size: 13px; line-height: 16px; text-align: center; }
  .pictures .tile { align-content: start; padding: 4px 4px 8px; }
  .tiles + .family { margin-top: 14px; }
  .tile .art { display: grid; place-items: center; width: 100%; aspect-ratio: 5 / 3; border-radius: 8px; background: color-mix(in srgb, var(--primary-text-color) 7%, transparent); }
  .tile .art svg { width: 76%; height: 88%; }
  .tile img { width: 100%; aspect-ratio: 5 / 3; border-radius: 8px; }
  .foot { display: flex; justify-content: flex-end; gap: 10px; padding: 12px 18px; border-top: 1px solid var(--divider-color); }
  .plain { min-height: 44px; padding: 0 18px; border: 1px solid var(--divider-color); border-radius: 22px; background: none; font-size: 14px; font-weight: 500; }
  .plain.main { border-color: var(--on); color: var(--on); }
  .line .link { display: inline-block; max-width: calc(100% - 16px); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: bottom; }
  @container (max-width: 460px) { .line { gap: 6px; } .line > img { width: 60px; } .tools { gap: 2px; } .tools .tool { width: 36px; height: 36px; } }
  .rooms { container-type: inline-size; }
`;

// Around the drawing of a model, whatever its card gives: an SVG, a picture or a box of its own. It holds still.
export const HC_MODEL_STYLES = `
  :host { display: grid; }
  .fit { display: grid; place-items: center; width: 100%; height: 100%; overflow: hidden; }
  .fit > * { width: auto; height: 60px; max-width: 86%; }
  .fit > div, .fit > span { width: 52px; }
  .fit svg, .fit img { max-width: 100%; max-height: 100%; }
  .fit * { animation: none !important; }
`;
