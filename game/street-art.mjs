// The painters of the endless street. Each kind has make(r) -> { w, h, ...choices } (pure: only the random source) and
// paint(p, o), which draws it at 0,0 with the pixel pen. Units are logical; one dark outline holds everything together.
import { t } from "./kit/index.mjs";
import { INK, pen, shade } from "./pixel-pen.mjs";

const RED = "#ef4444", GLOW = "#ffd98a", CREAM = "#f3e9dc", IRON = "#3a3f4d";
export const pick = (r, list) => list[Math.floor(r() * list.length)];
export const between = (r, a, b) => Math.round(a + (b - a) * r());
// --- Pieces ----------------------------------------------------------------------------------------------------------
const WALLS = ["#e8b978", "#8fc1b5", "#e9a0a0", "#f0cf8e", "#6f9fb5", "#8a78b8", "#c98f6b", "#a9c77f", "#d9d0c3", "#c76f5c", "#9db4d6"];
const ROOFS = ["#b8453f", "#5a4a78", "#3d5a73", "#7a4a3a", "#2f6b5e"];
const TRIMS = ["#3f6fa8", "#b8453f", "#2f7d5b", "#7a4a8a", "#c9772e"];
export const bits = (r, n) => Array.from({ length: n }, () => r());

/** A wall with its material, the light from the left and the shadow of what it carries above. */
export function wall(p, x, y, w, h, o, under = 14) {
  const s = p.box(x, y, w, h, o.wall);
  if (o.finish === "plaster") p.plaster(s, o.wall, o.spots); else p[o.finish](s, o.wall);
  p.volume(s, o.wall); p.shadow(x + 5, y + 5, w - 10, under, o.wall);
}
export const FINISH = ["bricks", "bricks", "planks", "plaster"];
export function windowPane(p, x, y, w, h, lit, curtain, arch) {
  p.box(x, y, w, h, CREAM, arch ? w / 2 : 0);
  const glass = lit ? GLOW : "#33405f", s = p.box(x + 7, y + 7, w - 14, h - 14, glass, arch ? w / 2 - 7 : 0, 3);
  p.rows(s, (a, b, py, j) => { // a slanted reflection, and darker glass towards the sill
    const n = s.rows.length, k = a + Math.round((b - a) * 0.75) - j;
    if (j < n * 0.6) for (const d of [0, 1, 4]) if (k + d > a && k + d < b) p.rect(k + d, py, 1, 1, shade(glass, lit ? 1.16 : 1.4));
    if (j > n - 4) for (let i = a + (j % 2); i < b; i += 2) p.rect(i, py, 1, 1, shade(glass, 0.82));
    if (curtain && !arch && j < n * 0.7) { const m = Math.max(1, Math.round((b - a) * 0.36 * (1 - j / n))); p.rect(a, py, m, 1, curtain); p.rect(b - m, py, m, 1, curtain); p.rect(a + m - 1, py, 1, 1, shade(curtain, 0.75)); p.rect(b - m, py, 1, 1, shade(curtain, 0.75)); }
  });
  p.line([[x + w / 2, y + 10], [x + w / 2, y + h - 12]], CREAM); p.line([[x + 10, y + h / 2], [x + w - 12, y + h / 2]], CREAM);
  p.box(x - 6, y + h - 4, w + 12, 14, CREAM, 0, 4);
}
export function door(p, x, y, w, h, color, glass) {
  p.volume(p.box(x, y, w, h, color), color, 2);
  if (glass) {
    const s = p.box(x + 13, y + 14, w - 26, h - 54, GLOW, 0, 4);
    p.rows(s, (a, b, py, j) => { for (const d of [0, 1, 2, 6]) { const k = b - 3 - j + d; if (k > a && k < b) p.rect(k, py, 1, 1, "#ffebbd"); } });
  } else for (const [a, b] of [[18, 0.32], [h * 0.5, 0.36]]) { const s = p.box(x + 14, y + a, w - 28, h * b, shade(color, 0.8), 0, 3); p.rows(s, (q, z, py, j) => { if (!j) p.rect(q, py, z - q, 1, shade(color, 1.15)); }); }
  p.oval(x + w - 25, y + h * 0.52, 13, 13, "#ffcf4a", 3);
}
function flowerBox(p, x, y, w) {
  for (let i = 0; i < Math.floor(w / 16); i++) p.oval(x + 2 + i * 16, y - 14, 18, 18, [RED, "#ffd23f", "#f9a8d4"][i % 3], 3);
  p.planks(p.box(x, y, w, 24, "#7a4a2b", 0, 4), "#7a4a2b");
}
function awning(p, x, y, w, h, c1, c2, scallop) {
  const n = Math.max(6, Math.round(w / 46)), s = w / n, lean = (i) => 10 * (1 - (2 * i) / n);
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? c2 : c1;
    if (scallop) p.oval(x + i * s, y + h - s * 0.42, s, s * 0.84, c, 4);
    p.poly([[x + i * s + lean(i), y], [x + (i + 1) * s + lean(i + 1), y], [x + (i + 1) * s, y + h], [x + i * s, y + h]], c, 0);
  }
  for (let i = 0; i < n; i++) p.rect(p.P(x + i * s) + 1, p.P(y + h) - 3, p.P(x + (i + 1) * s) - p.P(x + i * s) - 1, 2, shade(i % 2 ? c2 : c1, 0.82));
  p.rect(p.P(x + 14), p.P(y) + 1, p.P(w - 28), 1, shade(c1, 1.25));
  if (!scallop) p.line([[x, y + h], [x + w, y + h]], INK, 6);
  p.line([[x, y + h], [x + 10, y], [x + w - 10, y], [x + w, y + h]]);
}

