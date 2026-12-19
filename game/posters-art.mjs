// Cinema posters, the frame, the static cover, the SAVED stamp and the remote-button icons, painted with the pixel pen.
// Same contract as CHARACTERS: kind -> { w, h, paint(p, o) } in logical units. Every poster leaves the bottom 70 units as an empty
// dark band: the page writes the title there. Homages by archetype only; nothing here copies a real film.
import { INK, shade } from "./pixel-pen.mjs";
import { rng } from "./street.mjs";
import { t } from "./kit/index.mjs";

const RED = "#c8323f", GOLD = "#ffc53d", CREAM = "#f3e9dc", BAND = "#17131c", W = 240, ART_H = 290;

/** A block of colour in logical units, snapped to whole pixels. */
const R = (p, x, y, w, h, c) => p.rect(p.P(x), p.P(y), p.P(x + w) - p.P(x), p.P(y + h) - p.P(y), c);
/** Horizontal bands from top to bottom between y0 and y1. */
const bands = (p, y0, y1, colors, x = 0, w = W) => colors.forEach((c, i) => R(p, x, y0 + ((y1 - y0) * i) / colors.length, w, (y1 - y0) / colors.length + 0.4, c));
const rot = (pts, cx, cy, deg) => { const a = (deg * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a); return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
const stars = (p, r, n, y1) => { for (let i = 0; i < n; i++) { const x = r() * W, y = r() * y1; p.rect(p.P(x), p.P(y), 1, 1, r() < 0.3 ? "#ffe27a" : "#ffffff"); } };
/** Dark title band and the ink border, last. */
const finish = (p, h = 360) => { R(p, 0, ART_H, W, h - ART_H, BAND); R(p, 0, ART_H, W, 3, GOLD); R(p, 0, ART_H + 3, W, 1.5, shade(GOLD, 0.6)); p.box(0, 0, W, h, null, 0, 6); };

/** Kino, the little TV: black set, white screen face, red trim, antennas, white gloves, sneakers. (x, y) is the top left; s scales 36 x 50 units. */
function kino(p, x, y, s = 1, o = {}) {
  const X = (v) => x + v * s, Y = (v) => y + v * s, L = Math.max(2, 3 * s), run = o.run ? 1 : 0;
  for (const [a, b] of [[[12, 11], [6, 0]], [[24, 11], [30, 0]]]) { p.line([[X(a[0]), Y(a[1])], [X(b[0]), Y(b[1])]], INK, L); p.rect(p.P(X(b[0])) - 1, p.P(Y(b[1])) - 1, 2, 2, RED); }
  const lx = run ? [7, 17] : [11, 21], rx = run ? [20, 11] : [22, 24]; // legs
  p.line([[X(14), Y(38)], [X(lx[0] + 2), Y(44)]], INK, L); p.line([[X(23), Y(38)], [X(rx[0] + 2), Y(44)]], INK, L);
  for (const px of [lx[0], rx[0]]) { p.box(X(px - 3), Y(43), 11 * s, 6 * s, "#ffffff", 2 * s, 2 * s); R(p, X(px - 2), Y(47), 9 * s, 1.5 * s, RED); }
  p.line([[X(4), Y(26)], [X(-2), Y(run ? 20 : 33)]], INK, L); p.line([[X(32), Y(26)], [X(run ? 40 : 38), Y(run ? 32 : 20)]], INK, L);
  p.oval(X(-6), Y(run ? 15 : 30), 8 * s, 8 * s, "#ffffff", 2 * s); p.oval(X(run ? 36 : 34), Y(run ? 29 : 16), 8 * s, 8 * s, "#ffffff", 2 * s);
  p.box(X(1), Y(10), 34 * s, 30 * s, "#1a1a20", 8 * s, 3 * s); p.box(X(3), Y(12), 30 * s, 26 * s, RED, 7 * s, 0);
  p.box(X(5), Y(14), 26 * s, 22 * s, o.glow ? "#fff6c4" : "#ffffff", 6 * s, 0);
  for (const ex of [12, 22]) p.oval(X(ex), Y(20), 3.4 * s, 4.4 * s, INK, 0);
  for (const cx of [8.5, 26]) p.oval(X(cx), Y(26), 3.6 * s, 2.6 * s, "#f08a8a", 0);
  p.line([[X(14), Y(29)], [X(18), Y(31)], [X(22), Y(29)]], INK, 2 * s);
}

// --- Regreso al Martes: a clock tower in a storm, lightning on a tiny Kino
function martes(p) {
  const r = rng(11);
  bands(p, 0, 200, ["#1c1640", "#241b52", "#2d2062", "#3a2a74", "#4a3786", "#5d4a98", "#7560a8"]);
  stars(p, r, 30, 70);
  for (const [x, y, w, h] of [[0, 0, 100, 46], [60, 6, 130, 40], [150, 0, 90, 50], [10, 34, 90, 28], [140, 36, 100, 28]]) p.oval(x, y, w, h, "#2a2250", 3);
  for (const [x, y, w, h] of [[0, 2, 80, 28], [120, 2, 120, 28]]) p.oval(x, y, w, h, "#3a3070", 0);
  // tower
  p.poly([[84, 76], [120, 40], [156, 76]], "#6a2f3a", 5); p.box(88, 76, 64, 150, "#8a5a4a", 0, 5); p.bricks(p.box(88, 76, 64, 150, "#8a5a4a", 0, 5), "#8a5a4a");
  p.oval(96, 92, 48, 48, CREAM, 5); p.oval(101, 97, 38, 38, "#fff8ea", 3);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; R(p, 120 + Math.sin(a) * 15 - 0.5, 116 - Math.cos(a) * 15 - 0.5, 1.5, 1.5, INK); }
  p.line([[120, 116], [120, 102]], INK, 4); p.line([[120, 116], [131, 121]], RED, 4);
  p.box(84, 150, 72, 8, "#6a3f33", 0, 3); p.box(100, 170, 14, 30, "#2a2236", 5, 3); p.box(126, 170, 14, 30, "#ffd98a", 5, 3);
  // street, 1950s
  p.box(0, 226, 240, 64, "#2c2638", 0, 0);
  for (const [x, w, h, c] of [[0, 66, 56, "#5a4a6a"], [162, 78, 50, "#4f4466"]]) { const b = p.box(x, 232 - h + 20, w, h, c, 0, 4); for (let i = 0; i < 4; i++) p.box(x + 8 + i * (w / 4.6), 214 - h + 20 + (i % 2) * 2, 9, 12, i % 3 ? "#ffd98a" : "#3a3250", 0, 3); void b; }
  R(p, 0, 262, W, 28, "#3a3445"); R(p, 0, 262, W, 2, "#5a5468"); for (let i = 0; i < 6; i++) R(p, 6 + i * 40, 276, 22, 3, "#ffd98a");
  p.box(20, 244, 64, 22, "#4f9a94", 8, 4); p.box(34, 236, 34, 14, "#4f9a94", 5, 4); p.oval(30, 258, 16, 16, INK, 0); p.oval(60, 258, 16, 16, INK, 0); p.oval(34, 262, 8, 8, CREAM, 0); p.oval(64, 262, 8, 8, CREAM, 0);
  // the strike: from the cloud onto Kino, on the roof
  p.glow(120, 52, 34, "255,230,120", 0.55);
  p.poly([[124, 0], [104, 22], [116, 24], [100, 44], [120, 36], [112, 32], [132, 8], [120, 8]], "#fff3a0", 3);
  p.poly([[124, 0], [112, 22], [120, 22], [110, 40], [122, 30], [118, 28], [128, 8]], "#ffd23a", 0);
  kino(p, 102, 16, 0.8, { glow: true }); sparkles(p, r);
  finish(p);
}
const sparkles = (p, r) => { for (let i = 0; i < 6; i++) { const x = 96 + r() * 48, y = 24 + r() * 40; p.rect(p.P(x), p.P(y), 2, 1, "#fff3a0"); p.rect(p.P(x) + 0, p.P(y) - 1, 1, 3, "#fff3a0"); } };

