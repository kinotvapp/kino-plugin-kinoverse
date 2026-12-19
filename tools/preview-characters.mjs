// Renders the act-2 characters to a contact sheet, in Node without dependencies: node tools/preview-characters.mjs [out.png] [scale]
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { fileURLToPath } from "node:url";

globalThis.kino ??= { device: { language: "es" } };
// Text needs an OffscreenCanvas; here every glyph box becomes dashes, enough to see where the words go.
globalThis.OffscreenCanvas ??= class { constructor(w, h) { this.width = w; this.height = h; } getContext() { const self = this; return { measureText: (s) => ({ width: s.length * 7 }), fillText(s) { self.len = s.length; }, getImageData: (x, y, w, h) => { const d = new Uint8Array(w * h * 4), n = (self.len ?? 6) * 6, x0 = (w - n) >> 1; for (let j = Math.floor(h * 0.3); j < h * 0.7; j++) for (let i = x0; i < x0 + n; i++) if ((i - x0) % 6 < 4) d[(j * w + i) * 4 + 3] = 255; return { data: d }; } }; } };
const { pen } = await import("../game/pixel-pen.mjs");
const { CHARACTERS } = await import("../game/characters-art.mjs");

const ART = 0.3125, W = 920, H = 700;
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
c.fillStyle = "#26303a"; c.fillRect(0, 0, W, H);
// shelf by shelf, each kind at the game's pixel scale, wrapping at the sheet width
let x = 6, y = 6, rowH = 0;
for (const [kind, o] of Object.entries(CHARACTERS)) {
  if (kind === "estatica" || (process.argv[4] && !process.argv[4].split(",").includes(kind))) continue; // estatica = estatica_idle0; argv[4] filters kinds
  const w = Math.round(o.w * ART), h = Math.round(o.h * ART);
  if (x + w > W) { x = 6; y += rowH + 8; rowH = 0; }
  c.ox = x; c.oy = y; o.paint(pen(c, ART), o); c.ox = c.oy = 0;
  x += w + 8; rowH = Math.max(rowH, h);
}
const out = process.argv[2] ?? fileURLToPath(new URL("./characters-art.png", import.meta.url));
writeFileSync(out, png({ ...c, h: y + rowH + 6 }, Number(process.argv[3] ?? 2)));
console.log("wrote", out);
