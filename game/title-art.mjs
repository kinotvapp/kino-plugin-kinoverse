// The title screen, painted with the pixel pen: a cosy living room at night where Kino watches a big old TV from the sofa (seen from
// behind), plus the pieces that make the room the menu (poster, door, video-store shelf). Same contract as CHARACTERS:
// kind -> { w, h, paint(p, o) } in logical units; livingRoom fills whatever o.w the page gives. The rects the page draws into are exported.
import { INK, shade } from "./pixel-pen.mjs";
import { rng } from "./street.mjs";
import { t } from "./kit/index.mjs";

const RED = "#c8323f", GOLD = "#ffc53d", CREAM = "#f3e9dc", GLOW = "#ffd98a", BRASS = "#d9b45a";
/** Rects (logical units, inside each piece) the page draws on or writes in. */
export const TV_SCREEN = { x: 50, y: 180, w: 460, h: 340 };
export const TV_KNOBS = [{ x: 600, y: 260, r: 44 }, { x: 600, y: 400, r: 44 }];
export const POSTER_TEXT = { x: 10, y: 300, w: 240, h: 50 };
export const DOOR_SIGN = { x: 40, y: 10, w: 180, h: 40 };
export const SHELF_BAND = { x: 20, y: 6, w: 480, h: 40 };
export const SHELF_SLOTS = [66, 214].flatMap((y) => [33, 126, 220, 313, 406].map((x) => ({ x, y, w: 80, h: 112 })));
export const DVD_COVER = { x: 6, y: 18, w: 68, h: 88 };

const R = (p, x, y, w, h, c) => p.rect(p.P(x), p.P(y), p.P(x + w) - p.P(x), p.P(y + h) - p.P(y), c);
const rot = (pts, cx, cy, deg) => { const a = (deg * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a); return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
const ring = (p, cx, cy, rx, ry, n, fn) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; fn(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, a, i); } };
const bands = (p, y0, y1, colors, x, w) => colors.forEach((c, i) => R(p, x, y0 + ((y1 - y0) * i) / colors.length, w, (y1 - y0) / colors.length + 0.4, c));