// --- El Barco Que Sí Flotaba: a liner tilted against an iceberg, under the moon
function barco(p) {
  const r = rng(22);
  bands(p, 0, 190, ["#0c1430", "#101c40", "#16264e", "#1d3260", "#274070"]);
  stars(p, r, 50, 150);
  p.glow(176, 52, 44, "230,240,255", 0.5); p.oval(150, 26, 52, 52, "#f4f0dc", 4); for (const [x, y, d] of [[164, 38, 9], [178, 54, 12], [162, 56, 7]]) p.oval(x, y, d, d, "#d8d2b6", 0);
  // iceberg
  p.poly([[-4, 214], [10, 150], [28, 124], [40, 142], [58, 100], [80, 150], [96, 188], [104, 214]], "#cfe6f4", 5);
  p.poly([[58, 100], [80, 150], [96, 188], [104, 214], [66, 214], [64, 150]], "#8fb4d4", 0); p.poly([[28, 124], [40, 142], [30, 170], [20, 150]], "#ffffff", 0);
  p.line([[58, 100], [64, 150], [66, 214]], INK, 3);
  // sea behind and below the liner
  bands(p, 196, ART_H, ["#1d3a66", "#173058", "#122848", "#0e2038", "#0a182c"]);
  for (let i = 0; i < 22; i++) R(p, r() * 220, 200 + r() * 84, 10 + r() * 16, 1.5, i % 3 ? "#2c5a8a" : "#5f8fc0");
  // the liner in its own frame, then tilted
  const T = (pts) => rot(pts, 130, 190, -13), ship = [];
  const add = (fn) => ship.push(fn);
  add(() => p.poly(T([[40, 196], [212, 196], [226, 168], [214, 210], [60, 218], [48, 212]]), "#16161e", 5));
  add(() => p.poly(T([[40, 196], [212, 196], [226, 168], [216, 182], [42, 186]]), "#8a2530", 0));
  add(() => p.poly(T([[40, 186], [216, 182], [226, 168], [208, 160], [48, 164]]), CREAM, 5));
  for (let i = 0; i < 4; i++) add(() => p.poly(T([[60 + i * 36, 144], [100 + i * 36, 144], [104 + i * 36, 164], [56 + i * 36, 164]]), i % 2 ? "#e8dccb" : "#f0e6d4", 4));
  add(() => p.poly(T([[66, 128], [190, 128], [196, 146], [60, 146]]), CREAM, 4));
  for (const x of [84, 120, 156]) add(() => p.poly(T([[x, 98], [x + 22, 98], [x + 24, 128], [x - 2, 128]]), "#d8463f", 4)), add(() => p.poly(T([[x - 1, 98], [x + 23, 98], [x + 23, 104], [x - 1, 104]]), INK, 0));
  ship.forEach((f) => f());
  for (let i = 0; i < 14; i++) { const [[x, y]] = T([[50 + i * 12, 175]]); p.oval(x - 2, y - 2, 4, 4, i % 4 ? "#ffd98a" : "#3a3250", 0); }
  for (let i = 0; i < 6; i++) { const [[x, y]] = T([[70 + i * 20, 152]]); p.oval(x - 2, y - 2, 5, 5, "#ffd98a", 0); }
  // prow, with Kino at it
  kino(p, 186, 96, 1, {}); 
  // foam
  for (let i = 0; i < 18; i++) { const [[x, y]] = T([[44 + i * 11, 213 + (i % 2) * 3]]); R(p, x, y, 9, 2, "#e6f2fa"); }
  for (let i = 0; i < 6; i++) R(p, 4 + i * 18, 214 + (i % 2) * 4, 12, 2, "#e6f2fa");
  finish(p);
}

