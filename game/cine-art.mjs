// The Cine Kino of act 1, painted with the pixel pen like the street: its facade (the posters are drawn on it by the page,
// in the slots below), ClaudIA in her booth, and the poster of a film the plugins could not bring.
import { t } from "./kit/index.mjs";
import { INK, shade } from "./pixel-pen.mjs";

const RED = "#ef4444", GOLD = "#ffc53d", CREAM = "#f3e9dc", WALL = "#7f2f3d";
/** Where the page draws today's posters on the facade, in its own units (x, y of the top-left; 120 x 180 each). */
export const POSTER = { w: 120, h: 180 };
export const SLOTS = [70, 240, 410, 580, 750].map((x) => ({ x, y: 330 }));
/** ClaudIA's window and the doors, in the facade's units. */
export const BOOTH = { x: 940, w: 190 }, DOORS = { x: 1160, w: 300 };

const bulbs = (p, x0, x1, y, on) => { for (let x = x0; x < x1; x += 22) p.oval(x, y, 10, 10, on ? "#ffe27a" : "#6a5a3a", 0); };

export const CINE = {
  cinemaKino: {
    w: 1500, h: 620,
    paint(p, o) {
      const { w, h } = this, lit = o.lit !== false, wall = lit ? WALL : shade(WALL, 0.55);
      const s = p.box(10, 110, w - 20, h - 110, wall); p.bricks(s, wall); p.volume(s, wall, 4); p.shadow(15, 115, w - 30, 30, wall);
      // The marquee: CINE KINO, a film reel on top.
      p.poly([[440, 120], [500, 40], [w - 500, 40], [w - 440, 120]], shade(wall, 1.3));
      p.oval(w / 2 - 40, 0, 80, 80, GOLD); for (const [a, b] of [[0, -20], [19, -6], [12, 16], [-12, 16], [-19, -6]]) p.oval(w / 2 + a - 7, 40 + b - 7, 14, 14, INK, 0);
      p.box(330, 100, w - 660, 140, "#2c2430", 10, 7);
      p.box(346, 116, w - 692, 108, lit ? "#fff4d8" : "#8d867a", 6, 4);
      p.text("CINE KINO", w / 2, 172, 74, w - 760, lit ? "#b4323f" : "#4a3a3a");
      bulbs(p, 344, w - 344, 104, lit); bulbs(p, 344, w - 344, 230, lit);
      // «Cartelera» over the poster wall and the frames of the five posters.
      p.box(54, 262, 830, 48, "#2c2430", 6); p.text(t({ es: "CARTELERA DE HOY", en: "TODAY'S FILMS" }), 469, 287, 34, 780, lit ? GOLD : "#6a5a3a");
      for (const sl of SLOTS) { p.box(sl.x - 12, sl.y - 12, 144, 204, GOLD, 4); p.box(sl.x - 4, sl.y - 4, 128, 188, INK, 0, 0); }
      // The awning of the box office and the doors.
      p.poly([[900, 270], [w - 30, 270], [w - 10, 318], [880, 318]], RED); bulbs(p, 892, w - 20, 304, lit);
      p.box(BOOTH.x, 330, BOOTH.w, 290, "#5a2430", 4);
      p.box(BOOTH.x + 18, 350, BOOTH.w - 36, 150, lit ? "#ffe9a8" : "#4a4a5a", 6, 5); // her window: ClaudIA is drawn in it
      p.box(BOOTH.x - 6, 500, BOOTH.w + 12, 22, GOLD, 3); p.text(t({ es: "TAQUILLA", en: "BOX OFFICE" }), BOOTH.x + BOOTH.w / 2, 560, 26, BOOTH.w - 20, CREAM);
      for (let i = 0; i < 3; i++) { const x = DOORS.x + i * 100; p.box(x, 340, 100, h - 340, "#b4323f"); p.box(x + 14, 356, 72, 190, lit ? "#ffd98a" : "#5a5560", 0, 4); p.oval(x + (i === 1 ? 14 : 72), 470, 12, 12, GOLD, 3); }
    },
  },
  claudia: {
    w: 120, h: 130,
    paint(p, o) {
      const blink = o.blink;
      p.oval(18, 8, 84, 84, "#3b2a4a"); // hair
      p.box(14, 50, 22, 70, "#3b2a4a", 8, 4); p.box(84, 50, 22, 70, "#3b2a4a", 8, 4);
      p.oval(28, 22, 64, 72, "#f2c7a5");
      p.box(24, 14, 72, 26, "#3b2a4a", 12, 0); p.box(32, 4, 56, 18, RED, 4); p.box(30, 18, 60, 8, shade(RED, 0.7), 0, 3); // cap
      for (const x of [42, 66]) p.box(x, 50, 10, blink ? 3 : 12, INK, 2, 0);
      p.oval(36, 66, 12, 8, "#f59b9b", 0); p.oval(72, 66, 12, 8, "#f59b9b", 0);
      p.box(50, 74, 20, 6, shade(RED, 0.85), 3, 0);
      p.poly([[20, 130], [26, 100], [94, 100], [100, 130]], RED); p.box(52, 100, 16, 30, CREAM, 0, 3); // uniform
      p.line([[22, 50], [22, 30], [60, 16]], INK, 4); p.oval(14, 44, 14, 18, "#2c2430", 3); // headset
    },
  },
  /** A film the plugins could not bring: our own poster, with its invented title. */
  fakePoster: {
    w: 120, h: 180,
    paint(p, o) {
      const c = ["#3f6fa8", "#8a4a9e", "#2f7d5b", "#c9772e"][o.n % 4];
      p.box(0, 0, 120, 180, c, 0, 0);
      p.oval(20, 30, 80, 80, shade(c, 1.35), 0); p.oval(38, 48, 44, 44, shade(c, 1.7), 0);
      p.text(o.title, 60, 140, 15, 110, "#ffffff");
    },
  },
};
