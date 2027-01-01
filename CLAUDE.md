# Repository guide for agents

## Commits
- Write every commit message in **English**, following **Conventional Commits**:
  `type(scope): subject` — types: `feat`, `fix`, `chore`, `docs`, `style`, `refactor`,
  `perf`, `test`, `build`, `ci`, `revert`. Subject in imperative mood, lower case,
  no trailing period, ≤ 72 chars.
- Author identity must be **juju35** (`juju35 <julienstephan29@gmail.com>`), never an assistant identity.
- Messages are checked by **commitlint** (Conventional Commits) via the pre-commit
  `commit-msg` hook; run `pre-commit install` once so the hook is active locally.
- **External contributions**: add the contributor as a commit **co-author** (their GitHub
  noreply address) **only** when they supplied a patch/PR or a translation — never for a
  mere idea or feature issue.
- Keep history clean and linear: small, focused commits, one logical change each.
- `main` is protected by a ruleset: **squash-merge only**, the commit message is the PR
  **title + description** (not the commit list, so the screenshots bot's commits never
  reach `main`); tags follow a `v*` ruleset.

## Before opening a PR — run the checks locally
CI mirrors these; running them first avoids round-trips:
```sh
pre-commit run -a
npx --yes jscpd@5.4.2 .
npm run check
node --test test/*.test.mjs
```

## Releasing — how it works here
**No merge publishes a release**, a `feat` or a `fix` included: a release is started by hand only, with the Release
workflow (`gh workflow run release.yml`), when the maintainer asks for it. It publishes the version of `main` if it
has no tag yet. The notes
gather the CHANGELOG sections of every version since the previous tag.
`release-notes.sh` opens them with a call for support (Buy Me a Coffee, a star): never write these in the CHANGELOG.
**Never create a tag by hand.**
`dist/` is **not** committed — the bundle is built in CI and attached to the release.

The `Version consistency` check (validate.yml) requires the **same version in every place**,
or the release fails.

## Bumping the version
This is a **CARD** repo. A bump is complete only when **every** file below
carries the new version, updated together in one commit:
1. `CHANGELOG.md` → add a "## X.Y.Z - YYYY-MM-DD" section at the top (`### Features` | `Fixes` | `Performance` | `Maintenance`).
2. `package.json` → `"version": "X.Y.Z"`.
3. `package-lock.json` → run `npm install` so its version matches (CI checks it).
- Bump rule: `fix` → patch, `feat` → minor, breaking change → major.
- **Bump only when what users install changes** (shipped code, translations, assets of the
  release). CI, workflows, tests, screenshots, README, lint config, CLAUDE.md: no bump, no
  CHANGELOG entry, no version in the title (e.g. `ci: …`, `docs: …`, `test: …`, `chore: …`).
- A change that waits for the next version goes under `## Unreleased` at the top of the changelog, without a
  bump; the next bump turns that heading into its own `## X.Y.Z - YYYY-MM-DD` section.
- A bumping PR/commit title carries the version in parentheses, e.g. `feat: new option (X.Y.Z)`.

## README layout
- Header order: H1, then the badge row, then the repo's **own logo** centered under the badges —
  `<p align="center"><img src=".../images/icon.svg" width="120"></p>`.
- Keep the call for support under the logo (the Buy Me a Coffee button and a star, short): the Marketplace hides the badge row.
- **Brand logos**: right after the own logo, a centered `<p align="center">` row of the
  supported brands’ logos
  (`images/*.png|svg`), each linking to the brand site where relevant.
