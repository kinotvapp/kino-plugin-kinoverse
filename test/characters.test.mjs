import test from "node:test";
import assert from "node:assert/strict";
globalThis.kino ??= { device: { language: "es" } };
const { CHARACTERS } = await import("../game/characters-art.mjs");
const { pen } = await import("../game/pixel-pen.mjs");

/** A context that only knows fillRect, and refuses anything off the pixel grid. */
const grid = () => ({ n: 0, fillRect(x, y, w, h) { this.n++; for (const v of [x, y, w, h]) assert.ok(Number.isInteger(v), `not a whole pixel: ${v}`); assert.ok(w > 0 && h > 0); assert.match(this.fillStyle, /^(#[0-9a-f]{6}|rgba\([\d.,]+\))$/); } });

test("every character, boss frame and small piece paints on whole pixels, on any screen", () => {
  for (const art of [0.3125, 0.28, 0.35]) for (const [kind, o] of Object.entries(CHARACTERS)) {
    assert.ok(o.w > 0 && o.h > 0, kind);
    for (const seed of [undefined, 3]) { const c = grid(); o.paint(pen(c, art), { ...o, seed }); assert.ok(c.n > 0, kind); }
  }
});

test("static frames are deterministic and differ from each other", () => {
  const sig = (kind) => { const out = []; CHARACTERS[kind].paint(pen({ fillStyle: "", fillRect(x, y, w, h) { out.push(`${x},${y},${w},${h},${this.fillStyle}`); } }, 0.3125), {}); return out.join("|"); };
  assert.equal(sig("maton_walk0"), sig("maton_walk0"));
  assert.notEqual(sig("estatica_idle0"), sig("estatica_idle1"));
  assert.notEqual(sig("maton_walk0"), sig("maton_walk1"));
});
