// ── A cloud, a tree, and the numbers the drawings share ──
// The landscape of the house.
export const haRng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
export const haR = (n) => +n.toFixed(1);
export const haPuff = (x, y, s, o = 0.95) => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}"><path d="M-46 8Q-48 -6 -32 -8Q-30 -24 -12 -22Q-2 -36 14 -28Q28 -30 32 -14Q48 -12 46 2Q44 10 32 10H-34Q-44 11 -46 8Z" fill="#fff"/><path d="M-44 7Q-20 1 0 4T45 3Q43 10 32 10H-34Q-44 11 -44 7Z" fill="#d6e6f2"/></g>`;
