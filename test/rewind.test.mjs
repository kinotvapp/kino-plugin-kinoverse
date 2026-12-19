import test from "node:test";
import assert from "node:assert/strict";
import { loadTiled } from "../game/kit/tiled.mjs";
import { world } from "../game/kit/world.mjs";
import { createSim, REWIND_MS, SAFE_MS } from "../game/sim.mjs";

const TS = 96, STEP = 1000 / 60;
const prop = (name, value) => ({ name, type: "bool", value });

// rows: 9 strings, '#' solid, '=' one-way, '.' empty. objs: [{ type, col, row, w, h, content }] placed on the grid (col/row in tiles).
async function build(rows, objs = []) { // objs may carry `props: { name: value }` for any numeric / string property
  const cols = rows[0].length;
  const data = rows.join("").split("").map((c) => (c === "#" ? 1 : c === "=" ? 2 : 0));
  const json = {
    orientation: "orthogonal", width: cols, height: rows.length, tilewidth: TS, tileheight: TS,
    tilesets: [{ firstgid: 1, name: "t", tilewidth: TS, tileheight: TS, tilecount: 2, columns: 2, tiles: [{ id: 0, properties: [prop("solid", true)] }, { id: 1, properties: [prop("oneWay", true)] }] }],
    layers: [
      { type: "tilelayer", name: "ground", width: cols, height: rows.length, data },
      { type: "objectgroup", name: "objects", objects: objs.map((o, i) => ({ id: i + 1, type: o.type, x: o.col * TS, y: o.row * TS, width: o.w ?? TS, height: o.h ?? TS, properties: [o.content && { name: "content", type: "string", value: o.content }, o.line && { name: "line", type: "string", value: o.line }, ...Object.entries(o.props || {}).map(([name, value]) => ({ name, type: typeof value === "number" ? "float" : "string", value }))].filter(Boolean) })) },
    ],
  };
  return loadTiled("m.tmj", { loadJson: async () => json, loadImage: async () => ({ width: 1, height: 1 }) });
}
const FLOOR = (n) => [...Array(7).fill(".".repeat(n)), "#".repeat(n), "#".repeat(n)];
const PIT = (n, from, to) => FLOOR(n).map((r, i) => (i < 7 ? r : r.slice(0, from) + ".".repeat(to - from) + r.slice(to)));
const run = (sim, n, inp) => { for (let i = 0; i < n; i++) sim.step(inp, STEP); };
const evs = (sim, type) => sim.events.filter((e) => e.type === type);
const spawn = { type: "spawn", col: 2, row: 7, w: 0, h: 0 };
const mk = async (rows, objs = [], powers = { rewind: true }) => { const sim = createSim(await build(rows, [spawn, ...objs]), { powers }); run(sim, 20, {}); return sim; };
const rewindMs = Math.ceil(REWIND_MS / STEP) + 2;

test("off by default: an enemy hit costs a life", async () => {
  const sim = await mk(FLOOR(30), [{ type: "enemy", col: 3, row: 7 }], {});
  assert.equal(sim.rewind.enabled, false);
  assert.equal(sim.useRewind(), false);
  run(sim, 120, { right: true });
  assert.ok(sim.lives < 3);
});

test("manual rewind brings him back about 3 s and costs a charge", async () => {
  const sim = await mk(FLOOR(60));
  const x0 = sim.player.x;
  run(sim, 180, { right: true });
  const moved = sim.player.x;
  assert.ok(moved - x0 > 800);
  const before = sim.rewind.charges;
  assert.equal(sim.useRewind(), true);
  assert.equal(sim.rewind.active, true);
  assert.equal(sim.rewind.charges, before - 1);
  const types = [];
  for (let i = 0; i < rewindMs; i++) { sim.step({}, STEP); types.push(...sim.events.map((e) => e.type)); }
  assert.ok(types.includes("rewindEnd"));
  assert.equal(sim.rewind.active, false);
  assert.ok(sim.player.x < x0 + 100, `x ${sim.player.x} vs start ${x0}`);
  assert.equal(sim.useRewind(), before - 1 > 0);
});

