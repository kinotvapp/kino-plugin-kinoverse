// Level 1, "Regreso al Martes": a small 1950s American town at night, under a storm. Same contract as street-art.mjs: each kind is
// { make(r) -> { w, h, ...choices }, paint(p, o) } in logical units, painted with the pixel pen.
import { t } from "./kit/index.mjs";
import { INK, pen, shade } from "./pixel-pen.mjs";
import { KINDS, between, bits, door, pick, wall, windowPane } from "./street-art.mjs";

const GLOW = "#ffd98a", CREAM = "#efe6d2", IRON = "#3a3f4d", CHROME = "#cfd8e3", RED = "#c8323f";
const WALLS = ["#9fd3c7", "#f0b9c2", "#efdc9a", "#a9c4e4", "#e6d6bd", "#c9b8e6"]; // pastel, a bit dim for the night
const NAMES = ["Luna", "Sol", "Rosa", "Dot", "Joe", "Betty", "Mac", "Lola"];
const FINISH = ["planks", "plaster", "bricks"];

/** Glass, lit from inside: a warm pane with a slanted reflection. */
const glass = (p, x, y, w, h, lit = true, line = 4) => {
  const g = lit ? GLOW : "#33405f", s = p.box(x, y, w, h, g, 0, line);
  p.rows(s, (a, b, py, j) => { const k = a + Math.round((b - a) * 0.7) - j; for (const d of [0, 1, 4]) if (k + d > a && k + d < b && j < s.rows.length * 0.6) p.rect(k + d, py, 1, 1, shade(g, lit ? 1.18 : 1.4)); });
  return s;
};
/** Bulbs along a line, as small glowing dots. */
const bulbs = (p, x, y, w, n, vertical = false) => { for (let i = 0; i < n; i++) p.oval(vertical ? x : x + (i * (w - 10)) / Math.max(1, n - 1), vertical ? y + (i * (w - 10)) / Math.max(1, n - 1) : y, 10, 10, "#ffe27a", 0); };
const stool = (p, x, y) => { p.oval(x, y, 22, 10, RED, 3); p.line([[x + 11, y + 8], [x + 11, y + 36]], IRON, 4); };

// Awnings: four colourways, and each bounces differently (the multiplier of the jump the page gives him).
const AWN = [[RED, "#fff4e0", 1.15], ["#3f6fa8", "#e8f0fb", 1.3], ["#2f7d5b", "#e9f5e6", 1.45], ["#e0a030", "#fff7dc", 1.6]];
/** A striped awning with scallops: x, y = top left, h = the total height. squash (0..1) draws it lower and flatter. */
export function awn(p, x, y, w, h, c1, c2, squash = 0) {
  const n = Math.max(6, Math.round(w / 40)), s = w / n, body = h * (1 - 0.4 * squash) - 10;
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? c2 : c1;
    p.oval(x + i * s, y + body - 10, s, 20, c, 4);
    p.poly([[x + i * s, y], [x + (i + 1) * s, y], [x + (i + 1) * s, y + body], [x + i * s, y + body]], c, 0);
  }
  for (let i = 0; i < n; i++) p.rect(p.P(x + i * s) + 1, p.P(y + body) - 3, p.P(x + (i + 1) * s) - p.P(x + i * s) - 1, 2, shade(i % 2 ? c2 : c1, 0.82));
  p.rect(p.P(x + 10), p.P(y) + 2, p.P(w - 20), 1, shade(c1, 1.25));
  p.line([[x, y], [x + w, y]], INK, 6);
}
const AWN_H = 36;
/** The awning of a building, from its choices: the page draws it itself (squashed) when it paints with noAwning. */
const shopAwn = (p, o, x, y, w) => { if (!o.noAwning) awn(p, x, y, w, AWN_H, AWN[o.awn][0], AWN[o.awn][1], o.squash ?? 0); };
const awnPart = (o, x, y, w) => ({ x, y, w, h: 20, type: "bounce", bounce: AWN[o.awn][2] });
const roofPart = (x, y, w) => ({ x, y, w, h: 24, type: "solid" });
const ledge = (x, y, w) => ({ x, y, w, h: 12, type: "oneway" });
const awnPick = (r) => Math.floor(r() * AWN.length);