// --- The room
function livingRoom(p, o) {
  const W = o.w ?? 1920, r = rng(5), WALL = "#2b2457", WALL2 = "#322a63";
  R(p, 0, 0, W, 520, WALL);
  for (let x = 0; x < W; x += 96) R(p, x, 0, 48, 520, WALL2);
  for (let y = 24, row = 0; y < 510; y += 64, row++) for (let x = (row % 2) * 48 + 24; x < W; x += 96) {
    R(p, x - 1.5, y - 7, 3, 14, "#4a3f82"); R(p, x - 7, y - 1.5, 14, 3, "#4a3f82"); R(p, x - 1.5, y - 1.5, 3, 3, "#7a6bb0");
  }
  R(p, 0, 0, W, 40, "rgba(0,0,0,0.18)"); R(p, 0, 40, W, 14, "rgba(0,0,0,0.09)"); // the ceiling's shade
  // dado: a darker panelled strip under a chair rail
  R(p, 0, 526, W, 82, "#231d49"); for (let x = 20; x < W - 40; x += 120) { p.box(x, 540, 90, 56, "#2a2356", 0, 4); R(p, x + 2, 542, 86, 2, "#40367a"); }
  R(p, 0, 514, W, 12, "#6b4a3a"); R(p, 0, 514, W, 3, "#9a6e55"); R(p, 0, 524, W, 3, "#3a281f");
  // skirting board
  R(p, 0, 606, W, 38, "#a99a82"); R(p, 0, 606, W, 4, "#cdbfa5"); R(p, 0, 640, W, 4, "#5c5040");
  // floor
  R(p, 0, 644, W, 220, "#6b4428");
  for (let y = 644, row = 0; y < 864; y += 28, row++) {
    R(p, 0, y, W, 2.5, "#4a2d19"); R(p, 0, y + 2.5, W, 1.5, "#7d5232");
    for (let x = (row * 173) % 260; x < W; x += 260 + (row % 3) * 40) R(p, x, y, 2.5, 28, "#4a2d19");
    for (let k = 0; k < 7; k++) R(p, r() * W, y + 6 + r() * 16, 20 + r() * 40, 1.5, r() < 0.5 ? "#7b4f2f" : "#5d3a22");
  }
  R(p, 0, 644, W, 12, "rgba(0,0,0,0.3)"); R(p, 0, 656, W, 10, "rgba(0,0,0,0.14)");
  // moonlight through the window falls on the floor
  p.poly([[110, 650], [330, 650], [520, 864], [200, 864]], "rgba(190,205,255,0.10)", 0); p.poly([[150, 650], [250, 650], [380, 864], [300, 864]], "rgba(190,205,255,0.07)", 0);

  // the window, on the left third
  const wx = 110, wy = 80, ww = 420, wh = 390;
  p.box(wx - 16, wy - 16, ww + 32, wh + 32, "#cdbd9c", 6, 5);
  const sky = ["#0b0f2c", "#10163a", "#171f4a", "#202a5a", "#2c3870", "#3a4888"], gh = wh / sky.length;
  sky.forEach((c, i) => R(p, wx, wy + i * gh, ww, gh + 1, c));
  for (let i = 0; i < 26; i++) R(p, wx + 6 + r() * (ww - 12), wy + 6 + r() * 200, 3, 3, r() < 0.3 ? "#ffe27a" : "#dfe6ff");
  p.glow(wx + 300, wy + 100, 80, "230,235,255", 0.5);
  p.oval(wx + 258, wy + 58, 84, 84, "#f4f0dc", 4); for (const [x, y, d] of [[282, 82, 16], [310, 104, 22], [276, 112, 12], [318, 70, 10]]) p.oval(wx + x, wy + y, d, d, "#d3ceb0", 0);
  R(p, wx + 262, wy + 66, 10, 40, "rgba(255,255,255,0.35)");
  let bx = wx;
  for (let i = 0; bx < wx + ww; i++) {
    const bw = 40 + Math.floor(r() * 4) * 12, bh = 60 + Math.floor(r() * 7) * 24, c = ["#161a3a", "#1b2046", "#12162f"][i % 3], top = wy + wh - bh, w = Math.min(bw, wx + ww - bx);
    R(p, bx, top, w, bh, c); R(p, bx, top, w, 3, "#2a3166");
    for (let yy = top + 12; yy < wy + wh - 10; yy += 20) for (let xx = bx + 8; xx < bx + w - 8; xx += 16) if (r() < 0.42) R(p, xx, yy, 7, 9, r() < 0.8 ? GLOW : "#9fd4ff");
    bx += bw + 6;
  }
  R(p, wx + ww / 2 - 4, wy, 8, wh, "#cdbd9c"); R(p, wx, wy + wh / 2 - 4, ww, 8, "#cdbd9c");
  R(p, wx + ww / 2 - 4, wy, 2.5, wh, "#efe3c8"); R(p, wx, wy + wh / 2 - 4, ww, 2.5, "#efe3c8");
  p.box(wx - 36, wy + wh + 14, ww + 72, 22, "#d8c9a8", 4, 5); R(p, wx - 32, wy + wh + 16, ww + 64, 3, "#f1e6cb");
  // curtains and the rod
  const cur = "#8a2c44", curD = "#5e1d31";
  for (const [x0, s] of [[wx - 60, 1], [wx + ww + 60, -1]]) {
    const edge = (d) => x0 + s * d;
    p.poly([[edge(0), wy - 6], [edge(96), wy - 6], [edge(78), wy + 130], [edge(54), wy + 250], [edge(84), wy + wh + 10], [edge(0), wy + wh + 10]], cur, 5);
    for (let k = 1; k < 5; k++) p.line([[edge(k * 17), wy], [edge(k * 14 + 4), wy + wh]], k % 2 ? curD : shade(cur, 1.18), 4);
    p.line([[edge(8), wy + 250], [edge(62), wy + 238]], "#e0c27a", 8); p.oval(edge(40) - 5, wy + 232, 10, 12, "#e0c27a", 3);
  }
  R(p, wx - 78, wy - 22, ww + 156, 8, "#6b4a3a"); R(p, wx - 78, wy - 22, ww + 156, 2.5, "#9a6e55");
  for (const x of [wx - 90, wx + ww + 70]) p.oval(x, wy - 28, 20, 20, BRASS, 4);

  // a small framed picture on the wall, right of the poster
  p.box(1700, 130, 150, 128, "#7a5236", 4, 5); p.box(1712, 142, 126, 104, "#15204a", 0, 4);
  R(p, 1714, 144, 122, 50, "#3d5aa0"); R(p, 1714, 194, 122, 50, "#2c6a5a");
  p.oval(1788, 154, 28, 28, "#ffd23a", 3); p.poly([[1714, 202], [1750, 170], [1786, 202], [1810, 184], [1836, 202], [1836, 244], [1714, 244]], "#1f5a4a", 0);

  // the round rug, around x = W * 0.42
  const cx = W * 0.42, cy = 770;
  ring(p, cx, cy, 480, 92, 90, (x, y, a, i) => { R(p, x + Math.cos(a) * 2, y + Math.sin(a) * 2, 5, 14 + (i % 2) * 6, "#d9c7a0"); });
  p.oval(cx - 470, cy - 88, 940, 176, "#7a2a38", 5); p.oval(cx - 440, cy - 82, 880, 164, "#e8d4a0", 0); p.oval(cx - 424, cy - 76, 848, 152, "#1f5a66", 0);
  p.oval(cx - 330, cy - 60, 660, 120, "#c8323f", 0); p.oval(cx - 316, cy - 54, 632, 108, "#f3e9dc", 0); p.oval(cx - 290, cy - 48, 580, 96, "#2c7886", 0);
  ring(p, cx, cy, 380, 66, 32, (x, y, a, i) => { R(p, x - 4, y - 4, 8, 8, i % 2 ? GOLD : "#f08a8a"); });
  ring(p, cx, cy, 200, 34, 14, (x, y, a, i) => { R(p, x - 5, y - 5, 10, 10, i % 2 ? CREAM : RED); });
  R(p, cx - 4, cy - 4, 8, 8, GOLD);
}

