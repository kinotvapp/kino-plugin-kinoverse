import test from "node:test";
import assert from "node:assert/strict";
import { padDir } from "../game/pad.mjs";

const btn = { left: { x: 138, y: 950, r: 90 }, right: { x: 348, y: 950, r: 90 } }, W = 1920;
const at = (x, y) => [{ x, y, pressed: true }];
test("the pad direction survives drift, clears on release, switches on the other arrow", () => {
  assert.equal(padDir(at(348, 950), btn, 0, W), 1);
  assert.equal(padDir(at(348, 1100), btn, 1, W), 1); // rolled off the circle, still on the pad
  assert.equal(padDir(at(138, 950), btn, 1, W), -1); // slid onto the other arrow
  assert.equal(padDir([{ x: 348, y: 950, pressed: false }], btn, 1, W), 0); // released
  assert.equal(padDir([], btn, 1, W), 0);
  assert.equal(padDir(at(1500, 950), btn, 1, W), 0); // the jump thumb is not the pad
  assert.equal(padDir(at(348, 600), btn, 1, W), 0); // too high
  assert.equal(padDir(at(348, 1100), btn, 0, W), 0); // never pressed an arrow
});
