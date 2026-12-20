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
/** A cría de La Estática: a clean little glitch creature — solid body, CRT scanlines, a static fringe, big sly eyes and an aerial. 96 x 96, feet at the bottom. */
function gremlin(p, f) {
  const r = rng(f.seed ?? 1, 29), bob = f.kind === "walk1" ? 2 : 0;
  const base = "#6f6a82", lite = "#a7a1b8", dark = "#45414f", eye = "#f4f2fa", tip = "#8fe6ff";
  if (f.kind === "flat") {
    for (const x of [24, 54] ) p.oval(x, 90, 20, 8, dark, 3);
    p.oval(6, 60, 84, 36, INK, 0); p.volume(p.oval(10, 63, 76, 30, base, 0), base, 2);
    for (const x of [30, 58]) { p.line([[x, 72], [x + 12, 84]], INK, 5); p.line([[x + 12, 72], [x, 84]], INK, 5); } // dizzy X eyes
    p.oval(46, 86, 12, 6, INK, 3);
    return;
  }
  const up = f.kind === "walk0" ? [10, 0] : f.kind === "walk1" ? [0, 10] : [2, 2]; // the lifted foot
  const sw = f.kind === "walk0" ? -3 : f.kind === "walk1" ? 3 : 0; // arms swing against the feet
  [[26, up[0]], [52, up[1]]].forEach(([x, u]) => { p.oval(x, 82 - u, 20, 16, INK, 0); p.oval(x + 3, 83 - u, 14, 12, dark, 0); }); // feet
  p.oval(5 - sw, 50 + bob, 16, 24, INK, 0); p.oval(75 + sw, 50 + bob, 16, 24, INK, 0); p.oval(7 - sw, 51 + bob, 12, 20, base, 0); p.oval(77 + sw, 51 + bob, 12, 20, base, 0); // arm nubs
  p.line([[48, 28 + bob], [53, 9 + bob]], INK, 4); p.glow(53, 8 + bob, 13, "143,230,255", 0.6); p.oval(47, 2 + bob, 13, 13, tip, 3); p.rect(p.P(50), p.P(5 + bob), 2, 2, "#ffffff"); // aerial with a lit tip
  p.oval(12, 24 + bob, 72, 62, INK, 0); const bs = p.oval(16, 28 + bob, 64, 54, base, 0); p.volume(bs, base, 3); // body
  p.rows(bs, (a, b, py, j) => { if (j % 4 === 1) p.rect(a, py, b - a, 1, shade(base, 0.8)); if (j < 2) p.rect(a, py, b - a, 1, lite); if (j < 9) for (let i = a; i < b; i++) if (r() < 0.14) p.rect(i, py, 1, 1, r() < 0.5 ? lite : "#c7c2d6"); }); // scanlines + a static fringe up top
  const ey = 46 + bob; // big clean eyes, a sly tilt
  for (const [x, pdx] of [[27, 6], [51, 2]]) { p.oval(x, ey, 18, 18, eye, 4); p.oval(x + pdx, ey + 5, 8, 9, "#2c2430", 0); p.rect(p.P(x + pdx + 2), p.P(ey + 6), 2, 2, "#ffffff"); }
  p.line([[24, ey - 9], [42, ey - 3]], INK, 4); p.line([[74, ey - 9], [56, ey - 3]], INK, 4); // angled sly brows
  const my = 70 + bob; p.box(34, my, 28, 8, INK, 3, 0); for (const x of [38, 52]) p.poly([[x, my], [x + 7, my], [x + 3, my + 8]], "#ffffff", 0); // grin with two little fangs
}
const frameE = (kind, seed) => ({ w: 96, h: 96, paint: (p) => gremlin(p, { kind, seed }) });