// --- The big 1950s console TV: the page draws the menu inside TV_SCREEN
function tvSet(p) {
  const s = TV_SCREEN, WD = "#8a5230";
  for (const x of [58, 596]) p.poly([[x - 10, 536], [x + 34, 536], [x + 28 + (x > 300 ? 8 : -8), 560], [x - 4 + (x > 300 ? 8 : -8), 560]], "#4a2f1c", 4);
  // rabbit ears
  for (const [tx, ty] of [[205, 14], [402, 24]]) { p.line([[302, 114], [tx, ty]], INK, 8); p.line([[302, 114], [tx, ty]], "#cfc6b0", 4); p.oval(tx - 8, ty - 8, 16, 16, "#cfc6b0", 4); }
  p.oval(262, 106, 80, 28, "#2b2b34", 4); R(p, 272, 109, 50, 3, "#5a5a6a");
  // cabinet
  const body = p.box(14, 126, 672, 416, WD, 36, 6);
  p.planks(body, WD); p.volume(body, WD, 7);
  p.box(24, 134, 652, 12, "rgba(255,230,190,0.18)", 6, 0);
  // bezel and screen
  p.box(s.x - 18, s.y - 16, s.w + 36, s.h + 32, "#3a2414", 30, 5); p.line([[s.x - 10, s.y + 8], [s.x - 10, s.y + s.h - 8]], BRASS, 4);
  p.box(s.x - 8, s.y - 8, s.w + 16, s.h + 16, "#1a1214", 26, 4);
  p.box(s.x, s.y, s.w, s.h, "#06080c", 22, 0);
  p.poly([[s.x + 18, s.y + 12], [s.x + 150, s.y + 12], [s.x + 60, s.y + 132], [s.x + 14, s.y + 132]], "rgba(255,255,255,0.06)", 0);
  p.poly([[s.x + 30, s.y + 20], [s.x + 62, s.y + 20], [s.x + 24, s.y + 70]], "rgba(255,255,255,0.10)", 0);
  R(p, s.x + s.w - 38, s.y + s.h - 26, 10, 3, "rgba(255,255,255,0.25)");
  p.box(300, 528, 60, 9, BRASS, 4, 3);
  // side control panel
  p.box(540, 152, 128, 380, "#3a2414", 22, 5); p.box(550, 162, 108, 360, "#241810", 16, 4); p.line([[546, 170], [546, 520]], BRASS, 4);
  p.oval(590, 172, 20, 20, RED, 4); R(p, 596, 176, 5, 5, "#ff9a9a");
  p.text(t({ es: "CANAL", en: "CHANNEL" }), 600, 214, 22, 100, CREAM); p.text(t({ es: "VOL", en: "VOL" }), 600, 342, 22, 100, CREAM);
  TV_KNOBS.forEach((k, i) => {
    p.oval(k.x - k.r - 6, k.y - k.r - 6, 2 * k.r + 12, 2 * k.r + 12, "#1a1214", 4);
    if (!i) ring(p, k.x, k.y, k.r + 1, k.r + 1, 12, (x, y, a) => p.line([[k.x + Math.cos(a) * (k.r + 1), k.y + Math.sin(a) * (k.r + 1)], [k.x + Math.cos(a) * (k.r + 11), k.y + Math.sin(a) * (k.r + 11)]], CREAM, 6));
    const face = i ? "#2a1c14" : "#e8dcc4", o = p.oval(k.x - k.r, k.y - k.r, 2 * k.r, 2 * k.r, face, 6); p.volume(o, face, 4);
    p.oval(k.x - k.r + 14, k.y - k.r + 14, 2 * k.r - 28, 2 * k.r - 28, i ? "#3a281c" : "#d4c6a8", 4);
    const a = i ? 0.7 : -1.1; p.line([[k.x, k.y], [k.x + Math.cos(a) * (k.r - 10), k.y + Math.sin(a) * (k.r - 10)]], INK, 10);
    p.oval(k.x - 7, k.y - 7, 14, 14, BRASS, 3);
  });
  // speaker grille
  p.box(558, 456, 84, 64, "#120c0a", 8, 4); for (let y = 464; y < 514; y += 8) p.line([[566, y], [634, y]], "#5a4030", 4);
}

// --- The 1950s sofa, seen from behind
function sofa(p) {
  const S = "#d49a30", D = shade(S, 0.8);
  for (const x of [38, 498]) p.poly([[x, 238], [x + 24, 238], [x + 20, 260], [x + 4, 260]], "#4a2f1c", 4);
  p.box(14, 188, 532, 56, D, 10, 5);
  const back = p.box(30, 30, 500, 172, S, 40, 5); p.volume(back, S, 7);
  p.box(44, 40, 472, 10, "rgba(255,240,200,0.28)", 5, 0);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 7 - (j % 2); i++) {
    const x = 90 + i * 66 + (j % 2) * 33, y = 84 + j * 36;
    p.line([[x, y], [x + 33, y + 36]], D, 4); p.line([[x, y], [x - 33, y + 36]], D, 4);
  }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 7 - (j % 2); i++) p.oval(90 + i * 66 + (j % 2) * 33 - 6, 84 + j * 36 - 6, 12, 12, shade(S, 0.62), 3);
  for (const x of [0, 494]) { const arm = p.box(x, 66, 66, 170, S, 30, 5); p.volume(arm, S, 6); p.box(x + 8, 72, 50, 10, "rgba(255,240,200,0.28)", 5, 0); }
}

