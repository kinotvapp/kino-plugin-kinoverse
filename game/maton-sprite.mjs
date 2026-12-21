// The Matón's pixel art lives as code in maton-art.mjs; this decodes a frame and picks which one to show.
import { MATON_CELL, MATON_CODES, MATON_FRAMES } from "./maton-art.mjs";

/** art = { cell, codes, frames }; a frame name -> Uint8Array(w * h) of palette indices (0 = empty, c >= 1 is palette[c - 1]). */
export function decodeFrame({ cell, codes, frames }, name) {
  const { w, h, colors } = cell, out = new Uint8Array(w * h);
  frames[name].split("|").forEach((row, y) => {
    let x = 0;
    for (let i = 0; i < row.length; i++) {
      const c = codes.indexOf(row[i]); let n = 1;
      const k = codes.indexOf(row[i + 1]);
      if (k > colors) { n = k - colors + 1; i++; }
      if (c > 0) out.fill(c, y * w + x, y * w + Math.min(w, x + n));
      x += n;
    }
  });
  return out;
}
export const decodeMaton = (name) => decodeFrame({ cell: MATON_CELL, codes: MATON_CODES, frames: MATON_FRAMES }, name);

/** The frame to draw: `ms` is the time since the boss entered `state`. */
export function matonPose(state, ms) {
  const at = (p, n, step) => p + (Math.floor(ms / step) % n);
  switch (state) {
    case "walk": return at("walk", 8, 150);
    case "windup": return "charge" + Math.min(2, Math.floor(ms / 200));
    case "charge": return at("run", 8, 70);
    case "stunned": return ms < 150 ? "dazed0" : ms < 300 ? "dazed1" : ms < 500 ? "dazed2" : "dazed" + (3 + (Math.floor((ms - 500) / 220) % 3));
    case "hurt": return "hurt" + Math.min(3, Math.floor(ms / 200)); // BOSS.hurtMs = 800: the shock, then angry
    case "gone": return "fall" + Math.min(4, Math.floor(ms / 160));
    default: return at("idle", 4, 300);
  }
}