const DOUGH = "#e9d9b8";
/** The baker, forever kneading the same Tuesday's loaf. f 0..3: rest, press (flour puff), lift, inspect. 110 x 170. */
function baker(p, f) {
  const skin = "#f0c29a", coat = "#f4efe6", cuff = "#e6ded0", dip = f === 1 ? 3 : 0;
  p.box(28, 138, 20, 30, "#3a3f4d", 3); p.box(62, 138, 20, 30, "#3a3f4d", 3);
  p.box(22, 160, 30, 10, INK, 3, 0); p.box(58, 160, 30, 10, INK, 3, 0); p.line([[24, 168], [50, 168]], "#55606e", 2); p.line([[60, 168], [86, 168]], "#55606e", 2); // soles
  p.volume(p.box(20, 72, 70, 74, coat, 14), coat, 2);
  p.poly([[40, 74], [55, 84], [70, 74]], "#ece3d4", 2); p.box(30, 92, 50, 10, "#d9534f", 0, 0); // shirt collar + waist band
  p.line([[55, 102], [55, 146]], shade(coat, 0.85), 2); for (const [x, dx] of [[34, 4], [76, -4]]) p.line([[x, 104], [x + dx, 144]], shade(coat, 0.9), 2); // seam + folds
  p.box(34, 112, 42, 28, "#ece3d4", 3, 3); p.line([[34, 112], [76, 112]], shade(coat, 0.8), 2); // pocket
  p.box(38, 106, 34, 7, "#caa36a", 4, 0); for (const x of [36, 70]) p.box(x, 104, 7, 11, "#8a5a33", 2, 3); // a rolling pin peeking from the pocket
  for (const [dx, dy] of [[28, 122], [66, 132], [46, 140], [78, 120]]) p.rect(p.P(dx), p.P(dy), 2, 2, "#ffffff"); // flour dusting
  const arm = (hx, hy, sx) => { p.oval(sx - 10, 84, 22, 26, coat, 6); p.oval((sx + hx) / 2 - 9, (84 + hy) / 2 - 2, 20, 22, coat, 6); p.box(hx - 9, hy - 10, 18, 7, cuff, 3, 0); p.oval(hx - 9, hy - 8, 18, 16, skin, 3); };
  const hands = f === 0 ? [[42, 112], [66, 112]] : f === 1 ? [[40, 124], [68, 124]] : f === 2 ? [[46, 100], [64, 100]] : [[40, 122], [74, 58]];
  arm(hands[0][0], hands[0][1], 16); arm(hands[1][0], hands[1][1], 94);
  if (f === 3) { p.oval(66, 48, 24, 24, DOUGH, 6); p.line([[70, 52], [86, 60]], shade(DOUGH, 0.8), 2); } // lifted to inspect
  else { const d = f === 1 ? [36, 118, 46, 18] : f === 2 ? [46, 88, 26, 30] : [44, 104, 30, 26]; p.oval(d[0], d[1], d[2], d[3], DOUGH, 6); p.line([[d[0] + 6, d[1] + d[3] / 2], [d[0] + d[2] - 6, d[1] + d[3] / 2]], shade(DOUGH, 0.8), 2); }
  if (f === 1) for (const [dx, dy] of [[40, 106], [52, 100], [64, 108], [48, 112]]) p.rect(p.P(dx), p.P(dy), 2, 2, "#ffffff"); // flour puff
  if (f === 2) for (const [dx, dy] of [[44, 82], [70, 86]]) p.rect(p.P(dx), p.P(dy), 2, 2, "#ffffff");
  p.oval(30, 24 + dip, 50, 54, skin); p.box(32, 48 + dip, 6, 8, "#e5a8a0", 0, 0); p.box(72, 48 + dip, 6, 8, "#e5a8a0", 0, 0); // head + cheeks
  p.box(53, 52 + dip, 6, 7, shade(skin, 0.9), 0, 0); // nose
  for (const [x, w, h] of [[26, 24, 20], [42, 28, 24], [64, 22, 18]]) p.oval(x, 0 + dip, w, h, "#ffffff", 8); // puffy toque
  p.volume(p.box(26, 14 + dip, 58, 22, "#ffffff", 6), "#ffffff", 2); for (const x of [38, 54, 70]) p.line([[x, 16 + dip], [x, 30 + dip]], shade("#ffffff", 0.9), 2); // pleats
  p.box(24, 30 + dip, 62, 8, "#f0ece2", 3); p.box(24, 34 + dip, 62, 4, "#c8323f", 0, 0); // hat band
  for (const x of [38, 58]) p.line([[x, 43 + dip], [x + 10, 42 + dip]], "#5a3a29", 2); // brows
  if (f === 2) for (const x of [42, 62]) p.line([[x, 50 + dip], [x + 7, 50 + dip]], INK, 3); else for (const x of [42, 62]) p.box(x, 46 + dip, 6, 8, INK, 0, 0);
  p.oval(37, 57 + dip, 18, 11, "#5a3a29", 4); p.oval(55, 57 + dip, 18, 11, "#5a3a29", 4); p.box(52, 56 + dip, 8, 4, "#5a3a29", 0, 0); // handlebar moustache
  if (f === 3) p.oval(48, 69 + dip, 14, 7, INK, 3); else p.line([[46, 70 + dip], [55, 72 + dip], [64, 70 + dip]], INK, 3);
}