// --- Parque Colmillo: a huge head over a broken electric fence
function colmillo(p) {
  const r = rng(33);
  bands(p, 0, 180, ["#d8643a", "#e4803a", "#eea040", "#f4bf55", "#f8d673"]);
  p.oval(24, 40, 40, 40, "#fff0b0", 0); p.glow(44, 60, 30, "255,240,160", 0.35);
  // far jungle
  for (const [x, y, w, h] of [[0, 120, 80, 90], [50, 130, 100, 80], [130, 110, 110, 100], [20, 100, 70, 70]]) p.leaves(p.oval(x, y, w, h, "#2c6a45", 4), "#2c6a45", [0.2, 0.3, 0.5, 0.6, 0.7, 0.2]);
  // the head: neck, skull, jaw with teeth
  p.poly([[110, 290], [120, 200], [150, 150], [200, 120], [240, 130], [240, 290]], "#4f7a3a", 5);
  p.oval(70, 36, 168, 120, "#5d8a42", 5);
  p.poly([[70, 100], [90, 78], [160, 70], [176, 96], [150, 110], [90, 112]], "#5d8a42", 5); // snout
  p.poly([[70, 100], [150, 110], [176, 96], [180, 118], [96, 128]], "#2a1418", 4); // mouth
  for (let i = 0; i < 6; i++) p.poly([[78 + i * 17, 108], [94 + i * 17, 108 + (i % 2) * 2], [87 + i * 17, 132 - (i % 2) * 4]], "#fffbe8", 3); // lower teeth
  p.poly([[66, 104], [180, 120], [178, 150], [100, 162], [66, 140]], "#4a7236", 5);
  for (let i = 0; i < 7; i++) p.poly([[72 + i * 16, 100 + i * 2], [86 + i * 16, 102 + i * 2], [80 + i * 16, 124 + i * 2 - (i % 2) * 5]], "#fffbe8", 3); // upper teeth
  p.oval(134, 50, 34, 24, "#ffd23a", 5); p.oval(148, 52, 8, 20, INK, 0); p.rect(p.P(143), p.P(56), 2, 1, "#ffffff");
  p.line([[118, 44], [150, 38], [176, 52]], INK, 6); // brow
  for (let i = 0; i < 9; i++) p.oval(100 + r() * 130, 60 + r() * 90, 7, 5, "#3f6a2e", 0); // scales
  for (let i = 0; i < 4; i++) p.poly([[160 + i * 14, 40 + i * 2], [166 + i * 14, 24 + i * 2], [172 + i * 14, 40 + i * 2]], "#3f6a2e", 3);
  // foreground jungle
  for (const [x, y, w, h] of [[0, 214, 50, 70], [180, 220, 60, 64]]) p.leaves(p.oval(x, y, w, h, "#1f4f33", 4), "#1f4f33", [0.1, 0.4, 0.5, 0.2, 0.6, 0.8]);
  R(p, 0, 262, W, 28, "#2a4a2c"); for (let i = 0; i < 14; i++) R(p, r() * 230, 264 + r() * 22, 8, 2, "#3f6a3a");
  // the fence, broken: posts, a snapped wire, sparks
  for (const [x, h, tilt] of [[18, 62, 0], [58, 66, 0], [98, 56, 5], [210, 64, 0]]) { p.box(x, 262 - h, 7, h, "#6a6e7a", 1, 3); p.box(x - 5 + tilt, 262 - h - 6, 17, 7, "#ffd23a", 1, 3); }
  for (const y of [208, 224, 240]) { p.line([[20, y], [60, y], [96, y + 3]], "#9a9eaa", 2); p.line([[212, y], [200, y + 6], [186, y + 22]], "#9a9eaa", 2); }
  for (const [x, y] of [[104, 218], [108, 232], [182, 236], [100, 206]]) { p.poly([[x, y - 5], [x + 3, y], [x + 8, y - 2], [x + 4, y + 3], [x + 7, y + 8], [x, y + 4], [x - 6, y + 7], [x - 3, y + 1]], "#fff3a0", 0); }
  kino(p, 112, 228, 1.1, { run: true });
  finish(p);
}

