// What stands in the platform level, painted with the pixel pen: { w, h, paint(p) } in logical units, like the street's kinds.
import { INK, shade } from "./pixel-pen.mjs";
import { rng } from "./street.mjs";

const GLOW = "#ffd98a", RED = "#ef4444", GOLD = "#ffc53d", CREAM = "#f3e9dc", STEEL = "#b9c0cc";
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
  // The tileset, in the order of game/assets/tiles.tsj: sidewalk top, brick fill, shop-awning edge (one-way), brick cornice.
  tiles: {
    w: 384, h: 96,
    paint(p) {
      const brick = "#7a4338", slab = "#9d9aa6", awn = ["#d9534f", "#fff4e0"], stone = "#cfc4b2";
      for (const x of [0, 96]) p.bricks(p.box(x, 0, 96, 96, brick, 0, 0), brick);
      p.box(0, 0, 96, 26, slab, 0, 0); p.box(0, 0, 96, 5, shade(slab, 1.2), 0, 0); p.box(0, 20, 96, 6, shade(slab, 0.7), 0, 0); p.box(0, 26, 96, 5, INK, 0, 0);
      for (const x of [20, 68]) p.box(x, 5, 3.2, 15, shade(slab, 0.8), 0, 0);
      for (let i = 0; i < 6; i++) p.box(i * 16 + 6, 36, 7, 6, shade(brick, 0.7), 0, 0);
      // the awning: stripes, and scallops hanging below; only the top of the tile shows
      for (let i = 0; i < 6; i++) { const x = 192 + i * 16, c = awn[i % 2]; p.box(x, 0, 16, 20, c, 0, 0); p.oval(x, 12, 16, 18, c, 3); p.box(x, 0, 16, 3.2, shade(c, 1.15), 0, 0); }
      p.box(192, 0, 96, 3.2, INK, 0, 0);
      // the cornice: a stone ledge on top of brick, with teeth under it
      p.bricks(p.box(288, 0, 96, 96, brick, 0, 0), brick);
      p.volume(p.box(288, 0, 96, 22, stone, 0, 0), stone, 2); p.box(288, 0, 96, 4, shade(stone, 1.15), 0, 0); p.box(288, 22, 96, 5, INK, 0, 0);
      for (let i = 0; i < 6; i++) p.box(288 + i * 16 + 3, 27, 10, 9, stone, 0, 3);
    },
  },
  // A glowing film frame to pick up.
  frame: {
    w: 64, h: 64,
    paint(p) {
      p.glow(32, 32, 31, "255,205,90", 0.65);
      p.box(9, 6, 46, 52, GOLD, 4);
      for (const x of [12, 46]) for (const y of [11, 23, 35, 47]) p.box(x, y, 6, 6, INK, 0, 0);
      const s = p.box(21, 12, 22, 40, "#fff4d8", 0, 3);
      p.rows(s, (a, b, y, j) => { if (j > 22) p.rect(a, y, b - a, 1, "#c9a96a"); });
      p.oval(26, 18, 8, 8, "#f59e0b", 0); p.poly([[21, 40], [30, 30], [38, 40]], "#8a7a5a", 0);
    },
  },
  // Rollo, the film reel that talks and floats beside Kino.
  rollo: {
    w: 90, h: 90,
    paint(p) {
      p.poly([[50, 70], [88, 56], [90, 70], [58, 84]], "#2c2430", 3); for (const [x, y] of [[62, 68], [72, 63], [80, 60]]) p.box(x, y, 4, 4, CREAM, 0, 0);
      p.volume(p.oval(6, 4, 76, 76, "#e6dfcc"), "#e6dfcc", 3);
      for (const [x, y] of [[40, 8], [8, 40], [72, 40], [40, 72]]) p.oval(x - 2, y - 2, 12, 12, "#4a4654", 3);
      for (const x of [24, 47]) { p.oval(x - 1, 24, 23, 30, "#ffffff", 4); p.oval(x + 5, 36, 12, 14, INK, 0); p.rect(p.P(x + 9), p.P(40), 1, 1, "#ffffff"); }
      p.line([[34, 62], [40, 66], [48, 66], [54, 62]], INK, 4);
    },
  },
  // The wall of TV static. The page repaints it with a new o.seed to make it crawl.
  gate: {
    w: 96, h: 288,
    paint(p, o) {
      const r = rng(o?.seed ?? 1), tones = ["#4a4654", "#6d6878", "#6d6878", "#8f8a9c", "#b9b4c4", "#8a5a8a", "#4f8a94"], shapes = [[0.3, 0.2, 0.14, 0.06], [0.7, 0.5, 0.18, 0.09], [0.4, 0.8, 0.2, 0.05]];
      const s = p.box(0, 0, 96, 288, "#6d6878", 4, 5), n = s.rows.length;
      p.rows(s, (a, b, py, j) => {
        const bar = Math.floor(j / 5 + r() * 2) % 9 === 0, v = j / n;
        for (let i = a; i < b; i++) { const u = (i - a) / (b - a), dark = bar || shapes.some(([x, y, w, h]) => Math.abs(u - x) < w && Math.abs(v - y) < h); const c = tones[Math.floor(r() * tones.length)]; p.rect(i, py, 1, 1, dark ? shade(c, 0.55) : c); }
      });
    },
  },
  vendor: {
    w: 110, h: 170,
    paint(p) {
      const skin = "#f0c29a";
      p.box(28, 138, 20, 30, "#3a3f4d", 3); p.box(62, 138, 20, 30, "#3a3f4d", 3); p.box(22, 160, 30, 10, INK, 3, 0); p.box(58, 160, 30, 10, INK, 3, 0);
      p.oval(4, 86, 24, 48, "#f4efe6"); p.oval(82, 86, 24, 48, "#f4efe6"); p.oval(6, 124, 20, 18, skin, 3); p.oval(84, 124, 20, 18, skin, 3);
      p.volume(p.box(20, 72, 70, 74, "#f4efe6", 14), "#f4efe6", 2);
      p.box(30, 92, 50, 52, "#ffffff", 4); p.box(30, 92, 50, 8, "#d9534f", 0, 0); p.oval(36, 118, 16, 12, "#e9e0d0", 2);
      p.poly([[34, 128], [92, 112], [96, 122], [38, 138]], "#d9924a", 3); // a long loaf under his arm
      p.oval(30, 24, 50, 54, skin); p.box(32, 46, 6, 8, "#e5a8a0", 0, 0); p.box(72, 46, 6, 8, "#e5a8a0", 0, 0);
      p.box(28, 4, 54, 28, "#ffffff", 12); p.box(24, 26, 62, 10, "#ffffff", 3); p.box(24, 32, 62, 4, "#c8323f", 0, 0);
      for (const x of [42, 62]) p.box(x, 46, 6, 8, INK, 0, 0);
      p.box(40, 58, 30, 9, "#5a3a29", 4, 0); p.line([[46, 70], [55, 73], [64, 70]], INK, 4);
    },
  },
  // The town hall with its clock tower. The page draws the hands; the platforms come from the tiles, so nothing here sticks out.
  clocktower: {
    w: 600, h: 860,
    paint(p) {
      const brick = "#8a4a3f", tone = "#5f5a68", stone = "#cfc4b2";
      p.bricks(p.box(0, 590, 600, 270, brick), brick); p.volume(p.box(0, 570, 600, 26, stone), stone, 4);
      for (const x of [40, 130, 390, 480]) for (const y of [630, 740]) { p.box(x, y, 70, 82, CREAM, 30); p.box(x + 9, y + 9, 52, 66, y > 700 ? GLOW : "#33405f", 22, 3); }
      p.glow(300, 770, 60); p.box(238, 700, 124, 160, stone, 0); p.box(250, 712, 100, 148, "#5a3a29", 40, 4);
      p.bricks(p.box(170, 150, 260, 450, brick), brick); p.volume(p.box(170, 150, 260, 450, brick, 0, 0), brick, 8);
      p.poly([[160, 160], [300, 6], [440, 160]], "#4a4a68"); p.tiles(p.poly([[170, 150], [300, 24], [430, 150]], "#4a4a68", 0), "#4a4a68"); p.oval(290, 0, 20, 20, "#ffcf4a", 3);
      for (const x of [200, 262, 324]) p.box(x, 178, 58, 66, "#2c2430", 22, 3);
      p.box(170, 252, 260, 14, stone, 0, 4);
      p.oval(210, 280, 180, 180, CREAM, 5); p.oval(220, 290, 160, 160, "#fff4e0", 4);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, x = 300 + Math.sin(a) * 66, y = 370 - Math.cos(a) * 66, big = i % 3 === 0; p.box(x - (big ? 4 : 2.4), y - (big ? 4 : 2.4), big ? 8 : 4.8, big ? 8 : 4.8, INK, 0, 0); }
      p.box(170, 476, 260, 14, stone, 0, 4); p.box(260, 520, 80, 130, "#33405f", 30, 4);
    },
  },
  bolt: {
    w: 120, h: 700,
    paint(p) {
      const path = [[86, 0], [46, 190], [76, 196], [34, 380], [66, 386], [22, 560], [30, 700]];
      p.glow(60, 350, 120, "255,244,180", 0.35);
      p.line(path, INK, 30); p.line(path, "#ffe27a", 20); p.line(path, "#ffffff", 8);
      p.line([[56, 288], [92, 380], [84, 460]], INK, 20); p.line([[56, 288], [92, 380], [84, 460]], "#ffe27a", 12);
    },
  },
};