/** The mailman, forever on the same round. f 0..3: hold the letter, knock a door that never opens, check his watch, shrug. 110 x 170. */
function postman(p, f) {
  const skin = "#e8b488", blue = "#3f6fa8", blueD = "#2c4f7a", cuff = "#5a84b8", dip = f === 1 ? 2 : 0;
  p.box(28, 138, 20, 30, "#2c3658", 3); p.box(62, 138, 20, 30, "#2c3658", 3); p.box(22, 160, 30, 10, INK, 3, 0); p.box(58, 160, 30, 10, INK, 3, 0);
  p.volume(p.box(20, 72, 70, 74, blue, 14), blue, 2);
  p.poly([[40, 72], [55, 84], [70, 72]], "#dfe8f2", 2); p.poly([[50, 74], [55, 86], [60, 74]], "#c23b3b", 0); // collar + tie
  for (const y of [96, 112, 128]) p.oval(52, y, 6, 6, GOLD, 0); // buttons
  p.line([[70, 74], [28, 150]], "#6e4526", 6); p.volume(p.box(4, 120, 40, 36, "#8a5a33", 6), "#8a5a33", 2); p.box(4, 120, 40, 8, "#6e4526", 3, 3); // satchel across the body
  const arm = (hx, hy, sx) => { p.oval(sx - 10, 84, 22, 26, blue, 6); p.oval((sx + hx) / 2 - 9, (84 + hy) / 2 - 2, 20, 22, blue, 6); p.box(hx - 9, hy - 10, 18, 7, cuff, 3, 0); p.oval(hx - 9, hy - 8, 18, 16, skin, 3); };
  const H = { 0: [[40, 120], [70, 120]], 1: [[40, 122], [80, 66]], 2: [[66, 54], [40, 122]], 3: [[4, 98], [100, 98]] }[f], lh = H[0], rh = H[1];
  arm(lh[0], lh[1], 16); arm(rh[0], rh[1], 94);
  if (f === 0) { p.box(rh[0] - 10, rh[1] - 6, 20, 14, "#fbf6ea", 2, 3); p.line([[rh[0] - 10, rh[1] - 6], [rh[0], rh[1] + 1]], "#c23b3b", 2); p.line([[rh[0] + 10, rh[1] - 6], [rh[0], rh[1] + 1]], "#c23b3b", 2); } // the letter
  if (f === 1) for (const [dx, dy] of [[92, 58], [98, 66], [90, 70]]) p.line([[dx, dy], [dx + 6, dy - 4]], INK, 2); // knock marks
  if (f === 2) { p.oval(lh[0] - 8, lh[1] - 8, 18, 18, "#dfe8f2", 3); p.oval(lh[0] - 5, lh[1] - 5, 12, 12, "#fffaf0", 0); p.line([[lh[0] + 1, lh[1] + 1], [lh[0] + 1, lh[1] - 4]], INK, 2); p.line([[lh[0] + 1, lh[1] + 1], [lh[0] + 5, lh[1] + 1]], INK, 2); } // pocket watch
  if (f === 3) { for (const [x, y] of [[53, 2], [58, 7]]) p.box(x, y, 5, 5, "#fff4c4", 0, 0); p.line([[52, 5], [61, 0]], GOLD, 3); } // a shrug spark
  p.oval(30, 22 + dip, 50, 54, skin); p.box(32, 46 + dip, 6, 8, "#e1a0a8", 0, 0); p.box(72, 46 + dip, 6, 8, "#e1a0a8", 0, 0); p.box(53, 50 + dip, 6, 7, shade(skin, 0.9), 0, 0); // head, cheeks, nose
  p.volume(p.box(26, 6 + dip, 58, 22, blue, 8), blue, 2); p.box(22, 26 + dip, 66, 9, "#1f2740", 3); p.box(22, 24 + dip, 66, 4, blueD, 0, 0); // cap + brim
  p.box(46, 12 + dip, 18, 9, GOLD, 2, 0); p.rect(p.P(54), p.P(16 + dip), 2, 2, "#8a6a1a"); // badge
  for (const x of [38, 58]) p.line([[x, 42 + dip], [x + 10, 41 + dip]], "#3a2a22", 2); // brows
  for (const x of [42, 62]) p.box(x, 46 + dip, 6, 8, INK, 0, 0);
  p.oval(40, 57 + dip, 14, 8, "#3a2a22", 4); p.oval(56, 57 + dip, 14, 8, "#3a2a22", 4); // moustache
  if (f === 3) p.line([[46, 72 + dip], [55, 69 + dip], [64, 72 + dip]], INK, 3); else p.line([[46, 70 + dip], [55, 72 + dip], [64, 70 + dip]], INK, 3); // a small frown when he shrugs
}

