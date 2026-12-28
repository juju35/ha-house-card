// The fans at work, as a looping GIF. Needs ffmpeg. The room is drawn in the page itself, not as a picture, so that each
// frame is taken at a set time of its animation, whatever the speed of the machine.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hmRoomPicture } from "../../src/house-art/house.js";
import { launch, root } from "./harness.mjs";
import { mine } from "./shard.mjs";

// One turn of the blades
const LOOP = 1200;
const FRAMES = 24;
const LOOK = { type: "bedroom", w: 400, h: 150, lamps: [{ k: "ceiling", b: 0 }], openings: [{ t: "window", open: 1, covers: [["swing", 0]] }], fans: [{ k: "ceiling", on: true }, { k: "stand", on: true }] };
// The pictures of a GIF, whatever the version of ffmpeg wrote around them
const pictures = (path) => execFileSync("ffmpeg", ["-v", "error", "-i", path, "-f", "framemd5", "-"], { encoding: "utf8" }).replace(/^#.*\n/gm, "");

const browser = await launch();
for (const [file, night] of [["house-fans", false], ["house-fans-dark", true]].filter(mine)) {
  const page = await browser.newPage({ viewport: { width: 400, height: 150 }, deviceScaleFactor: 2 });
  await page.setContent(`<body style="margin:0">${hmRoomPicture({ ...LOOK, night })}</body>`);
  const dir = mkdtempSync(join(tmpdir(), "house-gif-"));
  for (let i = 0; i < FRAMES; i++) {
    await page.evaluate((t) => {
      const all = document.getAnimations();
      if (!all.length) throw new Error("no animation to record");
      for (const a of all) {
        a.pause();
        a.currentTime = t;
      }
    }, (i * LOOP) / FRAMES);
    await page.screenshot({ path: join(dir, `${String(i).padStart(2, "0")}.png`) });
  }
  const made = join(dir, "out.gif");
  const kept = `${root}screenshots/${file}.gif`;
  execFileSync("ffmpeg", ["-v", "error", "-framerate", String((FRAMES * 1000) / LOOP), "-i", join(dir, "%02d.png"), "-vf", "split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none", "-loop", "0", made]);
  const same = existsSync(kept) && pictures(kept) === pictures(made);
  if (!same) copyFileSync(made, kept);
  console.log(`screenshots/${file}.gif${same ? " (unchanged)" : ""}`);
  rmSync(dir, { recursive: true });
  await page.close();
}
await browser.close();
