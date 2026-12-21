// Which frame of the NPCs' pixel art (npcs-art.mjs) to show. Pure, so the choice is testable; main.js does the drawing.
import { FINAL, TUNING } from "./sim.mjs";

/** Townsfolk, front view: a 6-frame routine, one frame every 420 ms. */
export const npcPose = (ms) => "idle" + (Math.floor(ms / 420) % 6);
/** A pedestrian: the 6 walk frames, `step` ms each. */
export const pedPose = (ms, step = 140) => "walk" + (Math.floor(ms / step) % 6);
/** Rollo floats (6 frames, 140 ms) or, while he speaks, talks (4 frames). */
export const rolloPose = (ms, talking) => (talking ? "talk" + (Math.floor(ms / 140) % 4) : "float" + (Math.floor(ms / 140) % 6));
/** ClaudIA behind her window: `blink` closes her eyes; `talking` alternates the two speaking mouths. */
export const claudiaPose = (ms, { blink = false, talking = false } = {}) => (blink ? "idle1" : talking ? "idle" + (2 + (Math.floor(ms / 160) % 2)) : "idle0");
/** A static blob: walks at 120 ms a frame; squashed, the flat frames spread over the time it stays flat. */
export function enemyPose(e, clock) {
  if (e.flat > 0) return "flat" + Math.min(2, Math.floor((1 - e.flat / TUNING.flatMs) * 3));
  return "walk" + (Math.floor(clock / 120) % 6);
}
/** La Estática: `ms` is the time in `state` (the sim's b.t); `finaleT` is the ending's clock (null before it). */
export function estaticaPose(state, ms, finaleT = null) {
  if (finaleT !== null) return finaleT < 1200 ? "hit" + (2 + (Math.floor(finaleT / 200) % 2)) : "gone" + Math.min(5, Math.floor((finaleT - 1200) / 1500 * 6)); // the fade lasts 1500 ms
  switch (state) {
    case "windup": return "angry" + Math.min(3, Math.floor(ms / (FINAL.windupMs / 4)));
    case "charge": return ms < 300 ? "angry4" : "angry5";
    case "dip": return ms < 400 ? "hit0" : "hit1";
    case "stunned": return "hit" + (2 + (Math.floor(ms / 250) % 2));
    default: return "idle" + (Math.floor(ms / 300) % 4);
  }
}

// --- Clothing colour variants: the same pixels with some palette entries re-hued. Rules select by HSL, never by index.
export function hexToHsl(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const h = !d ? 0 : mx === r ? ((g - b) / d + 6) % 6 * 60 : mx === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
  return { h, s, l };
}
export function hslToHex({ h, s, l }) {
  const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return "#" + [f(0), f(8), f(4)].map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("");
}
/** Does `hex` fall in the rule's selection: hue range `h` [from, to] (from > to wraps past red), `minS`, lightness range `l` [lo, hi]? */
export function selects(hex, rule) {
  const { h, s, l } = hexToHsl(hex), [h0, h1] = rule.h;
  return s >= rule.minS && l >= rule.l[0] && l <= rule.l[1] && (h0 <= h1 ? h >= h0 && h <= h1 : h >= h0 || h <= h1);
}
/** A new palette: the selected entries get hue `rule.hue` (own lightness, so the shading stays), with optional `sat` / `lum` scales. */
export const recolor = (palette, rule) => palette.map((hex) => {
  if (!selects(hex, rule)) return hex;
  const { s, l } = hexToHsl(hex);
  return hslToHex({ h: rule.hue, s: Math.min(1, s * (rule.sat ?? 1)), l: Math.min(1, l * (rule.lum ?? 1)) });
});
const looks = (sel, ...to) => [null, ...to.map((t) => ({ ...sel, ...t }))]; // the first look is the original
/** Per NPC art prefix: the looks to wear (null = as drawn). Colours are 1950s: muted, never neon. */
export const NPC_LOOKS = {
  MAILMAN: looks({ h: [225, 275], minS: 0.2, l: [0.1, 0.5] }, { hue: 140, sat: 0.7 }, { hue: 25, sat: 0.9, lum: 1.05 }, { hue: 200, sat: 0.4 }),
  FLYER: looks({ h: [350, 12], minS: 0.55, l: [0.3, 0.55] }, { hue: 45, sat: 0.8, lum: 1.05 }, { hue: 175, sat: 0.6 }, { hue: 335, sat: 0.55, lum: 0.8 }),
  VENDOR: looks({ h: [350, 10], minS: 0.4, l: [0.33, 0.45] }, { hue: 140, sat: 0.9 }, { hue: 45 }, { hue: 215 }),
  PED0: looks({ h: [350, 10], minS: 0.5, l: [0.3, 0.6] }, { hue: 175, sat: 0.6 }, { hue: 45, sat: 0.8 }, { hue: 270, sat: 0.4 }),
  PED1: looks({ h: [11, 17], minS: 0.4, l: [0.2, 0.45] }, { hue: 140, sat: 0.55 }, { hue: 215, sat: 0.4 }, { hue: 0, sat: 0.1, lum: 1.1 }),
  PED3: looks({ h: [225, 250], minS: 0.15, l: [0.15, 0.4] }, { hue: 0, sat: 0.05, lum: 1.05 }, { hue: 140, sat: 1.5 }, { hue: 20, sat: 1.6 }),
  PED2: looks({ h: [350, 12], minS: 0.5, l: [0.28, 0.5] }, { hue: 140, sat: 0.75 }, { hue: 45, sat: 0.85 }, { hue: 215, sat: 0.6 }), // cap + shorts; his hair and skin are warmer than hue 12
  PED4: looks({ h: [350, 6], minS: 0.55, l: [0.3, 0.5] }, { hue: 205, sat: 0.6 }, { hue: 150, sat: 0.6 }, { hue: 45, sat: 0.85, lum: 1.05 }), // dress (and heels); hair, skin, bag are warmer
  PED5: looks({ h: [225, 275], minS: 0.08, l: [0.2, 0.5] }, { hue: 215, sat: 3.5 }, { hue: 40, sat: 2.5 }, { hue: 175, sat: 3 }), // the jeans, which are a greyish blue
};
