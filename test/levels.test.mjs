import test from "node:test";
import assert from "node:assert/strict";
globalThis.kino ??= { device: { lang: "es" } };
const { LEVELS, levelStates, nextPack, loadProgress, saveProgress, introCard, recordLines } = await import("../game/levels.mjs");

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

test("saveProgress keeps the better rank and score", async () => {
  const mem = new Map(), st = { get: async (k) => mem.get(k), set: async (k, v) => void mem.set(k, v) };
  await saveProgress(st, "x", { saved: true, bestRank: "A", bestScore: 80 });
  let all = await saveProgress(st, "x", { saved: true, bestRank: "C", bestScore: 50 });
  assert.equal(all.x.bestRank, "A"); assert.equal(all.x.bestScore, 80);
  all = await saveProgress(st, "x", { bestRank: "S", bestScore: 95 }); assert.equal(all.x.bestRank, "S");
});

test("the first pickup of a collectible opens a card with its count; later ones, or a level without one, do not", () => {
  const d = { collectible: { total: 5, intro: { title: { es: "¡Una!", en: "One!" }, body: { es: "b", en: "b" }, ok: { es: "Ya", en: "Go" } } } };
  assert.deepEqual(introCard(d, 1).title, { es: "¡Una! (1/5)", en: "One! (1/5)" });
  assert.equal(introCard(d, 1).ok.en, "Go");
  assert.equal(introCard(d, 2), null); assert.equal(introCard({}, 1), null);
});

test("record lines for the selector: grade, time, tapes, reels (total only when stored)", async () => {
  const fmt = (ms) => "4:32";
  const r = recordLines({ bestRank: "A", bestScore: 77, bestMs: 272000, frames: 5, reels: 90, reelsTotal: 129 }, 5, fmt);
  assert.deepEqual(r.top, { es: "Nota: A · 77/100  ·  Mejor tiempo 4:32", en: "Grade: A · 77/100  ·  Best time 4:32" });
  assert.deepEqual(r.bottom, { es: "Cintas 5/5 · Latas 90/129", en: "Tapes 5/5 · Reels 90/129" });
  assert.equal(recordLines({ frames: 2, reels: 7 }, 5, fmt).top, null);
  assert.equal(recordLines({ frames: 2, reels: 7 }, 5, fmt).bottom.es, "Cintas 2/5 · Latas 7");
  const st = { m: {}, get: async (k) => st.m[k], set: async (k, v) => { st.m[k] = v; } };
  await saveProgress(st, "x", { saved: true, reelsTotal: 129 });
  assert.equal((await saveProgress(st, "x", { reels: 3 })).x.reelsTotal, 129);
});

test("nextPack: only the film right after the last one finished downloads by itself; the rest wait for the button", () => {
  const dl = (id) => ({ id, state: "absent", bytes: 1000 });
  const all = [dl("barco"), dl("colmillo"), dl("mansion")];
  assert.equal(nextPack(levelStates(LEVELS, all, {})), null); // Tuesday not finished yet: nothing on its own
  assert.equal(nextPack(levelStates(LEVELS, all, { martes: { saved: true } })), "barco");
  assert.equal(nextPack(levelStates(LEVELS, [{ id: "barco", state: "ready" }, dl("colmillo")], { martes: { saved: true } })), null); // barco is there: colmillo waits
  assert.equal(nextPack(levelStates(LEVELS, [{ id: "barco", state: "ready" }, dl("colmillo")], { martes: { saved: true }, barco: { saved: true } })), "colmillo");
  assert.equal(nextPack(levelStates(LEVELS, [{ id: "barco", state: "downloading", progress: 0.3 }], { martes: { saved: true } })), null); // already on its way
  assert.equal(nextPack(levelStates(LEVELS, [], { martes: { saved: true } })), null); // not released yet
});
