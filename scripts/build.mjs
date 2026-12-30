// Builds src/ into the single file dist/ha-house-card.js, stamping the version of package.json.
// Usage: node scripts/build.mjs  (dist/ is not committed: CI and the release workflow build it)
// The drawings come first, then the card, all in one block so that nothing leaks into the page.
// The parts few pages need are files of their own, dist/ha-house-card.<part>.js, loaded by src/house-card/parts.js: each is a
// function that takes the names it needs of the card, and returns those the card needs of it.
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { bundle, outsideNames } from "./bundle.mjs";
import { splitDist } from "./i18n-split.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const { version } = JSON.parse(readFileSync(`${root}package.json`, "utf8"));
const src = (name) => bundle(`src/${name}/index.js`).replaceAll("__VERSION__", version);
const PARTS = {
  editor: { entry: "src/house-card/index-editor.js", gives: [] },
  houses: { entry: "src/house-art/index-houses.js", gives: ["haLookOutline", "haLookPicture", "haLookPlan"] },
  tree: { entry: "src/house-art/index-tree.js", gives: ["haChristmasTree"] },
};
const taken = [...new Set(Object.values(PARTS).flatMap(({ entry }) => outsideNames(entry)))].sort();
const head = (part) => `/*! ha-house-card v${version}${part} — https://github.com/juju35/ha-house-card */\n`;
const out = `${head("")}{\n${src("house-art")}\n${src("house-card")}\n// What the parts take (parts.js)\nObject.assign(HC_SCOPE, { ${taken.join(", ")} });\n}\n`;

mkdirSync(`${root}dist`, { recursive: true });
writeFileSync(`${root}dist/ha-house-card.js`, out);
for (const [name, { entry, gives }] of Object.entries(PARTS)) {
  const code = `${head(`, ${name}`)}export const version = "${version}";\nexport default ({ ${outsideNames(entry).join(", ")} }) => {\n${bundle(entry)}\nreturn { ${gives.join(", ")} };\n};\n`;
  writeFileSync(`${root}dist/ha-house-card.${name}.js`, code);
  console.log(`Built dist/ha-house-card.${name}.js (${(code.length / 1024).toFixed(1)} KB)`);
}
console.log(`Built dist/ha-house-card.js (${(out.length / 1024).toFixed(1)} KB)`);

// English stays in the bundle, each other language goes to its own file, fetched when a card needs it.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) splitDist(`${root}dist`, "ha-house-card.js", { version });
