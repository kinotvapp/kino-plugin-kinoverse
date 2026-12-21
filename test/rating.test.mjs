import test from "node:test";
import assert from "node:assert/strict";
import { rate, betterRank } from "../game/rating.mjs";

const perfect = { reelsBest: 50, reelsTotal: 50, stomps: 10, enemiesTotal: 10, timeMs: 300000, livesLost: 0, falls: 0, hits: 0 };
const PAR = { parMs: 360000 };

test("a perfect run is S with 100 points", () => { const r = rate(perfect, PAR); assert.equal(r.score, 100); assert.equal(r.rank, "S"); });
test("a perfect run with one life lost is at most A", () => { const r = rate({ ...perfect, livesLost: 1 }, PAR); assert.equal(r.rank, "A"); assert.equal(r.score, 90); });
test("time: full at par, half at 1.5x par, none at 2x par", () => {
  assert.equal(rate({ ...perfect, timeMs: 360000 }, PAR).parts.time, 20);
  assert.equal(rate({ ...perfect, timeMs: 540000 }, PAR).parts.time, 10);
  assert.equal(rate({ ...perfect, timeMs: 9e9 }, PAR).parts.time, 0);
});
test("clean play: -4 per fall, -2 per hit, floor 0", () => {
  assert.equal(rate({ ...perfect, falls: 2, hits: 1 }, PAR).parts.clean, 20);
  assert.equal(rate({ ...perfect, livesLost: 9 }, PAR).parts.clean, 0);
});
test("thresholds", () => {
  const at = (r) => rate({ reelsBest: r, reelsTotal: 100, stomps: 0, enemiesTotal: 0, timeMs: 720000, livesLost: 0, falls: 0, hits: 0 }, PAR).rank; // 35*r% + 15 + 0 + 30
  assert.deepEqual([at(100), at(86), at(43), at(0)], ["A", "A", "B", "C"]); // 80, 75.1, 60.05, 45
  assert.equal(rate({ ...perfect, reelsBest: 0, stomps: 0, timeMs: 9e9, livesLost: 2 }, PAR).rank, "D");
});
test("clamping: nothing to collect is full marks, overshoot never exceeds 100", () => {
  const r = rate({ ...perfect, reelsBest: 99, stomps: 99, reelsTotal: 0, enemiesTotal: 0 }, PAR); assert.equal(r.score, 100);
  assert.equal(rate({ ...perfect, reelsBest: 99 }, PAR).parts.reels, 35);
});
test("betterRank keeps the higher", () => { assert.equal(betterRank("B", "A"), "A"); assert.equal(betterRank("S", "D"), "S"); assert.equal(betterRank("C", "C"), "C"); });