export const MARTES = {
  // One awning on its own, so the page can draw it moving: make -> {w, h, awn}
  awning: {
    make(r) { return { w: between(r, 160, 260), h: AWN_H, awn: awnPick(r) }; },
    paint(p, o) { awn(p, 0, 0, o.w, o.h, AWN[o.awn][0], AWN[o.awn][1], o.squash ?? 0); },
  },
  // --- Buildings (bottom at the kerb)
  diner: {
    make(r) { return { w: between(r, 500, 620), h: 420, wall: pick(r, WALLS), name: pick(r, NAMES), finish: pick(r, FINISH), spots: bits(r, 20), awn: awnPick(r) }; },
    parts: (o) => [roofPart(0, 142, o.w), ledge(o.w / 2 - 50, 8, 100), awnPart(o, 130, 190, o.w - 170)],
    paint(p, o) {
      const { w, h } = o, cx = w / 2, top = 150;
      p.line([[cx - 30, 110], [cx - 30, top + 10]], IRON, 5); p.line([[cx + 30, 110], [cx + 30, top + 10]], IRON, 5);
      p.glow(cx, 62, 100, "255,110,130", 0.5);
      p.oval(cx - 82, 4, 164, 112, "#2c2430"); p.oval(cx - 72, 14, 144, 92, "#fff1d0", 4);
      p.text(t({ es: `Bar ${o.name}`, en: `${o.name}'s Diner` }), cx, 60, 34, 112, RED);
      bulbs(p, cx - 66, 8, 132, 10);
      wall(p, 8, top, w - 16, h - top, o, 24);
      p.volume(p.box(0, top - 8, w, 30, CHROME), CHROME, 5);
      for (let x = 14; x < w - 14; x += 30) p.rect(p.P(x), p.P(top + 8), 1, p.P(10), shade(CHROME, 0.7));
      p.box(0, top + 22, w, 12, RED, 0, 4);
      const k = Math.max(2, Math.floor((w - 190) / 150)), ww = (w - 200) / k;
      for (let i = 0; i < k; i++) {
        const x = 150 + i * ww; p.box(x - 6, top + 52, ww - 8, 170, CHROME, 8); glass(p, x + 2, top + 60, ww - 24, 150);
        p.line([[x + 2, top + 168], [x + ww - 22, top + 168]], "#8a5a33", 9);
        stool(p, x + ww * 0.2, top + 172); stool(p, x + ww * 0.55, top + 172);
      }
      shopAwn(p, o, 130, 190, w - 170);
      door(p, 34, h - 176, 92, 176, RED, true);
      p.bricks(p.box(150, h - 52, w - 190, 52, shade(o.wall, 0.7)), shade(o.wall, 0.7));
      p.box(0, h - 10, w, 10, "#8d8791", 0, 0);
    },
  },
  barber: {
    make(r) { return { w: between(r, 280, 340), h: between(r, 400, 460), wall: pick(r, ["#a9c4e4", "#efdc9a", "#f0b9c2"]), finish: "bricks", name: pick(r, NAMES), awn: awnPick(r) }; },
    parts: (o) => [roofPart(0, 8, o.w), ledge(24, 70, o.w - 48), awnPart(o, 14, o.h - 215, o.w - 136)],
    paint(p, o) {
      const { w, h } = o;
      wall(p, 6, 30, w - 12, h - 30, o, 22); p.volume(p.box(0, 8, w, 28, shade(o.wall, 0.78)), shade(o.wall, 0.78));
      p.box(24, 70, w - 48, 54, "#24405a"); p.box(32, 78, w - 64, 38, "#2f5578", 0, 0);
      p.text(t({ es: "Barbería", en: "Barber Shop" }), w / 2, 98, 30, w - 90, "#fff4d8");
      glass(p, 28, 160, w - 56 - 70, 130); door(p, w - 112, h - 190, 88, 190, RED, true);
      p.box(24, 276, w - 100, 16, shade(o.wall, 0.7), 0, 4); shopAwn(p, o, 14, h - 215, w - 136);
      // the striped pole, with its glass cylinder and caps
      const x = w - 10, s = p.box(x - 14, 140, 26, 96, "#ffffff", 8);
      p.rows(s, (a, b, py, j) => { for (let i = a; i < b; i++) if ((i + j) % 12 < 4) p.rect(i, py, 1, 1, "#d23a46"); else if ((i + j) % 12 < 8) p.rect(i, py, 1, 1, "#3f6fa8"); });
      p.box(x - 12, 130, 22, 14, CHROME, 4); p.box(x - 12, 232, 22, 14, CHROME, 4);
      p.glow(x - 1, 188, 40, "255,230,200", 0.35);
    },
  },
  soda: {
    make(r) { return { w: between(r, 440, 520), h: 400, wall: pick(r, ["#f0b9c2", "#9fd3c7", "#efdc9a"]), c1: pick(r, ["#e0603f", "#3f6fa8", "#c8323f"]), finish: "plaster", spots: bits(r, 24), name: pick(r, NAMES), awn: awnPick(r) }; },
    parts: (o) => [roofPart(8, 90, o.w - 16), awnPart(o, 12, 176, o.w - 24)],
    paint(p, o) {
      const { w, h } = o, cx = w / 2;
      // a big ice cream on the roof
      p.poly([[cx - 30, 74], [cx + 30, 74], [cx, 134]], "#d9a066"); p.line([[cx - 16, 82], [cx + 6, 120]], "#b87442", 4);
      for (const [x, y, c] of [[cx - 34, 36, "#f9a8d4"], [cx - 4, 36, "#fff1d0"], [cx - 19, 8, "#c9a0e6"]]) p.oval(x, y, 40, 40, c, 4);
      p.oval(cx - 4, 0, 14, 14, RED, 3);
      wall(p, 8, 90, w - 16, h - 90, o, 22);
      p.box(26, 112, w - 52, 56, "#2c2430", 6); p.text(t({ es: "Heladería y Soda", en: "Soda Fountain" }), cx, 140, 34, w - 120, "#ffe9b8"); bulbs(p, 34, 116, w - 68, 12);
      const y = 176; // the awning
      shopAwn(p, o, 12, y, w - 24);
      p.shadow(18, y + 36, w - 36, 22, o.wall);
      glass(p, 40, 252, w - 200, 120); p.box(40, 330, w - 200, 16, shade(o.wall, 0.7), 0, 4);
      stool(p, 70, 348); stool(p, 130, 348); stool(p, 190, 348);
      door(p, w - 134, h - 170, 92, 170, o.c1, true);
    },
  },
  house50: {
    make(r) { return { w: between(r, 400, 500), h: 340, wall: pick(r, WALLS), roof: pick(r, ["#7a6a8a", "#5f7a8a", "#8a5a4a"]), trim: pick(r, ["#ffffff", CREAM]), chimney: r() < 0.6, door: pick(r, ["#c8323f", "#3f6fa8", "#2f7d5b"]), lit: bits(r, 4), spots: bits(r, 20) }; },
    parts: (o) => [{ x: o.w / 2 - 60, y: 62, w: 120, h: 24, type: "solid" }, ledge(o.w / 2 - 84, 160, 168)],
    paint(p, o) {
      const { w, h } = o, top = 130, by = h - 70;
      if (o.chimney) { p.bricks(p.box(w - 140, 14, 40, 90, "#8d4a3c"), "#8d4a3c"); p.box(w - 146, 8, 52, 14, "#6e382d", 0, 4); }
      p.planks(p.box(20, top, w - 40, by - top, o.wall), o.wall); p.volume(p.box(20, top, w - 40, 2, o.wall, 0, 0), o.wall, 1);
      p.tiles(p.poly([[0, top + 10], [w * 0.5, 22], [w, top + 10]], o.roof), o.roof);
      p.box(0, top + 4, w, 14, o.trim, 0, 4); p.shadow(24, top + 20, w - 48, 14, o.wall);
      p.oval(w / 2 - 14, top - 62, 28, 28, GLOW, 4); // attic window
      for (const [i, x] of [[0, 46], [1, w - 168]]) windowPane(p, x, top + 44, 82, 80, o.lit[i] < 0.75, "#c9b8e6");
      // porch with posts, a door and steps
      const px = w / 2 - 70; p.box(px - 14, top + 30, 168, 14, o.trim, 0, 4);
      for (const x of [px - 6, px + 128]) p.volume(p.box(x, top + 44, 14, by - top - 44, o.trim, 0, 3), o.trim, 2);
      door(p, px + 28, by - 150, 72, 150, o.door, false); p.box(px - 20, by - 8, 180, 14, "#b9b3ad", 2, 4);
      // the picket fence, in front
      p.box(0, by + 14, w, 10, o.trim, 0, 3);
      for (let x = 4; x < w - 24; x += 26) p.volume(p.poly([[x, h], [x, by + 14], [x + 9, by + 4], [x + 18, by + 14], [x + 18, h]], o.trim), o.trim, 1);
    },
  },
  cinema50: {
    make(r) { return { w: between(r, 520, 600), h: 470, wall: pick(r, ["#e6d6bd", "#c9b8e6", "#f0b9c2"]), name: pick(r, NAMES), finish: "plaster", spots: bits(r, 20), film: pick(r, [0, 1, 2]), awn: awnPick(r) }; },
    parts: (o) => [roofPart(0, 138, o.w), ledge(o.w / 2 - 46, 0, 92), ledge(40, 188, o.w - 80), awnPart(o, 30, 262, o.w - 60)],
    paint(p, o) {
      const { w, h } = o, cx = w / 2;
      p.glow(cx, 80, 110, "255,120,140", 0.35);
      p.box(cx - 46, 0, 92, 190, "#2c2430", 6); p.box(cx - 36, 10, 72, 170, "#c8323f", 0, 4);
      for (let i = 0; i < 4; i++) p.text("CINE".charAt(i), cx, 34 + i * 38, 34, 50, "#ffe9b8"); bulbs(p, cx - 46 + 3, 6, 180, 8, true); bulbs(p, cx + 33, 6, 180, 8, true);
      wall(p, 8, 150, w - 16, h - 150, o, 20); p.volume(p.box(0, 138, w, 24, "#8d8791"), "#8d8791");
      const my = 188; // the marquee
      p.box(40, my, w - 80, 74, "#2c2430", 6); p.box(52, my + 12, w - 104, 50, "#fff4d8", 4, 4);
      p.text(t({ es: `Cine ${o.name}`, en: `${o.name} Cinema` }), cx, my + 37, 38, w - 140, "#b4323f");
      bulbs(p, 46, my + 3, w - 92, 16); bulbs(p, 46, my + 61, w - 92, 16);
      shopAwn(p, o, 30, my + 74, w - 60); p.shadow(34, my + 108, w - 68, 14, o.wall);
      for (const x of [34, w - 34 - 108]) { p.box(x, 320, 108, 130, "#ffcf4a", 4); p.box(x + 10, 330, 88, 110, ["#3b82f6", "#22a06b", "#8a4a9e"][(o.film + (x > cx ? 1 : 0)) % 3], 0, 4); p.oval(x + 30, 348, 48, 48, "#fff4d8", 4); p.poly([[x + 48, 360], [x + 48, 384], [x + 66, 372]], RED, 3); p.line([[x + 26, 416], [x + 82, 416]], "#ffffff", 6); }
      for (let i = 0; i < 2; i++) door(p, cx - 100 + i * 100, 330, 100, h - 330, "#c8323f", true);
    },
  },
  hardware: {
    make(r) { return { w: between(r, 440, 520), h: 380, wall: pick(r, ["#8a4a3f", "#7a5a4a", "#6a7a6a"]), sign: pick(r, ["#2f5a3f", "#3a4a6a"]), finish: "bricks", name: pick(r, NAMES), awn: awnPick(r) }; },
    parts: (o) => [roofPart(0, 4, o.w), ledge(24, 54, o.w - 48), awnPart(o, 14, o.h - 225, o.w - 160)],
    paint(p, o) {
      const { w, h } = o;
      wall(p, 6, 24, w - 12, h - 24, o, 24); p.volume(p.box(0, 4, w, 28, shade(o.wall, 1.25)), shade(o.wall, 1.25));
      p.box(24, 54, w - 48, 64, o.sign, 4); p.planks(p.box(34, 62, w - 68, 48, shade(o.sign, 1.25), 0, 0), shade(o.sign, 1.25));
      p.text(t({ es: "Ferretería", en: "Hardware" }), w / 2, 86, 40, w - 110, "#fff4d8");
      for (let i = 0; i < 2; i++) { const x = 30 + i * 150; p.box(x - 6, 150, 144, 150, CREAM); glass(p, x, 156, 132, 138); p.box(x + 8, 232, 116, 10, "#8a5a33", 0, 3); for (const [a, c] of [[20, RED], [58, "#3f6fa8"], [96, "#ffcf4a"]]) p.box(x + a, 200, 22, 32, c, 3, 3); }
      shopAwn(p, o, 14, h - 225, w - 160);
      door(p, w - 134, h - 190, 98, 190, o.sign, true); p.glow(w - 85, h - 130, 60);
      // a ladder, a barrel and a bucket out in front
      p.line([[w - 14, 150], [w - 14, h]], "#b87442", 7); p.line([[w - 40, 150], [w - 40, h]], "#b87442", 7); for (let y = 176; y < h; y += 34) p.line([[w - 40, y], [w - 14, y]], "#b87442", 5);
      p.planks(p.box(w - 200, h - 54, 54, 54, "#8a5a33", 8), "#8a5a33");
    },
  },
  // A brick block of flats with a zig-zag fire escape: landings (left, right, left) joined by short stairs, up to the roof and its water tank.
  flats50: {
    make(r) { return { w: between(r, 440, 500), h: between(r, 680, 700), wall: pick(r, ["#8a4a3f", "#9a5a46", "#7a5a4a"]), finish: "bricks", awn: awnPick(r), lit: bits(r, 12), name: pick(r, NAMES) }; },
    parts: (o) => { const { w, h } = o; return [roofPart(0, 80, w), ledge(w - 196, 10, 112), awnPart(o, 24, h - 215, 230), ledge(24, h - 330, 140), ledge(w - 164, h - 445, 140), ledge(24, h - 560, 140)]; },
    paint(p, o) {
      const { w, h } = o, ls = [[24, h - 330], [w - 164, h - 445], [24, h - 560]];
      p.bricks(p.box(30, 24, 40, 60, "#8d4a3c"), "#8d4a3c"); p.box(24, 18, 52, 12, "#6e382d", 0, 4); // the chimney
      const tx = w - 190; // the water tank
      for (const x of [tx + 6, tx + 90]) p.line([[x, 70], [x, 82]], IRON, 6);
      p.planks(p.box(tx + 2, 28, 100, 46, "#8a5a33", 6), "#8a5a33"); for (const y of [38, 60]) p.line([[tx + 2, y], [tx + 102, y]], IRON, 4);
      p.poly([[tx - 6, 12], [tx + 110, 12], [tx + 110, 28], [tx - 6, 28]], "#5f5a68"); p.box(tx - 6, 10, 116, 16, "#5f5a68", 4);
      wall(p, 8, 90, w - 16, h - 90, o, 22); p.volume(p.box(0, 80, w, 28, "#cfc4b2"), "#cfc4b2", 4);
      for (const [i, [, y]] of [[0, h - 215], [1, h - 330], [2, h - 445]].entries()) for (const x of [w / 2 - 55 + (i % 2 ? 80 : -80), w / 2 + 25 + (i % 2 ? 80 : -80)]) if (x > 130 && x < w - 170) windowPane(p, x, y - 100, 64, 80, o.lit[i * 3 + (x > w / 2 ? 1 : 0)] < 0.7, "#c9b8e6");
      for (const [i, [, y]] of [[0, h - 215], [1, h - 330], [2, h - 445]].entries()) for (const x of [w / 2 - 15 + (i % 2 ? -150 : 150)]) windowPane(p, Math.max(70, Math.min(w - 130, x)), y - 100, 64, 80, o.lit[9 + i] < 0.6, "#c9b8e6");
      p.box(14, h - 140, w - 28, 140, "#3a3f4d", 0, 0); p.bricks(p.box(8, h - 48, w - 16, 48, shade(o.wall, 0.7)), shade(o.wall, 0.7));
      glass(p, 40, h - 190, 200, 120); door(p, w - 150, h - 150, 84, 150, RED, true);
      p.shadow(18, h - 180, 210, 12, o.wall);
      shopAwn(p, o, 24, h - 215, 230);
      // the fire escape: stairs behind, landings with their rails in front
      for (let i = 0; i < 2; i++) {
        const [ax, ay] = ls[i], [bx, by] = ls[i + 1], x0 = ax < bx ? ax + 140 : ax, x1 = ax < bx ? bx : bx + 140;
        for (const d of [0, 34]) p.line([[x0, ay - d], [x1, by - d]], IRON, 5);
        for (let k = 1; k < 8; k++) p.line([[x0 + ((x1 - x0) * k) / 8, ay - 30 * 0 + ((by - ay) * k) / 8], [x0 + ((x1 - x0) * k) / 8, ay - 34 + ((by - ay) * k) / 8]], IRON, 3);
      }
      for (const [x, y] of ls) {
        p.line([[x, y - 36], [x + 140, y - 36]], IRON, 4);
        for (let k = 0; k <= 4; k++) p.line([[x + k * 35, y - 36], [x + k * 35, y]], IRON, 3);
        p.box(x, y, 140, 12, IRON, 0, 4);
      }
    },
  },
  // A tall hotel: an entrance canopy, balconies right-left-right and a neon sign on the roof.
  hotel50: {
    make(r) { return { w: between(r, 380, 440), h: between(r, 660, 700), wall: pick(r, ["#e6d6bd", "#efdc9a", "#c9b8e6"]), finish: "plaster", spots: bits(r, 24), awn: awnPick(r), lit: bits(r, 12) }; },
    parts: (o) => { const { w, h } = o; return [roofPart(0, 70, w), ledge(w / 2 - 70, 8, 140), awnPart(o, w / 2 - 130, h - 215, 260), ledge(w - 170, h - 330, 150), ledge(20, h - 445, 150), ledge(w - 170, h - 560, 150)]; },
    paint(p, o) {
      const { w, h } = o, cx = w / 2, bs = [[w - 170, h - 330], [20, h - 445], [w - 170, h - 560]];
      p.glow(cx, 34, 90, "255,90,120", 0.45);
      for (const x of [cx - 50, cx + 40]) p.line([[x, 56], [x, 72]], IRON, 5);
      p.box(cx - 70, 6, 140, 52, "#2c2430", 6); p.box(cx - 62, 12, 124, 40, "#c8323f", 0, 4); p.text(t({ es: "HOTEL", en: "HOTEL" }), cx, 32, 34, 104, "#ffe9b8"); bulbs(p, cx - 66, 8, 132, 9); bulbs(p, cx - 66, 46, 132, 9);
      wall(p, 8, 80, w - 16, h - 80, o, 22); p.volume(p.box(0, 70, w, 26, "#cfc4b2"), "#cfc4b2", 4);
      for (const [i, [, y]] of [[0, h - 215], [1, h - 330], [2, h - 445], [3, h - 560]].entries()) if (i < 3) for (const x of [34, cx - 36, w - 108]) windowPane(p, x, y - 105 + 0, 72, 90, o.lit[i * 3 + (x > cx ? 2 : x > 40 ? 1 : 0)] < 0.7, "#c9b8e6", true);
      p.box(8, h - 120, w - 16, 120, "#8d8791", 0, 0); p.bricks(p.box(8, h - 40, w - 16, 40, "#6a6570"), "#6a6570");
      glass(p, 28, h - 190, 100, 110); glass(p, w - 128, h - 190, 100, 110); door(p, cx - 50, h - 170, 100, 170, RED, true);
      p.shadow(w / 2 - 130, h - 180, 260, 12, o.wall);
      shopAwn(p, o, cx - 130, h - 215, 260);
      for (const [x, y] of bs) {
        p.box(x, y, 150, 12, "#cfc4b2", 0, 4); p.shadow(x + 4, y + 12, 142, 8, o.wall);
        p.line([[x + 2, y - 34], [x + 148, y - 34]], IRON, 5); for (let k = 0; k <= 8; k++) p.line([[x + 2 + k * 18.25, y - 34], [x + 2 + k * 18.25, y]], IRON, 3);
      }
    },
  },
  // --- Props
  lamp50: {
    make: () => ({ w: 150, h: 480 }),
    paint(p) {
      p.glow(40, 70, 96, undefined, 0.6);
      p.box(60, 456, 44, 24, IRON, 4); p.volume(p.box(72, 100, 20, 360, IRON), IRON, 1); p.box(66, 330, 32, 14, IRON, 4);
      p.line([[82, 104], [82, 66], [50, 40]], IRON, 8); // the curved arm
      p.poly([[22, 44], [62, 44], [56, 90], [28, 90]], "#ffe9a8"); p.poly([[14, 46], [42, 22], [70, 46]], IRON); p.box(32, 88, 20, 8, IRON, 2);
    },
  },
  car50: {
    make(r) { return { w: between(r, 500, 540), h: 190, color: pick(r, ["#9fd3c7", "#f0b9c2", "#efdc9a", "#a9c4e4", "#c9b8e6"]), two: r() < 0.5 }; },
    paint(p, o) { // drawn facing right; the page mirrors the pen for the cars facing left
      const { w, h, color } = o, dark = shade(color, 0.8), g = "#7fa6bd", wl = h - 76;
      p.shadow(20, h - 8, w - 40, 8, "#3a3f4d");
      p.box(120, 22, w - 250, 96, color, 46); // the cabin, round
      p.poly([[150, 100], [168, 40], [w / 2 - 6, 40], [w / 2 - 6, 100]], g, 4); p.poly([[w / 2 + 10, 100], [w / 2 + 10, 40], [w - 190, 40], [w - 150, 100]], g, 4);
      p.box(4, 78, w - 8, 66, color, 30); // the body, with a tail fin
      p.poly([[8, 84], [30, 62], [60, 84]], dark, 3);
      p.line([[22, 114], [w - 30, 114]], CHROME, 6);
      p.box(0, 114, 22, 24, CHROME, 8); p.box(w - 30, 114, 30, 24, CHROME, 8); // the bumpers
      p.oval(w - 34, 92, 22, 22, "#fff4c4", 3); p.oval(14, 92, 16, 16, "#b02c32", 3);
      p.line([[w / 2 - 6, 100], [w / 2 - 6, 134]], dark, 4);
      for (const x of [74, w - 150]) { p.oval(x, wl, 76, 76, "#2a2630"); p.oval(x + 9, wl + 9, 58, 58, "#f0ebe0", 3); p.oval(x + 20, wl + 20, 36, 36, CHROME, 4); p.oval(x + 33, wl + 33, 10, 10, INK, 0); }
    },
  },
  hydrant: KINDS.hydrant, mailbox: KINDS.mailbox, bench: KINDS.bench,
  // --- Far away
  hills: {
    make(r) { return { w: between(r, 700, 1100), h: between(r, 180, 300), tone: pick(r, ["#1d2a30", "#202b36", "#25283a"]), humps: bits(r, 12), tower: r() < 0.3 }; },
    paint(p, o) {
      const { w, h, tone } = o, base = h * 0.55, hump = [0.1, 0.38, 0.65].map((k, i) => ({ x: w * k - 40, d: w * (0.34 + o.humps[i] * 0.2), k: h * (0.22 + o.humps[i + 3] * 0.2) }));
      for (const { x, d, k } of hump) p.oval(x, base - k + 6, d, 2 * k, tone, 0);
      p.box(0, base, w, h - base, tone, 0, 0);
      if (o.tower) { const x = w * (0.2 + o.humps[7] * 0.6), top = base - h * 0.42; for (const d of [0, 20]) p.line([[x + d, top + 40], [x + d - 4 + d * 0.1, base + 6]], tone, 5); p.line([[x + 2, top + 50], [x + 18, base - 20]], tone, 3); p.box(x - 10, top, 52, 40, tone, 0, 0); p.poly([[x - 14, top], [x + 16, top - 18], [x + 46, top]], tone, 0); }
    },
  },
  // --- The town, behind the buildings: low roofs and a church spire, darker
  roofs: {
    make(r) { const n = between(r, 3, 5); return { w: between(r, 380, 640), h: between(r, 170, 260), tone: pick(r, ["#2b3140", "#2d2f45", "#263340"]), n, lit: bits(r, 40), tall: bits(r, 10) }; },
    paint(p, o) {
      const { w, h, tone } = o, cw = w / o.n;
      for (let i = 0; i < o.n; i++) {
        const x = i * cw, ht = h * (0.55 + o.tall[i] * 0.4), top = h - ht;
        p.volume(p.box(x + 4, top + 26, cw - 8, ht - 26, tone, 0, 0), tone, 6); p.poly([[x, top + 30], [x + cw / 2, top], [x + cw, top + 30]], shade(tone, 0.88), 0);
        for (let k = 0; k < 6; k++) if (o.lit[i * 6 + k] < 0.4) p.box(x + 18 + (k % 3) * (cw / 3.3), top + 56 + Math.floor(k / 3) * 44, 14, 20, "#c8a15a", 0, 0);
      }
    },
  },
  spire: {
    make(r) { return { w: between(r, 150, 190), h: between(r, 400, 480), tone: pick(r, ["#2b3140", "#2d2f45"]) }; },
    paint(p, o) {
      const { w, h, tone } = o, cx = w / 2;
      p.line([[cx, 0], [cx, 46]], tone, 4); p.line([[cx - 10, 24], [cx + 10, 24]], tone, 4);
      p.poly([[cx - 30, 150], [cx, 40], [cx + 30, 150]], shade(tone, 0.9), 0);
      p.volume(p.box(cx - 36, 140, 72, h - 140, tone, 0, 0), tone, 6);
      p.box(cx - 14, 164, 28, 48, "#c8a15a", 0, 0); p.poly([[cx - 14, 164], [cx, 148], [cx + 14, 164]], "#c8a15a", 0);
      p.box(0, h - 150, w, 150, tone, 0, 0); p.box(cx - 18, h - 70, 36, 70, shade(tone, 0.7), 0, 0);
    },
  },
};

