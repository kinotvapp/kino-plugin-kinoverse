// The cast of act 2 and its bosses, painted with the pixel pen. Same contract as LEVEL_ART: kind -> { w, h, paint(p, o) } in logical units.
// Static characters take o.seed to crawl; every frame has its own fixed seed, so the same frame always looks the same.
import { INK, shade } from "./pixel-pen.mjs";
import { rng } from "./street.mjs";

const GLOW = "#ffd98a", RED = "#c8323f", GOLD = "#ffc53d", CREAM = "#f3e9dc", STEEL = "#b9c0cc", IRON = "#3a3f4d", CHROME = "#cfd8e3", COPPER = "#c9703a", WOOD = "#8a5a33";
const STATIC = ["#4a4654", "#6d6878", "#6d6878", "#8f8a9c", "#b9b4c4", "#8a5a8a", "#4f8a94"];
const JACKET = ["#3f3a4a", "#5a5468", "#5a5468", "#6d6878", "#4a4654", "#8a5a8a"], SLEEVE = ["#8f8a9c", "#b9b4c4", "#b9b4c4", "#a8a2b6", "#6d6878", "#4f8a94"], SKIN_STATIC = ["#a8a2b6", "#b9b4c4", "#b9b4c4", "#d4d0de", "#8f8a9c", "#8a5a8a"], DARK_STATIC = ["#2c2830", "#3a3542", "#4a4654", "#3a3542"];
const FLASH = ["#ffffff", "#f4f2fa", "#ffffff", "#e6e2f0"];

/** Noise over the inside of a shape, with a few darker scanlines. keep(x, y) false leaves a hole. */
const noise = (p, s, r, tones = STATIC, keep) => p.rows(s, (a, b, y) => {
  const dim = r() < 0.07;
  for (let x = a; x < b; x++) { if (keep && !keep(x, y)) continue; const c = tones[Math.floor(r() * tones.length)]; p.rect(x, y, 1, 1, dim ? shade(c, 0.7) : c); }
});
/** Loose pixels just outside a shape's left and right edges, so the cloud looks like it is fraying. */
const wisp = (p, s, r, tones = STATIC, reach = 7) => p.rows(s, (a, b, y) => {
  for (let k = 0; k < reach; k++) { if (r() < 0.55 - k * 0.07) p.rect(a - 1 - k, y, 1, 1, tones[Math.floor(r() * tones.length)]); if (r() < 0.55 - k * 0.07) p.rect(b + k, y, 1, 1, tones[Math.floor(r() * tones.length)]); }
});
const star = (p, x, y, s, color = "#ffe27a") => p.poly([[x, y - s], [x + s * 0.3, y - s * 0.3], [x + s, y - s * 0.2], [x + s * 0.45, y + s * 0.25], [x + s * 0.65, y + s], [x, y + s * 0.5], [x - s * 0.65, y + s], [x - s * 0.45, y + s * 0.25], [x - s, y - s * 0.2], [x - s * 0.3, y - s * 0.3]], color, 3);
const sparkle = (p, x, y, s, color = "#fff4c4") => { p.line([[x - s, y], [x + s, y]], color, 4); p.line([[x, y - s], [x, y + s]], color, 4); p.rect(p.P(x), p.P(y), 1, 1, "#ffffff"); };