// --- La Mansión de las Trece Puertas: a lit house on a hill, a full moon, Kino lighting the way with his screen
function mansion(p) {
  const r = rng(44);
  bands(p, 0, ART_H, ["#0c0e24", "#121432", "#1a1a40", "#241f4c", "#2e2658", "#3a2f62"]);
  stars(p, r, 40, 120);
  p.glow(120, 76, 66, "255,246,200", 0.5); p.oval(78, 34, 84, 84, "#fff6d0", 5); for (const [x, y, d] of [[96, 50, 12], [124, 78, 16], [108, 96, 9], [136, 52, 8]]) p.oval(x, y, d, d, "#e8dca8", 0);
  p.poly([[0, 210], [50, 170], [120, 156], [190, 168], [240, 206], [240, 290], [0, 290]], "#1a1626", 5); // hill
  // mansion: two wings, tower, steep roofs
  const body = "#2c2538";
  p.poly([[100, 76], [118, 46], [136, 76]], "#3a2f4a", 5); p.box(102, 76, 32, 82, body, 0, 5);
  p.poly([[34, 126], [70, 94], [106, 126]], "#3a2f4a", 5); p.box(40, 126, 62, 40, body, 0, 5);
  p.poly([[132, 126], [168, 94], [204, 126]], "#3a2f4a", 5); p.box(138, 126, 62, 40, body, 0, 5);
  p.box(100, 120, 40, 46, "#342b42", 0, 5); p.poly([[92, 122], [120, 100], [148, 122]], "#3a2f4a", 5);
  const win = (x, y, w, h) => { const on = r() < 0.72; p.box(x, y, w, h, on ? "#ffd98a" : "#16121e", 3, 3); if (on) { R(p, x + w / 2 - 0.5, y, 1.2, h, "#7a5a3a"); } };
  for (const [x, y] of [[108, 84], [122, 84], [108, 104], [122, 104], [114, 124]]) win(x, y, 9, 14);
  for (let i = 0; i < 3; i++) { win(46 + i * 18, 134, 10, 16); win(144 + i * 18, 134, 10, 16); }
  win(64, 106, 10, 12); win(162, 106, 10, 12);
  p.box(112, 142, 16, 24, "#7a3a33", 6, 4); // door
  for (let i = 0; i < 13; i++) R(p, 36 + i * 14, 168, 5, 1.5, "#ffd98a"); // thirteen small door lights
  // bare tree and bats
  p.line([[200, 230], [204, 190], [194, 168], [206, 176], [214, 160]], INK, 7); p.line([[204, 190], [220, 184]], INK, 5); p.line([[194, 168], [186, 156]], INK, 4);
  for (const [x, y] of [[40, 56], [180, 36], [196, 66]]) p.poly([[x, y], [x + 6, y - 5], [x + 10, y + 1], [x + 14, y - 5], [x + 20, y]], INK, 3);
  // path, fence and Kino with a beam
  p.poly([[116, 166], [124, 166], [170, 292], [60, 292]], "#4a4258", 0); p.poly([[118, 166], [122, 166], [124, 292], [116, 292]], "#5a5068", 0);
  p.poly([[100, 252], [4, 218], [4, 276]], "rgba(255,246,190,0.34)", 0);
  p.poly([[100, 252], [20, 232], [20, 268]], "rgba(255,246,190,0.3)", 0);
  p.glow(104, 252, 26, "255,246,190", 0.4);
  kino(p, 90, 226, 1.3, { glow: true });
  for (let i = 0; i < 6; i++) { p.line([[10 + i * 14, 282], [10 + i * 14, 268]], INK, 3); } p.line([[10, 272], [92, 272]], INK, 3);
  finish(p);
}