const P_ = (l, f, bottom, next) => ({ name: l, factor: f, bottom, next });
const weighted = (r, table) => { let k = r() * table.reduce((s, [, w]) => s + w, 0); for (const [v, w] of table) if ((k -= w) < 0) return v; return table[0][0]; };
export const MARTES_LANES = [
  P_("far", 0.12, () => 640, () => ({ kind: "hills", gap: 0 })),
  P_("town", 0.35, () => 640, (r, n, row) => ({ kind: row.at(-1)?.kind !== "spire" && r() < 0.16 ? "spire" : "roofs", gap: pick(r, [0, 0, 24, 70]) })),
  P_("buildings", 1, () => 618, (r, n, row) => {
    const near = (k) => row.slice(-6).some((o) => o.kind === k), last = row.at(-1)?.kind;
    return { kind: weighted(r, [["house50", last === "house50" ? 10 : 30], ["diner", near("diner") ? 0 : 14], ["barber", near("barber") ? 0 : 12], ["soda", near("soda") ? 0 : 12], ["cinema50", near("cinema50") ? 0 : 7], ["hardware", last === "hardware" ? 0 : 12]]), gap: between(r, 16, 90) };
  }),
  P_("props", 1, (r) => 618 + between(r, 20, 32), (r, n) => ({ kind: n % 3 === 0 ? "lamp50" : weighted(r, [["car50", 4], ["bench", 2], ["mailbox", 2], ["hydrant", 2]]), gap: between(r, 150, 420) })),
];

