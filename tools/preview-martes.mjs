// Renders level 1's art to a PNG, in Node without dependencies: node tools/preview-martes.mjs [out.png] [scale]
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { fileURLToPath } from "node:url";

globalThis.kino ??= { device: { language: "es" } };
// Text needs an OffscreenCanvas; here every glyph box becomes dashes, enough to see where the words go.
globalThis.OffscreenCanvas ??= class { constructor(w, h) { this.width = w; this.height = h; } getContext() { const self = this; return { measureText: (s) => ({ width: s.length * 7 }), fillText(s) { self.len = s.length; }, getImageData: (x, y, w, h) => { const d = new Uint8Array(w * h * 4), n = (self.len ?? 6) * 6, x0 = (w - n) >> 1; for (let j = Math.floor(h * 0.3); j < h * 0.7; j++) for (let i = x0; i < x0 + n; i++) if ((i - x0) % 6 < 4) d[(j * w + i) * 4 + 3] = 255; return { data: d }; } }; } };
const { pen } = await import("../game/pixel-pen.mjs");
const { createStreet, rng } = await import("../game/street.mjs");
const { MARTES, MARTES_LANES, paintStorm } = await import("../game/levels/martes/martes-art.mjs");
const { LEVEL_ART } = await import("../game/level-art.mjs");

const ART = 0.3125, W = 900, SCENE_H = 262, FLOOR_PX = 236, SHEET_H = 330, H = SCENE_H + SHEET_H;
const rgba = (s) => { if (s[0] === "#") return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 1]; const v = s.match(/[\d.]+/g).map(Number); return [v[0], v[1], v[2], v[3] ?? 1]; };
/** A canvas that only knows fillStyle and fillRect; origin moves where the next drawing lands. */
const surface = (w, h) => ({
  w, h, px: new Uint8ClampedArray(w * h * 4), ox: 0, oy: 0, fillStyle: "#000000",
  fillRect(x, y, rw, rh) {
    const [r, g, b, a] = rgba(this.fillStyle);
    for (let j = Math.max(0, y + this.oy); j < Math.min(h, y + this.oy + rh); j++) for (let i = Math.max(0, x + this.ox); i < Math.min(w, x + this.ox + rw); i++) {
      const k = (j * w + i) * 4, old = this.px[k + 3] / 255, out = a + old * (1 - a);
      for (const [c, v] of [[0, r], [1, g], [2, b]]) this.px[k + c] = (v * a + this.px[k + c] * old * (1 - a)) / out;
      this.px[k + 3] = out * 255;
    }
  },
  blit(src, sx, sy, sw, sh, dx, dy) { const keep = this.fillStyle; for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) { const k = ((sy + j) * src.w + sx + i) * 4; if (src.px[k + 3]) { this.fillStyle = `rgba(${src.px[k]},${src.px[k + 1]},${src.px[k + 2]},${src.px[k + 3] / 255})`; this.fillRect(dx + i - this.ox, dy + j - this.oy, 1, 1); } } this.fillStyle = keep; },
});
const crc = (() => { const t = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }); return (b) => { let c = ~0; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; }; })();
const png = (s, scale) => {
  const w = s.w * scale, h = s.h * scale, raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (Math.floor(y / scale) * s.w + Math.floor(x / scale)) * 4, o = y * (w * 3 + 1) + 1 + x * 3; for (let c = 0; c < 3; c++) raw[o + c] = s.px[k + c]; }
  const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), n = Buffer.alloc(4), z = Buffer.alloc(4); n.writeUInt32BE(data.length); z.writeUInt32BE(crc(b)); return Buffer.concat([n, b, z]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
};

const c = surface(W, H);
paintStorm(c, W, SCENE_H, ART, rng(3));
c.fillStyle = "#26303a"; c.fillRect(0, SCENE_H, W, SHEET_H);
// the ground: tile 0, the sidewalk
const tiles = surface(120, 30); LEVEL_ART.tiles.paint(pen(tiles, ART));
for (let x = 0; x < W; x += 30) c.blit(tiles, 0, 0, 30, 30, x, FLOOR_PX);
// the climbable buildings side by side, with their parts outlined (preview only)
const OUTLINE = { solid: "#ff2fd6", oneway: "#00e5ff", bounce: "#ffee00" };
const frame = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x, y, w, 1); c.fillRect(x, y + h - 1, w, 1); c.fillRect(x, y, 1, h); c.fillRect(x + w - 1, y, 1, h); };
let bx = 10;
for (const [kind, seed] of [["house50", 3], ["diner", 5], ["flats50", 2], ["hotel50", 4], ["cinema50", 6]]) {
  const o = MARTES[kind].make(rng(seed, kind.length)), x = Math.round(bx * ART), y = FLOOR_PX - Math.round(o.h * ART);
  c.ox = x; c.oy = y; MARTES[kind].paint(pen(c, ART), o); c.ox = c.oy = 0;
  for (const q of MARTES[kind].parts(o)) frame(x + Math.round(q.x * ART), y + Math.round(q.y * ART), Math.max(2, Math.round(q.w * ART)), Math.max(2, Math.round(q.h * ART)), OUTLINE[q.type]);
  bx += o.w + 50;
}
// the pieces of the level, and the other tiles, at the same scale
const row = (names, y0) => {
  let x = 4;
  for (const k of names) {
    const o = LEVEL_ART[k] ?? MARTES[k], n = LEVEL_ART[k] ? o : { ...o.make(rng(3, 5)), paint: o.paint };
    c.ox = x; c.oy = y0; n.paint(pen(c, ART), { ...n, seed: 5 }); c.ox = c.oy = 0;
    if (n.platform) frame(x + Math.round(n.platform.x * ART), y0 + Math.round(n.platform.y * ART), Math.max(2, Math.round(n.platform.w * ART)), Math.max(2, Math.round(n.platform.h * ART)), OUTLINE.oneway);
    x += Math.round(n.w * ART) + 8;
  }
};
row(["basket", "hangsign", "rollawning", "clothesline", "flowerbox", "truck50", "skateboard", "awning", "reel", "reel1", "reel2", "reel3"], SCENE_H + 4);
row(["sign88", "newsstand", "flyer", "photo", "mailman", "flyergirl", "rodcable", "frame", "rollo"], SCENE_H + 154);
for (let k = 0; k < 4; k++) c.blit(tiles, k * 30, 0, 30, 30, 4 + k * 32, H - 36);
const out = process.argv[2] ?? fileURLToPath(new URL("./martes-art.png", import.meta.url));
writeFileSync(out, png(c, Number(process.argv[3] ?? 1)));
console.log("wrote", out);