// --- The Profe
function profe(p, talk) {
  const skin = "#f0c29a", coat = "#f4efe6", hair = "#f6f6fa", hairD = "#c9c6d6";
  p.box(38, 152, 18, 22, IRON, 3); p.box(66, 152, 18, 22, IRON, 3); p.box(30, 170, 30, 10, INK, 3, 0); p.box(62, 170, 30, 10, INK, 3, 0);
  p.oval(4, 92, 24, 52, coat); p.oval(92, 92, 24, 52, coat); p.oval(6, 134, 20, 18, skin, 3);
  p.volume(p.box(101, 96, 8, 52, STEEL, 2, 3), STEEL, 1); p.oval(96, 84, 18, 18, STEEL, 3); p.box(102, 84, 6, 9, "#4a4654", 0, 0); // a wrench in his right hand
  p.oval(94, 134, 20, 18, skin, 3);
  p.volume(p.box(22, 84, 76, 78, coat, 14), coat, 2);
  p.box(50, 88, 20, 56, "#8cb4d8", 0, 3); p.poly([[47, 86], [60, 112], [73, 86]], shade(coat, 0.9), 3);
  p.box(28, 118, 22, 22, shade(coat, 0.92), 2, 3); p.line([[34, 118], [34, 108]], RED, 3); p.line([[41, 118], [41, 106]], "#3f6fa8", 3);
  // burnt: ragged scorched hem and a blackened elbow
  for (const [x, w] of [[24, 16], [46, 12], [66, 16], [84, 12]]) p.poly([[x, 150], [x + w, 150], [x + w * 0.7, 164], [x + w * 0.4, 158], [x + w * 0.2, 166]], "#5a4a44", 0);
  p.oval(8, 104, 16, 14, "#5a4a44", 0); p.oval(94, 118, 12, 12, "#6e5e56", 0);
  // wild hair, behind the head first
  for (const [x, y, w, h] of [[22, 22, 30, 40], [68, 22, 30, 40], [14, 38, 26, 36], [80, 38, 26, 36], [34, 8, 52, 36]]) p.oval(x, y, w, h, hair, 4);
  for (const pts of [[[26, 30], [10, 6], [42, 22]], [[48, 14], [58, -2], [70, 14]], [[78, 24], [108, 8], [92, 40]], [[18, 52], [0, 46], [20, 66]], [[104, 52], [118, 50], [100, 68]]]) p.poly(pts.map(([x, y]) => [x, Math.max(0, y)]), hair, 4);
  p.oval(37, 38, 46, 56, skin); p.oval(32, 62, 8, 14, "#e5a8a0", 3); p.oval(80, 62, 8, 14, "#e5a8a0", 3);
  p.oval(30, 16, 60, 30, hair, 0); for (const x of [40, 56, 70]) p.rect(p.P(x), p.P(32), 2, 3, hairD);
  // welding goggles on the forehead, strap round the hair
  p.line([[30, 46], [90, 46]], "#5a3a29", 7);
  for (const x of [38, 62]) { p.oval(x, 36, 22, 20, "#b8872e", 4); p.oval(x + 4, 40, 14, 12, "#8fd3f0", 0); p.rect(p.P(x + 6), p.P(42), 2, 1, "#ffffff"); }
  p.box(57, 41, 6, 8, "#b8872e", 0, 0);
  for (const x of [45, 66]) p.box(x, 64, 6, 8, INK, 0, 0);
  p.box(40, 56, 18, 6, hair, 0, 3); p.box(62, 56, 18, 6, hair, 0, 3);
  p.oval(55, 70, 11, 10, "#e5a8a0", 3);
  if (talk) { p.oval(50, 80, 20, 14, INK, 3); p.oval(53, 87, 14, 7, "#c8323f", 0); } else p.line([[48, 84], [60, 88], [72, 84]], INK, 4);
  p.oval(46, 88, 28, 10, hair, 3); // a tuft of moustache
  if (talk) { p.oval(46, 78, 28, 9, hair, 3); p.oval(50, 82, 20, 13, INK, 3); p.oval(53, 88, 14, 7, RED, 0); }
}

// --- Lalo
function lalo(p, talk) {
  const skin = "#e0a878", denim = "#5b82b5", denimL = "#7a9fd0", hair = "#3a2a22";
  p.box(28, 136, 20, 28, "#3f6fa8", 3); p.box(60, 136, 20, 28, "#3f6fa8", 3);
  p.box(22, 156, 30, 14, "#ffffff", 4, 3); p.box(22, 164, 30, 6, RED, 0, 0); p.box(56, 156, 30, 14, "#ffffff", 4, 3); p.box(56, 164, 30, 6, RED, 0, 0);
  p.oval(82, 84, 22, 50, denim); p.oval(84, 124, 18, 18, skin, 3);
  p.volume(p.box(22, 70, 66, 72, denim, 12), denim, 2);
  p.box(44, 74, 22, 58, "#fff4e0", 0, 3); p.box(46, 98, 18, 14, "#e0603f", 0, 0); // tee with a print
  p.box(26, 112, 16, 16, denimL, 2, 3); p.box(68, 112, 16, 16, denimL, 2, 3); p.poly([[24, 72], [44, 72], [40, 90]], denimL, 3); p.poly([[86, 72], [66, 72], [70, 90]], denimL, 3);
  // headphones round the neck
  p.line([[34, 78], [34, 98], [76, 98], [76, 78]], INK, 7); for (const x of [26, 70]) p.box(x, 88, 14, 22, "#e0603f", 5, 4);
  // the board, upright in his left hand: deck, grip stripe, trucks and wheels
  p.volume(p.box(2, 52, 22, 102, "#e0603f", 11), "#e0603f", 2); p.box(7, 62, 3, 82, "#fff4e0", 0, 0);
  for (const y of [66, 130]) { p.box(18, y, 8, 10, IRON, 0, 3); p.oval(22, y - 2, 12, 14, "#fff4e0", 3); }
  p.oval(4, 82, 24, 50, denim, 5); p.oval(8, 118, 20, 18, skin, 3);
  // head: messy hair, a smirk
  p.oval(28, 14, 54, 52, hair, 4); p.oval(30, 26, 50, 52, skin);
  p.poly([[28, 40], [32, 18], [52, 14], [78, 20], [82, 42], [66, 30], [52, 36], [42, 28]], hair, 4); p.poly([[60, 24], [84, 26], [88, 18], [70, 12]], hair, 0);
  for (const x of [43, 61]) p.box(x, 48, 6, 9, INK, 0, 0);
  p.line([[40, 42], [50, 40]], hair, 4); p.line([[60, 40], [70, 42]], hair, 4);
  if (talk) { p.oval(46, 62, 20, 12, INK, 3); p.box(49, 64, 14, 3, "#ffffff", 0, 0); } else p.line([[46, 64], [56, 68], [68, 61]], INK, 4);
}