// What a shop window shows; x is the centre of the spot, y the shelf.
const GOODS = {
  bread(p, x, y) { p.oval(x - 26, y - 34, 52, 34, "#d9924a", 4); for (const k of [-10, 2, 14]) p.line([[x + k, y - 27], [x + k - 8, y - 12]], "#8f5526", 4); },
  cake(p, x, y, i) { p.box(x - 17, y - 24, 34, 24, "#f5e0c3", 4, 4); p.oval(x - 22, y - 48, 44, 32, ["#f472b6", "#a78bfa", "#7dd3c0"][i % 3], 4); p.oval(x - 6, y - 56, 12, 12, RED, 3); },
  book(p, x, y, i) { [RED, "#3b82f6", "#22a06b", "#f59e0b"].forEach((c, k) => { const h = 44 + ((k * 13 + i * 17) % 22); p.box(x - 30 + k * 15, y - h, 15, h, c, 2, 3); }); },
  tape(p, x, y, i) { p.box(x - 27, y - 38, 54, 38, "#2f2a3a", 4, 4); for (const d of [-14, 4]) p.oval(x + d, y - 26, 13, 13, "#ffffff", 3); p.box(x - 27, y - 54, 54, 16, [RED, "#3b82f6", "#22a06b"][i % 3], 3, 4); },
  cup(p, x, y) { p.oval(x + 10, y - 27, 20, 18, null, 4); p.box(x - 17, y - 32, 34, 32, "#ffffff", 6, 4); for (const d of [-6, 7]) p.line([[x + d, y - 42], [x + d + 4, y - 54]], "#ffffff", 4); },
  fruit(p, x, y, i) { const c = [RED, "#f59e0b", "#84cc16"][i % 3]; for (const [a, b] of [[-24, 0], [-4, 0], [14, 0], [-14, -17], [5, -17]]) p.oval(x + a - 2, y - 43 + b, 22, 22, c, 3); p.box(x - 32, y - 24, 64, 24, "#a8693a", 3, 4); },
  plant(p, x, y, i) { for (const [a, b] of [[-22, -50], [0, -58], [-12, -66]]) p.oval(x + a, y + b, 26, 26, ["#f472b6", "#ffd23f", RED][i % 3], 3); p.line([[x, y - 36], [x, y - 22]], "#2f8f5b", 6); p.poly([[x - 18, y - 24], [x + 18, y - 24], [x + 12, y], [x - 12, y]], "#b8653a", 4); },
  toy(p, x, y, i) { p.oval(x - 22, y - 60, 16, 16, "#b87442", 3); p.oval(x + 6, y - 60, 16, 16, "#b87442", 3); p.oval(x - 20, y - 34, 40, 34, ["#b87442", "#d9a066"][i % 2], 4); p.oval(x - 18, y - 58, 36, 34, ["#b87442", "#d9a066"][i % 2], 4); p.oval(x - 8, y - 46, 5, 5, INK, 0); p.oval(x + 4, y - 46, 5, 5, INK, 0); },
};
const SHOPS = [
  { es: "Panadería", en: "Bakery", goods: ["bread", "cake"] }, { es: "Pastelería", en: "Cakes", goods: ["cake"] }, { es: "Librería", en: "Books", goods: ["book"] },
  { es: "Videoclub", en: "Video Club", goods: ["tape"] }, { es: "Café", en: "Coffee", goods: ["cup", "cake"] }, { es: "Frutería", en: "Fruit", goods: ["fruit"] },
  { es: "Floristería", en: "Flowers", goods: ["plant"] }, { es: "Juguetería", en: "Toys", goods: ["toy"] }, { es: "Almacén", en: "Corner Shop", goods: ["fruit", "bread", "cup"] },
];
const NAMES = ["Luna", "Sol", "Rosa", "Nube", "Estrella", "Coral", "Kino", "Lola", "Tito", "Oliva", "Menta", "Pixel"];
const AWNINGS = [["#e0603f", "#fff4e0"], ["#2f7d5b", "#e9f5e6"], [RED, "#ffffff"], ["#5b3a29", "#f3e0c8"], ["#f59e0b", "#fff7dc"], ["#3f6fa8", "#e8f0fb"], ["#8a4a9e", "#f7e6fb"]];

