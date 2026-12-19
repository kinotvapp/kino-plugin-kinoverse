import test from "node:test";
import assert from "node:assert/strict";
globalThis.kino ??= { device: { lang: "es" } };
const { LEVELS, levelStates, loadProgress, saveProgress } = await import("../game/levels.mjs");

test("each film's place: built in, coming soon, to download, downloading, ready, saved", () => {
  const packs = [{ id: "barco", state: "absent", bytes: 12000000 }, { id: "colmillo", state: "downloading", progress: 0.4 }];
  const s = Object.fromEntries(levelStates(LEVELS, packs, { martes: { saved: true } }).map((l) => [l.id, l]));
  assert.equal(s.martes.state, "saved"); assert.equal(s.barco.state, "download"); assert.equal(s.barco.bytes, 12000000);
  assert.equal(s.colmillo.state, "downloading"); assert.equal(s.colmillo.progress, 0.4); assert.equal(s.mansion.state, "soon");
  assert.equal(levelStates(LEVELS, [{ id: "barco", state: "ready" }], {})[1].state, "ready");
  assert.equal(levelStates(LEVELS, [], {})[0].state, "ready", "film 1 needs no pack");
});

test("records keep the best of each number and remember the intro", async () => {
  const mem = new Map(), storage = { get: async (k) => mem.get(k), set: async (k, v) => { mem.set(k, v); } };
  await saveProgress(storage, "martes", { introSeen: true });
  await saveProgress(storage, "martes", { saved: true, frames: 5, reels: 30, bestMs: 200000 });
  await saveProgress(storage, "martes", { frames: 3, reels: 41, bestMs: 250000 });
  assert.deepEqual((await loadProgress(storage)).martes, { introSeen: true, saved: true, frames: 5, reels: 41, bestMs: 200000 });
});
