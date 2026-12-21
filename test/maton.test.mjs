import test from "node:test";
import assert from "node:assert/strict";
const { MATON_CELL, MATON_FRAMES, MATON_CODES } = await import("../game/maton-art.mjs");
const { decodeMaton, matonPose } = await import("../game/maton-sprite.mjs");
const { w, h, feet, colors } = MATON_CELL;

test("every Matón frame decodes to a w x h cell with real art", () => {
  for (const [name, s] of Object.entries(MATON_FRAMES)) {
    const rows = s.split("|"), px = decodeMaton(name);
    assert.equal(rows.length, h, name);
    assert.equal(px.length, w * h, name);
    for (const row of rows) { // runs never leave the cell
      let x = 0;
      for (let i = 0; i < row.length; i++) { const k = MATON_CODES.indexOf(row[i + 1]); if (k > colors) { x += k - colors + 1; i++; } else x++; }
      assert.ok(x <= w, `${name}: a row is ${x} wide`);
    }
    assert.ok(px.every((v) => v <= colors), name);
    assert.ok(px.filter(Boolean).length >= 500, name);
  }
});

test("the soles touch the feet row", () => {
  for (const name of ["idle0", "walk0", "run0", "dazed3"]) {
    const px = decodeMaton(name);
    assert.ok(px.slice((feet - 2) * w, (feet + 1) * w).some(Boolean), name);
  }
});

test("matonPose always names an existing frame", () => {
  for (const state of ["intro", "walk", "windup", "charge", "stunned", "hurt", "gone", "xyz"])
    for (let ms = 0; ms <= 4000; ms += 10) assert.ok(MATON_FRAMES[matonPose(state, ms)], `${state}@${ms}`);
  assert.equal(matonPose("stunned", 0), "dazed0");
  assert.equal(matonPose("stunned", 600), "dazed3");
  assert.equal(matonPose("gone", 5000), "fall4");
  assert.equal(matonPose("windup", 1000), "charge2");
  assert.equal(matonPose("walk", 150), "walk1");
});
