// The traps of level 1, painted with the pixel pen: road-works cones and a barrier by the trenches, and the fallen cable of an
// electric puddle. The puddle's sparks and the bolts are drawn live by the page.
import { INK, shade } from "./pixel-pen.mjs";
import { rng } from "./street.mjs";

const STATIC = ["#4a4654", "#6d6878", "#6d6878", "#8f8a9c", "#b9b4c4", "#8a5a8a", "#4f8a94", "#ffffff"];
/** One frame of the chasing wall of static: noise with ragged, fraying edges and darker scanlines. */
const staticWall = (seed) => ({
  w: 300, h: 960,
  paint(p) {
    const r = rng(seed, 77), s = p.box(40, 0, 220, 960, STATIC[0], 0, 0);
    p.rows(s, (a, b, y) => {
      const dim = r() < 0.1, left = a - Math.floor(r() * 40), right = b + Math.floor(r() * 40);
      for (let x = left; x < right; x++) { if ((x < a || x >= b) && r() < 0.5) continue; const c = STATIC[Math.floor(r() * STATIC.length)]; p.rect(x, y, 1, 1, dim ? shade(c, 0.6) : c); }
    });
  },
});
const ORANGE = "#ff7a2f", WHITE = "#f3e9dc", RED = "#d23a3a";
/** One frame of the static that floods up the tower: noise with a ragged, fraying top edge. */
const staticFlood = (seed) => ({
  w: 600, h: 700,
  paint(p) {
    const r = rng(seed, 91), s = p.box(0, 40, 600, 660, STATIC[0], 0, 0);
    let edge = 0;
    p.rows(s, (a, b, y, j) => {
      const dim = r() < 0.1;
      for (let x = a; x < b; x++) {
        if (j < 14) { edge = Math.sin(x / 7 + seed) * 5 + Math.sin(x / 2.3) * 3; if (j < 7 + edge) continue; }
        const c = STATIC[Math.floor(r() * STATIC.length)]; p.rect(x, y, 1, 1, dim ? shade(c, 0.6) : c);
      }
    });
  },
});
export const TRAPS_ART = {
  staticFlood0: staticFlood(1), staticFlood1: staticFlood(2), staticFlood2: staticFlood(3),
  staticWall0: staticWall(1), staticWall1: staticWall(2), staticWall2: staticWall(3),
  cone: {
    w: 44, h: 64,
    paint(p) {
      p.volume(p.poly([[16, 4], [28, 4], [40, 54], [4, 54]], ORANGE), ORANGE, 3);
      p.box(10, 22, 24, 8, WHITE, 0, 0); p.box(7, 38, 30, 8, WHITE, 0, 0);
      p.box(0, 52, 44, 12, shade(ORANGE, 0.7), 2);
    },
  },
  barrier: {
    w: 170, h: 90,
    paint(p) {
      for (const x of [18, 140]) { p.line([[x, 30], [x - 12, 88]], INK, 6); p.line([[x, 30], [x + 12, 88]], INK, 6); }
      const s = p.box(0, 6, 170, 30, WHITE, 3);
      p.rows(s, (a, b, y, j) => { for (let x = a; x < b; x++) if (Math.floor((x - j) / 8) % 2 === 0) p.rect(x, y, 1, 1, RED); });
      p.oval(76, 0, 18, 14, "#ffcf4a", 3);
    },
  },
  cable: {
    w: 220, h: 120,
    paint(p) {
      p.volume(p.box(0, 0, 18, 120, "#5a4a3a"), "#5a4a3a", 2); // a broken pole stump
      p.box(-4, 0, 26, 8, "#3a2a20", 2);
      p.line([[14, 10], [60, 40], [110, 86], [170, 106], [216, 104]], INK, 6);
      p.line([[14, 10], [60, 40], [110, 86], [170, 106], [216, 104]], "#3a3f4d", 3);
    },
  },
  puddle: {
    w: 160, h: 24,
    paint(p) { p.oval(0, 4, 160, 20, "#2a3a5a", 3); p.oval(20, 8, 70, 6, "#4a6a9a", 0); },
  },
};
