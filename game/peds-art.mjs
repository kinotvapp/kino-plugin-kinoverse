// The passers-by on level 1's far sidewalk: six townsfolk, each stuck in the same Tuesday stroll. Side view, facing
// right (the game mirrors the ones walking left), 90 x 150 with the feet at the bottom, four walk frames each.
// Big heads like the rest of the town's cast, so the face has room: eye with a glint, brow, nose, cheek, mouth, ear.
import { INK, shade } from "./pixel-pen.mjs";

export const PED_KINDS = 6, PED_FRAMES = 4;

// f 0 contact (near foot ahead), 1 passing (far foot lifted), 2 contact (far foot ahead), 3 passing (near foot lifted).
// nf/ff: how far each foot is from the hip; nl/fl: how high it is lifted; bob: the body rises while passing; arm: near arm swing.
const STRIDE = [
  { nf: 13, ff: -13, nl: 0, fl: 0, bob: 0, arm: -1 },
  { nf: 2, ff: -7, nl: 0, fl: 9, bob: -2, arm: 0 },
  { nf: -13, ff: 13, nl: 0, fl: 0, bob: 0, arm: 1 },
  { nf: -7, ff: 2, nl: 9, fl: 0, bob: -2, arm: 0 },
];
const WHITE = "#ffffff", PAPER = "#f4efe6", GREY = "#8d8791";

/** Two legs from the hip (x, hip) to the shoes; the far one darker. */
function legs(p, s, x, hip, color, shoe, w = 12) {
  const leg = (dx, lift, c) => { const fx = x + dx, fy = 144 - lift; p.poly([[x - w / 2, hip], [x + w / 2, hip], [fx + w / 2 - 1, fy + 1], [fx - w / 2 + 1, fy + 1]], c); p.box(fx - 6, fy, 17, 6, shoe, 2); };
  leg(s.ff, s.fl, shade(color, 0.72)); leg(s.nf, s.nl, color);
}
/** A sleeve from the shoulder and a hand swung by `swing` (-1 back .. 1 ahead). Returns the hand's centre. */
function arm(p, sx, sy, swing, sleeve, skin, len = 34) {
  const hx = sx + swing * 11, hy = sy + len - Math.abs(swing) * 3;
  p.volume(p.poly([[sx - 6, sy], [sx + 6, sy], [hx + 5, hy - 5], [hx - 5, hy - 5]], sleeve), sleeve, 1); p.oval(hx - 5, hy - 6, 11, 11, skin, 3);
  return [hx, hy];
}
const eye = (p, x, y) => { p.box(x, y, 6, 7, INK, 0, 0); p.rect(p.P(x), p.P(y), 1, 1, WHITE); };
/** A big profile head at (x, y), 38 x 36, looking right. */
function head(p, x, y, skin, { mouth = "#9e3b3b", cheek = "#f0a0a0", open = false } = {}) {
  p.oval(x, y, 38, 36, skin);
  p.box(x + 33, y + 14, 7, 8, skin, 2); // nose
  eye(p, x + 23, y + 12); p.line([[x + 21, y + 8], [x + 29, y + 7]], INK, 3);
  p.box(x + 19, y + 21, 6, 4, cheek, 0, 0);
  if (open) p.box(x + 25, y + 24, 7, 6, "#7a2a2a", 1, 0); else p.line([[x + 25, y + 27], [x + 31, y + 26]], mouth, 3);
  p.box(x + 8, y + 16, 5, 7, shade(skin, 0.88), 2, 0); // ear
}

/** The market lady: headscarf, cardigan, a straw bag with a leek and a carrot held out in front. */
function lady(p, f) {
  const s = STRIDE[f], b = s.bob, skin = "#e8b488", knit = "#b86b4b", skirt = "#6f5a8e", scarf = "#e2b13c";
  arm(p, 36, 54 + b, -s.arm * 0.6, shade(knit, 0.76), shade(skin, 0.85));
  legs(p, s, 42, 112 + b, "#d9a982", "#4a3328", 10);
  p.volume(p.poly([[23, 86 + b], [61, 86 + b], [69, 126 + b], [15, 126 + b]], skirt), skirt, 2);
  p.volume(p.box(22, 48 + b, 42, 42, knit, 12), knit, 2); for (const y of [58, 68, 78]) p.box(58, y + b, 3, 3, PAPER, 0, 0);
  p.box(20, 18 + b, 16, 30, scarf, 6); // scarf falling behind
  head(p, 25, 16 + b, skin);
  p.poly([[23, 30 + b], [30, 12 + b], [50, 8 + b], [62, 20 + b], [44, 22 + b]], scarf); // scarf over the head
  for (const [x, y] of [[32, 14], [44, 12], [26, 30], [52, 16]]) p.box(x, y + b, 3, 3, "#c8323f", 0, 0);
  p.box(36, 48 + b, 10, 7, scarf, 3); // the knot under the chin
  const [hx, hy] = arm(p, 44, 54 + b, 0.6 + s.arm * 0.4, shade(knit, 1.12), skin, 32);
  p.line([[hx + 12, hy - 2], [hx + 20, hy - 18]], "#5d9b46", 5); p.poly([[hx + 4, hy], [hx + 9, hy], [hx + 3, hy - 13]], "#e07a2e", 3); // leek + carrot
  p.box(hx - 5, hy - 2, 25, 22, "#c9a46a", 4); for (const y of [5, 12]) p.box(hx - 3, hy + y, 21, 2, shade("#c9a46a", 0.8), 0, 0); // the straw bag
}