/** The storm sky never scrolls: W x H pixels, flat bands with a dither, a few clouds, no moon. */
export function paintStorm(c, W, H, art, r) {
  const BANDS = ["#0b0f16", "#0f141c", "#141b24", "#19232d", "#202c37", "#283640", "#31404a", "#3b4b55", "#46565f", "#52626a"];
  const top = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
  BANDS.forEach((color, i) => {
    const y0 = Math.round(top[i] * H);
    c.fillStyle = color; c.fillRect(0, y0, W, H);
    if (i) for (const [row, every, shift] of [[-1, 2, 0], [-2, 2, 1], [-4, 4, 1], [-6, 4, 3]]) for (let x = shift; x < W; x += every) c.fillRect(x, y0 + row, 1, 1);
  });
  const p = pen(c, art);
  for (let i = 0; i < 9; i++) { // far clouds: flat clusters of ovals in a violet-grey, lighter near the horizon
    const x = r() * (W / art) * 1.1 - 60, y = 40 + r() * 330, n = 3 + Math.floor(r() * 3), tone = y > 230 ? "#4b5663" : "#2b3140";
    for (let k = 0; k < n; k++) p.oval(x + k * 70 + r() * 20, y - Math.sin((k / (n - 1)) * Math.PI) * 26 + r() * 10, 100 + r() * 60, 40 + r() * 24, tone, 0);
    p.oval(x + 10, y + 26, n * 70 + 80, 22, tone, 0);
  }
  for (let i = 0; i < 5; i++) { const x = r() * (W / art), y = r() * 120; p.oval(x, y, 260 + r() * 200, 60 + r() * 30, "#0b0f16", 0); }
}