// --- Kinds -----------------------------------------------------------------------------------------------------------
export const KINDS = {
  house: {
    make(r) {
      const floors = r() < 0.35 ? 2 : 1, roof = pick(r, ["gable", "gable", "hip", "flat"]), w = between(r, 380, 500);
      return { w, h: (roof === "flat" ? 300 : 430) + (floors - 1) * 130, floors, roof, wall: pick(r, WALLS), tile: pick(r, ROOFS), trim: pick(r, TRIMS), doorAt: pick(r, [0.5, 0.5, 0.24, 0.76]),
        chimney: r() < 0.5, flowers: r() < 0.6, arch: r() < 0.3, finish: pick(r, FINISH), lit: bits(r, 6), spots: bits(r, 28) };
    },
    paint(p, o) {
      const { w, h, trim } = o, top = o.roof === "flat" ? 30 : 160, low = h - 255;
      if (o.chimney && o.roof !== "flat") { p.bricks(p.box(w - 120, 34, 46, 112, "#8d4a3c"), "#8d4a3c"); p.box(w - 127, 26, 60, 18, "#6e382d"); }
      wall(p, 34, top - 10, w - 68, h - top + 10, o, 30);
      if (o.roof === "flat") p.tiles(p.box(20, 8, w - 40, 34, o.tile), o.tile);
      else {
        const peak = o.roof === "hip" ? w * 0.2 : 0;
        p.tiles(p.poly([[4, top], [w / 2 - peak, 10], [w / 2 + peak, 10], [w - 4, top]], o.tile), o.tile);
        p.oval(w / 2 - 26, top - 86, 52, 52, GLOW); p.line([[w / 2, top - 82], [w / 2, top - 38]], INK, 4); p.line([[w / 2 - 22, top - 60], [w / 2 + 22, top - 60]], INK, 4);
        p.box(0, top - 8, w, 16, trim, 5);
      }
      const dx = 34 + (w - 68) * o.doorAt - 46;
      door(p, dx, h - 176, 92, 176, trim); p.box(dx - 22, h - 14, 136, 14, "#b9b3ad", 2, 4);
      const cols = [0.24, 0.5, 0.76].map((k) => 34 + (w - 68) * k - 38);
      cols.forEach((x, i) => {
        if (o.floors > 1) windowPane(p, x, low - 100, 76, 88, o.lit[i] < 0.7, shade(trim, 1.15), o.arch);
        if (Math.abs(x + 38 - dx - 46) < 92) return; // the door is there
        windowPane(p, x, low + 48, 76, 92, o.lit[i + 3] < 0.7, shade(trim, 1.15), o.arch);
        if (o.flowers) flowerBox(p, x - 8, low + 150, 92);
      });
    },
  },
  shop: {
    make(r) {
      const floors = pick(r, [0, 0, 1, 1, 2]), type = pick(r, SHOPS);
      return { w: between(r, 430, 600), h: 350 + (floors ? floors * 102 + 40 : 40), floors, type, name: pick(r, NAMES), wall: pick(r, WALLS), awning: pick(r, AWNINGS), scallop: r() < 0.65,
        sign: pick(r, ["#2c2430", "#24405a", "#4a2430", "#1f4a3a"]), left: r() < 0.5, finish: pick(r, FINISH), lit: bits(r, 8), spots: bits(r, 40) };
    },
    paint(p, o) {
      const { w, h } = o, [c1, c2] = o.awning, y = h - 350;
      wall(p, 8, 20, w - 16, h - 20, o, 26);
      p.volume(p.box(0, 4, w, 28, shade(o.wall, 1.2)), shade(o.wall, 1.2));
      const n = w > 500 ? 3 : 2;
      for (let f = 0; f < o.floors; f++) for (let i = 0; i < n; i++) windowPane(p, (w / n) * (i + 0.5) - 38, 44 + f * 102, 76, 82, o.lit[f * 3 + i] < 0.6, c1);
      p.box(22, y, w - 44, 74, o.sign); p.planks(p.box(32, y + 10, w - 64, 54, shade(o.sign, 1.25), 0, 0), shade(o.sign, 1.25));
      p.text(t({ es: `${o.type.es} ${o.name}`, en: `${o.name} ${o.type.en}` }), w / 2, y + 39, 46, w - 100, "#fff4d8");
      p.shadow(22, y + 140, w - 44, 22, o.wall);
      awning(p, 18, y + 82, w - 36, 62, c1, c2, o.scallop);
      const ww = w - 190, wx = o.left ? 156 : 34, by = y + 168;
      p.box(wx, by, ww, 128, CREAM); p.box(wx + 10, by + 10, ww - 20, 108, GLOW, 0, 4);
      p.poly([[wx + 26, by + 14], [wx + 62, by + 14], [wx + 20, by + 78], [wx + 14, by + 78], [wx + 14, by + 34]], "#ffe9b8", 0);
      p.line([[wx + 12, by + 92], [wx + ww - 12, by + 92]], "#8a5a33", 9);
      const k = Math.max(3, Math.floor(ww / 74));
      for (let i = 0; i < k; i++) GOODS[o.type.goods[i % o.type.goods.length]](p, wx + 10 + ((ww - 20) * (i + 0.5)) / k, by + 88, i);
      p.bricks(p.box(wx - 8, h - 52, ww + 16, 52, shade(o.wall, 0.72)), shade(o.wall, 0.72));
      door(p, o.left ? 36 : w - 134, by - 4, 98, h - by + 4, c1, true);
    },
  },
  flats: {
    make(r) {
      const floors = between(r, 3, 4);
      return { w: between(r, 330, 450), h: 168 + floors * 108, floors, wall: pick(r, WALLS), trim: pick(r, TRIMS), balcony: r() < 0.6, finish: pick(r, FINISH), lit: bits(r, 12), spots: bits(r, 40) };
    },
    paint(p, o) {
      const { w, h } = o;
      wall(p, 12, 18, w - 24, h - 18, o, 26); p.volume(p.box(0, 2, w, 30, o.trim), o.trim);
      for (let f = 0; f < o.floors; f++) for (let i = 0; i < 3; i++) {
        const x = (w / 3) * (i + 0.5) - 33, y = 44 + f * 108;
        if (f === o.floors - 1 && i === 1) continue;
        windowPane(p, x, y, 66, 80, o.lit[f * 3 + i] < 0.55, shade(o.trim, 1.2));
        if (o.balcony && i !== 1) { p.box(x - 14, y + 78, 94, 10, shade(o.wall, 0.7), 2, 4); for (let k = 0; k < 6; k++) p.line([[x - 8 + k * 16.5, y + 52], [x - 8 + k * 16.5, y + 78]], IRON, 4); p.line([[x - 12, y + 52], [x + 78, y + 52]], IRON, 6); }
      }
      door(p, w / 2 - 52, h - 176, 104, 176, o.trim, true); p.box(w / 2 - 78, h - 196, 156, 22, o.trim, 5); p.glow(w / 2, h - 160, 70);
    },
  },
  cinema: {
    make(r) { return { w: 760, h: 540, wall: pick(r, ["#7f2f3d", "#2f4a7f", "#5a3a78"]), name: pick(r, NAMES), finish: "bricks" }; },
    paint(p, o) {
      const { w, h } = o;
      p.poly([[180, 66], [230, 10], [w - 230, 10], [w - 180, 66]], shade(o.wall, 1.28));
      wall(p, 14, 60, w - 28, h - 60, o);
      p.oval(w / 2 - 34, 10, 68, 68, "#ffcf4a"); for (const [a, b] of [[0, -17], [16, -5], [10, 14], [-10, 14], [-16, -5]]) p.oval(w / 2 + a - 6, 38 + b, 12, 12, INK, 0);
      for (const x of [46, w - 138]) windowPane(p, x, 96, 92, 100, true, RED);
      p.box(176, 96, w - 352, 128, "#2c2430", 12, 7); p.box(192, 114, w - 384, 92, "#fff4d8", 6, 4);
      p.text(t({ es: `Cine ${o.name}`, en: `${o.name} Cinema` }), w / 2, 162, 66, w - 420, "#b4323f");
      for (let i = 0; i < 17; i++) for (const y of [105, 215]) p.oval(184 + (i * (w - 378)) / 16, y - 5, 10, 10, "#ffe27a", 0);
      for (let i = 0; i < 4; i++) door(p, w / 2 - 192 + i * 96, 316, 96, h - 316, "#b4323f", true);
      p.poly([[60, 250], [w - 60, 250], [w - 20, 296], [20, 296]], RED); p.shadow(30, 298, w - 60, 16, o.wall); for (let i = 0; i < 24; i++) p.oval(34 + (i * (w - 78)) / 23, 283, 10, 10, "#ffe27a", 0);
      for (const [x, c] of [[52, "#3b82f6"], [w - 160, "#22a06b"]]) {
        p.box(x, 326, 108, 150, "#ffcf4a", 4); p.box(x + 11, 337, 86, 128, c, 0, 4); p.oval(x + 30, 356, 48, 48, "#ffffff", 4); p.poly([[x + 48, 369], [x + 48, 392], [x + 66, 380]], RED, 3);
        p.line([[x + 24, 426], [x + 84, 426]], "#ffffff", 7); p.line([[x + 34, 443], [x + 74, 443]], "#ffffff", 6);
      }
    },
  },
  fence: {
    make(r) { const n = between(r, 5, 9); return { w: n * 41 + 4, h: 150, n, color: pick(r, [CREAM, "#b87442", "#9fb7a5"]) }; },
    paint(p, o) {
      for (const y of [56, 108]) p.box(0, y, o.w, 15, shade(o.color, 0.92), 2, 4);
      for (let i = 0; i < o.n; i++) { const x = 6 + i * 41; p.volume(p.poly([[x, 148], [x, 34], [x + 16, 12], [x + 32, 34], [x + 32, 148]], o.color), o.color, 2); }
    },
  },
  // --- On the pavement, behind him
  lamp: {
    make: () => ({ w: 190, h: 500 }),
    paint(p) {
      p.glow(95, 92, 94, undefined, 0.6); p.volume(p.box(87, 120, 16, 370, IRON), IRON, 1); p.box(70, 466, 50, 34, IRON, 6); p.box(80, 250, 30, 14, IRON, 4);
      p.poly([[66, 58], [124, 58], [112, 122], [78, 122]], "#ffe9a8"); p.poly([[54, 60], [95, 22], [136, 60]], IRON);
    },
  },
  tree: {
    make(r) { return { w: 260, h: between(r, 370, 460), leaf: pick(r, ["#2f8f5b", "#4f9a3f", "#c9772e", "#2f7f7a"]), blobs: bits(r, 84) }; },
    paint(p, o) {
      const { h, leaf } = o, crown = [[16, 116, 122], [118, 108, 126], [62, 22, 140]];
      p.volume(p.poly([[112, h - 8], [120, 210], [144, 210], [152, h - 8]], "#7a4f32"), "#7a4f32", 3);
      for (const [x, y, d] of crown) p.oval(x, y, d, d, leaf);
      crown.forEach(([x, y, d], i) => p.leaves(p.oval(x + 5, y + 5, d - 10, d - 10, leaf, 0), leaf, o.blobs.slice(i * 28, i * 28 + 28)));
      p.box(86, h - 24, 92, 24, "#8d8791", 3);
    },
  },
  mailbox: { make: () => ({ w: 90, h: 130 }), paint(p) { p.box(37, 80, 16, 50, IRON, 2); p.box(10, 12, 70, 82, RED, 18); p.box(20, 36, 50, 11, INK, 3, 0); p.box(27, 58, 36, 22, "#ffffff", 2, 3); } },
  hydrant: {
    make(r) { return { w: 70, h: 100, color: pick(r, [RED, "#ffcf4a", "#3b82f6"]) }; },
    paint(p, o) { p.oval(15, 8, 40, 40, o.color); p.box(18, 30, 34, 66, o.color, 4); p.box(10, 36, 50, 12, shade(o.color, 0.82), 3, 4); p.oval(24, 52, 22, 22, CREAM, 4); p.box(10, 86, 50, 14, shade(o.color, 0.82), 3, 4); },
  },
  bench: { make: () => ({ w: 250, h: 120 }), paint(p) { for (const x of [34, 200]) p.box(x, 60, 15, 60, IRON, 2); for (const y of [10, 34]) p.planks(p.box(14, y, 222, 20, "#b87442"), "#b87442"); p.planks(p.box(6, 64, 238, 20, "#b87442"), "#b87442"); } },
  // --- On the kerb, in front of him
  can: {
    make(r) { return { w: 116, h: 168, color: pick(r, ["#7d8794", "#7d8794", "#4f7a63", "#4a6a94"]), open: r() < 0.4 }; },
    paint(p, o) {
      const c = o.color;
      for (const x of [0, 98]) p.box(x, 78, 18, 32, null, 8, 5);
      if (o.open) { p.oval(22, 12, 46, 46, "#3b3550"); p.oval(50, 8, 46, 46, "#4b4464"); p.poly([[36, 40], [22, 8], [36, 4], [50, 40]], CREAM); p.oval(62, 22, 24, 24, RED, 4); }
      else { p.box(44, 8, 28, 20, null, 8); p.poly([[10, 42], [26, 22], [90, 22], [106, 42]], shade(c, 1.12)); }
      p.volume(p.poly([[14, 46], [102, 46], [93, 165], [23, 165]], c), c, 3);
      p.poly([[20, 56], [31, 56], [37, 154], [29, 154]], shade(c, 1.3), 0);
      for (const x of [44, 58, 72, 86]) p.line([[x, 60], [58 + (x - 58) * 0.8, 152]], shade(c, 0.76), 4);
      p.box(7, 38, 102, 18, shade(c, 1.12), 6); p.box(18, 154, 80, 14, shade(c, 0.76), 4);
    },
  },
  bags: {
    make(r) { return { w: 150, h: 104, two: r() < 0.6, color: pick(r, ["#3b3550", "#34404f", "#2f2f38"]) }; },
    paint(p, o) {
      for (const [x, y, w, h, k] of o.two ? [[58, 22, 88, 80, 0.86], [4, 34, 84, 68, 1.12]] : [[30, 20, 92, 82, 1]]) {
        const c = shade(o.color, k), m = x + w / 2;
        p.poly([[m - 8, y + 6], [m - 15, y - 14], [m + 14, y - 14], [m + 8, y + 6]], c); p.oval(x, y, w, h, c); p.line([[x + w * 0.28, y + h * 0.35], [x + w * 0.22, y + h * 0.6]], shade(c, 1.7), 5);
      }
    },
  },
  planter: {
    make(r) { return { w: 170, h: 112, leaf: pick(r, ["#2f8f5b", "#4f9a3f", "#2f7f7a"]), bloom: pick(r, [RED, "#ffd23f", "#f9a8d4", "#ffffff"]), pot: pick(r, ["#b8653a", "#8d8791", "#7a4a2b"]) }; },
    paint(p, o) {
      for (const [x, y, d] of [[10, 26, 50], [46, 8, 62], [100, 22, 56]]) p.oval(x, y, d, d, o.leaf);
      p.oval(28, 34, 110, 40, o.leaf, 0);
      for (const [x, y] of [[26, 38], [58, 20], [84, 36], [112, 34], [134, 46]]) p.oval(x, y, 15, 15, o.bloom, 3);
      p.poly([[12, 66], [158, 66], [146, 110], [24, 110]], o.pot); p.shadow(20, 76, 130, 5, o.pot); p.box(6, 58, 158, 16, shade(o.pot, 1.15), 4);
    },
  },
  // --- On the road
  car: {
    make(r) {
      const shape = pick(r, ["sedan", "sedan", "hatch", "taxi", "van"]);
      return { w: shape === "hatch" ? 400 : shape === "van" ? 500 : 480, h: shape === "van" ? 250 : 206, shape, color: shape === "taxi" ? "#ffcf4a" : pick(r, [RED, "#3b82f6", "#22a06b", "#f3e9dc", "#8a78b8", "#e0813f", "#4b5563"]) };
    },
    paint(p, o) { // drawn going right; the page mirrors the pen for the ones going left
      const { w, h, color } = o, dark = shade(color, 0.78), glass = "#a9d4e8";
      if (o.shape === "van") {
        p.poly([[10, h - 46], [10, 20], [24, 8], [w - 170, 8], [w - 92, 92], [w - 14, 112], [w - 8, h - 46]], color);
        p.poly([[w - 226, 28], [w - 178, 28], [w - 118, 94], [w - 226, 94]], glass); p.line([[w - 242, 18], [w - 242, h - 50]], dark, 5);
        p.oval(84, 42, 84, 84, "#ffffff"); p.poly([[114, 62], [114, 106], [148, 84]], RED, 3);
      } else {
        const back = o.shape === "hatch" ? 34 : 92, roof = h - 168;
        if (o.shape === "taxi") { p.box(w / 2 - 44, 8, 72, 32, "#ffffff", 5); p.text("TAXI", w / 2 - 8, 25, 22, 58, INK); }
        p.poly([[back - 22, h - 104], [back + 26, roof], [w - 196, roof], [w - 118, h - 104]], color);
        p.poly([[back + 10, h - 108], [back + 40, roof + 16], [w / 2 - 22, roof + 16], [w / 2 - 22, h - 108]], glass, 4);
        p.poly([[w / 2 - 4, h - 108], [w / 2 - 4, roof + 16], [w - 206, roof + 16], [w - 146, h - 108]], glass, 4);
        p.poly([[8, h - 44], [8, h - 98], [24, h - 108], [w - 110, h - 108], [w - 20, h - 90], [w - 8, h - 70], [w - 8, h - 44]], color);
        p.line([[w / 2 - 13, h - 104], [w / 2 - 13, h - 50]], dark, 4); p.line([[w / 2 - 52, h - 88], [w / 2 - 34, h - 88]], INK, 5);
        if (o.shape === "taxi") for (let i = 0; i < 16; i++) p.box(40 + i * 22, h - (i % 2 ? 76 : 66), 12, 10, INK, 0, 0);
      }
      p.box(4, h - 60, w - 8, 18, shade(color, 0.6), 6);
      p.box(w - 34, h - 92, 24, 24, "#fff4c4", 6, 4); p.box(8, h - 92, 16, 24, "#b02c32", 4, 4);
      for (const x of [58, w - 138]) { p.oval(x, h - 84, 80, 80, "#2a2630"); p.oval(x + 20, h - 64, 40, 40, "#bdb8c6", 4); p.oval(x + 34, h - 50, 12, 12, INK, 0); }
    },
  },
  // --- Ground and city
  ground: {
    make(r) { return { w: 960, h: 246, spots: bits(r, 70), hole: r() < 0.35 ? r() : null, crossing: r() < 0.14, puddle: r() < 0.3 ? r() : null }; },
    paint(p, o) { // 2 units wider than its place: the next stretch covers the seam
      const s = o.spots;
      p.box(0, 0, 964, 124, "#8f8a99", 0, 0); p.box(0, 0, 964, 10, "#6f6a7a", 0, 0);
      for (let i = 0; i < 8; i++) p.line([[i * 120 + 60, 12], [i * 120 + 20, 106]], "#79748a", 4);
      p.line([[-5, 54], [965, 54]], "#79748a", 4);
      for (let i = 0; i < 40; i += 2) p.oval(s[i] * 940, 14 + s[i + 1] * 86, 9, 4, "#79748a", 0);
      p.box(0, 106, 964, 20, "#bdb8c6", 0, 0); p.box(0, 124, 964, 122, "#35313f", 0, 0); p.box(0, 124, 964, 12, "#282431", 0, 0);
      p.line([[-5, 106], [965, 106]]); p.line([[-5, 125], [965, 125]]); for (let i = 0; i < 4; i++) p.line([[i * 240 + 60, 108], [i * 240 + 60, 124]], INK, 4);
      for (let i = 0; i < 70; i += 2) p.oval(s[i] * 940, 142 + s[i + 1] * 94, 7, 3, "#45404f", 0);
      if (o.crossing) for (let i = 0; i < 6; i++) p.poly([[300 + i * 62, 138], [334 + i * 62, 138], [320 + i * 62, 246], [280 + i * 62, 246]], "#d8d3df", 0);
      else for (let i = 0; i < 4; i++) p.box(i * 240 + 40, 194, 130, 12, "#e8c65a", 3, 0);
      if (o.hole !== null) { p.oval(80 + o.hole * 700, 152, 120, 30, "#55505f", 4); p.oval(98 + o.hole * 700, 159, 84, 16, null, 3); }
      if (o.puddle !== null) { p.oval(60 + o.puddle * 660, 214, 190, 24, "#4d5a80", 0); p.oval(96 + o.puddle * 660, 218, 80, 8, "#7385b5", 0); }
    },
  },
  tower: {
    make(r) { return { w: between(r, 130, 250), h: between(r, 320, 570), tone: pick(r, ["#3e2a58", "#4a2f56", "#34305c", "#44294c"]), cap: pick(r, ["flat", "step", "mast", "tank"]), lit: bits(r, 90) }; },
    paint(p, o) {
      const { w, h, tone } = o, top = 80;
      if (o.cap === "step") p.box(w * 0.25, top - 34, w * 0.5, 40, tone, 0, 0);
      if (o.cap === "mast") { p.line([[w / 2, top], [w / 2, 14]], tone, 5); p.oval(w / 2 - 6, 6, 12, 12, RED, 0); }
      if (o.cap === "tank") { for (const x of [34, 70]) p.line([[x, top], [x, top - 20]], tone, 5); p.box(26, top - 54, 52, 38, tone, 0, 0); p.poly([[20, top - 52], [52, top - 78], [84, top - 52]], tone, 0); }
      p.volume(p.box(0, top, w, h - top, tone, 0, 0), tone, 6);
      let i = 0;
      for (let y = top + 26; y < h - 30; y += 46) for (let x = 18; x < w - 30; x += 38) p.box(x, y, 18, 25, o.lit[i++ % o.lit.length] < 0.42 ? "#ffcd78" : shade(tone, 0.76), 0, 0);
    },
  },
  hill: {
    make(r) { return { w: between(r, 90, 210), h: between(r, 200, 400), tone: pick(r, ["#62416f", "#6a4672", "#5b3c6b"]), cap: r() }; },
    paint(p, o) { p.box(0, 40, o.w, o.h - 40, o.tone, 0, 0); if (o.cap < 0.4) p.box(o.w * 0.3, 14, o.w * 0.4, 30, o.tone, 0, 0); else if (o.cap < 0.6) p.poly([[0, 41], [o.w / 2, 4], [o.w, 41]], o.tone, 0); },
  },
};