/** The flyer girl, saving a clock tower no one will help. f 0..3: offer, reach out, sigh (no one takes it), try again. 110 x 170. */
function crier(p, f) {
  const skin = "#f0c29a", dress = "#c8323f", dressD = "#9e2730", hair = "#5a3a29", sleeve = "#e0616e", dip = f === 2 ? 3 : 0;
  p.box(30, 136, 18, 32, "#f4efe6", 3); p.box(62, 136, 18, 32, "#f4efe6", 3); p.box(26, 160, 28, 10, dress, 3, 0); p.box(58, 160, 28, 10, dress, 3, 0); // stockings + shoes
  const d = p.poly([[24, 78], [86, 78], [104, 140], [6, 140]], dress); p.volume(d, dress, 2);
  for (const x of [40, 70]) p.line([[x, 86], [x - 8, 138]], dressD, 2); p.line([[55, 84], [55, 138]], dressD, 2); // folds
  p.box(22, 70, 66, 24, "#ffffff", 8); p.poly([[40, 70], [55, 82], [70, 70]], "#f4efe6", 2); for (const y of [86, 98]) p.oval(54, y, 5, 5, "#ffffff", 0); // blouse, collar, buttons
  p.box(40, 112, 30, 22, "#f0ece0", 3, 3); for (const dy of [0, 3, 6]) p.box(42, 108 + dy, 26, 4, "#ffffff", 0, 0); // apron pocket with a stack of flyers
  const arm = (hx, hy, sx) => { p.oval(sx - 8, 80, 20, 20, sleeve, 6); p.oval((sx + hx) / 2 - 8, (90 + hy) / 2 - 4, 16, 18, skin, 6); p.oval(hx - 8, hy - 7, 16, 14, skin, 3); };
  const H = { 0: [[36, 118], [92, 92]], 1: [[36, 118], [96, 70]], 2: [[34, 128], [84, 120]], 3: [[36, 118], [70, 106]] }[f], lh = H[0], rh = H[1];
  arm(lh[0], lh[1], 18); arm(rh[0], rh[1], 92);
  if (f !== 2) { p.box(rh[0] - 2, rh[1] - 14, 22, 26, "#ffffff", 2, 3); p.box(rh[0] + 2, rh[1] - 9, 14, 4, dress, 0, 0); p.box(rh[0] + 2, rh[1] - 2, 14, 2, "#8d8791", 0, 0); p.box(rh[0] + 2, rh[1] + 3, 10, 2, "#8d8791", 0, 0); } // the flyer she holds out
  if (f === 2) for (const [dx, dy] of [[70, 106], [78, 100]]) p.rect(p.P(dx), p.P(dy), 2, 2, "#cfe4ff"); // a sigh
  p.oval(24, 14 + dip, 62, 58, hair); p.oval(30, 24 + dip, 50, 50, skin); // hair mass + face
  p.poly([[30, 26 + dip], [52, 20 + dip], [74, 28 + dip], [66, 36 + dip], [52, 31 + dip], [38, 36 + dip]], hair, 3); // bangs
  p.box(40, 6 + dip, 16, 10, dress, 4, 0); p.box(38, 8 + dip, 6, 6, dressD, 0, 0); p.box(52, 8 + dip, 6, 6, dressD, 0, 0); // a red bow
  p.box(32, 48 + dip, 6, 7, "#f0a0ac", 0, 0); p.box(72, 48 + dip, 6, 7, "#f0a0ac", 0, 0); p.box(53, 50 + dip, 5, 6, shade(skin, 0.92), 0, 0); // blush + nose
  if (f === 2) for (const x of [43, 61]) p.line([[x, 50 + dip], [x + 6, 50 + dip]], INK, 3); else for (const x of [43, 61]) { p.box(x, 46 + dip, 6, 8, INK, 0, 0); p.rect(p.P(x + 1), p.P(47 + dip), 1, 1, "#ffffff"); }
  if (f === 2) p.line([[46, 72 + dip], [55, 69 + dip], [64, 72 + dip]], "#b4323f", 3); else p.line([[44, 66 + dip], [55, 71 + dip], [66, 66 + dip]], "#b4323f", 4); // hopeful smile, or a sigh
}