// --- The gold frame a poster sits in, 280 x 400, the poster at (20, 20)
function frame(p) {
  p.box(0, 0, 280, 400, "#a8741f", 14, 6); p.box(6, 6, 268, 388, GOLD, 10, 0); p.box(14, 14, 252, 372, "#8a5a14", 4, 0);
  R(p, 20, 20, 240, 360, "#0b0910");
  const bulb = (x, y, on) => { p.glow(x, y, on ? 7 : 0.1, "255,230,140", 0.35); p.oval(x - 3.5, y - 3.5, 7, 7, on ? "#fff6c4" : "#e8c880", 3); };
  for (let i = 0; i < 12; i++) for (const y of [10, 390]) bulb(14 + i * 22, y, i % 2 === (y > 200 ? 1 : 0));
  for (let j = 1; j < 17; j++) for (const x of [10, 270]) bulb(x, 10 + j * 22.2, j % 2 === (x > 100 ? 0 : 1));
}

// --- Grey TV static for a film that is not out yet
function cover(p, o) {
  const r = rng(o?.seed ?? 1, 7), tones = ["#34363c", "#4a4c54", "#62656e", "#7d808a", "#9a9da6", "#b8bbc4", "#e4e6ec"];
  const w = p.P(240), h = p.P(360);
  for (let y = 0; y < h; y++) { const band = (y % 31) < 2, dim = band ? 0.62 : 1; for (let x = 0; x < w; x++) p.rect(x, y, 1, 1, shade(tones[Math.floor(r() * tones.length)], dim)); }
  const ox = Math.floor(r() * 30); p.rect(0, Math.round(h * 0.4) + ox, w, 3, "rgba(255,255,255,0.28)");
  p.box(0, 0, 240, 360, null, 0, 6);
}

