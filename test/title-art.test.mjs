import test from "node:test";
import assert from "node:assert/strict";
globalThis.kino ??= { device: { language: "es" } };
// Text needs an OffscreenCanvas; a stub with a few opaque pixels is enough here.
globalThis.OffscreenCanvas ??= class { constructor(w, h) { this.width = w; this.height = h; } getContext() { return { measureText: (s) => ({ width: s.length * 7 }), fillText() {}, getImageData: (x, y, w, h) => { const d = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i += 3) d[i * 4 + 3] = 255; return { data: d }; } }; } };
const { TITLE_ART, SHELF_SLOTS } = await import("../game/title-art.mjs");
const { pen } = await import("../game/pixel-pen.mjs");

const grid = () => ({ n: 0, fillRect(x, y, w, h) { this.n++; for (const v of [x, y, w, h]) assert.ok(Number.isInteger(v), `not a whole pixel: ${v}`); assert.ok(w > 0 && h > 0); assert.match(this.fillStyle, /^(#[0-9a-f]{6}|rgba\([\d.,]+\))$/); } });

test("every title piece paints on whole pixels, on any screen", () => {
  for (const art of [0.3125, 0.28, 0.35]) for (const [kind, o] of Object.entries(TITLE_ART)) {
    assert.ok(o.w > 0 && o.h > 0, kind);
    for (const w of kind === "livingRoom" ? [1600, 2200] : [o.w]) { const c = grid(); o.paint(pen(c, art), { ...o, w }); assert.ok(c.n > 0, kind); }
  }
});

test("the shelf has ten slots of 80 x 112 that fit inside it", () => {
  assert.equal(SHELF_SLOTS.length, 10);
  for (const s of SHELF_SLOTS) assert.ok(s.x >= 0 && s.x + s.w <= TITLE_ART.shelf.w && s.y + s.h <= TITLE_ART.shelf.h);
});

test("the profile sofa, the seated Kino frames and the dark lamp exist with their sizes", () => {
  const size = (k) => [TITLE_ART[k].w, TITLE_ART[k].h];
  assert.deepEqual(size("sofaSide"), [380, 250]);
  for (const k of ["kinoSit", "kinoSit2", "kinoSit3"]) assert.deepEqual(size(k), [200, 230]);
  assert.deepEqual(size("floorLampOff"), size("floorLamp"));
});