/** The old man: stooped, fedora, white moustache and hair, a cane that plants on the contact frames. */
function grandpa(p, f) {
  const s = STRIDE[f], b = s.bob, skin = "#f0c29a", knit = "#8a6a4a", hat = "#5c5f66", white = "#e8e4dc";
  arm(p, 42, 58 + b, -s.arm * 0.5, shade(knit, 0.76), shade(skin, 0.85), 30);
  legs(p, s, 38, 98 + b, "#4b4f5c", "#2e2a2a");
  p.volume(p.poly([[26, 102 + b], [52, 102 + b], [62, 58 + b], [34, 52 + b]], knit), knit, 2);
  head(p, 36, 24 + b, skin, { cheek: "#f4a8a0" });
  p.box(38, 34 + b, 10, 16, white, 3, 0); p.box(60, 46 + b, 14, 5, white, 2, 0); // white hair at the nape, moustache
  p.box(37, 12 + b, 34, 15, hat, 4); p.box(38, 20 + b, 32, 3, "#2b2b30", 0, 0); p.box(31, 24 + b, 46, 5, hat, 2);
  const [hx, hy] = arm(p, 52, 60 + b, s.arm * 0.5 + 0.4, shade(knit, 1.12), skin, 28), plant = f % 2 === 0;
  p.line([[hx, hy - 2], [hx + (plant ? 12 : 6), plant ? 150 : 142]], "#6b4426", 5); p.line([[hx - 6, hy - 5], [hx + 1, hy - 8]], "#6b4426", 5);
}

/** The newsboy: a kid in a flat cap and braces, a stack of papers under his arm, shouting the news. */
function newsboy(p, f) {
  const s = STRIDE[f], b = s.bob, skin = "#f0c29a", shirt = "#e8e2d0", cap = "#7a6a4a";
  arm(p, 36, 72 + b, -s.arm, shade(shirt, 0.78), shade(skin, 0.85), 26);
  legs(p, s, 40, 114 + b, "#d8d2c4", "#3a2a22", 10);
  p.box(28, 102 + b, 28, 16, "#5a4a3a", 3); // short trousers
  p.volume(p.box(27, 66 + b, 30, 40, shirt, 7), shirt, 2);
  p.line([[33, 68 + b], [34, 104 + b]], "#a33a2e", 4); // a brace
  head(p, 24, 34 + b, skin, { open: true });
  for (const x of [41, 46]) p.box(x, 52 + b, 2, 2, "#c97a5a", 0, 0); // freckles
  p.box(23, 28 + b, 38, 14, cap, 6); for (const x of [28, 36, 44, 52]) p.box(x, 32 + b, 3, 3, shade(cap, 0.76), 0, 0); p.box(53, 37 + b, 16, 5, shade(cap, 0.8), 2);
  p.box(40, 74 + b, 24, 22, PAPER, 2); for (const y of [80, 87]) p.box(44, y + b, 16, 2, GREY, 0, 0); // the stack against his side
  p.oval(54, 90 + b, 11, 11, skin, 3); // his hand under the stack
}

/** The office clerk: tall, navy suit, red tie, fedora, a briefcase swinging. */
function clerk(p, f) {
  const s = STRIDE[f], b = s.bob, skin = "#e8b488", suit = "#2f3b5c", hat = "#2a2a33";
  arm(p, 36, 56 + b, -s.arm, shade(suit, 0.74), shade(skin, 0.85), 38);
  legs(p, s, 42, 104 + b, suit, "#1c1a1a");
  p.volume(p.poly([[28, 52 + b], [58, 52 + b], [60, 108 + b], [26, 108 + b]], suit), suit, 2);
  p.poly([[42, 52 + b], [56, 52 + b], [50, 70 + b]], PAPER, 3); p.line([[50, 55 + b], [50, 69 + b]], "#b4323f", 4); // shirt + tie
  head(p, 26, 20 + b, skin, { mouth: "#8a4a3a", cheek: "#e89a86" });
  p.box(27, 23 + b, 13, 18, "#3a2a20", 4); // hair at the back, up to the brim
  p.box(28, 6 + b, 34, 17, hat, 4); p.box(29, 15 + b, 32, 3, "#8a2a2a", 0, 0); p.box(21, 20 + b, 48, 5, hat, 2);
  const [hx, hy] = arm(p, 46, 56 + b, s.arm, shade(suit, 1.18), skin, 38);
  p.line([[hx - 4, hy - 1], [hx - 2, hy + 3]], INK, 3); p.line([[hx + 4, hy - 1], [hx + 2, hy + 3]], INK, 3);
  p.box(hx - 13, hy + 2, 27, 18, "#6b3f22", 3); p.box(hx - 1, hy + 6, 4, 3, "#d9a63a", 0, 0); // briefcase + clasp
}

