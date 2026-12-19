import test from "node:test";
import assert from "node:assert/strict";
globalThis.kino ??= { device: { language: "es" } };
globalThis.OffscreenCanvas ??= class { constructor(w, h) { this.width = w; this.height = h; } getContext() { return { measureText: (s) => ({ width: s.length * 7 }), fillText() {}, getImageData: (x, y, w, h) => ({ data: new Uint8Array(w * h * 4).fill(255) }) }; } };
const { POSTERS } = await import("../game/posters-art.mjs");
const { pen } = await import("../game/pixel-pen.mjs");

/** A context that only knows fillRect, and refuses anything off the pixel grid. */
const grid = () => ({ n: 0, fillRect(x, y, w, h) { this.n++; for (const v of [x, y, w, h]) assert.ok(Number.isInteger(v), `not a whole pixel: ${v}`); assert.ok(w > 0 && h > 0); assert.match(this.fillStyle, /^(#[0-9a-f]{6}|rgba\([\d.,]+\))$/); } });

test("every poster, frame, stamp and icon paints on whole pixels, on any screen", () => {
  for (const art of [0.3125, 0.28, 0.35]) for (const [kind, o] of Object.entries(POSTERS)) {
    assert.ok(o.w > 0 && o.h > 0, kind);
    for (const seed of [undefined, 3]) { const c = grid(); o.paint(pen(c, art), { ...o, seed }); assert.ok(c.n > 0, kind); }
  }
});