// --- Kino from behind: the back of a small black TV with two red-tipped antennas, gloves on the sofa back, head tilted towards the big TV.
// Draw it BEFORE the sofa so the sofa back covers everything below y ~150.
function kinoBackPaint(p, bent) {
  const T = (pts) => rot(pts, 105, 176, 6), P2 = (x, y) => T([[x, y]])[0];
  const ants = [bent ? [[78, 62], [66, 38], [34, 40], [30, 18]] : [[78, 62], [60, 14]], bent ? [[132, 62], [140, 36], [172, 42], [178, 18]] : [[132, 62], [154, 12]]];
  for (const a of ants) { p.line(T(a), INK, 8); const [x, y] = P2(...a[a.length - 1]); p.oval(x - 7, y - 7, 14, 14, RED, 4); }
  p.line(T([[112, 170], [124, 192], [100, 208], [112, 226]]), INK, 9); p.line(T([[112, 170], [124, 192], [100, 208], [112, 226]]), "#4a4a56", 4);
  for (const [sx, gx] of [[42, 14], [168, 178]]) {
    p.line(T([[sx, 124], [gx + 12, 144]]), INK, 14); p.line(T([[sx, 124], [gx + 12, 144]]), "#3a3a44", 6);
    const [x, y] = P2(gx + 12, 150); p.oval(x - 13, y - 12, 26, 24, "#ffffff", 4); p.line([[x - 6, y - 4], [x + 6, y - 4]], "#cfd0d8", 3);
  }
  const shell = (m) => T([[56 + m, 56 + m], [154 - m, 56 + m], [170 - m, 72 + m], [170 - m, 160 - m], [154 - m, 176 - m], [56 + m, 176 - m], [40 + m, 160 - m], [40 + m, 72 + m]]);
  p.poly(shell(0), RED, 5); p.poly(shell(7), "#2a2a33", 4);
  const tube = p.poly(T([[58, 76], [152, 76], [158, 88], [158, 148], [150, 164], [60, 164], [52, 148], [52, 88]]), "#34343f", 4); p.volume(tube, "#34343f", 4);
  for (let y = 112; y <= 152; y += 8) p.line(T([[66, y], [144, y]]), "#14141a", 4);
  for (const [dx, c] of [[70, RED], [90, GOLD]]) { const [x, y] = P2(dx, 90); p.oval(x - 5, y - 5, 10, 10, c, 3); }
  p.poly(T([[118, 82], [146, 82], [146, 100], [118, 100]]), "#cfd0d8", 3);
  p.poly(T([[56, 52], [154, 52], [150, 60], [60, 60]]), "rgba(255,255,255,0.12)", 0);
}
const kinoBack = (p) => kinoBackPaint(p, false), kinoBack2 = (p) => kinoBackPaint(p, true);

// --- The same sofa in profile, from its left end, seat facing RIGHT (towards the TV). Seat cushion top is at y = SOFA_SIDE_SEAT.
export const SOFA_SIDE_SEAT = 134;
function sofaSide(p) {
  const S = "#d49a30", D = shade(S, 0.8), DK = shade(S, 0.62);
  for (const x of [30, 318]) p.poly([[x, 226], [x + 24, 226], [x + 20, 248], [x + 4, 248]], "#4a2f1c", 4);
  p.box(8, 178, 340, 52, D, 10, 5); // base
  const back = p.box(8, 20, 104, 200, S, 36, 5); p.volume(back, S, 6); // tall back cushion
  p.box(18, 28, 14, 170, "rgba(255,240,200,0.22)", 6, 0);
  for (let j = 0; j < 5; j++) { const y = 56 + j * 36; p.line([[48, y], [78, y + 18]], D, 4); p.line([[78, y + 18], [48, y + 36]], D, 4); p.oval(42, y - 6, 12, 12, DK, 3); }
  const seat = p.box(96, SOFA_SIDE_SEAT, 252, 56, S, 20, 5); p.volume(seat, S, 6); // seat cushion
  p.box(106, SOFA_SIDE_SEAT + 4, 232, 7, "rgba(255,240,200,0.3)", 3, 0);
  const arm = p.box(60, 172, 262, 58, S, 24, 5); p.volume(arm, S, 6); // near armrest, a rolled arm
  p.box(70, 178, 236, 8, "rgba(255,240,200,0.3)", 4, 0);
  p.oval(290, 166, 52, 66, S, 5); p.oval(302, 182, 28, 36, D, 4); p.oval(312, 196, 8, 8, DK, 2); // the scroll at its front end
  for (let i = 0; i < 5; i++) p.oval(90 + i * 40, 204, 10, 10, DK, 3);
  for (let i = 0; i < 4; i++) { p.line([[110 + i * 40, 204], [130 + i * 40, 212]], D, 3); p.line([[110 + i * 40, 222], [130 + i * 40, 212]], D, 3); }
}

