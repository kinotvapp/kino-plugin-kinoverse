import test from "node:test";
import assert from "node:assert/strict";
import { smoke } from "../game/smoke.mjs";

test("puffs rise, drift with the wind, grow and go; the pool is bounded", () => {
  const s = smoke({ max: 5, random: () => 0.5 }), got = [];
  for (let i = 0; i < 9; i++) s.puff(100, 500);
  assert.equal(s.count, 5);
  s.update(500, 200);
  const ctx = { fillRect: (x, y, w, h) => got.push({ x, y, w, h }), set fillStyle(v) {}, set globalAlpha(v) {} };
  s.draw(ctx, (v) => v);
  assert.ok(got.every((r) => r.y < 500 && r.x > 100 - 30 && r.w > 14), "rose, drifted right, grew");
  s.update(5000); assert.equal(s.count, 0);
});
