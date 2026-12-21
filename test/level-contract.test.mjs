import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
globalThis.kino ??= { device: { lang: "es" } };
const { LEVELS, checkLevel } = await import("../game/levels.mjs");
const { loadTiled, world, t } = await import("../game/kit/index.mjs");

// The engine the level may use of the game: a level only builds closures here, so every piece can be a stand-in.
const fake = new Proxy({ t, H: 864, AHEAD: 900, view: {}, createStreet: () => ({ visible: () => [] }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
const martes = (await import("../game/levels/martes/level.mjs")).default(fake);

test("the Tuesday level module has the shape of a level, and LEVELS says where it lives", async () => {
  checkLevel(martes);
  assert.equal(martes.id, "martes");
  assert.equal(LEVELS[0].id, "martes"); assert.equal(typeof LEVELS[0].load, "function");
  for (const l of LEVELS) assert.equal(typeof l.load, "function", l.id);
  assert.equal((await LEVELS[0].load()).default.name, "level");
});

test("checkLevel names what is wrong", () => {
  assert.throws(() => checkLevel({ ...martes, id: "Bad Id" }), /id/);
  assert.throws(() => checkLevel({ ...martes, map: "level1.png" }), /map/);
  assert.throws(() => checkLevel({ ...martes, song: {} }), /song/);
  assert.throws(() => checkLevel({ ...martes, drawBack: 1 }), /drawBack/);
  const { lines, ...rest } = martes; assert.throws(() => checkLevel(rest), /lines/);
});

test("the level's map loads with the kit and has what the scene reads", async () => {
  const m = await loadTiled(martes.map, { world: world({ cell: 1024 }), loadJson: async (u) => JSON.parse(readFileSync(fileURLToPath(u), "utf8")), loadImage: async () => ({ width: 1, height: 1 }) });
  const kinds = new Set(m.objects.map((o) => o.type));
  for (const k of ["spawn", "building"]) assert.ok(kinds.has(k), k);
  assert.ok(m.objects.some((o) => o.type === "building" && o.properties.kind === "clocktower"));
  for (const o of m.objects.filter((o) => o.type === "building")) assert.ok(martes.kinds[o.properties.kind] || o.properties.kind === "clocktower", o.properties.kind);
});