// --- Kino sitting in profile, facing RIGHT. Seat contact (bottom of his body) is around x = 66, y = 172; his sneakers dangle past the knees.
function kinoSitPaint(p, mode) {
  const GL = "#ffffff", SCR = "#dcecff", WH = "rgba(170,205,255,0.35)", leg = (x0, y0, x1, y1, c) => { p.line([[x0, y0], [x1, y1]], INK, 14); p.line([[x0, y0], [x1, y1]], c, 7); };
  // far leg (behind), then near leg
  leg(80, 160, 160, 164, "#4a4a58"); leg(160, 164, 158, 196, "#4a4a58");
  p.box(148, 192, 34, 15, "#cfd0d8", 5, 3); R(p, 150, 204, 32, 3, shade(RED, 0.8));
  leg(70, 170, 176, 174, "#6a6a7a"); leg(176, 174, 174, 204, "#6a6a7a");
  p.box(164, 202, 36, 15, GL, 5, 3); R(p, 166, 214, 34, 3, RED); R(p, 190, 204, 6, 4, WH);
  // antennas, tilting a little towards the TV
  const ant = [[[62, 64], [76, 16]], mode === "twitch" ? [[96, 62], [100, 44], [126, 40], [120, 18]] : [[96, 62], [122, 18]]];
  for (const a of ant) { p.line(a, INK, 8); const [x, y] = a[a.length - 1]; p.oval(x - 7, y - 7, 14, 14, RED, 4); }
  // body in profile: dark side panel behind, the lit screen at the front
  p.poly([[22, 62], [128, 62], [150, 80], [150, 154], [128, 172], [22, 172]], RED, 5); p.poly([[29, 69], [124, 69], [141, 83], [141, 151], [124, 165], [29, 165]], "#2a2a33", 4);
  const side = p.poly([[32, 76], [110, 76], [110, 158], [32, 158]], "#34343f", 4); p.volume(side, "#34343f", 4);
  for (let y = 98; y <= 146; y += 8) p.line([[40, y], [102, y]], "#14141a", 4);
  p.oval(42, 80, 10, 10, RED, 3); p.oval(60, 80, 10, 10, GOLD, 3);
  const scr = p.poly([[114, 76], [130, 76], [142, 88], [142, 148], [130, 160], [114, 160]], SCR, 4);
  p.poly([[114, 76], [130, 76], [142, 88], [142, 148], [130, 160], [114, 160]], "rgba(120,170,255,0.30)", 0); p.line([[116, 80], [116, 156]], "rgba(255,255,255,0.7)", 3);
  // face: happy eyes and a smile, cheek blush
  if (mode === "blink") { p.line([[122, 104], [132, 104]], INK, 5); p.line([[136, 104], [142, 104]], INK, 5); }
  else { p.oval(120, 92, 11, 18, INK, 0); p.oval(123, 94, 4, 5, "#ffffff", 0); p.oval(134, 92, 8, 18, INK, 0); p.oval(136, 94, 3, 5, "#ffffff", 0); }
  p.poly([[118, 122], [140, 122], [134, 136], [124, 136]], INK, 0); R(p, 124, 130, 10, 5, "#ff7a8a"); p.oval(116, 114, 10, 6, "rgba(255,140,160,0.7)", 0);
  // glove resting on the lap: shoulder, forearm, white glove
  p.line([[84, 120], [112, 150], [128, 158]], INK, 13); p.line([[84, 120], [112, 150], [128, 158]], "#3a3a44", 6);
  p.oval(118, 148, 26, 22, GL, 4); p.line([[124, 154], [136, 154]], "#cfd0d8", 3);
  R(p, 24, 64, 100, 2.5, "rgba(255,255,255,0.12)");
}
const kinoSit = (p) => kinoSitPaint(p, "idle"), kinoSit2 = (p) => kinoSitPaint(p, "twitch"), kinoSit3 = (p) => kinoSitPaint(p, "blink");

// --- Floor lamp with a fringed shade; lit, or switched off (no halo, dull colours)
function floorLampPaint(p, on) {
  const B = on ? BRASS : shade(BRASS, 0.6), SH = on ? ["#ffd98a", "#fff0b8", "#e8b55a", "#e0a040", "#a8742a"] : ["#8a7a62", "#a39880", "#5e5240", "#6a5a3a", "#4a3c24"];
  if (on) p.glow(75, 96, 70, "255,200,110", 0.5);
  for (const x of [22, 75, 128]) { p.line([[75, 470], [x, 546]], INK, 8); p.line([[75, 470], [x, 546]], B, 4); }
  p.line([[75, 150], [75, 500]], INK, 9); p.line([[75, 150], [75, 500]], B, 4);
  p.oval(65, 296, 20, 14, B, 4);
  p.poly([[44, 40], [106, 40], [138, 152], [12, 152]], SH[0], 5);
  p.poly([[48, 46], [76, 46], [64, 148], [22, 148]], SH[1], 0); p.poly([[96, 46], [104, 46], [134, 148], [118, 148]], SH[2], 0);
  p.line([[26, 100], [124, 100]], SH[2], 4);
  p.oval(66, 34, 18, 10, B, 3);
  for (let x = 16; x <= 134; x += 9) p.line([[x, 152], [x - 1, 168 + (x % 2) * 3]], SH[3], 4);
  p.line([[12, 154], [138, 154]], SH[4], 4);
}
const floorLamp = (p) => floorLampPaint(p, true), floorLampOff = (p) => floorLampPaint(p, false);