// --- The Teleauto: a 1950s TV set on four wheels (two show), copper coils and a clock in the hood. Faces right.
const coil = (p, x, y, w, h, lit) => {
  const c = lit ? "#ffb84a" : COPPER, s = p.box(x, y, w, h, c, 8);
  p.rows(s, (a, b, py, j) => { const k = j % 5; if (k === 0) p.rect(a, py, b - a, 1, shade(c, lit ? 1.2 : 1.25)); else if (k === 3) p.rect(a, py, b - a, 1, shade(c, 0.66)); });
  p.box(x + w / 2 - 6, y - 12, 12, 14, STEEL, 3, 3); if (lit) p.glow(x + w / 2, y - 8, 22, "255,235,150", 0.5);
};
function teleauto(p, on) {
  const body = "#9fd3c7", dark = shade(body, 0.78), wl = 236;
  if (on) p.glow(250, 130, 190, "150,235,255", 0.35);
  p.shadow(30, 312, 500, 8, IRON);
  for (const [x1, y1, x2, y2] of [[262, 56, 196, 6], [310, 56, 380, 4]]) { p.line([[x1, y1], [x2, y2]], CHROME, 6); p.oval(x2 - 5, y2 - 5, 11, 11, on ? "#fff4c4" : CHROME, 3); } // rabbit ears
  coil(p, 84, 78, 34, 134, on); coil(p, 448, 78, 34, 134, on);
  p.line([[118, 150], [140, 150]], INK, 5); p.line([[448, 150], [430, 150]], INK, 5);
  // the cabinet
  p.planks(p.box(130, 52, 310, 168, WOOD, 20), WOOD); p.volume(p.box(130, 52, 310, 168, WOOD, 20, 0), WOOD, 5);
  p.box(150, 68, 220, 136, "#2c2430", 36);
  const s = p.box(160, 78, 200, 116, on ? "#d6f6ff" : "#7fa6bd", 30, 4);
  p.rows(s, (a, b, py, j) => {
    if (on) { if (j % 4 === 0) p.rect(a, py, b - a, 1, "#a8e6ff"); const m = a + Math.round((b - a) * 0.5 + Math.sin(j / 5) * 18); p.rect(m, py, 2, 1, "#ffffff"); }
    else { const k = a + Math.round((b - a) * 0.72) - j; for (const d of [0, 1, 4]) if (k + d > a && k + d < b && j < s.rows.length * 0.6) p.rect(k + d, py, 1, 1, "#a9c4d6"); }
  });
  p.box(384, 70, 42, 132, "#5a3a29", 6, 4); for (const y of [80, 110]) { p.oval(390, y, 30, 24, STEEL, 4); p.line([[405, y + 4], [405, y + 12]], INK, 3); }
  for (const y of [150, 160, 170, 180, 190]) p.line([[392, y], [418, y]], "#2c2430", 3);
  // the chassis and the hood, with the clock
  p.volume(p.box(18, 196, 524, 74, body, 30), body, 4); p.box(380, 168, 160, 96, body, 40); p.volume(p.box(380, 168, 160, 96, body, 40, 0), body, 4);
  p.line([[26, 238], [536, 238]], CHROME, 5); p.box(0, 232, 24, 26, CHROME, 8); p.box(526, 236, 32, 26, CHROME, 8);
  p.box(40, 252, 330, 10, dark, 0, 0); p.oval(504, 198, 26, 26, on ? "#ffffff" : "#fff4c4", 3); if (on) p.glow(517, 211, 26, "255,244,180", 0.6);
  p.oval(430, 176, 52, 52, CREAM, 5); p.oval(436, 182, 40, 40, "#fff4e0", 3);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.box(456 + Math.sin(a) * 15 - 1.6, 202 - Math.cos(a) * 15 - 1.6, 3.2, 3.2, INK, 0, 0); }
  p.line([[456, 202], [456, 186]], INK, 4); p.line([[456, 202], [467, 208]], on ? RED : INK, 4);
  for (const x of [58, 392]) { p.oval(x, wl, 84, 84, "#2a2630"); p.oval(x + 10, wl + 10, 64, 64, "#f0ebe0", 3); p.oval(x + 24, wl + 24, 36, 36, CHROME, 4); p.oval(x + 37, wl + 37, 10, 10, INK, 0); }
  if (on) {
    for (const [x, y, d] of [[84, 66, -1], [482, 60, 1], [448, 56, -1], [118, 70, 1]]) p.line([[x, y], [x + d * 10, y - 10], [x + d * 4, y - 14], [x + d * 16, y - 26]], "#ffe27a", 4);
    for (const [x, y] of [[100, 30], [466, 28], [256, 8], [540, 150], [30, 130]]) sparkle(p, x, y, 8);
  }
}