/** A passer-by on the far sidewalk, stuck in the same Tuesday stroll. f 0..1 walk, v 0..3 wardrobe. Faces right; 64 x 120, feet at the bottom. */
function walker(p, f, v) {
  const V = [{ coat: "#5f6f82", hat: "#343a48", skin: "#f0c29a", leg: "#2c3340" }, { coat: "#8a5a44", hat: "#caa36a", skin: "#e8b488", leg: "#4a3328" }, { coat: "#4f6b6a", hat: "#9e2730", skin: "#f0c29a", leg: "#303a3a" }, { coat: "#6a5a7a", hat: "#2c2430", skin: "#e8b488", leg: "#2a2433" }][v % 4];
  const [bx, fx] = f === 0 ? [16, 40] : [26, 32];
  p.box(bx, 92, 12, 26, V.leg, 3); p.box(bx - 2, 112, 20, 8, INK, 3, 0);
  p.box(fx, 92, 12, 26, V.leg, 3); p.box(fx + 2, 112, 20, 8, INK, 3, 0);
  p.volume(p.box(14, 50, 38, 50, V.coat, 10), V.coat, 2); p.box(30, 52, 8, 22, shade(V.coat, 1.18), 0, 3); // coat + a sliver of shirt
  const ahx = f === 0 ? 44 : 40, ay = f === 0 ? 56 : 60; p.oval(ahx, ay, 12, 30, V.coat, 6); p.oval(ahx + 1, ay + 26, 11, 11, V.skin, 3); // swinging arm
  p.oval(20, 22, 32, 32, V.skin); p.box(50, 36, 5, 6, V.skin, 0, 0); p.box(40, 33, 4, 6, INK, 0, 0); // head, nose, eye
  p.volume(p.box(18, 16, 36, 12, V.hat, 5), V.hat, 1); p.box(46, 24, 16, 4, V.hat, 2, 0); // hat + a forward brim
}
const PEDS_ART = {}; // 4 wardrobes x 2 walk frames
for (let v = 0; v < 4; v++) for (let f = 0; f < 2; f++) PEDS_ART[`ped${v}_${f}`] = { w: 64, h: 120, paint: (p) => walker(p, f, v) };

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

export const LEVEL_ART = {
  ...PEDS_ART,
  blockItem: { w: 96, h: 96, paint(p) { block(p, "#ffb52e"); p.poly([[36, 24], [36, 72], [70, 48]], "#ffffff", 4); } },
  blockUsed: { w: 96, h: 96, paint(p) { block(p, "#8d8791"); } },
  brick: { w: 96, h: 96, paint(p) { p.bricks(p.box(0, 0, 96, 96, "#c9483f"), "#c9483f"); for (const y of [0, 78]) { p.box(0, y, 96, 18, "#2c2430"); for (let i = 0; i < 5; i++) p.box(9 + i * 17, y + 6, 8, 7, CREAM, 0, 0); } } },
  coin0: coin(1), coin1: coin(0.68), coin2: coin(0.22), coin3: coin(0.68),
  enemy: frameE("idle", 1),
  enemy_walk0: frameE("walk0", 2),
  enemy_walk1: frameE("walk1", 3),
  enemyFlat: frameE("flat", 4),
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
  vendor: { w: 110, h: 170, paint: (p) => baker(p, 0) },
  vendor1: { w: 110, h: 170, paint: (p) => baker(p, 1) },
  vendor2: { w: 110, h: 170, paint: (p) => baker(p, 2) },
  vendor3: { w: 110, h: 170, paint: (p) => baker(p, 3) },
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
  mailman: { w: 110, h: 170, paint: (p) => postman(p, 0) },
  mailman1: { w: 110, h: 170, paint: (p) => postman(p, 1) },
  mailman2: { w: 110, h: 170, paint: (p) => postman(p, 2) },
  mailman3: { w: 110, h: 170, paint: (p) => postman(p, 3) },
  flyergirl: { w: 110, h: 170, paint: (p) => crier(p, 0) },
  flyergirl1: { w: 110, h: 170, paint: (p) => crier(p, 1) },
  flyergirl2: { w: 110, h: 170, paint: (p) => crier(p, 2) },
  flyergirl3: { w: 110, h: 170, paint: (p) => crier(p, 3) },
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