/** The sky never scrolls: painted once for the whole view, W x H pixels, in flat bands that melt into each other with a dither. */
export function paintSky(c, W, H, art, r) {
  const BANDS = ["#18143a", "#211840", "#2c1d48", "#382350", "#442959", "#532f60", "#683965", "#814369", "#9c4d6c", "#b8576e", "#d06b6e", "#e6846d", "#faa06e"];
  const top = [0, 0.1, 0.19, 0.27, 0.34, 0.4, 0.455, 0.505, 0.55, 0.59, 0.63, 0.67, 0.71];
  BANDS.forEach((color, i) => {
    const y0 = Math.round(top[i] * H);
    c.fillStyle = color; c.fillRect(0, y0, W, H);
    if (i) for (const [row, every, shift] of [[-1, 2, 0], [-2, 2, 1], [-4, 4, 1], [-6, 4, 3]]) for (let x = shift; x < W; x += every) c.fillRect(x, y0 + row, 1, 1);
  });
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(r() * W), y = Math.floor(r() * H * 0.36);
    c.fillStyle = r() < 0.4 ? "#fff4dc" : "#9a86b8"; c.fillRect(x, y, 1, 1);
    if (r() < 0.12) { c.fillStyle = "#6d5a94"; c.fillRect(x - 1, y, 1, 1); c.fillRect(x + 1, y, 1, 1); c.fillRect(x, y - 1, 1, 1); c.fillRect(x, y + 1, 1, 1); }
  }
  const p = pen(c, art), x = (W / art) * 0.74;
  p.glow(x, 116, 150, "255,240,205", 0.35); p.oval(x - 46, 70, 92, 92, "#fff0cd", 0);
  for (const [a, b, d] of [[-24, 92, 22], [8, 122, 16], [10, 86, 10]]) p.oval(x + a, b, d, d, "#ecd9b0", 0);
}