// --- The Profe's workshop on a roof
function workshop(p) {
  const wood = WOOD, tarp = "#5f7a8a";
  p.shadow(0, 288, 520, 10, IRON);
  p.box(0, 286, 520, 14, "#6a6570", 0, 4); p.bricks(p.box(0, 292, 520, 8, "#6a6570", 0, 0), "#6a6570");
  p.planks(p.box(30, 70, 460, 220, wood, 4), wood); p.box(50, 96, 420, 190, "#3a2f33", 0, 4); p.box(50, 96, 420, 22, "#2c2430", 0, 0);
  p.glow(250, 130, 120, "255,217,138", 0.35);
  const roof = p.box(10, 34, 500, 44, "#6d7a8a", 4), W = roof.rows[0][1] - roof.rows[0][0];
  p.rows(roof, (a, b, py, j) => { for (let x = a + (j % 2 ? 2 : 0); x < b; x += 5) p.rect(x, py, 1, 1, shade("#6d7a8a", 0.8)); if (j === 1) p.rect(a, py, W, 1, shade("#6d7a8a", 1.25)); });
  p.box(10, 70, 500, 10, IRON, 3, 3); p.box(432, 6, 24, 36, IRON, 3); p.box(426, 2, 36, 10, IRON, 3, 3); // chimney pipe
  for (const x of [50, 466]) p.volume(p.box(x - 2, 80, 12, 208, shade(wood, 0.8), 0, 3), wood, 2);
  // the bench: planks, a vice, tools and a copper coil
  p.planks(p.box(64, 200, 190, 16, shade(wood, 1.15), 3), shade(wood, 1.15)); for (const x of [74, 232]) p.box(x, 216, 10, 70, shade(wood, 0.85), 0, 3);
  p.box(70, 252, 180, 8, shade(wood, 0.85), 0, 3);
  coil(p, 106, 130, 30, 70, true); p.line([[136, 170], [170, 188], [196, 200]], INK, 4);
  p.box(166, 182, 28, 18, "#cfc4b2", 2, 3); p.line([[172, 186], [188, 186]], RED, 3); p.oval(204, 188, 18, 12, "#8d8791", 3);
  p.box(224, 176, 6, 24, STEEL, 2, 3); p.box(218, 170, 18, 8, RED, 2, 3);
  for (let i = 0; i < 3; i++) p.line([[72 + i * 8, 120], [72 + i * 8, 150]], STEEL, 3); // tools hung on the wall
  p.line([[66, 122], [100, 122]], IRON, 4);
  // a blueprint on the wall, and the hanging bulb
  p.box(150, 104, 80, 48, "#3f6fa8", 2, 3); for (const y of [114, 126, 138]) p.line([[158, y], [222, y]], "#cfe4ff", 3); p.oval(184, 116, 14, 14, "#cfe4ff", 0); p.rect(p.P(188), p.P(120), 2, 2, "#3f6fa8");
  p.line([[300, 118], [300, 150]], INK, 4); p.oval(288, 150, 24, 24, "#fff4c4", 4); p.glow(300, 162, 44, "255,230,150", 0.5);
  // the tarp over the Teleauto, ropes and folds, a bumper peeking out
  p.box(396, 250, 64, 22, CHROME, 8); p.oval(344, 232, 58, 58, "#2a2630", 3); p.oval(354, 242, 38, 38, "#f0ebe0", 3);
  const t = p.poly([[268, 280], [284, 186], [312, 150], [352, 136], [412, 136], [452, 160], [470, 214], [462, 282]], tarp);
  p.rows(t, (a, b, py, j) => { for (const k of [0.22, 0.5, 0.78]) { const x = a + Math.round((b - a) * k + Math.sin(j / 7 + k * 9) * 4); p.rect(x, py, 1, 1, shade(tarp, 0.72)); p.rect(x + 1, py, 1, 1, shade(tarp, 1.22)); } if (j % 9 === 0) p.rect(a, py, b - a, 1, shade(tarp, 1.12)); });
  p.volume(t, tarp, 4); p.line([[272, 260], [464, 262]], "#d9bf84", 4); p.line([[272, 260], [464, 262]], INK, 0);
  p.box(374, 120, 12, 18, STEEL, 3, 3); // a tarp peg with a bit of antenna
  p.line([[380, 122], [396, 96]], CHROME, 4); p.line([[380, 122], [356, 94]], CHROME, 4);
}