// --- A potted snake plant
function plant(p) {
  for (const [tx, ty, c] of [[24, 40, "#2f6a3a"], [136, 52, "#2f6a3a"], [46, 6, "#3a8048"], [112, 14, "#3a8048"], [80, 2, "#4a9a56"], [64, 30, "#2a5a34"], [100, 36, "#2a5a34"]]) {
    const bx = 80 + (tx - 80) * 0.12, by = 200, mx = (bx + tx) / 2, my = (by + ty) / 2, nx = ty - by, ny = -(tx - bx), len = Math.hypot(nx, ny);
    const ox = (nx / len) * 13, oy = (ny / len) * 13, qx = (nx / len) * 7, qy = (ny / len) * 7;
    p.poly([[bx - qx, by - qy], [mx - ox, my - oy], [tx, ty], [mx + ox, my + oy], [bx + qx, by + qy]], c, 5);
    p.line([[bx, by - 8], [(bx + tx) / 2 + (tx - bx) * 0.2, (by + ty) / 2], [tx, ty + 10]], shade(c, 1.35), 3);
  }
  const pot = p.poly([[30, 186], [130, 186], [118, 276], [42, 276]], "#b8623a", 5); p.volume(pot, "#b8623a", 6);
  p.box(24, 176, 112, 22, "#c8724a", 5, 5); R(p, 30, 180, 100, 3, "#e08a5c");
  p.poly([[44, 224], [116, 224], [114, 238], [46, 238]], "#8a4326", 0);
}

// --- A small sleeping cat, curled up
function cat(p) {
  const F = "#c9824a", FD = "#8e5428";
  p.oval(6, 18, 118, 52, F, 5); for (const x of [28, 56, 84]) p.line([[x, 30], [x + 12, 24]], FD, 6);
  p.line([[110, 56], [132, 52], [138, 36]], INK, 14); p.line([[110, 56], [132, 52], [138, 36]], F, 8);
  p.oval(2, 38, 50, 28, "#e6a874", 4);
  p.poly([[10, 28], [14, 8], [28, 20]], F, 4); p.poly([[34, 20], [48, 6], [54, 28]], F, 4); p.poly([[14, 24], [16, 14], [24, 22]], "#f0a8a0", 0);
  p.oval(8, 18, 54, 44, F, 5); p.line([[18, 40], [28, 44], [36, 40]], INK, 4); p.line([[40, 40], [48, 44], [56, 40]], INK, 4); R(p, 34, 48, 6, 3, "#f08a8a");
  p.line([[76, 8], [86, 8], [76, 18], [86, 18]], "#cfd8ff", 4);
}

// --- The logo: chunky pixel letters on a red and cream marquee. Cells are whole pixels, so it stays crisp on any screen.
const FONT = {
  K: "10001100101010011000101001001010001", I: "11111001000010000100001000010011111", N: "10001110011010110101100111000110001",
  O: "01110100011000110001100011000101110", V: "10001100011000110001100010101001000", E: "11111100001000011110100001000011111",
  R: "11110100011000111110101001001010001", S: "01111100001000001110000010000111110",
};
const letters = (p, rows, x0, y0, k, word, fg, sh) => {
  const cells = [];
  [...word].forEach((ch, n) => rows[ch].split("").forEach((v, i) => { if (v === "1") cells.push([x0 + (n * 6 + (i % 5)) * k, y0 + Math.floor(i / 5) * k]); }));
  for (const [x, y] of cells) p.rect(x - 1, y - 1, k + 3, k + 3, INK);
  for (const [x, y] of cells) p.rect(x + 1, y + 1, k, k, sh);
  for (const [x, y] of cells) p.rect(x, y, k, k, fg);
};
function logo(p) {
  const wpx = p.P(420), hpx = p.P(120);
  p.box(0, 0, 420, 120, RED, 18, 5); p.box(8, 8, 404, 104, CREAM, 12, 4); p.box(16, 16, 388, 88, "#1a1018", 8, 4);
  for (let i = 0; i < 16; i++) for (const y of [3, 111]) p.oval(20 + i * 24.5, y, 7, 7, i % 2 ? GOLD : "#fff6c4", 0);
  for (let i = 0; i < 4; i++) for (const x of [3, 410]) p.oval(x, 26 + i * 24, 7, 7, i % 2 ? "#fff6c4" : GOLD, 0);
  const k = Math.max(1, Math.floor((wpx - 2 * p.P(26)) / 53));
  letters(p, FONT, Math.floor((wpx - 53 * k) / 2), Math.floor((hpx - 7 * k) / 2), k, "KINOVERSE", CREAM, RED);
}

// --- Kino, small and walking (for the poster)
function kinoWalk(p, x, y, s) {
  const X = (v) => x + v * s, Y = (v) => y + v * s, L = Math.max(2, 3 * s);
  for (const [a, b] of [[[12, 11], [6, 0]], [[24, 11], [30, 0]]]) { p.line([[X(a[0]), Y(a[1])], [X(b[0]), Y(b[1])]], INK, L); p.rect(p.P(X(b[0])) - 1, p.P(Y(b[1])) - 1, 2, 2, RED); }
  p.line([[X(14), Y(38)], [X(9), Y(44)]], INK, L); p.line([[X(23), Y(38)], [X(31), Y(44)]], INK, L);
  for (const px of [7, 20]) { p.box(X(px - 3), Y(43), 11 * s, 6 * s, "#ffffff", 2 * s, 2 * s); R(p, X(px - 2), Y(47), 9 * s, 1.5 * s, RED); }
  p.line([[X(4), Y(26)], [X(-2), Y(20)]], INK, L); p.line([[X(32), Y(26)], [X(40), Y(32)]], INK, L);
  p.oval(X(-6), Y(15), 8 * s, 8 * s, "#ffffff", 2 * s); p.oval(X(36), Y(29), 8 * s, 8 * s, "#ffffff", 2 * s);
  p.box(X(1), Y(10), 34 * s, 30 * s, "#1a1a20", 8 * s, 3 * s); p.box(X(3), Y(12), 30 * s, 26 * s, RED, 7 * s, 0); p.box(X(5), Y(14), 26 * s, 22 * s, "#ffffff", 6 * s, 0);
  for (const ex of [12, 22]) p.oval(X(ex), Y(20), 3.4 * s, 4.4 * s, INK, 0);
  p.line([[X(14), Y(29)], [X(18), Y(31)], [X(22), Y(29)]], INK, 2 * s);
}

