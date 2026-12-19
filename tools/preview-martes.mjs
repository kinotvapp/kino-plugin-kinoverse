// Renders level 1's art to a PNG, in Node without dependencies: node tools/preview-martes.mjs [out.png] [scale]
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { fileURLToPath } from "node:url";

globalThis.kino ??= { device: { language: "es" } };
// Text needs an OffscreenCanvas; here every glyph box becomes dashes, enough to see where the words go.
globalThis.OffscreenCanvas ??= class { constructor(w, h) { this.width = w; this.height = h; } getContext() { const self = this; return { measureText: (s) => ({ width: s.length * 7 }), fillText(s) { self.len = s.length; }, getImageData: (x, y, w, h) => { const d = new Uint8Array(w * h * 4), n = (self.len ?? 6) * 6, x0 = (w - n) >> 1; for (let j = Math.floor(h * 0.3); j < h * 0.7; j++) for (let i = x0; i < x0 + n; i++) if ((i - x0) % 6 < 4) d[(j * w + i) * 4 + 3] = 255; return { data: d }; } }; } };
const { pen } = await import("../game/pixel-pen.mjs");
const { createStreet, rng } = await import("../game/street.mjs");
const { MARTES, MARTES_LANES, paintStorm } = await import("../game/martes-art.mjs");
const { LEVEL_ART } = await import("../game/level-art.mjs");

const ART = 0.3125, W = 600, SCENE_H = 270, SHEET_H = 282, H = SCENE_H + SHEET_H;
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
const street = createStreet(7, MARTES_LANES, MARTES), cam = 1200;
for (const [i, lane] of MARTES_LANES.entries()) {
  for (const o of street.visible(i, cam * lane.factor, cam * lane.factor + W / ART)) {
    c.ox = Math.round((o.x - cam * lane.factor) * ART); c.oy = Math.round(o.y * ART);
    MARTES[o.kind].paint(pen(c, ART), o);
  }
  if (lane.name === "town") { // the ground goes in front of the town and behind the buildings: the tiles, one tile wide at a time
    const tiles = surface(120, 30); LEVEL_ART.tiles.paint(pen(tiles, ART)); c.ox = c.oy = 0;
    for (let x = 0, k = 0; x < W; x += 30, k++) { c.blit(tiles, 0, 0, 30, 30, x, Math.round(676 * ART)); }
  }
}
c.ox = c.oy = 0;
// the pieces of the level, and the other tiles, at the same scale
let x = 4;
const show = (name, o, seed) => { c.ox = x; c.oy = SCENE_H + 3; o.paint(pen(c, ART), seed ? { ...o, seed } : o); x += Math.round(o.w * ART) + 6; };
for (const k of ["frame", "rollo", "gate", "vendor", "bolt", "clocktower"]) show(k, LEVEL_ART[k], 5);
{ const tiles = surface(120, 30); LEVEL_ART.tiles.paint(pen(tiles, ART)); for (let k = 0; k < 4; k++) { c.ox = 0; c.oy = 0; c.blit(tiles, k * 30, 0, 30, 30, 4 + k * 32, H - 36); } }
const out = process.argv[2] ?? fileURLToPath(new URL("./martes-art.png", import.meta.url));
writeFileSync(out, png(c, Number(process.argv[3] ?? 1)));
console.log("wrote", out);
