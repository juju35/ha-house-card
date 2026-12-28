// The outside of the house: the sky and the hills behind the rooms, the garden, the roof open on its loft, whose slope
// follows the width.
import { haPuff, haR } from "./scenery.js";
import { hrC, hrG, hrGrain, hrL, hrP, hrR, hrU } from "./house-kit.js";
import { hrBloom, hrBush, hrFence, hrHills, hrSun, hrTree } from "./rooms-outdoors.js";
import { haDraw, haWall } from "./rooms.js";
import { HR_LOFT } from "./rooms-site.js";

const haN = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join("");
export const haShell = ({ w, x0, X1, top, G, H, on, ground, night, solar }) => {
  const bw = X1 - x0, k = (bw + 76) / 1208, wide = x0 > 80, roof = 280;
  const sky = `${haDraw((a) => a(hrSun(0, 0)), { night }).replace(/^/, `<g transform="translate(${haR(w * 0.075)} ${wide ? 52 : 34}) scale(${wide ? 1.25 : 0.8})">`)}</g>${[[0.86, 60, 0.95], [0.2, 104, 0.6]].map(([x, y, s]) => haPuff(haR(w * x), wide ? y : y * 0.5, wide ? s : s * 0.5, night ? 0.16 : 0.95)).join("")}`;
  const land = haDraw((a) => a(hrHills()), { night });
  const plants = wide ? hrTree(haR(x0 * 0.4), G, 0.95) + hrBush(x0 - 18, G, 0.75) + hrTree(haR(w - (w - X1) * 0.3), G, 0.8) + hrBloom(X1 + 16, G, 30, "#ff5fa8") + hrBloom(X1 + 34, G, 42, "#ff7a4d") + hrBloom(X1 + 52, G, 28, "#8a6bea") + hrBush(w - 8, G, 0.65) : "";
  const shade = night ? `<defs><linearGradient id="u-dusk" x2="0" y2="1"><stop stop-color="#101a3a" stop-opacity="0"/><stop offset=".45" stop-color="#101a3a" stop-opacity=".4"/></linearGradient></defs><rect y="${G - 190}" width="${w}" height="190" fill="url(#u-dusk)"/>` : "";
  // The loft: what is kept there stands where the roof is high enough
  const loft = haDraw(
    (a, l) => {
      const put = (piece, x, s, from) => {
        const art = [], lit = [];
        HR_LOFT[piece]((...p) => art.push(...p), (...p) => lit.push(...p));
        a(hrG(x, roof - 280 * s, `<g transform="translate(${-from} 0)">${art.join("")}</g>`, s));
        l(hrG(x, roof - 280 * s, `<g transform="translate(${-from} 0)">${lit.join("")}</g>`, s));
      };
      a([330, 604, 878].map((x) => hrR(x - 9, 0, 18, roof, hrU("wood")) + hrGrain(x - 9, 0, 18, roof, 5)).join(""), hrR(300, 128, 608, 15, hrU("wood")), hrGrain(300, 128, 608, 15, 2), hrP("M595 143h-52l52 60zM613 143h52l-52 60z", hrU("wood2")));
      put("window", 604, 0.8, 156);
      put("telescope", 470, 0.62, 98); put("chart", 384, 0.62, 210); put("trunk", 706, 0.72, 346); put("boxes", 822, 0.5, 930);
      a(hrG(262, roof - 2, hrR(-34, -34, 58, 34, hrU("copper"), 5) + hrR(-22, -34, 5, 34, "#7b4a22") + hrR(8, -34, 5, 34, "#7b4a22") + hrL("M-13 -34q0 -8 8 -8t8 8", "#7b4a22", 3)), hrG(944, roof - 1, hrP("M-26 0q-3 -30 26 -30t26 30z", hrU("red")) + hrL("M-26 -4h52M0 -30V0", "#7d1b08", 2)));
      l([0, 1].map((i) => { const x = 330 + i * 274; return hrL(`M${x + 9} 146q128 52 256 0`, "#3b4a3a", 1.8) + [36, 82, 128, 174, 220].map((d, n) => { const y = 146 + 104 * (d / 256) * (1 - d / 256); return hrC(x + 9 + d, y + 10, 22, hrU("glow"), 'class="h-glow"') + `<ellipse cx="${x + 9 + d}" cy="${haR(y + 9)}" rx="5" ry="7.5" fill="${["#ffd34d", "#ff7a5c", "#6fc6ff", "#8be08b", "#ffd34d"][n]}"/>`; }).join(""); }).join(""));
    },
    { on, night },
  );
  const R = night ? ["#b83c14", "#7a2408"] : ["#f0531f", "#c93a10"];
  const panels = (flip) => `<g transform="${flip ? "translate(1208 0) scale(-1 1) " : ""}translate(118 233) rotate(-24.600)">${hrL("M-6 43H250", "#66737f", 5)}${[0, 62, 124, 186].map((x) => hrG(x, 0, hrR(0, 0, 57, 40, "#163a86", 3, 'stroke="#c3ccd6" stroke-width="2"') + hrL("M14.500 2v36M28.500 2v36M42.500 2v36M2 13.500h53M2 26.500h53", "#7fa8f0", 1.2) + hrP("M6 36L24 4h8L14 36z", "#fff", 'opacity=".18"'))).join("")}</g>`;
  const chimney = `${on || night ? `<g fill="#fff" opacity="${night ? 0.3 : 0.55}"><circle cx="820" cy="-14" r="10"/><circle cx="832" cy="-32" r="13"/><circle cx="850" cy="-50" r="16"/></g>` : ""}${hrP("M786 14h72v124l-72 -33z", "url(#u-brick)")}${hrL("M786 34h72M786 48h72M786 62h72M786 76h72M786 90h72M800 20v14M836 20v14M818 34v14M800 48v14M836 48v14M818 62v14M800 76v14M836 76v14M818 90v14", "#fff", 1.3, 'opacity=".25"')}${hrR(776, 6, 92, 16, hrU("steel"), 4)}${hrP("M792 6l3 -17h20l3 17zM826 6l3 -17h20l3 17z", "#c8674a")}${hrP("M776 92l10 4.600v8l72 33v-8l12 5.500v13l-94 -43z", "#87929d")}`;
  const front = `<g transform="translate(${x0 - 38} ${haR(top - roof * k)}) scale(${k.toFixed(4)})"><defs><clipPath id="u-loft"><path d="M604 42L1120 280H88Z"/></clipPath><linearGradient id="u-brick" x2="1"><stop stop-color="#c8674a"/><stop offset="1" stop-color="#8f3d27"/></linearGradient><pattern id="u-tiles" width="34" height="26" patternUnits="userSpaceOnUse"><path d="M0 0v7a17 15 0 0 0 34 0V0M-17 13v7a17 15 0 0 0 34 0v-7M17 13v7a17 15 0 0 0 34 0v-7" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="2"/></pattern></defs>${chimney}<g clip-path="url(#u-loft)">${haWall("boards", 1208, 280, night)}${loft}</g>${hrP("M604 4L1208 280H1120L604 42L88 280H0Z", R[0])}${hrP("M604 4L1208 280H1120L604 42L88 280H0Z", "url(#u-tiles)")}${hrL("M90 279L604 42L1118 279", R[1], 8)}${solar ? panels(false) + panels(true) : ""}</g>`;
  const lawn = `<rect y="${G}" width="${w}" height="14" fill="${night ? "#3f7a30" : "#6bb548"}"/>${haN(Math.ceil(w / 36), (n) => `<rect x="${n * 36 + 18}" y="${G}" width="18" height="14" fill="${night ? "#357028" : "#5aa53a"}"/>`)}`;
  return {
    back: `${sky}<g transform="translate(${haR(w / 2)} ${G - 268}) scale(${haR(Math.max(1, w / 1540))} 1) translate(-270 0)">${land}</g>${wide ? `<g transform="translate(0 ${G - 67})">${hrFence(Math.max(30, Math.ceil(w / 36)), night ? "#aab3cf" : "#fff")}</g>` : ""}${plants}${shade}`,
    behind: ground ? (night ? `<rect y="${G}" width="${w}" height="${H - G}" fill="#101a3a" opacity=".5"/>` : "") + lawn : `<rect y="${G}" width="${w}" height="${H - G}" fill="${night ? "#3a2a22" : "#6b4d3a"}"/>${lawn}`,
    front,
  };
};