// --- The «Pasear» poster: Kino walking down a night street; the dark band at the bottom is left empty for the title (POSTER_TEXT)
function posterWalk(p) {
  const r = rng(31);
  p.box(0, 0, 260, 360, "#7a5236", 6, 5); R(p, 4, 4, 252, 3, "#a8744c");
  bands(p, 10, 200, ["#0c1030", "#141a44", "#1d2658", "#2a346a", "#3a457e"], 10, 240);
  for (let i = 0; i < 22; i++) R(p, 12 + r() * 232, 12 + r() * 90, 2.5, 2.5, r() < 0.3 ? "#ffe27a" : "#dfe6ff");
  p.glow(204, 44, 34, "230,235,255", 0.5); p.oval(188, 28, 32, 32, "#f4f0dc", 3); p.oval(198, 36, 8, 8, "#d3ceb0", 0);
  const shops = [[10, 70, 104, "#4a3a6a", RED], [86, 82, 86, "#5a4668", "#3a8a94"], [172, 78, 118, "#3f3a62", GOLD]];
  for (const [x, w, h, c, aw] of shops) {
    const top = 236 - h; p.box(x, top, w, h, c, 0, 4);
    R(p, x + 2, top + 2, w - 4, 4, shade(c, 1.2));
    p.box(x + 8, 204 - 38 + 6, w - 16, 36, GLOW, 0, 4); R(p, x + 12, 176, w - 24, 8, "#fff0b8");
    for (let i = 0; i < 4; i++) R(p, x + 8 + i * ((w - 16) / 4), 164 + 6, (w - 16) / 8, 6, i % 2 ? CREAM : aw); // awning
    p.box(x + w / 2 - 14, top + 8, 28, 12, shade(aw, 0.8), 3, 3);
    for (const wy of [top + 28]) for (let i = 0; i < 2; i++) if (h > 90) p.box(x + 10 + i * (w / 2 - 6), wy, 14, 14, r() < 0.7 ? GLOW : "#3a3250", 0, 3);
  }
  R(p, 10, 236, 240, 14, "#4a4258"); R(p, 10, 236, 240, 2.5, "#7a7090"); R(p, 10, 250, 240, 46, "#2a2434");
  for (let i = 0; i < 5; i++) R(p, 18 + i * 50, 274, 28, 3, GLOW);
  p.line([[150, 238], [150, 170]], INK, 8); p.line([[150, 238], [150, 170]], "#6a6a7a", 4); p.glow(150, 168, 24, "255,217,138", 0.5); p.oval(144, 162, 12, 10, "#fff0b8", 3);
  kinoWalk(p, 166, 204, 0.8);
  R(p, 10, 296, 240, 3, GOLD); p.box(10, 299, 240, 51, "#17131c", 0, 4);
  p.box(0, 0, 260, 360, null, 6, 6);
}

// --- The room's door, slightly ajar with warm light; the red sign above it is left empty for «Salir» (DOOR_SIGN)
function door(p) {
  p.box(30, 0, 200, 60, "#5a1018", 12, 5); p.box(40, 10, 180, 40, "#ff4a4a", 8, 4); R(p, 46, 14, 168, 5, "#ff9a8a"); R(p, 46, 44, 168, 3, "#c02030");
  p.glow(130, 30, 90, "255,80,80", 0.3);
  for (let i = 0; i < 9; i++) p.oval(34 + i * 22, 2, 5, 5, i % 2 ? GOLD : "#fff6c4", 0);
  p.line([[70, 60], [70, 78]], INK, 6); p.line([[190, 60], [190, 78]], INK, 6);
  p.box(6, 76, 248, 544, "#cdbd9c", 4, 5); R(p, 10, 80, 240, 3, "#efe3c8");
  p.box(24, 94, 212, 526, "#ffdf8a", 0, 5); R(p, 150, 98, 82, 518, "#ffeeb0"); R(p, 196, 98, 36, 518, "#fff8d8");
  p.glow(200, 360, 70, "255,220,140", 0.4);
  const leaf = p.poly([[24, 94], [170, 112], [170, 606], [24, 620]], "#7a4a2a", 5); p.volume(leaf, "#7a4a2a", 6);
  for (const [a, b, c, d] of [[126, 134, 250, 256], [296, 304, 420, 430], [450, 458, 570, 580]]) {
    p.poly([[38, a], [150, b + (a > 200 ? 0 : 0)], [150, c], [38, d]], "#6a3e22", 3);
    p.poly([[44, a + 8], [144, b + 8], [144, c - 8], [44, d - 8]], "#8a5a34", 0);
  }
  for (const y of [140, 560]) p.box(18, y, 12, 28, BRASS, 3, 3);
  p.box(142, 340, 16, 48, BRASS, 6, 3); p.oval(140, 356, 22, 22, "#f0cf7a", 4); R(p, 146, 360, 5, 5, "#fff6c4");
}