// --- Matón de Estática: a hulking bully made of static in a letterman-style jacket.
function maton(p, f) {
  const r = rng(f.seed, 31), gone = f.kind === "gone", charge = f.kind === "charge", hurt = f.kind === "hurt";
  const sx = hurt ? 1.14 : 1, sy = hurt ? 0.8 : 1, oy = hurt ? 260 - 260 * sy : 0, lean = charge ? 26 : 0, drop = charge ? 16 : 0;
  const X = (x) => 110 + (x - 110) * sx, Y = (y) => oy + y * sy;
  const keep = gone ? (x, y) => r() < Math.min(0.95, 0.2 + (y / p.P(260)) * 0.95) : undefined, ln = gone ? 0 : 5;
  const oval = (x, y, w, h, tones, dy = 0) => noise(p, p.oval(X(x), Y(y + dy), w * sx, h * sy, null, ln), r, tones, keep);
  const box = (x, y, w, h, tones, rad, dy = 0) => noise(p, p.box(X(x), Y(y + dy), w * sx, h * sy, null, rad, ln), r, tones, keep);
  const solid = (fn) => { if (!gone) fn(); };
  // legs and boots (swing in the walk frames)
  const lift = [f.kind === "walk0" ? 14 : 0, f.kind === "walk1" ? 14 : 0];
  [[52, lift[0]], [120, lift[1]]].forEach(([x, up]) => { box(x + (charge ? lean * 0.4 : 0), 196 - up, 50, 54, DARK_STATIC, 12); solid(() => p.box(X(x - 10), Y(238 - up), 68 * sx, 22 * sy, INK, 8, 0)); });
  // torso, the jacket: dark body, light sleeves, red rib bands, a patch
  box(36 + lean, 76 + drop, 148, 132, JACKET, 34);
  oval(-6 + lean * 0.7, 84 + drop, 58, 118, SLEEVE); oval(168 + lean * 1.2, 84 + drop, 58, 118, SLEEVE);
  oval(0 + lean * 0.5, 180 + drop, 48, 42, SKIN_STATIC); oval(172 + lean * 1.3, 180 + drop, 48, 42, SKIN_STATIC);
  solid(() => {
    p.box(X(36 + lean), Y(194 + drop), 148 * sx, 14 * sy, RED, 0, 0); p.box(X(36 + lean), Y(198 + drop), 148 * sx, 3 * sy, CREAM, 0, 0);
    for (const x of [-4 + lean * 0.7, 166 + lean * 1.2]) { p.box(X(x), Y(168 + drop), 58 * sx, 12 * sy, RED, 0, 0); p.box(X(x), Y(172 + drop), 58 * sx, 3 * sy, CREAM, 0, 0); }
    p.box(X(78 + lean), Y(70 + drop), 64 * sx, 14 * sy, RED, 6, 3); // collar rib
    p.box(X(122 + lean), Y(110 + drop), 44 * sx, 52 * sy, CREAM, 8, 3); for (const [x, y, w, h] of [[130, 118, 8, 36], [130, 118, 26, 8], [130, 134, 20, 7], [130, 148, 26, 6]]) p.box(X(x + lean), Y(y + drop), w * sx, h * sy, RED, 0, 0); // the letter patch
  });
  // head: a flat-top, a heavy brow, mean eyes, a frown
  const hx = lean + (charge ? 6 : 0), hy = drop + (charge ? 6 : 0);
  oval(66 + hx, 6 + hy, 90, 80, SKIN_STATIC); box(70 + hx, 2 + hy, 82, 22, DARK_STATIC, 8);
  solid(() => {
    const e = (x) => X(x + hx), ey = Y(40 + hy);
    for (const x of [84, 116]) {
      if (hurt) { p.line([[e(x), ey], [e(x + 18), ey + 12]], INK, 5); p.line([[e(x + 18), ey], [e(x), ey + 12]], INK, 5); }
      else { p.box(e(x), ey, 22 * sx, 15 * sy, "#ffffff", 0, 3); p.box(e(x + (x < 100 ? 12 : 4)), ey + 4 * sy, 7 * sx, 9 * sy, charge ? RED : "#8a2030", 0, 0); }
    }
    p.line([[e(78), Y(30 + hy)], [e(102), Y(46 + hy)]], INK, 8); p.line([[e(144), Y(30 + hy)], [e(120), Y(46 + hy)]], INK, 8);
    if (hurt) p.oval(e(92), Y(66 + hy), 30 * sx, 12 * sy, INK, 3);
    else { p.box(e(88), Y(64 + hy), 44 * sx, charge ? 14 * sy : 9 * sy, INK, 3, 0); for (const x of [92, 104, 116]) p.box(e(x), Y(65 + hy), 8 * sx, 5 * sy, "#ffffff", 0, 0); }
  });
  if (charge) for (const [x, y, d] of [[44, -6, 0], [150, -10, 1], [28, 20, 2], [172, 14, 3]]) p.oval(X(x + hx), Y(y + hy), 30 + d * 3, 22, "rgba(255,255,255,0.78)", 0);
  if (hurt) { star(p, X(52), Y(0), 14); star(p, X(112), Y(-10 + 6), 12, "#fff4c4"); star(p, X(164), Y(4), 14); }
  if (gone) for (let i = 0; i < 60; i++) { const x = p.P(10 + r() * 200), y = p.P(r() * 230), tones = STATIC; if (r() < 0.9 - (y / p.P(260)) * 0.6) p.rect(x, y, 1 + (r() < 0.2 ? 1 : 0), 1, tones[Math.floor(r() * tones.length)]); }
}

