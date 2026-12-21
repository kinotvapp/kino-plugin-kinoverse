import { test } from "node:test";
import assert from "node:assert/strict";
const A = await import("../game/npcs-art.mjs");
const { decodeFrame } = await import("../game/maton-sprite.mjs");

const seq = (p, n) => Array.from({ length: n }, (_, i) => p + i);
const NAMES = {
  VENDOR: seq("idle", 6), MAILMAN: seq("idle", 6), FLYER: seq("idle", 6), CLAUDIA: seq("idle", 6),
  ROLLO: [...seq("float", 6), ...seq("talk", 4)], ENEMY: [...seq("walk", 6), ...seq("flat", 3)],
  ESTATICA: [...seq("idle", 4), ...seq("angry", 6), ...seq("hit", 4), ...seq("gone", 6)],
  PED0: seq("walk", 6), PED1: seq("walk", 6), PED2: seq("walk", 6), PED3: seq("walk", 6), PED4: seq("walk", 6), PED5: seq("walk", 6),
};
const SIZES = { VENDOR: [52, 58, 56], MAILMAN: [52, 58, 56], FLYER: [52, 58, 56], PED0: [44, 50, 48], PED1: [44, 50, 48], PED2: [44, 50, 48], PED3: [44, 50, 48], PED4: [44, 50, 48], PED5: [44, 50, 48], CLAUDIA: [38, 41, 40] };

for (const [P, names] of Object.entries(NAMES)) {
  test(`${P}: the frames are there and decode inside the cell`, () => {
    const cell = A[`${P}_CELL`], codes = A[`${P}_CODES`], frames = A[`${P}_FRAMES`], art = { cell, codes, frames };
    const { w, h, feet, colors } = cell;
    if (SIZES[P]) assert.deepEqual([w, h, feet], SIZES[P]);
    assert.equal(A[`${P}_PALETTE`].length, colors);
    assert.deepEqual(Object.keys(frames).sort(), [...names].sort());
    for (const name of names) {
      const rows = frames[name].split("|");
      assert.equal(rows.length, h, name);
      for (const row of rows) { // runs never leave the cell
        let x = 0;
        for (let i = 0; i < row.length; i++) { const k = codes.indexOf(row[i + 1]); if (k > colors) { x += k - colors + 1; i++; } else x++; }
        assert.ok(x <= w, `${name}: a row is ${x} wide`);
      }
      const px = decodeFrame(art, name);
      assert.equal(px.length, w * h, name);
      assert.ok(px.every((v) => v <= colors), name);
      assert.ok(px.filter(Boolean).length >= 40, name);
      if (P !== "ROLLO" && P !== "CLAUDIA") assert.ok(px.slice((feet - 2) * w, (feet + 1) * w).some(Boolean), `${name} touches the floor`);
    }
  });
}

test("ClaudIA is an opaque window", () => {
  const art = { cell: A.CLAUDIA_CELL, codes: A.CLAUDIA_CODES, frames: A.CLAUDIA_FRAMES }, { w, h } = A.CLAUDIA_CELL;
  for (const name of NAMES.CLAUDIA) assert.ok(decodeFrame(art, name).filter(Boolean).length >= w * h * 0.97, name);
});