// --- «¡SALVADA!»: a red rubber stamp, a little skewed
function stamp(p) {
  const skew = (pts) => pts.map(([x, y]) => [x, y + (x - 100) * 0.05]);
  p.poly(skew([[4, 14], [196, 10], [196, 78], [4, 82]]), "#9a2230", 4); p.poly(skew([[8, 12], [192, 8], [192, 76], [8, 80]]), RED, 0);
  p.line(skew([[14, 20], [186, 16], [186, 70], [14, 74], [14, 20]]), CREAM, 3);
  p.line(skew([[18, 24], [182, 21], [182, 66], [18, 69], [18, 24]]), "#e6a0a0", 2);
  p.text(t({ es: "¡SALVADA!", en: "SAVED!" }), 100, 46, 40, 150, CREAM);
}

// --- Remote-button icons, 72 x 72
const key = (p, glyph) => { p.box(3, 3, 66, 66, "#d6d2da", 16, 5); p.box(7, 5, 58, 58, "#3a3642", 13, 0); R(p, 14, 9, 44, 2, "#5a5666"); glyph(p); };
const tri = (p, x, y, w, h, dir, c) => p.poly(dir < 0 ? [[x + w, y], [x, y + h / 2], [x + w, y + h]] : [[x, y], [x + w, y + h / 2], [x, y + h]], c, 4);
const icons = {
  iconRewind: (p) => key(p, () => { tri(p, 12, 22, 24, 28, -1, RED); tri(p, 34, 22, 24, 28, -1, RED); }),
  iconPause: (p) => key(p, () => { p.box(18, 20, 12, 32, "#6fc3ff", 3, 4); p.box(42, 20, 12, 32, "#6fc3ff", 3, 4); }),
  iconForward: (p) => key(p, () => { tri(p, 14, 22, 24, 28, 1, "#7ad36a"); tri(p, 36, 22, 24, 28, 1, "#7ad36a"); }),
  iconProjector: (p) => key(p, () => {
    p.poly([[38, 38], [64, 18], [64, 58]], "rgba(255,230,140,0.55)", 0); p.glow(28, 36, 20, "255,230,140", 0.5);
    p.oval(14, 22, 26, 28, "#fff3a0", 4); p.box(22, 48, 10, 8, "#9a9eaa", 2, 3); p.line([[22, 52], [32, 52]], INK, 2); p.line([[22, 42], [26, 30], [30, 42]], "#e0a020", 2);
  }),
};

export const POSTERS = {
  posterMartes: { w: 240, h: 360, paint: martes },
  posterBarco: { w: 240, h: 360, paint: barco },
  posterColmillo: { w: 240, h: 360, paint: colmillo },
  posterMansion: { w: 240, h: 360, paint: mansion },
  posterFrame: { w: 280, h: 400, paint: frame },
  staticCover: { w: 240, h: 360, paint: cover },
  stampSaved: { w: 200, h: 90, paint: stamp },
  ...Object.fromEntries(Object.entries(icons).map(([k, f]) => [k, { w: 72, h: 72, paint: f }])),
};
