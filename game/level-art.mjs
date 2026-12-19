// What stands in the platform level, painted with the pixel pen: { w, h, paint(p) } in logical units, like the street's kinds.
import { t } from "./kit/index.mjs";
import { INK, shade } from "./pixel-pen.mjs";
import { rng } from "./street.mjs";
import { awn } from "./martes-art.mjs";

const GLOW = "#ffd98a", RED = "#ef4444", GOLD = "#ffc53d", CREAM = "#f3e9dc", STEEL = "#b9c0cc", IRON = "#3a3f4d", CHROME = "#cfd8e3";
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

/** Splits a text into n lines of whole words. */
const lines = (str, n) => { const w = str.split(" "), k = Math.ceil(w.length / n); return Array.from({ length: n }, (_, i) => w.slice(i * k, (i + 1) * k).join(" ")).filter(Boolean); };
/** The film can that replaces the coin: gold and black, its five holes turned by k quarters of a step. */
const reel = (k) => ({
  w: 64, h: 64,
  paint(p) {
    p.glow(32, 32, 31, "255,205,90", 0.35);
    p.poly([[44, 46], [62, 40], [62, 52], [50, 62]], "#2c2430", 3);
    p.volume(p.oval(4, 4, 56, 56, "#2c2430"), "#2c2430", 3);
    p.volume(p.oval(8, 8, 48, 48, GOLD, 4), GOLD, 3);
    for (let i = 0; i < 5; i++) { const a = ((i * 72 + k * 18) * Math.PI) / 180; p.oval(32 + Math.sin(a) * 15 - 4.5, 32 - Math.cos(a) * 15 - 4.5, 9, 9, "#2c2430", 0); }
    p.oval(27, 27, 10, 10, "#8a5a12", 3); p.box(13 + k * 3, 13, 8, 3, "#fff4c4", 0, 0);
  },
});
const rope = (p, x, y0, y1) => { p.line([[x, y0], [x, y1]], INK, 7); p.line([[x, y0], [x, y1]], "#d9bf84", 3); };
/** A shirt, a sheet or a towel for the line. */
const laundry = (p, x, c) => { p.box(x, 8, 60, 62, c, 3); p.box(x + 6, 14, 48, 6, shade(c, 1.2), 0, 0); for (const d of [8, 44]) p.box(x + d, 2, 8, 12, "#b87442", 2, 3); };
const man = (p, hat, coat, bag) => { // a front-facing 1950s neighbour: coat, trousers and a cap
  const skin = "#f0c29a";
  p.box(30, 136, 20, 32, "#3a3f4d", 3); p.box(60, 136, 20, 32, "#3a3f4d", 3); p.box(24, 158, 30, 12, INK, 3, 0); p.box(56, 158, 30, 12, INK, 3, 0);
  p.oval(4, 82, 24, 50, coat); p.oval(82, 82, 24, 50, coat); p.oval(6, 122, 20, 18, skin, 3); p.oval(84, 122, 20, 18, skin, 3);
  p.volume(p.box(20, 68, 70, 74, coat, 14), coat, 2); p.box(48, 70, 14, 40, "#ffffff", 0, 3); p.poly([[50, 72], [60, 72], [55, 100]], RED, 2);
  bag(p);
  p.oval(30, 22, 50, 54, skin); for (const x of [43, 61]) p.box(x, 44, 6, 8, INK, 0, 0); p.line([[44, 62], [55, 66], [66, 62]], INK, 4);
  hat(p);
};
const mailBag = (p) => { p.box(66, 108, 38, 36, "#8a5a33", 6); p.box(66, 108, 38, 8, "#6e4526", 3, 3); p.box(14, 114, 24, 16, CREAM, 2, 3); p.line([[18, 120], [34, 120]], "#c8323f", 3); };
const flyers = (p) => { p.box(70, 112, 30, 34, "#ffffff", 2, 3); p.box(76, 120, 18, 4, RED, 0, 0); p.box(76, 130, 18, 3, "#8d8791", 0, 0); };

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
    // o.floors extra storeys between the base and the clock (default 0): the finale's tower is climbed floor by floor, on
    // balconies that zig-zag from side to side. Its height is 860 + 200 per floor; martes-parts.mjs follows this drawing.
    w: 600, h: 860,
    paint(p, o = {}) {
      const brick = "#8a4a3f", stone = "#cfc4b2", T = 200 * (o.floors || 0);
      p.bricks(p.box(0, 590 + T, 600, 270, brick), brick); p.volume(p.box(0, 570 + T, 600, 26, stone), stone, 4);
      for (const x of [40, 130, 390, 480]) for (const y of [630, 740]) { p.box(x, y + T, 70, 82, CREAM, 30); p.box(x + 9, y + T + 9, 52, 66, y > 700 ? GLOW : "#33405f", 22, 3); }
      p.glow(300, 770 + T, 60); p.box(238, 700 + T, 124, 160, stone, 0); p.box(250, 712 + T, 100, 148, "#5a3a29", 40, 4);
      p.bricks(p.box(170, 150, 260, 450 + T, brick), brick); p.volume(p.box(170, 150, 260, 450 + T, brick, 0, 0), brick, 8);
      for (let f = 0; f < (o.floors || 0); f++) { // a storey: its band, two windows, and a balcony on alternating sides
        const yb = 476 + (f + 1) * 200, left = f % 2 === 0;
        p.box(170, yb, 260, 14, stone, 0, 4);
        for (const x of [210, 330]) { p.box(x, yb - 150, 60, 90, CREAM, 26); p.box(x + 8, yb - 142, 44, 74, (f + x) % 3 ? GLOW : "#33405f", 18, 3); }
        const bx = left ? 100 : 370;
        p.box(bx, yb - 8, 130, 16, "#3a3f4d", 2);
        for (let i = 0; i < 6; i++) p.line([[bx + 6 + i * 23, yb - 56], [bx + 6 + i * 23, yb - 8]], "#3a3f4d", 4);
        p.line([[bx + 2, yb - 58], [bx + 128, yb - 58]], "#3a3f4d", 6);
      }
      p.box(260, 520 + T, 80, 130, "#33405f", 30, 4);
      p.poly([[160, 160], [300, 6], [440, 160]], "#4a4a68"); p.tiles(p.poly([[170, 150], [300, 24], [430, 150]], "#4a4a68", 0), "#4a4a68"); p.oval(290, 0, 20, 20, "#ffcf4a", 3);
      for (const x of [200, 262, 324]) p.box(x, 178, 58, 66, "#2c2430", 22, 3);
      p.box(170, 252, 260, 14, stone, 0, 4);
      p.oval(210, 280, 180, 180, CREAM, 5); p.oval(220, 290, 160, 160, "#fff4e0", 4);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, x = 300 + Math.sin(a) * 66, y = 370 - Math.cos(a) * 66, big = i % 3 === 0; p.box(x - (big ? 4 : 2.4), y - (big ? 4 : 2.4), big ? 8 : 4.8, big ? 8 : 4.8, INK, 0, 0); }
      p.box(170, 476, 260, 14, stone, 0, 4);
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
  // --- The film cans that replace the coins: four frames of a spin
  reel: reel(0), reel1: reel(1), reel2: reel(2), reel3: reel(3),
  // --- Pieces that move. `platform` is where he stands, in the image.
  // The window-washer's gondola, with its ropes going up 400 units.
  basket: {
    w: 200, h: 460, platform: { x: 0, y: 438, w: 200, h: 22 },
    paint(p) {
      for (const x of [14, 186]) { rope(p, x, 14, 410); p.oval(x - 8, 0, 16, 16, IRON, 3); }
      p.box(0, 438, 200, 22, "#b87442", 4); p.planks(p.box(2, 440, 196, 18, "#b87442", 0, 0), "#b87442");
      for (const x of [6, 182]) p.box(x, 402, 12, 40, STEEL, 3, 3);
      p.line([[8, 410], [192, 410]], STEEL, 6); p.line([[8, 424], [192, 424]], STEEL, 4);
      p.box(140, 418, 34, 22, "#6d9ec7", 4, 3); p.line([[150, 418], [160, 408]], INK, 3);
    },
  },
  // A shop sign on two chains: the bar on top is what he stands on.
  hangsign: {
    w: 180, h: 140, platform: { x: 0, y: 0, w: 180, h: 16 },
    paint(p) {
      p.box(0, 0, 180, 16, IRON, 4); for (const x of [10, 150]) p.box(x, 6, 20, 10, STEEL, 2, 3);
      for (const x of [24, 150]) { p.line([[x, 16], [x, 52]], INK, 6); for (let y = 20; y < 50; y += 10) p.oval(x - 4, y, 8, 12, STEEL, 3); }
      p.volume(p.box(8, 50, 164, 88, "#fff1d0", 8, 6), "#fff1d0", 4); p.box(14, 56, 152, 76, "#2f5a3f", 4, 3);
      p.oval(26, 66, 44, 44, CREAM, 4); p.line([[48, 88], [48, 74]], INK, 4); p.line([[48, 88], [58, 94]], INK, 4);
      p.text(t({ es: "Relojería", en: "Clocks" }), 112, 88, 30, 88, "#fff4d8"); p.box(76, 108, 76, 5, GOLD, 0, 0);
    },
  },
  rollawning: { w: 200, h: 60, platform: { x: 0, y: 0, w: 200, h: 20 }, paint(p) { awn(p, 0, 6, 200, 54, "#3f6fa8", "#e8f0fb"); p.box(0, 0, 200, 14, STEEL, 6, 4); } },
  // The rope is straight here; the page bends it.
  clothesline: {
    w: 300, h: 80, platform: { x: 0, y: 0, w: 300, h: 12 },
    paint(p) {
      laundry(p, 16, "#f4efe6"); laundry(p, 94, "#6d9ec7"); p.box(176, 8, 40, 36, "#f0b9c2", 3); p.box(176, 8, 40, 6, "#c8323f", 0, 0); p.box(226, 8, 10, 30, "#efdc9a", 3, 3); p.box(242, 8, 10, 30, "#c9b8e6", 3, 3); p.box(258, 8, 36, 56, "#9fd3c7", 3);
      p.line([[0, 6], [300, 6]], INK, 7); p.line([[0, 6], [300, 6]], "#d9bf84", 3);
      for (const x of [0, 288]) p.box(x, 0, 12, 14, IRON, 3, 3);
    },
  },
  // It crumbles once he stands on it.
  flowerbox: {
    w: 120, h: 50, platform: { x: 0, y: 16, w: 120, h: 34 },
    paint(p) {
      for (const [i, x] of [6, 34, 62, 88].entries()) { p.line([[x + 10, 22], [x + 10, 14]], "#2f8f5b", 4); p.oval(x, 2, 20, 18, [RED, "#ffd23f", "#f9a8d4", "#ffffff"][i], 3); }
      p.planks(p.box(0, 16, 120, 34, "#7a4a2b", 4, 4), "#7a4a2b");
      p.line([[56, 18], [62, 28], [54, 34], [60, 48]], INK, 3); p.line([[100, 18], [96, 30], [104, 40]], INK, 3);
    },
  },
  // The delivery van, facing right. He rides on the roof of the cargo box.
  truck50: {
    w: 520, h: 230, platform: { x: 50, y: 36, w: 270, h: 24 },
    paint(p) {
      const c = "#9fd3c7", dark = shade(c, 0.78);
      p.shadow(20, 220, 480, 8, "#3a3f4d");
      p.volume(p.box(10, 36, 350, 150, c, 36), c, 5); p.box(330, 70, 180, 116, c, 44); p.volume(p.box(330, 70, 180, 116, c, 44, 0), c, 5);
      p.poly([[352, 100], [372, 76], [440, 76], [468, 100]], "#7fa6bd", 4); p.box(360, 106, 90, 8, dark, 0, 0);
      p.line([[16, 150], [504, 150]], CHROME, 5);
      p.box(488, 148, 32, 22, CHROME, 8); p.oval(480, 112, 26, 26, "#fff4c4", 3); p.box(40, 170, 300, 10, dark, 0, 0);
      p.box(46, 58, 238, 74, CREAM, 10, 4); p.text(t({ es: "Lácteos", en: "Dairy" }), 188, 95, 44, 150, "#3f6fa8");
      p.box(60, 68, 26, 54, "#ffffff", 8, 3); p.box(66, 62, 14, 10, "#c8323f", 2, 3);
      for (const x of [70, 380]) { p.oval(x, 150, 80, 80, "#2a2630"); p.oval(x + 10, 160, 60, 60, "#f0ebe0", 3); p.oval(x + 22, 172, 36, 36, CHROME, 4); p.oval(x + 35, 185, 10, 10, INK, 0); }
    },
  },
  skateboard: {
    w: 90, h: 24, platform: { x: 0, y: 2, w: 90, h: 10 },
    paint(p) {
      p.box(0, 2, 90, 10, "#e0603f", 5, 4); p.box(10, 4, 70, 3, "#fff4e0", 0, 0);
      for (const x of [12, 66]) { p.box(x + 2, 12, 10, 4, IRON, 0, 0); p.oval(x, 12, 12, 12, "#fff4e0", 4); }
    },
  },
  // --- Decorations and the neighbours
  sign88: {
    w: 90, h: 220,
    paint(p) {
      p.volume(p.box(40, 100, 10, 120, IRON), IRON, 2);
      p.volume(p.box(2, 2, 86, 110, "#fffaf0", 8, 6), "#fffaf0", 3); p.box(8, 8, 74, 98, "#fffaf0", 4, 3);
      p.text(t({ es: "MÁX", en: "MAX" }), 45, 28, 20, 66, INK); p.text("88", 45, 68, 56, 70, INK); p.box(14, 92, 62, 5, RED, 0, 0);
    },
  },
  newsstand: {
    w: 220, h: 260,
    paint(p) {
      p.glow(110, 130, 100, "255,217,138", 0.3);
      for (const x of [26, 168]) p.box(x, 150, 26, 110, "#7a4a2b", 0, 4);
      p.planks(p.box(14, 120, 192, 140, "#8a5a33", 4), "#8a5a33"); p.box(26, 132, 168, 8, "#7a4a2b", 0, 0);
      p.box(4, 108, 212, 18, "#7a4a2b", 4, 4);
      for (let i = 0; i < 8; i++) { const x = 6 + i * 26.5, c = i % 2 ? "#fff4e0" : RED; p.poly([[x, 28], [x + 26.5, 28], [x + 26.5, 84], [x, 84]], c, 0); p.oval(x, 72, 26.5, 22, c, 4); }
      p.line([[6, 28], [214, 28]], INK, 6); p.box(30, 4, 160, 26, "#2c2430", 4); p.text(t({ es: "DIARIOS", en: "NEWS" }), 110, 17, 22, 120, "#ffe9b8");
      p.box(44, 150, 132, 100, "#fffaf0", 2, 4); p.text(t({ es: "MARTES", en: "TUESDAY" }), 110, 176, 34, 112, INK);
      p.line([[50, 190], [170, 190]], INK, 3); p.box(54, 198, 44, 36, "#8d8791", 0, 0); for (const y of [200, 210, 220, 230]) p.line([[106, y], [170, y]], "#8d8791", 3);
      for (let i = 0; i < 3; i++) p.box(22 + i * 3, 114 - i * 2, 60, 8, ["#fff4e0", "#f0b9c2", "#a9c4e4"][i], 0, 3);
    },
  },
  // «Save the clock tower!», with the tower and its clock, and the tabs to tear off.
  flyer: {
    w: 300, h: 420,
    paint(p) {
      p.shadow(14, 12, 280, 404, "#26303a");
      p.box(6, 4, 288, 412, "#f4ead2", 3, 5); p.oval(138, 12, 24, 24, RED, 3);
      lines(t({ es: "¡Salva la torre del reloj!", en: "Save the clock tower!" }), 2).forEach((l, i) => p.text(l, 150, 70 + i * 40, 36, 250, "#b4323f"));
      p.bricks(p.box(100, 176, 100, 174, "#8a4a3f"), "#8a4a3f"); p.poly([[92, 180], [150, 120], [208, 180]], "#4a4a68", 4);
      p.oval(114, 196, 72, 72, CREAM, 4); p.oval(120, 202, 60, 60, "#fff4e0", 3); p.line([[150, 232], [150, 210]], INK, 4); p.line([[150, 232], [166, 240]], INK, 4);
      p.box(128, 296, 44, 54, "#33405f", 18, 3);
      p.line([[196, 150], [226, 190], [212, 192], [236, 240]], "#e6a817", 5);
      for (const y of [366, 380]) p.line([[30, y - 2], [270, y - 2]], "#8d8791", 5);
      for (let i = 0; i < 6; i++) { p.line([[6 + i * 48, 394], [6 + i * 48, 416]], "#8d8791", 3); p.box(14 + i * 48, 398, 12, 14, "#8d8791", 0, 0); }
      p.line([[6, 392], [294, 392]], "#8d8791", 3);
    },
  },
  // Kino's photo, which fades as the lives drop.
  photo: {
    w: 70, h: 84,
    paint(p) {
      p.volume(p.box(0, 0, 70, 84, "#fffaf0", 3, 5), "#fffaf0", 2); p.box(6, 6, 58, 58, "#6d9ec7", 0, 3);
      p.line([[24, 18], [18, 6]], INK, 4); p.line([[40, 18], [48, 6]], INK, 4);
      p.box(14, 18, 42, 38, "#4a4654", 8, 4); p.box(18, 22, 34, 28, "#9fd3c7", 4, 0);
      for (const x of [25, 40]) p.box(x, 29, 5, 9, INK, 0, 0); p.line([[26, 43], [31, 46], [39, 46], [44, 43]], INK, 3);
      p.line([[16, 71], [54, 71]], "#8d8791", 4); p.line([[16, 77], [40, 77]], "#8d8791", 4);
    },
  },
  mailman: {
    w: 110, h: 170,
    paint(p) { man(p, (q) => { q.box(24, 6, 62, 24, "#3f6fa8", 10); q.box(20, 24, 70, 9, "#2c2430", 3); q.box(46, 14, 18, 8, GOLD, 2, 0); }, "#6d8fb8", mailBag); },
  },
  flyergirl: {
    w: 110, h: 170,
    paint(p) {
      p.box(28, 134, 20, 34, "#f4efe6", 3); p.box(62, 134, 20, 34, "#f4efe6", 3); p.box(22, 158, 30, 12, "#c8323f", 3, 0); p.box(58, 158, 30, 12, "#c8323f", 3, 0);
      p.oval(4, 82, 24, 50, "#f0b9c2"); p.oval(82, 82, 24, 50, "#f0b9c2"); p.oval(6, 122, 20, 18, "#f0c29a", 3); p.oval(84, 122, 20, 18, "#f0c29a", 3);
      p.poly([[22, 76], [88, 76], [104, 140], [6, 140]], "#c8323f"); p.box(22, 68, 66, 28, "#ffffff", 8); flyers(p);
      p.oval(30, 22, 50, 54, "#f0c29a"); p.oval(26, 12, 58, 34, "#5a3a29"); p.oval(18, 36, 20, 44, "#5a3a29", 3); p.oval(72, 36, 20, 44, "#5a3a29", 3);
      p.box(24, 14, 62, 10, "#c8323f", 4, 0); for (const x of [43, 61]) p.box(x, 46, 6, 8, INK, 0, 0); p.line([[44, 62], [55, 67], [66, 62]], "#b4323f", 4);
    },
  },
  // The cable for the finale, from the tower (top left) to a lamp post (bottom right), sagging a little.
  rodcable: {
    w: 900, h: 40,
    paint(p) {
      const pts = Array.from({ length: 19 }, (_, i) => [i * 50, 3 + i * 1.8 + Math.sin((i / 18) * Math.PI) * 4]);
      p.line(pts, INK, 8); p.line(pts, "#6d6878", 4);
      for (const [x, y] of [[0, 3], [900, 36]]) { p.box(Math.min(x, 884), y - 3, 16, 12, IRON, 3, 3); }
      for (const i of [4, 9, 14]) p.box(i * 50 - 5, pts[i][1] - 4, 10, 10, STEEL, 2, 3);
    },
  },
};