test("the world is frozen and input ignored while rewinding", async () => {
  const sim = await mk(FLOOR(60), [{ type: "enemy", col: 8, row: 7 }]);
  run(sim, 60, { right: true });
  const e = sim.enemies[0], ex = e.x, t0 = sim.timeMs;
  sim.useRewind();
  const xs = [];
  for (let i = 0; i < 20; i++) { sim.step({ right: true, jumpPressed: true, jumpHeld: true }, STEP); xs.push(sim.player.x); }
  assert.equal(e.x, ex);
  assert.equal(sim.timeMs, t0);
  assert.ok(xs[19] < xs[0], "travels backwards despite input");
  assert.ok(sim.rewind.progress > 0 && sim.rewind.progress < 1);
});

test("a fatal fall rewinds automatically and costs no life", async () => {
  const sim = await mk(PIT(40, 10, 20));
  const start = sim.player.x;
  let auto = false, ended = false;
  for (let i = 0; i < 600 && !ended; i++) {
    sim.step({ right: true }, STEP);
    if (evs(sim, "rewindStart").some((e) => e.auto)) auto = true;
    if (evs(sim, "rewindEnd").length) ended = true;
  }
  assert.ok(auto && ended);
  assert.equal(sim.lives, 3);
  assert.equal(sim.state, "play");
  assert.ok(sim.player.y < sim.levelH);
  assert.ok(sim.player.x >= start - 1);
  assert.equal(sim.rewind.charges, 0);
});

test("an enemy hit rewinds automatically and he is safe for about 1 s", async () => {
  const sim = await mk(FLOOR(40), [{ type: "enemy", col: 6, row: 7 }]);
  let hit = false, ended = false;
  for (let i = 0; i < 600 && !ended; i++) {
    sim.step({ right: true }, STEP);
    if (evs(sim, "rewindStart").some((e) => e.auto)) hit = true;
    if (evs(sim, "rewindEnd").length) ended = true;
  }
  assert.ok(hit && ended);
  assert.equal(sim.lives, 3);
  assert.ok(sim.player.safe > 0 && sim.player.safe <= SAFE_MS);
  // walk back into the enemy while safe: no hurt, no second rewind
  const e = sim.enemies[0]; sim.player.x = e.x - 10; sim.player.y = e.y + e.h - sim.player.h;
  sim.step({}, STEP);
  assert.equal(sim.lives, 3);
  assert.equal(sim.rewind.active, false);
  run(sim, Math.ceil(SAFE_MS / STEP) + 2, {});
  assert.equal(sim.player.safe, 0);
});

test("with 0 charges he dies", async () => {
  const sim = await mk(FLOOR(30), [{ type: "enemy", col: 3, row: 7 }], { rewind: true, rewindCharges: 0 });
  run(sim, 120, { right: true });
  assert.ok(sim.lives < 3);
  assert.equal(sim.rewind.active, false);
});

test("every 10 reels give a charge, capped at max", async () => {
  const reels = Array.from({ length: 40 }, (_, i) => ({ type: i % 2 ? "reel" : "coin", col: 3 + i, row: 6 }));
  const sim = await mk(FLOOR(60), reels, { rewind: true, rewindCharges: 0 });
  const got = [];
  for (let i = 0; i < 400; i++) { sim.step({ right: true, run: true }, STEP); got.push(...evs(sim, "charge").map((e) => e.charges)); }
  assert.equal(sim.coins, 40);
  assert.deepEqual(got, [1, 2, 3]);
  assert.equal(sim.rewind.charges, 3);
});

test("collected reels stay collected after a rewind", async () => {
  const sim = await mk(FLOOR(60), [{ type: "reel", col: 6, row: 6 }]);
  run(sim, 150, { right: true });
  assert.equal(sim.coins, 1);
  sim.useRewind(); run(sim, rewindMs, {});
  assert.equal(sim.coins, 1);
  run(sim, 150, { right: true });
  assert.equal(sim.coins, 1);
});
