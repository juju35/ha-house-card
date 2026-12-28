// Builds src/ into the single file dist/ha-house-card.js, stamping the version of package.json.
// Usage: node scripts/build.mjs  (dist/ is not committed: CI and the release workflow build it)
// The drawings come first, then the card, all in one block so that nothing leaks into the page.
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { bundle } from "./bundle.mjs";
import { splitDist } from "./i18n-split.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const { version } = JSON.parse(readFileSync(`${root}package.json`, "utf8"));
const src = (name) => bundle(`src/${name}/index.js`).replaceAll("__VERSION__", version);
const out = `/*! ha-house-card v${version} — https://github.com/juju35/ha-house-card */\n{\n${src("house-art")}\n${src("house-card")}}\n`;

mkdirSync(`${root}dist`, { recursive: true });
writeFileSync(`${root}dist/ha-house-card.js`, out);
console.log(`Built dist/ha-house-card.js (${(out.length / 1024).toFixed(1)} KB)`);

// English stays in the bundle, each other language goes to its own file, fetched when a card needs it.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) splitDist(`${root}dist`, "ha-house-card.js", { version });