// --- La Estática: a huge cloud of grey static with a sly face.
function estatica(p, f) {
  const r = rng(f.seed, 47), hit = f.kind === "hit", angry = f.kind === "angry", tones = hit ? FLASH : STATIC, b = f.bob ?? 0;
  const lobes = [[40, 110, 480, 290], [8, 180, 200, 170], [352, 150, 204, 200], [120, 30, 220, 190], [300, 44, 184, 160], [70, 320, 170, 96], [320, 312, 180, 104]];
  const grow = 5;
  for (const [x, y, w, h] of lobes) p.oval(x - grow, y - grow + b, w + 2 * grow, h + 2 * grow, hit ? "#d4d0de" : INK, 0); // one even outline for the whole cloud
  const shapes = lobes.map(([x, y, w, h]) => p.oval(x, y + b, w, h, null, 0));
  const seen = new Set(); // the lobes overlap: each pixel gets its noise once
  for (const s of shapes) noise(p, { y: s.y, rows: s.rows }, r, tones, (x, y) => { const k = x + "," + y; return seen.has(k) ? false : (seen.add(k), true); });
  for (const s of [shapes[1], shapes[2], shapes[5], shapes[6], shapes[0]]) wisp(p, s, r, tones);
  if (!hit) for (const [x, y, w, h] of [[150, 300, 260, 70], [60, 220, 90, 60], [420, 230, 80, 60]]) noise(p, p.oval(x, y + b, w, h, null, 0), r, ["#3a3542", "#4a4654", "#4a4654", "#6d6878"]); // dim patches under the face
  const eye = "#e8e4f0", ey = 160 + b;
  for (const x of [168, 306]) {
    if (hit) { p.line([[x + 8, ey + 8], [x + 66, ey + 56]], INK, 8); p.line([[x + 66, ey + 8], [x + 8, ey + 56]], INK, 8); continue; }
    p.oval(x, ey, 86, 66, eye, 5); p.oval(x + (x < 250 ? 34 : 22), ey + 20, 30, 34, angry ? RED : "#2c2430", 0); p.rect(p.P(x + (x < 250 ? 44 : 32)), p.P(ey + 28), 2, 2, "#ffffff");
    p.poly([[x - 6, ey - 4], [x + 92, ey - 4], [x + 92, ey + (angry ? 20 : 30)], [x - 6, ey + (angry ? 20 : 30)]], "#4a4654", 0); // heavy sly lid
    p.line([[x - 4, ey + (angry ? 20 : 30)], [x + 90, ey + (angry ? 20 : 30)]], INK, 6);
  }
  if (angry) { p.line([[158, ey - 24], [254, ey + 8]], INK, 12); p.line([[400, ey - 24], [304, ey + 8]], INK, 12); }
  else if (!hit) { p.line([[160, ey - 16], [252, ey - 12]], INK, 10); p.line([[304, ey - 12], [398, ey - 26]], INK, 10); }
  const my = 306 + b;
  if (angry) {
    const pts = []; for (let i = 0; i <= 12; i++) pts.push([186 + i * 15, my + (i % 2 ? 22 : 0)]);
    p.line(pts, INK, 10); for (let i = 1; i < 12; i += 2) p.poly([[186 + i * 15 - 6, my + 22], [186 + i * 15 + 6, my + 22], [186 + i * 15, my + 8]], "#ffffff", 0);
  } else if (hit) p.oval(250, my - 4, 60, 40, INK, 3);
  else { const pts = []; for (let i = 0; i <= 20; i++) pts.push([180 + i * 10, my + Math.sin(i * 0.9) * 8 - (i > 14 ? (i - 14) * 2 : 0)]); p.line(pts, INK, 9); p.line([[360, my - 4], [376, my - 14]], INK, 6); }
}
function wave(p) {
  const r = rng(3, 61), W = p.P(160), H = p.P(90), pts = [];
  for (let x = 0; x < W; x++) { const u = x / W, edge = Math.min(1, u * 5, (1 - u) * 5), j = (Math.floor(x / 3) % 5) * 0.2 + Math.sin(x * 0.7) * 0.2; const half = H * (0.18 + 0.28 * edge) * (0.7 + j * 0.8); pts.push([Math.round(H / 2 - half), Math.round(H / 2 + half)]); }
  pts.forEach(([t, b], x) => {
    const [pt, pb] = pts[Math.max(0, x - 1)];
    p.rect(x, Math.min(t, pt) - 1, 1, Math.abs(t - pt) + 1, INK); p.rect(x, b, 1, Math.abs(b - pb) + 2, INK);
    for (let y = t; y < b; y++) p.rect(x, y, 1, 1, STATIC[Math.floor(r() * STATIC.length)]);
    if ((x + 3) % 9 === 0) p.rect(x, Math.round(H / 2) + Math.floor(r() * 4) - 2, 7, 1, "#ffffff");
  });
}
function eraser(p) {
  const r = rng(5, 73);
  for (const [x, y, w, h] of [[4, 14, 112, 58], [20, 4, 80, 46]]) p.oval(x - 3, y - 3, w + 6, h + 6, INK, 0);
  noise(p, p.oval(4, 14, 112, 58, null, 0), r); noise(p, p.oval(20, 4, 80, 46, null, 0), r);
  for (const x of [28, 74]) { p.oval(x, 26, 22, 22, "#ffffff", 4); p.rect(p.P(x + 10), p.P(36), 2, 2, RED); }
  p.line([[26, 24], [50, 34]], INK, 6); p.line([[96, 24], [72, 34]], INK, 6);
  p.box(32, 50, 56, 18, INK, 6, 0); for (const x of [38, 52, 66]) p.poly([[x, 50], [x + 10, 50], [x + 5, 60]], "#ffffff", 0);
  for (const x of [18, 88]) p.box(x, 68, 16, 8, "#4a4654", 3, 3);
}