- Keep image `width`/`height` bounded so it doesn't render oversized (HACS/Marketplace).
- The README is consumed by the **homeassistant-projects** showcase site at build — keep its
  structure intact. Keep the **Marketplace** install section (badge/button, "Settings →
  Marketplace → Add from link", `/local/community/` resources) and the **Buy Me a Coffee**
  link; the public description must not mention the author's city.

## Supported integrations
This builds on other Home Assistant integrations, so keep the `## Supported integrations` section (title verbatim) listing the HA integrations it works on top of, with a link to each.

## Source layout
- `ROADMAP.md` holds the ideas kept for later versions: remove one from it in the PR that ships it.
- `src/house-art/` holds the drawings (entry `src/house-art/index.js`): the shell of the house and each room, every one a
  picture of its own. They come from the house views of the panels (`ha-starter`, `ha-smart-comfort`), copied, not shared.
- `src/house-card/` holds the card (entry `src/house-card/index.js`). `scripts/bundle.mjs` concatenates the modules in the
  order of the entry files into the classic script the card ships as: import lines removed, `export` keywords dropped.
  Modules share one scope, so keep top-level names unique (`hc…`, `ha…`, `hr…`); a new module must be listed in its entry file.
- `src/house-art/{looks,look-shells}.js` are the other kinds of houses (`house_style`), from the panel of `ha-starter`: same names, copied.
  `shell.js` is the first one, the only one with its roof open on the attic.
  The building (`apartment`) has a `short` shape, without the floors of its neighbours: the card takes it on any screen too low for the whole one (`_tooTall`), phones included.
  In a panel view the card is as high as the screen (`_toFill`): the plan gets `air`, more sky over the house, which `haHeavens` (`weather.js`) fills; what is drawn over the house takes the roof from `haLookOutline`, never from the top of the plan.
  On a phone (`_phone`: a narrow card **and** a narrow screen, `HC_PHONE`), the plan is the `phone` one, with lower floors (`hcLow`), and a view has its rooms in a strip (`strip.js`) in place of the house, unless the house is wanted (`_whole`). On its side (`_lying`, told by the short side of the **screen** and a touch pointer: the keyboard of a tablet makes a window as low), it is a phone too, with its house in a column of its own (`_beside`), whose floors grow with the height left (`rise`, up to `HC_FLOORS.tall`, then sky): an unfolded phone is one of them. A narrow column of a wide screen is not a phone: never touch it, nor a tablet or a computer, for the sake of a phone.
  Three widths: `narrow` (a phone), `wide` from 560 px (`_broad`, the lists under the house), the lists beside it from 900 px (`_wide`).
- `src/house-art/folk*.js` draw who is in a room: `folk-figure.js` and `folk-head.js` are `figure()` of `ha-seasons` (`scripts/people.py`), copied and kept to what is worn here,
  `folk-things.js` what they hold, `folk.js` the role of each kind of room (`HF_ROLES`: a new kind of room needs its own) and the looks of someone known, those of `people.js`.
- `src/house-art/{lamps,machines,fans,openings,effects,weather}.js` draw what changes in a room. `walls.js` holds the places of the
  openings in each room, and the pieces of the drawing they replace, **by their rank in it**: after adding or removing a piece in a room, check them. A room shows one effect at a time, the gravest:
  the order is the one `hcRead` calls `draw()` in. What the card guesses lives in `room-types.js`, `lamp-kinds.js`,
  `appliances.js` and `hcRole` (`model.js`), and each guess has its correction in the config (`rooms`, `entities`).
- The shutters button moves covers all at once: a cover whose name may be a door or a gate must never get in (`HC_NO_SHADE`).
- `parts.js` loads what few pages need, files of their own next to the card (`PARTS` in `scripts/build.mjs`): the visual editor (`index-editor.js`), awaited by
  `getConfigElement`, the Christmas tree (`src/house-art/index-tree.js`) and the kinds of houses but the first (`index-houses.js`): `HA_OTHERS`
  (`kinds.js`) is empty until they are in, and the first drawing waits for them, so that the wrong house never shows. A part takes the names of the card it imports, listed by the build: import them by their own name,
  and never import a module of a part from the card. An element of a part is defined by `hcDefine`.
- `model.js` reads the states in two steps: the inventory (which entity is what, made again only when the registries or a
  device class change) and the reading. What it returns is rounded and worded: comparing two readings is comparing what is
  seen. Keep it so, and never return a raw number.
- `signs.js` finds and reads the car, the bins and the alarm; `views.js` the views of the other projects, from what they publish (`HC_VIEWS`: one
  entry a project, one reader each), `views-home.js` those of the security and the family, whose projects publish no sensor; `feeds.js` what a view asks for only while it is open; `view-parts.js` and `signs-art.js` write and draw them.
  A project is known by the platform of its entities, its sensors by their attributes, never by their entity ID (it changes with the language).
  What it publishes is another's text: always through `hcEsc`. The same fact is counted in one view only.
- `info.js` finds and reads the view « Info » (`HC_INFO`: one entry a family, one reader each, `info` in the config; what is around the home is in `info-around.js`, told by the platform and the `translation_key` of its entities), `info-view.js` draws it, `card.js` puts the cards in
  its `.host` elements (`_mountInfo`): they carry `data-keep`, which `hcFill` never writes in. The house under it stays as without a view.
- `way-back.js` gives the gesture back of a phone to an open room, and to nothing else: the sidebar the app asks for, and a step in the history at the same address, which Home Assistant ignores.
- `src/house-art/seasons-art.js` holds the clouds, the tree, the gull and the moon of `ha-seasons`, copied by a script: never edited by hand. A picture is drawn at a moment
  (`haMoment`: night, dawn or dusk, the age of the moon, the season of the trees), set as each one begins and a part of its key in `pictures.js`; `moment.js` reads it from the sun and the date. The theme alone says day or night.
- `heard.js` tells what is heard (a cry, a broken pane, a doorbell) and keeps it said for a while; `cleaning.js` sends a robot to the open room; `trends.js` draws its last 24 hours, asked for once unfolded; `night.js` is what « Good night » leaves alone, over the list of `leaving.js`.
- `robots.js` finds and draws the robots in the rooms, `leaving.js` the list before leaving (never a garage door nor a gate, never a lock whose door
  is open), `replay.js` the last 24 hours: it rebuilds `hass.states` at a moment and gives it to `hcRead`, with an inventory of its own so that the past
  changes nothing known now. `seasons.js` draws over the house (its tree, `src/house-art/christmas-tree.js`, is `tree_svg` of `ha-seasons`, copied and shrunk by a script), `tablet.js` is the wall tablet, `views-network.js` the view of Network Panel.
- The limits of the air and of the comfort: the room's (`rooms.<id>.thresholds`), the card's (`thresholds`), those Smart Comfort publishes for the room
  (`limits` of its sensor), then the card's own.
- `cameras.js` tells the cameras (one a device, never the map of a robot), whose is a baby's, what each one does, and which options its card takes (`HC_CAMERA_SETS`); `editor-cameras.js` holds their fields, the same for the house, a room and the whole screen.
- `src/house-card/families.js` sorts what an open room holds in cards (`HC_CARD_ORDER`; the overviews fold by themselves, `fold`, their button drawn as a chevron by the `--fold-…` properties of `.extra`; what the lines say folded is in `HC_SAYS`) and picks the installed mini card of each family: the options each of these cards
  takes are written there, and nowhere else. `opening-kinds.js` tells the kind of an opening, a cover, a fan, and which window a cover is on.
- `src/house-card/editor-cards.js` hosts the stack editor of Home Assistant for the other cards of a room (`rooms.<id>.cards`): nothing of its own to maintain, and a mere count without it.
- `src/house-card/editor-rooms.js` is the rooms section of the visual editor, in a shadow root of its own: it writes only what is corrected
  and never touches what was in the config.
- Translations: one file per language in `i18n/<lang>.js` (`export default { … };`), gathered by the table file next to them and rebuilt into a single object literal at build for `scripts/i18n-split.mjs`.
- `test/live.test.mjs` runs the built bundle in Chromium: no redraw for nothing, the scroll position kept, the timers
  stopped. In CI it uses the runner's Chrome (`CHROMIUM_PATH`), then WebKit in a job of its own: never let it be skipped there.
  `.github/scripts/live-tests.sh` shares its tests between the CPUs (`SHARD`, `scripts/screenshots/shard.mjs`): declare each with `live()`, never `test()`.
  « Build & check » is the check `main` requires: it only gathers the two jobs, keep its name.
- The Room card is another project, mounted at run time when it is installed (`embedded: true`, 2.32.0 or later): no import.
- `npm run build` ends with `scripts/minify.mjs` (esbuild): what is released and captured is minified, never the sources or what the unit tests read.

## Translations
- English is the source. Keep every language in sync when a user-facing string changes.
- Languages to keep in sync: en, fr, de, es, it, nl, pt, pl, sr, sr-Latn, ro, da, sv, bg, ru, uk, hu, sk, cs, sl, lv, el (no Irish or Maltese).
- Card UI strings are split per language by `scripts/i18n-split.mjs`; the non-English outputs are generated — **do not hand-edit them**; a CI check fails if the split is stale.

## Screenshots — do not edit or commit them by hand
The Screenshots workflow regenerates them on the PR branch and commits them as the
`juju35-screenshots[bot]` GitHub App, so the PR checks re-run on that commit by themselves.
Comparison is exact. They are English, with light/dark twins, neutral/mock data, and never
real family names. **One GIF per distinct animation/state/variant** (not one per repo).
No capture that serves no purpose: every file in `screenshots/` is shown in the README, and the README shows only captures the scripts render — `scripts/check_screenshots.py` (pre-commit hook `screenshots-used`, run in CI) fails otherwise. A capture no longer shown is removed from the screenshot list and deleted; a new one is added to the README with its twin. Tests on `screenshots/` flag only orphan files, never a capture just listed and not rendered yet (the workflow commits it after the first push).

## Cards — UX & rendering
- Check rendering under **WebKit/Safari** (a `subgrid`-at-`:hover` bug has bitten before).
- New card or visual rework: **propose design options to choose from** before implementing.
- Visual editor: a mini-card's editor also exposes the **full-card options its expanded view
  uses** (README marks them "both"); complex options (lists/objects) stay **YAML-only**,
  flagged in the README.

## Conventions
- Prefer YAML over UI configuration; keep configurations minimal; test iteratively.
- Keep `ha-*` repos **independent**: no shared/factored code across repos — duplication is fine.
- English-only README and screenshots; mock/neutral data in any published screenshot.
- Call it the **Marketplace** (Home Assistant 2026.11), not HACS, in docs, issue comments
  and user replies.
- Reply to GitHub issues in the **language of the issue / reporter**, not French by default.
