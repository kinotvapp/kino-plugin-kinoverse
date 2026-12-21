import test from "node:test";
import assert from "node:assert/strict";
import { groundRuns, pedPatches, pedX } from "../game/ped-walk.mjs";

const holes = [[1000, 1192], [3000, 3288]]; // two trenches: 2 and 3 tiles
const solid = (x) => !holes.some(([a, b]) => x >= a && x < b);

test("pedestrians never stand over a hole, turn around at the edges, and mirror when they turn", () => {
  const patches = pedPatches(groundRuns(solid, 0, 6000), 0, 6000);
  assert.ok(patches.length > 8);
  const seen = new Set();
  for (const s of patches) for (const w of [60, 90]) for (let c = 0; c < 200000; c += 137) {
    const { x, dir } = pedX(s, (s.k * 0.37) % 1, c, w); seen.add(dir);
    assert.ok(x >= s.a - 1e-6 && x + w <= s.b + 1e-6, `${x} outside ${s.a}..${s.b}`);
    for (const [a, b] of holes) assert.ok(x + w <= a || x >= b, `ped over the hole at ${x}`);
  }
  assert.equal(seen.size, 2, "walks both ways");
});