// --- Small things
function letter(p, glow) {
  if (glow) { p.glow(32, 24, 34, "255,230,150", 0.6); }
  p.box(2, 6, 60, 38, CREAM, 3, 5); p.volume(p.box(2, 6, 60, 38, CREAM, 3, 0), CREAM, 2);
  p.line([[4, 8], [32, 28], [60, 8]], "#c9b59a", 4); p.line([[4, 42], [24, 24]], "#c9b59a", 3); p.line([[60, 42], [40, 24]], "#c9b59a", 3);
  p.oval(26, 22, 12, 12, RED, 3); p.box(46, 12, 10, 12, "#3f6fa8", 0, 3); p.box(48, 14, 6, 4, "#fff4e0", 0, 0);
  if (glow) { sparkle(p, 6, 6, 7); sparkle(p, 58, 40, 6); sparkle(p, 56, 4, 5, "#ffe27a"); }
}
function clapper(p, on) {
  const stripes = (s) => p.rows(s, (a, b, py, j) => { for (let x = a; x < b; x++) if (((x - a + j) % 14) < 7) p.rect(x, py, 1, 1, "#ffffff"); });
  p.line([[45, 108], [45, 146]], IRON, 7); p.line([[45, 120], [16, 148]], IRON, 6); p.line([[45, 120], [74, 148]], IRON, 6); p.box(36, 100, 18, 14, STEEL, 3, 3);
  p.box(8, 52, 74, 52, "#2c2430", 4); for (const y of [66, 80, 94]) p.line([[16, y], [74, y]], "#fff4e0", 3); p.box(16, 84, 18, 8, "#fff4e0", 0, 0);
  if (!on) { stripes(p.box(6, 34, 78, 18, INK, 3)); p.box(6, 34, 78, 4, INK, 0, 0); return; }
  p.box(6, 48, 78, 6, INK, 2, 3);
  stripes(p.poly([[6, 40], [78, 6], [86, 22], [14, 52]], INK)); p.oval(2, 38, 12, 12, STEEL, 3);
  sparkle(p, 80, 34, 8); sparkle(p, 70, 10, 5, "#ffe27a"); sparkle(p, 20, 20, 5);
}
function rewind(p) {
  p.shadow(6, 8, 84, 84, "#26303a");
  const s = p.box(2, 2, 88, 88, "#c8323f", 22); p.volume(s, "#c8323f", 3);
  p.rows(s, (a, b, y, j) => { if (j < 3) p.rect(a + 3, y, b - a - 6, 1, "#e5606a"); });
  p.box(12, 12, 68, 68, "#a8262f", 14, 0);
  for (const dx of [0, 26]) p.poly([[46 + dx, 28], [46 + dx, 64], [20 + dx, 46]], CREAM, 4);
}
const pip = (lit) => ({ w: 28, h: 28, paint(p) { if (lit) p.glow(14, 14, 13, "255,205,90", 0.5); p.oval(4, 4, 20, 20, lit ? GOLD : "#4a4654", 4); if (lit) p.oval(8, 8, 6, 6, "#fff4c4", 0); } });