// --- A 1980s video-store display shelf: marquee band on top (SHELF_BAND) and two rows of five face-out slots (SHELF_SLOTS)
function shelf(p) {
  const WD = "#8a5230";
  p.box(0, 0, 520, 360, WD, 10, 6); p.box(12, 50, 496, 298, "#1f1634", 6, 4);
  p.box(SHELF_BAND.x, SHELF_BAND.y, SHELF_BAND.w, SHELF_BAND.h, "#2a0f3a", 10, 5); p.box(SHELF_BAND.x + 6, SHELF_BAND.y + 6, SHELF_BAND.w - 12, SHELF_BAND.h - 12, "#ff5fa8", 6, 0);
  R(p, 30, 14, 460, 5, "#ffc0e0"); p.glow(260, 26, 130, "255,95,168", 0.22);
  for (let i = 0; i < 24; i++) p.oval(26 + i * 20, 0, 6, 6, i % 2 ? GOLD : "#fff6c4", 0);
  for (const y of [178, 326]) { p.box(12, y, 496, 16, "#a8663a", 4, 5); R(p, 16, y + 2, 488, 3, "#d08a58"); }
  for (const [x, y] of [[115, 52], [303, 52], [115, 196], [303, 196]]) { p.poly([[x, y], [x + 10, y], [x + 8, y + 10], [x + 2, y + 10]], "#3a3a44", 3); p.glow(x + 5, y + 10, 26, "255,210,130", 0.4); }
  p.box(0, 340, 520, 20, "#5a361e", 4, 5);
}

// --- A DVD keep-case: blue top band with a little disc, a glossy highlight, the cover area (DVD_COVER) left for the page
function caseFrame(p, cover) {
  p.box(0, 0, 80, 112, "#dfe6f2", 6, 5); R(p, 2, 2, 3, 108, "#ffffff");
  p.box(3, 3, 74, 15, "#2a5cc0", 3, 3); R(p, 5, 5, 70, 2, "#6a9aff");
  p.oval(8, 5, 11, 11, "#ffffff", 3); p.oval(11, 8, 5, 5, "#2a5cc0", 0); R(p, 26, 9, 22, 3, "#a8c4ff"); R(p, 52, 9, 18, 3, "#7aa0f0");
  const c = DVD_COVER; p.box(c.x, c.y, c.w, c.h, cover, 0, 3);
}
const glossy = (p) => { p.poly([[10, 22], [26, 22], [10, 62]], "rgba(255,255,255,0.14)", 0); p.poly([[34, 22], [46, 22], [14, 102], [8, 102], [8, 90]], "rgba(255,255,255,0.10)", 0); R(p, 66, 100, 6, 2, "rgba(255,255,255,0.4)"); };
const dvdCase = (p) => { caseFrame(p, "#14121a"); glossy(p); };
function dvdCaseBlank(p) {
  caseFrame(p, "#2a2050"); const c = DVD_COVER;
  for (let y = c.y + 4; y < c.y + c.h - 4; y += 10) { R(p, c.x + 3, y, 4, 6, "#14102c"); R(p, c.x + c.w - 7, y, 4, 6, "#14102c"); }
  const q = { "?": "01110100010000100110001000000000100" }, k = 3, wpx = p.P(c.w), hpx = p.P(c.h);
  const x0 = p.P(c.x) + Math.floor((wpx - 5 * k) / 2), y0 = p.P(c.y) + Math.floor((hpx - 7 * k) / 2);
  q["?"].split("").forEach((v, i) => { if (v === "1") { const x = x0 + (i % 5) * k, y = y0 + Math.floor(i / 5) * k; p.rect(x - 1, y - 1, k + 2, k + 2, INK); } });
  q["?"].split("").forEach((v, i) => { if (v === "1") p.rect(x0 + (i % 5) * k, y0 + Math.floor(i / 5) * k, k, k, GOLD); });
  glossy(p);
}

export const TITLE_ART = {
  livingRoom: { w: 1920, h: 864, paint: livingRoom },
  tvSet: { w: 700, h: 560, paint: tvSet },
  sofa: { w: 560, h: 260, paint: sofa },
  kinoBack: { w: 210, h: 230, paint: kinoBack },
  kinoBack2: { w: 210, h: 230, paint: kinoBack2 },
  sofaSide: { w: 380, h: 250, paint: sofaSide },
  kinoSit: { w: 200, h: 230, paint: kinoSit },
  kinoSit2: { w: 200, h: 230, paint: kinoSit2 },
  kinoSit3: { w: 200, h: 230, paint: kinoSit3 },
  floorLamp: { w: 150, h: 560, paint: floorLamp },
  floorLampOff: { w: 150, h: 560, paint: floorLampOff },
  plant: { w: 160, h: 280, paint: plant },
  cat: { w: 140, h: 70, paint: cat },
  logo: { w: 420, h: 120, paint: logo },
  posterWalk: { w: 260, h: 360, paint: posterWalk },
  door: { w: 260, h: 620, paint: door },
  shelf: { w: 520, h: 360, paint: shelf },
  dvdCase: { w: 80, h: 112, paint: dvdCase },
  dvdCaseBlank: { w: 80, h: 112, paint: dvdCaseBlank },
};