/** The young woman: a full polka-dot skirt that sways, a ponytail with a bow, a handbag on her forearm. */
function girl(p, f) {
  const s = STRIDE[f], b = s.bob, skin = "#f0c29a", dress = "#3f8fb0", hair = "#c98a3a", sw = s.arm * 3;
  arm(p, 36, 56 + b, -s.arm, shade(skin, 0.85), shade(skin, 0.85), 32);
  legs(p, s, 42, 108 + b, skin, PAPER, 9);
  p.poly([[26, 20 + b], [12 - sw, 26 + b], [6 - sw, 48 + b], [16 - sw, 52 + b], [28, 34 + b]], hair); // ponytail, swinging
  p.volume(p.poly([[30, 74 + b], [54, 74 + b], [70 + sw, 118 + b], [14 + sw, 118 + b]], dress), dress, 2);
  for (const [x, y] of [[26, 98], [40, 90], [54, 102], [34, 110], [48, 112], [60, 112]]) p.box(x + sw * (y - 74) / 44, y + b, 4, 4, WHITE, 0, 0);
  p.box(16 + sw, 116 + b, 52, 3, PAPER, 0, 0); // petticoat hem
  p.box(30, 50 + b, 26, 28, dress, 7); p.box(30, 73 + b, 26, 4, PAPER, 0, 0); // bodice + belt
  p.oval(22, 10 + b, 40, 38, hair); head(p, 27, 16 + b, skin, { mouth: "#c8323f", cheek: "#f0a0ac" });
  p.poly([[28, 22 + b], [44, 11 + b], [62, 18 + b], [52, 24 + b], [40, 22 + b]], hair, 3); p.box(22, 14 + b, 11, 9, "#e0616e", 3); // fringe + bow
  p.line([[50, 28 + b], [53, 26 + b]], INK, 3); // eyelash
  const [hx, hy] = arm(p, 46, 56 + b, 0.6, skin, skin, 24);
  p.line([[hx - 9, hy + 3], [hx - 4, hy - 5], [hx + 2, hy + 3]], "#9e2a40", 3); p.box(hx - 12, hy + 3, 18, 15, "#d94f6b", 4); // handbag
}

/** The reader: bowler hat, brown coat, nose in an open newspaper that flutters as he walks. */
function reader(p, f) {
  const s = STRIDE[f], b = s.bob, skin = "#f0c29a", coat = "#7d6a52", flap = f % 2 ? 2 : 0;
  arm(p, 36, 56 + b, -s.arm * 0.4, shade(coat, 0.74), shade(skin, 0.85), 30);
  legs(p, s, 40, 102 + b, "#5a5f68", "#2e2420");
  p.volume(p.box(24, 50 + b, 36, 58, coat, 9), coat, 2); p.poly([[44, 50 + b], [56, 50 + b], [50, 62 + b]], PAPER, 3);
  for (const y of [70, 82, 94]) p.box(54, y + b, 3, 3, "#3a2f2a", 0, 0);
  head(p, 24, 18 + b, skin);
  p.box(26, 24 + b, 12, 12, "#4a3a30", 3); p.oval(27, 4 + b, 34, 20, "#3a2f2a"); p.box(21, 20 + b, 46, 4, "#3a2f2a", 2); // hair, bowler
  p.box(52, 42 + b + flap, 36, 42 - flap, PAPER, 2); p.box(55, 46 + b + flap, 30, 5, INK, 0, 0); // the paper and its masthead
  for (let y = 55; y < 80; y += 5) { p.box(55, y + b + flap, 13, 2, GREY, 0, 0); p.box(72, y + b + flap, 13, 2, GREY, 0, 0); }
  arm(p, 46, 56 + b, 0.5, shade(coat, 1.12), skin, 14);
}

const PAINT = [lady, grandpa, newsboy, clerk, girl, reader];
// The strollers on the sidewalk, one per person: ph spreads them along it, dir is where they walk, v who they are.
// The band they loop in is barely wider than the screen, so a second copy of anyone would show twice at once.
export const PEDS = [{ ph: 0.05, dir: 1, v: 0 }, { ph: 0.21, dir: -1, v: 1 }, { ph: 0.38, dir: 1, v: 2 }, { ph: 0.55, dir: -1, v: 3 }, { ph: 0.71, dir: 1, v: 4 }, { ph: 0.87, dir: -1, v: 5 }];
export const PEDS_ART = {};
for (let v = 0; v < PED_KINDS; v++) for (let f = 0; f < PED_FRAMES; f++) PEDS_ART[`ped${v}_${f}`] = { w: 90, h: 150, paint: (p) => PAINT[v](p, f) };