const frame = (kind, seed, w, h, paint) => ({ w, h, paint: (p, o) => paint(p, { kind, seed: o?.seed ?? seed }) });
export const CHARACTERS = {
  profe: { w: 120, h: 180, paint: (p) => profe(p, false) },
  profe_talk: { w: 120, h: 180, paint: (p) => profe(p, true) },
  lalo: { w: 110, h: 170, paint: (p) => lalo(p, false) },
  lalo_talk: { w: 110, h: 170, paint: (p) => lalo(p, true) },
  teleauto: { w: 560, h: 320, paint: (p) => teleauto(p, false) },
  teleauto_on: { w: 560, h: 320, paint: (p) => teleauto(p, true) },
  workshop: { w: 520, h: 300, paint: workshop },
  maton: frame("idle", 1, 220, 260, (p, f) => maton(p, f)),
  maton_walk0: frame("walk0", 2, 220, 260, (p, f) => maton(p, f)),
  maton_walk1: frame("walk1", 3, 220, 260, (p, f) => maton(p, f)),
  maton_charge: frame("charge", 4, 220, 260, (p, f) => maton(p, f)),
  maton_hurt: frame("hurt", 5, 220, 260, (p, f) => maton(p, f)),
  maton_gone: frame("gone", 6, 220, 260, (p, f) => maton(p, f)),
  estatica: frame("idle", 1, 560, 420, (p, f) => estatica(p, { ...f, bob: 0 })),
  estatica_idle0: frame("idle", 1, 560, 420, (p, f) => estatica(p, { ...f, bob: 0 })),
  estatica_idle1: frame("idle", 2, 560, 420, (p, f) => estatica(p, { ...f, bob: 6 })),
  estatica_angry: frame("angry", 3, 560, 420, (p, f) => estatica(p, f)),
  estatica_hit: frame("hit", 4, 560, 420, (p, f) => estatica(p, f)),
  wave: { w: 160, h: 90, paint: wave },
  eraser: { w: 120, h: 80, paint: eraser },
  letter: { w: 64, h: 48, paint: (p) => letter(p, false) },
  letter_glow: { w: 64, h: 48, paint: (p) => letter(p, true) },
  checkpoint: { w: 90, h: 150, paint: (p) => clapper(p, false) },
  checkpoint_on: { w: 90, h: 150, paint: (p) => clapper(p, true) },
  rewindIcon: { w: 96, h: 96, paint: rewind },
  chargePip: pip(true),
  chargePipOff: pip(false),
};
