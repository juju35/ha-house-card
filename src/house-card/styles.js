// ── Styles ──
import { HA_WEATHER, haTop } from "../house-art/weather.js";

// The header goes on from the sky of the house, whatever the weather
const hcSkyStyle = (name, sky, at) => `ha-card.${name} { --sky: ${haTop(sky, false, at)}; } ha-card.night.${name} { --sky: ${haTop(sky, true, at)}; }`;
const HC_SKY_STYLES = [...["dawn", "dusk"].map((at) => hcSkyStyle(at, null, at)), ...HA_WEATHER.map((w) => hcSkyStyle(`sky-${w}`, w))].join("\n  ");
export const HC_STYLES = `
  /* scroll-margin: the bar of Home Assistant covers the top of the page */
  :host { display: block; min-width: 0; scroll-margin-top: calc(var(--header-height, 56px) + 8px); }
  :host([hidden]) { display: none !important; }
  ha-card {
    --amber: #9a5200; --green: #1b7540; --blue: #1a5fc0; --violet: #6c3fc4; --cyan: #0b6f85; --grey: var(--secondary-text-color, #5b6470); --red: #b3261e;
    --edge-amber: #d9820f; --edge-red: #d3302f; --edge-blue: #2f7de1; --tint: 14%;
    --card: var(--ha-card-background, var(--card-background-color, #fff));
    --text: var(--primary-text-color, #1c1e21); --sub: var(--secondary-text-color, #59626e);
    --tile: var(--secondary-background-color, #f3f4f6); --line: var(--divider-color, #d5d9df);
    --glass: rgba(255,255,255,.94); --onglass: #1c1e21; --onsky: #1c1e21; --sky: ${haTop(null, false)}; --grass: #6bb548;
    position: relative; overflow: hidden; color: var(--text);
  }
  ha-card.dark {
    --amber: #ffb454; --green: #74d492; --blue: #86b8ff; --violet: #c6a8ff; --cyan: #6fd3e6; --red: #ff8f86;
    --edge-amber: #ffb454; --edge-red: #ff8f86; --edge-blue: #86b8ff; --tint: 22%;
    --glass: rgba(20,26,40,.9); --onglass: #f1f4f9;
  }
  ha-card.night { --onsky: #fff; --sky: ${haTop(null, true)}; --grass: #357028; }
  ${HC_SKY_STYLES}
  ha-card.sky-storm { --onsky: #fff; }
  .amber { --k: var(--amber); } .green { --k: var(--green); } .blue { --k: var(--blue); } .violet { --k: var(--violet); }
  .cyan { --k: var(--cyan); } .grey { --k: var(--grey); } .red { --k: var(--red); }
  [hidden] { display: none !important; }
  button { font: inherit; color: inherit; margin: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  button:focus-visible { outline: 3px solid var(--edge-blue); outline-offset: 2px; }
  h2 { margin: 0; font-size: 17px; line-height: 21px; font-weight: 600; }

  /* The header, on the sky of the house */
  .head { display: flex; align-items: center; gap: 12px; height: 72px; padding: 6px 14px 0; box-sizing: border-box; background: var(--sky); color: var(--onsky); }
  .badge { flex: none; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; background: var(--glass); color: var(--k); }
  .titles { flex: 1; min-width: 0; }
  .line { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .title { font-size: 18px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pill { flex: none; height: 24px; padding: 0 10px; border-radius: 12px; background: var(--glass); color: var(--k); font-size: 13px; font-weight: 600; line-height: 24px; white-space: nowrap; }
  .under { display: flex; gap: 10px; font-size: 13px; line-height: 18px; font-weight: 500; white-space: nowrap; overflow: hidden; }
  .under span { display: inline-flex; align-items: center; gap: 3px; }
  .under ha-icon { --mdc-icon-size: 16px; }

  /* The house: its place is kept by its ratio, whatever is still loading */
  .house, .yard { position: relative; width: 100%; background: var(--sky); }
  .shell { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  .room { position: absolute; padding: 0; border: 0; border-radius: 2px; background: transparent; }
  .room > img { pointer-events: none; -webkit-user-drag: none; position: absolute; inset: 0; width: 100%; height: 100%; display: block; border-radius: inherit; }
  .room::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; }
  .room:hover::after { box-shadow: inset 0 0 0 2px rgba(255,255,255,.9); }
  .room.at-amber::after { box-shadow: inset 0 0 0 2px var(--edge-amber); }
  .room.at-blue::after { box-shadow: inset 0 0 0 2px var(--edge-blue); }
  .room.at-red::after { box-shadow: inset 0 0 0 3px var(--edge-red); }
  .room:focus-visible { outline: none; }
  .room:focus-visible::after, .room.loft:focus-visible::after { box-shadow: inset 0 0 0 4px var(--edge-blue); }
  .room[aria-expanded="true"]::after { box-shadow: inset 0 0 0 3px var(--edge-blue); }
  .room.loft { clip-path: polygon(50% 0, 100% 100%, 0 100%); }
  .room.loft:hover::after, .room.loft::after { box-shadow: none; }
  /* A long press: the ring says it is heard, then the lights change */
  .room { touch-action: manipulation; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
  .room.pressed::after { box-shadow: inset 0 0 0 5px #ffd23f; transition: box-shadow .35s .15s; }
  .tag { position: absolute; z-index: 1; left: 50%; top: 5px; transform: translateX(-50%); max-width: calc(100% - 8px); box-sizing: border-box; overflow: hidden; padding: 3px 9px; border-radius: 13px;
         background: var(--glass); color: var(--onglass); font-size: 13px; line-height: 18px; font-weight: 600; white-space: nowrap; text-align: center; box-shadow: 0 1px 3px rgba(0,0,0,.22); }
  .what { display: flex; justify-content: center; gap: 4px; }
  .what > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .loft .tag { top: 56%; max-width: 46%; }
  .tag i { flex: none; font-style: normal; font-weight: 700; opacity: .72; }
  .tag b { display: block; font-weight: 700; color: var(--k); overflow: hidden; text-overflow: ellipsis; }
  .tag:has(b) { border-radius: 10px; }
  .chip { position: absolute; z-index: 1; right: 5px; bottom: 5px; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: var(--glass); color: var(--k); --mdc-icon-size: 16px; }
  .who { position: absolute; z-index: 1; left: 5px; bottom: 5px; display: flex; }
  .who > * + * { margin-left: -10px; }
  .face { flex: none; width: 38px; height: 38px; box-sizing: border-box; border-radius: 50%; border: 2px solid var(--k); background: var(--card); color: var(--k); display: grid; place-items: center; overflow: hidden; }
  .face > img, .face > svg { width: 100%; height: 100%; object-fit: cover; display: block; }
  .grey .face > * { filter: grayscale(1); opacity: .75; }

  /* A phone: the rooms side by side over the list of a view, and what puts the house back there */
  .strip { display: flex; gap: 8px; padding: 2px 12px 10px; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: none; background: var(--sky); color: var(--onsky); }
  .stripped > :not(.strip), .scene:not(.stripped) > .strip { display: none; }
  .strip::-webkit-scrollbar { display: none; }
  .cell { flex: none; width: 100px; padding: 0; border: 0; background: none; text-align: center; --k: currentColor; }
  .thumb { position: relative; display: grid; place-items: center; height: 75px; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,.3); background: var(--glass); color: var(--onglass); --mdc-icon-size: 26px; }
  .thumb > img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  .thumb::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; }
  .cell.at-amber .thumb::after { box-shadow: inset 0 0 0 2px var(--edge-amber); }
  .cell.at-blue .thumb::after { box-shadow: inset 0 0 0 2px var(--edge-blue); }
  .cell.at-red .thumb::after { box-shadow: inset 0 0 0 3px var(--edge-red); }
  .cell .who .face { width: 30px; height: 30px; }
  .away .face { width: 52px; height: 52px; }
  .cell { touch-action: manipulation; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
  .cell.pressed .thumb::after { box-shadow: inset 0 0 0 5px #ffd23f; transition: box-shadow .35s .15s; }
  .cell > b { display: block; margin-top: 4px; font-size: 13px; line-height: 17px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cell > .said { display: block; width: max-content; max-width: 100%; box-sizing: border-box; min-height: 17px; margin: 1px auto 0; font-size: 12px; line-height: 17px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cell > .said:is(.amber, .red, .blue, .green, .violet, .cyan, .grey):not(:empty) { padding: 0 5px; border-radius: 9px; background: var(--glass); color: var(--k); }
  .cell.whole { width: 56px; }
  .cell:focus-visible { outline-offset: 0; border-radius: 12px; }
  .refold { position: absolute; z-index: 2; top: 78px; right: 10px; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; display: grid; place-items: center; background: var(--glass); color: var(--onglass); --mdc-icon-size: 21px; box-shadow: 0 1px 4px rgba(0,0,0,.25); }

  /* The views: the bar under the house, the bell, what is laid over the drawing */
  .views { display: flex; padding: 0 4px; border-bottom: 1px solid var(--line); overflow-x: auto; scrollbar-width: none; }
  .view { flex: 1 0 48px; min-width: 0; height: 60px; padding: 0; border: 0; background: transparent; color: var(--sub); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; --mdc-icon-size: 22px; }
  .view b { max-width: 100%; box-sizing: border-box; padding: 0 2px; font-size: 12px; line-height: 15px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .view > span { position: relative; width: 46px; height: 28px; border-radius: 14px; display: grid; place-items: center; }
  .view:hover > span { background: color-mix(in srgb, var(--edge-blue) 9%, transparent); }
  .view[aria-pressed="true"] { color: var(--blue); }
  .view[aria-pressed="true"] b { font-weight: 700; }
  .view[aria-pressed="true"] > span { background: color-mix(in srgb, var(--blue) 18%, transparent); }
  .view:focus-visible { outline-offset: -3px; }
  .count { position: absolute; top: -3px; right: 2px; min-width: 16px; height: 16px; box-sizing: border-box; padding: 0 4px; border-radius: 8px; background: #9a5200; color: #fff; font-size: 11px; font-weight: 700; font-style: normal; line-height: 16px; text-align: center; }
  ha-card.dark .count { background: #ffb454; color: #1b2130; }
  .bell { position: relative; flex: none; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; display: grid; place-items: center; background: var(--glass); color: var(--onglass); --mdc-icon-size: 21px; }
  .bell[aria-pressed="true"] { background: #1a5fc0; color: #fff; }
  .bell .count { top: -2px; right: -2px; }
  .bell + .bell { margin-left: -4px; }
  /* A phone: the line under the title keeps its room beside two buttons */
  ha-card:not(.wide) .head:has(.bell + .bell) { gap: 8px; }
  ha-card:not(.wide) .head:has(.bell + .bell) .under { gap: 6px; }
  /* Until the screen is given to it */
  .wall:not([full]) { position: fixed; inset: 0; opacity: 0; pointer-events: none; }
  .head.folds { padding-right: 52px; }
  .over { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
  .roams { animation: hc-roam 16s ease-in-out infinite; }
  @keyframes hc-roam { 0%, 100% { transform: translateX(0); } 46% { transform: translateX(var(--far)); } 50% { transform: translateX(var(--far)) scaleX(-1); } 96% { transform: translateX(0) scaleX(-1); } }
  /* On, then off: some fifty bulbs that fade would paint the house again sixty times a second, all day long */
  .bulb { animation: hc-bulb 3s steps(1) infinite; } .b1 { animation-delay: -1s; } .b2 { animation-delay: -2s; }
  @keyframes hc-bulb { 0% { opacity: .45; } 33.33% { opacity: 1; } }
  .rail, .wire, .flow, .charge { fill: none; stroke-linejoin: round; stroke-linecap: round; }
  .rail { stroke: #2b1a08; stroke-opacity: .55; }
  .wire { stroke: #ffb21a; }
  .flow { stroke: #fff7d1; stroke-dasharray: .1 16; animation: hc-go 1s linear infinite; }
  .charge { stroke: #3ddc84; stroke-width: 5; stroke-dasharray: 3 13; animation: hc-go 1s linear infinite; }
  .blink { animation: hc-blink 1s steps(2, jump-none) infinite; }
  .pulse { animation: hc-blink 2.4s ease-in-out infinite; }
  @keyframes hc-go { to { stroke-dashoffset: -16; } }
  @keyframes hc-blink { 50% { opacity: .15; } }
  .wash { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; opacity: .5; background: linear-gradient(0deg, transparent 20%, var(--w)), color-mix(in srgb, var(--w) 24%, transparent); }
  .wash.red { --w: #e0302f; opacity: .8; }
  .coming { position: absolute; right: 3%; bottom: 5%; display: flex; flex-direction: column; gap: 6px; align-items: flex-end; pointer-events: none; }
  ha-card.wide .coming { bottom: auto; top: 14%; }
  .coming > span { display: flex; align-items: center; gap: 8px; padding: 4px 14px 4px 4px; border-radius: 26px; background: var(--glass); color: var(--onglass); font-size: 13px; line-height: 17px; box-shadow: 0 1px 4px rgba(0,0,0,.25); }
  .coming b { display: block; font-weight: 600; }
  .wash.green { --w: #35b567; opacity: .38; }
  .wash.blue { --w: #2f7de1; }
  .wash.amber { --w: #ff9d1f; }
  .wash.strong { --w: #ff7a00; opacity: .72; }
  .tag i.said { color: var(--k); opacity: 1; }
  .chip.said { width: auto; padding: 0 8px 0 6px; display: inline-flex; align-items: center; gap: 4px; border-radius: 13px; font-size: 12px; font-weight: 600; }
  .chip.said b { color: var(--onglass); font-weight: 600; }
  ha-card.viewed:not(.wide) .people, ha-card.viewed:not(.wide) .actions { display: none; }

  .people { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 8px; padding: 10px 10px 0; }
  .person { display: flex; align-items: center; gap: 10px; min-width: 0; min-height: 60px; padding: 8px 10px; border: 1px solid transparent; border-radius: 10px; background: var(--tile); text-align: left; }
  .person .face { width: 44px; height: 44px; }
  .words { min-width: 0; flex: 1; }
  .name { display: block; font-size: 14.5px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .state { display: block; font-size: 13px; line-height: 17px; color: var(--sub); overflow: hidden; text-overflow: ellipsis; }
  .state b { font-weight: 600; color: var(--k); }

  .ghost { background: transparent; border: 1px solid color-mix(in srgb, var(--text) 18%, transparent); transition: background .15s; }
  .ghost:hover, .person:hover, .row:hover, .fam-head:hover, .feast:hover { background: color-mix(in srgb, var(--edge-blue) 7%, var(--rest, transparent)); }
  .person, .row { --rest: var(--tile); }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; padding: 10px; }
  .action { flex: 1 1 40%; min-width: 130px; height: 48px; padding: 0 10px; border-radius: 24px; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; }
  .action ha-icon { flex: none; color: var(--k); --mdc-icon-size: 20px; }
  .action span { overflow: hidden; text-overflow: ellipsis; }
  .action[disabled] { cursor: default; color: var(--sub); }

  .side { padding: 0 0 4px; }
  .list { padding: 12px 12px 10px; border-top: 1px solid var(--line); }
  .list > .line { justify-content: space-between; min-height: 24px; margin-bottom: 8px; }
  .note { font-size: 13.5px; font-weight: 600; color: var(--k); }
  .rows { display: flex; flex-direction: column; gap: 8px; }
  .row { display: flex; align-items: center; gap: 12px; min-height: 46px; padding: 8px 10px 8px 12px; border-radius: 10px; background: var(--tile); }
  .open { flex: 1; min-width: 0; min-height: 44px; padding: 0; border: 0; background: transparent; display: flex; align-items: center; gap: 12px; text-align: left; color: inherit; text-decoration: none; }
  a.open:focus-visible { outline: 3px solid var(--edge-blue); outline-offset: 2px; }
  .ball { flex: none; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; color: var(--k); background: color-mix(in srgb, var(--k) var(--tint), transparent); --mdc-icon-size: 22px; }
  .round { flex: none; width: 44px; height: 44px; padding: 0; border-radius: 50%; display: grid; place-items: center; --mdc-icon-size: 21px; }
  .round.lit { color: var(--k); }
  .empty { padding: 10px 14px; font-size: 14px; color: var(--sub); }

  .more { min-height: 40px; border: 0; border-radius: 10px; background: transparent; color: var(--blue); font-size: 14px; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 6px; --mdc-icon-size: 20px; }
  .more:hover { background: color-mix(in srgb, var(--edge-blue) 7%, transparent); }

  /* Leaving: what is left to close by hand, what the button does */
  .tick { width: 100%; box-sizing: border-box; border: 0; text-align: left; --k: var(--blue); min-height: 60px; }
  .tick > ha-icon { flex: none; color: var(--k); --mdc-icon-size: 26px; }
  .tick[aria-checked="false"] { --k: var(--grey); }
  .choice { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
  .choice .action { flex: 1 1 40%; }
  .choice .go { border: 0; background: #1a5fc0; color: #fff; font-weight: 600; }
  .choice .go ha-icon { color: #fff; }
  .choice .go[disabled] { opacity: .5; }

  .kept { margin: -2px 2px 10px; font-size: 13px; line-height: 18px; color: var(--sub); }

  /* The day again */
  .replay { display: flex; align-items: center; gap: 12px; padding: 8px 10px; border-bottom: 1px solid var(--line); }
  .when { flex: none; min-width: 58px; font-size: 12px; line-height: 15px; color: var(--sub); }
  .when b { display: block; font-size: 17px; line-height: 21px; color: var(--text); font-variant-numeric: tabular-nums; }
  .slide { flex: 1; min-width: 0; font-size: 11px; line-height: 14px; color: var(--sub); }
  .slide i { font-style: normal; white-space: nowrap; }
  .slide .hours { margin-top: 0; }
  .slide input { display: block; width: 100%; height: 32px; margin: 0; background: transparent; cursor: pointer; -webkit-appearance: none; appearance: none; }
  .slide input::-webkit-slider-runnable-track { height: 6px; border-radius: 3px; background: linear-gradient(90deg, var(--blue) var(--at, 100%), color-mix(in srgb, var(--text) 18%, transparent) 0); }
  .slide input::-moz-range-track { height: 6px; border-radius: 3px; background: linear-gradient(90deg, var(--blue) var(--at, 100%), color-mix(in srgb, var(--text) 18%, transparent) 0); }
  .slide input::-webkit-slider-thumb { -webkit-appearance: none; width: 24px; height: 24px; margin-top: -9px; border: 0; border-radius: 50%; background: var(--blue); box-shadow: 0 1px 4px rgba(0,0,0,.4); }
  .slide input::-moz-range-thumb { width: 24px; height: 24px; border: 0; border-radius: 50%; background: var(--blue); }
  .slide input:focus-visible { outline: 3px solid var(--edge-blue); outline-offset: 2px; border-radius: 6px; }
  ha-card:not(.wide) .slide .hours i:nth-child(even) { display: none; }
  .people:has(+ .actions[hidden]) { padding-bottom: 10px; }
  ha-card.past .room { cursor: default; }

  /* Over the whole screen of a wall tablet */
  :host(.spread) { position: fixed; inset: 0; z-index: 5; margin: 0; overflow: auto; background: var(--primary-background-color, #111); }
  :host(.spread) ha-card { max-width: var(--spread, none); min-height: 100%; margin: 0 auto; border-radius: 0; border: 0; }
  .dim { position: fixed; inset: 0; z-index: 6; border: 0; padding: 0; background: #000; opacity: .72; }
  .dim:focus-visible { outline: none; }

  .viewhead { gap: 10px; }
  .list > .viewhead { margin-bottom: 10px; }
  .goto { flex: none; height: 44px; box-sizing: border-box; padding: 0 16px; border-radius: 22px; display: inline-flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; color: var(--blue); text-decoration: none; --mdc-icon-size: 18px; }
  .goto:focus-visible { outline: 3px solid var(--edge-blue); outline-offset: 2px; }
  .list .empty { padding: 4px 2px; }
  .figures { display: grid; grid-template-columns: repeat(auto-fit, minmax(76px, 1fr)); gap: 8px; margin-bottom: 8px; }
  .figure { min-width: 0; padding: 9px 4px 8px; border-radius: 10px; background: var(--tile); text-align: center; font-size: 12.5px; line-height: 16px; color: var(--sub); --mdc-icon-size: 20px; }
  .figure ha-icon { color: var(--k); }
  .figure b { display: block; font-size: 16px; line-height: 21px; font-weight: 600; color: var(--text); white-space: nowrap; }
  .figure span { display: block; overflow: hidden; text-overflow: ellipsis; }
  .day { margin-bottom: 8px; padding: 10px 12px 8px; border-radius: 10px; background: var(--tile); font-size: 12px; line-height: 16px; color: var(--sub); }
  .day i { font-style: normal; white-space: nowrap; }
  .day svg { display: block; width: 100%; height: 92px; }
  .keys { display: flex; flex-wrap: wrap; gap: 2px 14px; margin-bottom: 4px; font-weight: 600; }
  .keys span { display: inline-flex; align-items: center; gap: 6px; color: var(--text); }
  .keys span::before { content: ""; width: 10px; height: 10px; border-radius: 50%; background: var(--k); }
  .area { fill: var(--k); opacity: .18; }
  .trace, .now { fill: none; vector-effect: non-scaling-stroke; }
  .trace { stroke: var(--k); stroke-width: 2.5px; stroke-linejoin: round; }
  .now { stroke: var(--sub); stroke-width: 1px; stroke-dasharray: 3 3; }
  .quarters { display: grid; grid-template-columns: repeat(4, 1fr); margin-top: 4px; }
  .hours { display: flex; justify-content: space-between; margin-top: 4px; }
  .track { position: relative; height: 32px; margin: 0 22px; }
  .track::before { content: ""; position: absolute; left: 0; right: 0; top: 14px; height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--text) 16%, transparent); }
  .mark { position: absolute; top: 0; width: 32px; height: 32px; margin-left: -16px; border-radius: 50%; display: grid; place-items: center; background: color-mix(in srgb, var(--k) 22%, var(--card)); color: var(--k); --mdc-icon-size: 18px; }

  /* A room, open */
  /* An open room: a header as high as the one of the other cards, its picture at the right */
  .roomtop { position: relative; display: flex; align-items: center; min-height: 90px; margin-bottom: 10px; overflow: hidden; background: var(--sky); color: var(--onsky); }
  .art { position: absolute; right: 0; top: 0; bottom: 0; aspect-ratio: 400 / 150; max-width: 70%; -webkit-mask-image: linear-gradient(90deg, transparent, #000 45%); mask-image: linear-gradient(90deg, transparent, #000 45%); }
  .art img { position: absolute; right: 0; top: 0; width: 100%; height: 100%; object-fit: cover; object-position: right; display: block; }
  .back { position: relative; flex: none; margin-left: 6px; width: 44px; height: 44px; padding: 0; border: 0; background: transparent; display: grid; place-items: center; }
  .back:focus-visible, .fold:focus-visible { outline: none; }
  .back:focus-visible span, .fold:focus-visible span { outline: 3px solid var(--edge-blue); }
  .back span { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; background: var(--glass); color: var(--onglass); --mdc-icon-size: 20px; }
  .roomtext { position: relative; flex: 1; min-width: 0; padding: 8px 12px 8px 6px; }
  .roomhead { display: flex; align-items: center; gap: 4px 10px; flex-wrap: wrap; }
  .roomhead h2 { font-size: 18px; line-height: 24px; }
  .roomhead .pill { background: var(--glass); color: var(--onglass); }
  .roomhead .pill:not(.others)::before { content: ""; display: inline-block; width: 8px; height: 8px; margin-right: 6px; border-radius: 50%; background: var(--k); }
  .facts { display: flex; flex-wrap: wrap; gap: 2px 12px; margin-top: 4px; font-size: 13px; line-height: 20px; font-weight: 600; }
  .facts:empty { display: none; }
  .facts span { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; }
  .facts ha-icon { opacity: .8; --mdc-icon-size: 16px; }
  .about > .rows, .lines > .rows { padding: 2px 12px 8px; }
  .tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tiles .ball { width: 32px; height: 32px; --mdc-icon-size: 18px; }
  .tiles .open { gap: 8px; }
  .tiles .name { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-height: 18px; overflow-wrap: anywhere; }
  .tiles > :last-child:nth-child(odd) { grid-column: 1 / -1; }
  .does { display: flex; padding: 2px 12px 8px; }
  .row[data-id="clean"] .state { white-space: nowrap; text-overflow: ellipsis; }
  .send { flex: none; max-width: 55%; min-height: 40px; padding: 4px 14px; border-radius: 20px; color: var(--k); border-color: color-mix(in srgb, var(--k) 45%, transparent); font-size: 13.5px; line-height: 17px; font-weight: 600; }
  .send[disabled], .does .action[disabled] { cursor: default; opacity: .7; }
  /* The last 24 hours: the curve over the colours of its limits */
  .trend { padding-bottom: 10px; border-radius: 10px; background: var(--tile); }
  .kinds { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px 12px 10px; }
  .kind { min-height: 36px; padding: 0 14px; border-radius: 18px; font-size: 13px; font-weight: 500; }
  .kind[aria-pressed="true"] { border-color: var(--blue); color: var(--blue); font-weight: 600; background: color-mix(in srgb, var(--blue) 12%, transparent); }
  .plot { position: relative; height: 120px; margin: 0 12px; --k: var(--blue); }
  .plot svg { display: block; width: 100%; height: 100%; border-radius: 6px; overflow: hidden; }
  .plot .band { fill: var(--k); opacity: .15; }
  .plot i { position: absolute; left: 4px; padding: 0 4px; border-radius: 4px; transform: translateY(-50%); background: var(--tile); font-size: 11px; line-height: 14px; font-style: normal; color: var(--sub); }
  .plot > span { position: absolute; width: 10px; height: 10px; margin: -5px 0 0 -8px; border-radius: 50%; background: var(--k); }
  .trend .hours { margin: 4px 12px 0; font-size: 11px; line-height: 14px; color: var(--sub); }
  .trend .hours i { font-style: normal; }
  .row.inner { margin-left: 20px; }
  .open > ha-icon { flex: none; color: var(--sub); }
  .roomed .cards { padding-bottom: 4px; }
  .cards { display: block; }

  /* Down to the bottom of the screen: what the floors do not take is ground, over the bar of the views */
  :host(.full) ha-card { min-height: var(--full); box-sizing: border-box; display: flex; flex-direction: column; }
  :host(.full) .body { flex: 1 0 auto; }
  :host(.full) ha-card.wide .home { align-self: stretch; display: flex; flex-direction: column; }
  :host(.full) ha-card.wide .views { margin-top: auto; }
  /* The column is as high as the house, never higher: what it lists scrolls in it, over the people and the buttons */
  :host(.full) ha-card.wide .side { height: 0; min-height: 100%; }
  :host(.full) ha-card.wide .side > :is(.lists, .sheet) { flex: 0 1 auto; min-height: 0; overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: thin; }
  :host(.full) ha-card.wide .side > :is(.people, .actions) { flex: none; }
  /* The cards of a room fold on a chevron, and their whole header takes the press */
  .cards > .extra { display: block; padding: 0 12px 8px; --fold-arrows: none; --fold-chevron: block; --fold-position: static; --fold-width: 28px; --fold-height: 40px; --fold-margin: 0 -4px 0 auto;
          --fold-align: center; --fold-area: 0; --fold-radius: 10px; --fold-hover: none; --fold-corner: 0; --fold-wide: 100%; --fold-padding: 6px; --fold-place: start end; --fold-plate: none; }
  /* The view « Info »: its families have the header of the cards of a room */
  .info { display: flex; flex-direction: column; gap: 8px; padding: 8px 12px 12px; border-top: 1px solid var(--line); }
  .feast { width: 100%; min-height: 32px; padding: 2px 0; border: 0; border-radius: 10px; background: transparent; display: flex; align-items: center; gap: 8px; color: var(--sub); font-size: 13px; line-height: 18px; text-align: left; --mdc-icon-size: 16px; }
  .feast > ha-icon { flex: none; }
  .feast b { color: var(--text); font-weight: 600; }
  .feast span { flex: none; max-width: 55%; margin-left: auto; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .fam-head { width: 100%; min-height: 52px; padding: 6px 0; border: 0; border-radius: 10px; background: transparent; display: flex; align-items: center; gap: 12px; text-align: left; }
  .fam-head > ha-icon { flex: none; color: var(--sub); }
  .fam-head .name { font-size: 16px; line-height: 20px; }
  .fam-head .state { white-space: nowrap; }
  .info-tile .state { white-space: normal; overflow-wrap: anywhere; }
  .fam-pill { flex: 0 1 auto; min-width: 0; padding: 0 8px; border-radius: 9px; background: color-mix(in srgb, var(--k) var(--tint), transparent); color: var(--k); font-size: 12px; font-weight: 600; line-height: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .info-tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .info-tile { min-width: 0; min-height: 64px; padding: 8px; border: 0; border-radius: 12px; background: var(--tile); display: flex; align-items: center; gap: 10px; text-align: left; }
  .info-tile.whole { grid-column: 1 / -1; }
  .info-tile:is(:hover, [aria-expanded="true"]) { background: color-mix(in srgb, var(--k) 9%, var(--tile)); }
  .info-tile[aria-expanded="true"] { box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--k) 60%, transparent); }
  .info-tile > ha-icon { flex: none; align-self: flex-start; margin-left: -8px; color: var(--sub); --mdc-icon-size: 18px; }
  .info-tile .name { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-height: 18px; overflow-wrap: anywhere; }
  .info-tile:not(.grey) .state { color: var(--k); }
  .pic { flex: none; width: 48px; height: 48px; border-radius: 10px; display: grid; place-items: center; color: var(--k); background: color-mix(in srgb, var(--k) var(--tint), transparent); --mdc-icon-size: 28px; }
  .pic.date { grid-template-rows: 16px 1fr; overflow: hidden; background: var(--card); box-shadow: inset 0 0 0 1px var(--line); color: var(--text); }
  .pic.date i { align-self: stretch; justify-self: stretch; background: var(--k); color: var(--card); font-size: 11px; font-style: normal; font-weight: 700; line-height: 16px; text-align: center; }
  .pic.date b { font-size: 18px; line-height: 1; }
  .line-no { max-width: 44px; padding: 0 6px; border-radius: 6px; background: var(--k); color: var(--card); font-size: 14px; line-height: 26px; overflow: hidden; }
  .under-tile { grid-column: 1 / -1; min-width: 0; border-radius: 12px; box-shadow: inset 0 0 0 1px var(--line); }
  .shut { position: absolute; z-index: 2; top: 6px; right: 6px; border: 1px solid var(--line, var(--divider-color)); background: var(--card, var(--card-background-color)); }
  .host { min-width: 0; }
  .under-tile .extra { --ha-card-background: transparent; --ha-card-border-width: 0; --ha-card-box-shadow: none; }
  .own { display: grid; gap: 8px; }
  .code { width: min(420px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); padding: 0; border: 0; border-radius: 20px; background: var(--ha-card-background, var(--card-background-color, #fff)); color: var(--primary-text-color); overflow: auto; }
  .code[open]:focus-visible { outline: none; }
  .code::backdrop { background: rgb(0 0 0 / .7); }
  .hint { padding: 0 16px 12px; font-size: 13px; color: var(--sub); }

  /* On a phone, an open room takes the place of the house */
  ha-card.roomed:not(.wide) :is(.home, .people, .actions) { display: none; }
  ha-card.wide .body { display: grid; grid-template-columns: minmax(0, var(--home, 1.62fr)) minmax(340px, 1fr); align-items: start; }
  /* The people and the buttons at the bottom of the column, beside the house: under it they would be out of the screen */
  ha-card.wide .side { border-left: 1px solid var(--line); align-self: stretch; box-sizing: border-box; display: flex; flex-direction: column; }
  ha-card.wide .side > :is(.lists, .sheet) { min-width: 0; }
  ha-card.wide .people { order: 1; margin-top: auto; }
  ha-card.wide .actions { order: 2; }
  ha-card.wide .people[hidden] + .actions { margin-top: auto; }
  ha-card.wide .list:first-child { border-top: 0; }
  ha-card.wide .action { flex: 1 1 40%; }
  ha-card:not(.wide) .tag { font-size: 11.5px; line-height: 16px; padding: 2px 6px; max-width: calc(100% - 4px); }
  ha-card:not(.wide) .what { gap: 3px; }
  ha-card:not(.wide) .person { flex-direction: column; gap: 4px; padding: 8px 6px; text-align: center; }
  ha-card:not(.wide) .person .words { max-width: 100%; }
  ha-card:not(.wide) .who .face { width: 32px; height: 32px; }
  /* A phone on its side: the house stays at the left, under the bar of Home Assistant, the rest goes by at its right */
  ha-card.lying { overflow: clip; }
  .lying .body { display: grid; grid-template: auto auto auto 1fr / var(--beside, 300px) minmax(0, 1fr); }
  .lying .home, ha-card.lying.roomed .home { display: contents; }
  .lying .scene { grid-area: 1 / 1 / 5 / 2; align-self: start; position: sticky; top: var(--under, 56px); max-height: calc(100vh - var(--under, 56px)); overflow: hidden auto; scrollbar-width: none; background: var(--sky); }
  .lying .scene::-webkit-scrollbar { display: none; }
  .lying > .body > .side, .lying .head, .lying .bar, .lying .views { grid-column: 2; }
  .lying .side, .lying .views { border-left: 1px solid var(--line); }
  .lying .side { grid-row: 4; }
  ha-card.lying.roomed :is(.head, .bar, .views) { display: none; }
  ha-card.lying:not(.wide) .who .face { width: 24px; height: 24px; }
  .lying .room .chip { width: 22px; height: 22px; --mdc-icon-size: 14px; }
  .phone .art { width: 50%; aspect-ratio: auto; }
  .lying .chip.said:not(:empty) b { display: none; }
  .lying .room .chip.said { width: 22px; padding: 0; display: grid; }
  /* Where a name and its figure do not go side by side, the figure goes under, out of sight: a whole name first */
  .phone .what { flex-wrap: wrap; height: 16px; overflow: hidden; }
  ha-card.lying.roomy .tag { width: max-content; }
  .lying.roomy .what { height: auto; max-height: 32px; row-gap: 0; }
  .lying.roomy .what > span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; white-space: normal; text-align: center; }

  /* The mini card: the header alone, the house at its right */
  .mini { position: relative; height: 90px; cursor: pointer; overflow: hidden; background: var(--sky); color: var(--onsky); }
  .mini .strip { position: absolute; right: 0; top: 0; height: 90px; }
  .mini .strip .room { pointer-events: none; }
  .mini .ground { position: absolute; left: 0; right: 0; bottom: 0; height: 6px; background: var(--grass); }
  .mini .head { position: relative; height: 90px; padding: 0 52px 0 14px; background: linear-gradient(90deg, var(--sky) 50%, transparent 72%); }
  .mini .chips { display: flex; gap: 6px; margin-top: 6px; }
  .mini .chips span { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 8px; border-radius: 12px; background: var(--glass); color: var(--onglass); font-size: 12.5px; font-weight: 600; white-space: nowrap; }
  .mini .chips ha-icon { color: var(--k); --mdc-icon-size: 15px; }
  .fold { position: absolute; z-index: 2; top: 0; right: 0; width: 44px; height: 44px; padding: 0; border: 0; background: transparent; display: grid; place-items: center; }
  .fold span { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; background: var(--glass); color: var(--onglass); --mdc-icon-size: 18px; }
  @media (prefers-reduced-motion: reduce) { .ghost { transition: none; } .flow, .charge, .blink, .pulse, .roams, .bulb { animation: none; } .room.pressed::after { transition: none; } }
`;
