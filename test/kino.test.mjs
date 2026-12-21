import { test } from "node:test";
import assert from "node:assert/strict";
const A = await import("../game/kino-art.mjs");
const { decodeFrame } = await import("../game/maton-sprite.mjs");
const { kinoPose } = await import("../game/kino-sprite.mjs");

for (const [n, min] of [[72, 300], [54, 150]]) {
  test(`KINO${n} frames decode whole`, () => {
    const cell = A[`KINO${n}_CELL`], art = { cell, codes: A[`KINO${n}_CODES`], frames: A[`KINO${n}_FRAMES`] }, { w, h, feet, colors } = cell;
    for (const [name, s] of Object.entries(art.frames)) {
      assert.equal(s.split("|").length, h, name);
      const px = decodeFrame(art, name);
      assert.equal(px.length, w * h, name);
      assert.ok(px.every((v) => v <= colors), name);
      assert.ok(px.filter(Boolean).length >= min, name);
    }
    for (const name of ["idle0", "walk0", "run0"]) {
      const px = decodeFrame(art, name);
      assert.ok(px.slice((feet - 2) * w, (feet + 1) * w).some(Boolean), `${name} soles`);
    }
  });
}

test("kinoPose always names an existing frame", () => {
  for (const dead of [false, true]) for (const grounded of [true, false]) for (let vy = -1200; vy <= 1200; vy += 150)
    for (const skid of [false, true]) for (const speed of [0, 300, 700]) for (let phase = 0; phase <= 20; phase += 3.3)
      for (let idleMs = 0; idleMs <= 8000; idleMs += 250) for (const landMs of [0, 50]) {
        const n = kinoPose({ dead, deadMs: idleMs, grounded, vy, skid, speed, running: speed > 500, phase, idleMs, landMs });
        assert.ok(A.KINO72_FRAMES[n] && A.KINO54_FRAMES[n], n);
      }
});

test("kinoPose exact picks", () => {
  const base = { dead: false, deadMs: 0, grounded: true, vy: 0, skid: false, speed: 0, running: false, phase: 0, idleMs: 0, landMs: 0 };
  const pose = (o) => kinoPose({ ...base, ...o });
  assert.equal(pose({ dead: true }), "hurt0");
  assert.equal(pose({ dead: true, deadMs: 5000 }), "hurt5");
  assert.equal(pose({ grounded: false, vy: -1000 }), "jump1");
  assert.equal(pose({ grounded: false, vy: 0 }), "jump3");
  assert.equal(pose({ grounded: false, vy: 800 }), "jump4");
  assert.equal(pose({ landMs: 50 }), "jump5");
  assert.equal(pose({ idleMs: 3500 }), "idle3");
  assert.equal(pose({}), "idle0");
});
