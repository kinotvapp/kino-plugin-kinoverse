// What stands in the platform level, painted with the pixel pen: { w, h, paint(p) } in logical units, like the street's kinds.
import { INK, shade } from "./pixel-pen.mjs";
import { rng } from "./street.mjs";

const RED = "#ef4444", GOLD = "#ffc53d", CREAM = "#f3e9dc", STEEL = "#b9c0cc";
const block = (p, color) => {
  const s = p.box(0, 0, 96, 96, color);
  p.volume(s, color, 2); p.rows(s, (a, b, y, j) => { if (j === 0) p.rect(a, y, b - a, 1, shade(color, 1.2)); if (j >= s.rows.length - 2) p.rect(a, y, b - a, 1, shade(color, 0.72)); });
  for (const x of [10, 78]) for (const y of [10, 74]) p.box(x, y, 8, 8, shade(color, 0.62), 0, 0);
};
const coin = (k) => ({
  w: 64, h: 64,
  paint(p) {
    const w = 58 * k, x = 32 - w / 2;
    p.volume(p.oval(x, 3, w, 58, GOLD), GOLD, k > 0.5 ? 3 : 1);
    if (k > 0.5) for (const [a, b] of [[0, -16], [14, -4], [9, 13], [-9, 13], [-14, -4]]) p.oval(32 + a * k - 4 * k, 32 + b - 5, 8 * k, 10, "#8a5a12", 0);
  },
});
/** A blob of TV static with a bad temper. */
function monster(p, x, y, w, h, face) {
  const r = rng(7), tones = ["#4a4654", "#6d6878", "#6d6878", "#8f8a9c", "#b9b4c4", "#8a5a8a", "#4f8a94"];
  p.rows(p.oval(x, y, w, h, "#6d6878"), (a, b, py) => { for (let i = a; i < b; i++) p.rect(i, py, 1, 1, tones[Math.floor(r() * tones.length)]); });
  for (const e of [x + w * 0.22, x + w * 0.56]) { p.box(e, face, w * 0.22, 18, "#ffffff", 0, 4); p.rect(p.P(e + w * 0.09), p.P(face + 7), 2, 2, INK); }
  p.line([[x + w * 0.16, face - 9], [x + w * 0.42, face]], INK, 6); p.line([[x + w * 0.84, face - 9], [x + w * 0.58, face]], INK, 6);
}

export const LEVEL_ART = {
  blockItem: { w: 96, h: 96, paint(p) { block(p, "#ffb52e"); p.poly([[36, 24], [36, 72], [70, 48]], "#ffffff", 4); } },
  blockUsed: { w: 96, h: 96, paint(p) { block(p, "#8d8791"); } },
  brick: { w: 96, h: 96, paint(p) { p.bricks(p.box(0, 0, 96, 96, "#c9483f"), "#c9483f"); for (const y of [0, 78]) { p.box(0, y, 96, 18, "#2c2430"); for (let i = 0; i < 5; i++) p.box(9 + i * 17, y + 6, 8, 7, CREAM, 0, 0); } } },
  coin0: coin(1), coin1: coin(0.68), coin2: coin(0.22), coin3: coin(0.68),
  enemy: { w: 96, h: 96, paint(p) { for (const x of [18, 50]) p.oval(x, 72, 30, 24, "#3a3542"); monster(p, 10, 8, 76, 74, 38); p.line([[38, 68], [48, 63], [58, 68]], INK); } },
  enemyFlat: { w: 96, h: 96, paint(p) { monster(p, 4, 62, 88, 34, 72); } },
  goal: {
    w: 144, h: 384,
    paint(p) {
      p.volume(p.box(63, 34, 18, 336, STEEL), STEEL, 2);
      for (const [y, w] of [[84, 120], [116, 100], [148, 80], [180, 60]]) p.box(72 - w / 2, y, w, 13, "#ffffff", 0, 4);
      p.volume(p.poly([[80, 46], [140, 66], [80, 88]], RED), RED, 2); p.oval(54, 4, 36, 36, RED); p.box(62, 12, 7, 7, "#ffb4b4", 0, 0);
      p.bricks(p.box(14, 352, 116, 32, "#5f5a68"), "#5f5a68"); p.box(34, 336, 76, 20, "#7c7686");
    },
  },
  life: { w: 60, h: 60, paint(p) { p.line([[18, 4], [28, 16]], INK, 4); p.line([[42, 4], [32, 16]], INK, 4); p.box(2, 14, 56, 44, INK, 8); p.box(9, 21, 42, 26, "#ffffff", 4, 0); for (const x of [19, 36]) p.box(x, 28, 6, 10, INK, 0, 0); p.box(9, 50, 42, 4, RED, 0, 0); } },
  // The tileset, in the order of game/assets/tiles.tsj: ground top, ground fill, one-way platform, crate.
  tiles: {
    w: 384, h: 96,
    paint(p) {
      const earth = "#4a4152", wood = "#8a7ab0", crate = "#6f93c4";
      for (const x of [0, 96]) p.bricks(p.box(x, 0, 96, 96, earth, 0, 0), earth);
      p.box(0, 0, 96, 22, RED, 0, 0); p.box(0, 0, 96, 5, shade(RED, 1.25), 0, 0); p.box(0, 22, 96, 5, INK, 0, 0);
      for (let i = 0; i < 6; i++) p.box(i * 16 + 4, 27, 8, 7, shade(RED, 0.75), 0, 0);
      p.planks(p.box(192, 0, 96, 30, wood, 0, 0), wood); p.box(192, 0, 96, 3.2, INK, 0, 0); p.box(192, 27, 96, 3.2, INK, 0, 0);
      p.volume(p.box(288, 0, 96, 96, crate), crate, 2); p.planks(p.box(300, 12, 72, 72, shade(crate, 0.82), 0, 4), shade(crate, 0.82)); p.line([[304, 16], [366, 78]], shade(crate, 1.2), 8); p.line([[366, 16], [304, 78]], shade(crate, 1.2), 8);
    },
  },
};
