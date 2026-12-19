import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { loadTiled } from "../game/kit/tiled.mjs";
import { world } from "../game/kit/world.mjs";
import { autoRun, createSim, encodeScore, decodeScore, RUN_AFTER_MS } from "../game/sim.mjs";

const TS = 96, STEP = 1000 / 60;
const prop = (name, value) => ({ name, type: "bool", value });

// rows: 9 strings, '#' solid, '=' one-way, '.' empty. objs: [{ type, col, row, w, h, content }] placed on the grid (col/row in tiles).
async function build(rows, objs = []) {
  const cols = rows[0].length;
  const data = rows.join("").split("").map((c) => (c === "#" ? 1 : c === "=" ? 2 : 0));
  const json = {
    orientation: "orthogonal", width: cols, height: rows.length, tilewidth: TS, tileheight: TS,
    tilesets: [{ firstgid: 1, name: "t", tilewidth: TS, tileheight: TS, tilecount: 2, columns: 2, tiles: [{ id: 0, properties: [prop("solid", true)] }, { id: 1, properties: [prop("oneWay", true)] }] }],
    layers: [
      { type: "tilelayer", name: "ground", width: cols, height: rows.length, data },
      { type: "objectgroup", name: "objects", objects: objs.map((o, i) => ({ id: i + 1, type: o.type, x: o.col * TS, y: o.row * TS, width: o.w ?? TS, height: o.h ?? TS, properties: [o.content && { name: "content", type: "string", value: o.content }, o.line && { name: "line", type: "string", value: o.line }].filter(Boolean) })) },
    ],
  };
  return loadTiled("m.tmj", { loadJson: async () => json, loadImage: async () => ({ width: 1, height: 1 }) });
}
const FLOOR = (n) => [...Array(7).fill(".".repeat(n)), "#".repeat(n), "#".repeat(n)];
const run = (sim, n, inp) => { for (let i = 0; i < n; i++) sim.step(typeof inp === "function" ? inp(i) : inp, STEP); };
const settle = (sim) => run(sim, 20, {});
const types = (sim) => sim.events.map((e) => e.type);

test("a tap jumps lower than a held jump", async () => {
  const m = await build(FLOOR(30), [{ type: "spawn", col: 2, row: 7, w: 0, h: 0 }]);
  const apex = async (hold) => {
    const sim = createSim(m); settle(sim);
    const y0 = sim.player.y; let top = y0;
    for (let i = 0; i < 90; i++) { sim.step({ jumpPressed: i === 0, jumpHeld: hold || i === 0 }, STEP); top = Math.min(top, sim.player.y); }
    return y0 - top;
  };
  const tap = await apex(false), held = await apex(true);
  assert.ok(held > tap * 2.5, `held ${held} vs tap ${tap}`);
  assert.ok(held > 250 && held < 330, `full jump height ${held}`);
});

test("running is faster and jumps farther than walking", async () => {
  const m = await build(FLOOR(60), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }]);
  const go = (runBtn) => {
    const sim = createSim(m, { viewW: 1920 }); settle(sim);
    run(sim, 60, { right: true, run: runBtn });
    const speed = sim.player.vx, x0 = sim.player.x;
    let i = 0;
    do sim.step({ right: true, run: runBtn, jumpPressed: i === 0, jumpHeld: true }, STEP); while (++i < 300 && !sim.player.grounded);
    return { speed, dist: sim.player.x - x0 };
  };
  const walk = go(false), fast = go(true);
  assert.ok(fast.speed > walk.speed * 1.4, `${fast.speed} vs ${walk.speed}`);
  assert.ok(fast.dist > walk.dist * 1.4, `${fast.dist} vs ${walk.dist}`);
});

test("an enemy turns at a ledge and at a wall", async () => {
  const rows = [...Array(7).fill(".".repeat(12)), "....######..", "....######.."];
  const m = await build(rows, [{ type: "spawn", col: 9, row: 7, w: 0, h: 0 }, { type: "enemy", col: 6, row: 6 }]);
  const sim = createSim(m, { viewW: 5000 });
  const e = sim.enemies[0], dirs = new Set();
  for (let i = 0; i < 600; i++) { sim.step({}, STEP); dirs.add(e.dir); assert.ok(e.y < 7 * TS, "enemy fell off the ledge"); }
  assert.equal(dirs.size, 2);
  assert.ok(e.x >= 4 * TS - 1 && e.x + e.w <= 10 * TS + 1, "stays on its platform");
});

test("an enemy waits until the camera gets near", async () => {
  const m = await build(FLOOR(60), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "enemy", col: 50, row: 6 }]);
  const sim = createSim(m); const x0 = sim.enemies[0].x;
  run(sim, 60, {});
  assert.equal(sim.enemies[0].x, x0);
});

test("stomp squashes the enemy and bounces; a side touch hurts", async () => {
  const m = await build(FLOOR(20), [{ type: "spawn", col: 4, row: 3, w: 0, h: 0 }, { type: "enemy", col: 4, row: 6 }]);
  const m1 = await build(FLOOR(20), [{ type: "spawn", col: 4, row: 3, w: 0, h: 0 }, { type: "enemy", col: 4, row: 6 }]);
  const s1 = createSim(m1, { viewW: 5000 }); let stomped = false, vyAfter = 0;
  for (let i = 0; i < 90; i++) { s1.step({ jumpHeld: true }, STEP); if (types(s1).includes("stomp")) { stomped = true; vyAfter = s1.player.vy; } }
  assert.ok(stomped); assert.ok(vyAfter < -500); assert.equal(s1.lives, 3);
  assert.ok(s1.enemies[0].flat > 0 || s1.enemies[0].dead);
  // side touch
  const m3 = await build(FLOOR(20), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "enemy", col: 6, row: 6 }]);
  const s3 = createSim(m3, { viewW: 5000 }); let hurt = false;
  for (let i = 0; i < 300 && !hurt; i++) { s3.step({ right: true }, STEP); hurt = types(s3).includes("hurt"); }
  assert.ok(hurt); assert.equal(s3.lives, 2);
});

test("one head hit triggers one block, the closest to the centre", async () => {
  const m = await build(FLOOR(12), [
    { type: "spawn", col: 3, row: 7, w: 0, h: 0 },
    { type: "block", col: 2, row: 4, content: "brick" }, { type: "block", col: 3, row: 4, content: "brick" }, { type: "block", col: 4, row: 4, content: "coin" },
  ]);
  const sim = createSim(m); settle(sim);
  sim.player.x = 3 * TS + 40; // centre mostly under the middle block, overlapping its neighbours
  let all = [];
  for (let i = 0; i < 60; i++) { sim.step({ jumpPressed: i === 0, jumpHeld: true }, STEP); all.push(...types(sim)); }
  assert.equal(all.filter((t) => t === "break" || t === "coin" || t === "bump").length, 1);
  assert.equal(sim.blocks.filter((b) => b.broken).length, 1);
  assert.ok(sim.blocks[1].broken, "the middle brick broke");
});

test("a coin block gives one coin and stays solid", async () => {
  const m = await build(FLOOR(12), [{ type: "spawn", col: 3, row: 7, w: 0, h: 0 }, { type: "block", col: 3, row: 4, content: "coin" }]);
  const sim = createSim(m); settle(sim);
  let all = [];
  for (let k = 0; k < 3; k++) for (let i = 0; i < 60; i++) { sim.step({ jumpPressed: i === 0, jumpHeld: true }, STEP); all.push(...types(sim)); }
  assert.equal(sim.coins, 1);
  assert.deepEqual(all.filter((t) => t === "coin" || t === "bump"), ["coin", "bump", "bump"]);
  assert.ok(!sim.blocks[0].broken && sim.blocks[0].used);
});

test("falling loses a life and respawns with the level reset", async () => {
  const rows = [...Array(7).fill(".".repeat(20)), "######....##########", "######....##########"].map((r) => r.padEnd(20, "#"));
  const m = await build(rows, [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "coin", col: 3, row: 6, w: 64, h: 64 }]);
  const sim = createSim(m); const sx = sim.player.x, sy = sim.player.y;
  for (let i = 0; i < 600 && !(sim.lives < 3 && sim.state === "play"); i++) sim.step({ right: true }, STEP);
  assert.equal(sim.lives, 2);
  assert.equal(sim.state, "play");
  assert.equal(sim.player.x, sx + 0); assert.ok(Math.abs(sim.player.y - sy) < 1);
  assert.equal(sim.coins, 0);
});

test("lives out leads to game over", async () => {
  const m = await build(Array(9).fill(".".repeat(10)), [{ type: "spawn", col: 1, row: 2, w: 0, h: 0 }]);
  const sim = createSim(m);
  run(sim, 3000, {});
  assert.equal(sim.state, "over"); assert.equal(sim.lives, 0);
});

test("a flat floor made of many tiles never stalls the player", async () => {
  const m = await build(FLOOR(80), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }]);
  const sim = createSim(m); let last = sim.player.x;
  for (let i = 0; i < 360; i++) {
    sim.step({ right: true, run: i > 100 }, STEP);
    if (i > 10 && i % 30 === 0) { assert.ok(sim.player.x > last + 20, `stalled at step ${i}`); last = sim.player.x; }
  }
  assert.ok(sim.player.grounded);
});

test("resetting and disposing leave no entities behind in the shared world", async () => {
  const m = await build(FLOOR(12), [{ type: "spawn", col: 1, row: 2, w: 0, h: 0 }, { type: "enemy", col: 6, row: 6 }, { type: "block", col: 3, row: 4, content: "brick" }]);
  const base = m.world.colliders().length;
  const sim = createSim(m);
  assert.equal(m.world.colliders().length, base + 3);
  sim.player.y = 5000; // fall: the level resets with a new set of entities
  for (let i = 0; i < 200 && sim.lives === 3; i++) sim.step({}, STEP);
  run(sim, 120, {});
  assert.equal(m.world.colliders().length, base + 3);
  sim.dispose();
  assert.equal(m.world.colliders().length, base);
});

test("score encoding orders by coins, then by time", () => {
  assert.ok(encodeScore(5, 90000) > encodeScore(4, 1000));
  assert.ok(encodeScore(4, 1000) > encodeScore(4, 2000));
  assert.deepEqual(decodeScore(encodeScore(7, 61234)), { coins: 7, timeMs: 61234 });
});

test("frames count up and the gate opens only with the last one", async () => {
  const m = await build(FLOOR(30), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "gate", col: 20, row: 4, h: 3 * TS },
    { type: "frame", col: 4, row: 6 }, { type: "frame", col: 8, row: 6 }, { type: "frame", col: 12, row: 6 }]);
  const sim = createSim(m); const all = [];
  assert.equal(sim.framesTotal, 3); assert.ok(sim.gate);
  for (let i = 0; i < 400 && sim.frames < 2; i++) { sim.step({ right: true }, STEP); all.push(...sim.events); }
  assert.equal(sim.frames, 2); assert.ok(sim.gate, "still closed with 2 of 3");
  assert.deepEqual(all.filter((e) => e.type === "frame").map((e) => e.count), [1, 2]);
  const open = [];
  for (let i = 0; i < 400 && sim.gate; i++) { sim.step({ right: true }, STEP); open.push(...sim.events); }
  assert.equal(sim.frames, 3); assert.equal(sim.gate, null);
  assert.deepEqual(open.map((e) => e.type), ["frame", "gateOpen"]);
  run(sim, 200, { right: true });
  assert.ok(sim.player.x > 20 * TS, "walks through where the gate was");
});

test("a closed gate blocks the way", async () => {
  const m = await build(FLOOR(30), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "gate", col: 10, row: 4, h: 3 * TS }, { type: "frame", col: 25, row: 6 }]);
  const sim = createSim(m); run(sim, 400, { right: true });
  assert.ok(sim.player.x + sim.player.w <= 10 * TS + 1);
});

test("talk fires once, even after a death; the npc speaks when he is near", async () => {
  const m = await build(FLOOR(30), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "talk", col: 3, row: 5, w: 2 * TS, h: 2 * TS, line: "intro" },
    { type: "npc", col: 20, row: 5, h: 2 * TS, line: "vendor" }]);
  const sim = createSim(m), all = [];
  for (let i = 0; i < 60; i++) { sim.step({ right: true }, STEP); all.push(...sim.events); }
  assert.deepEqual(all.filter((e) => e.type === "talk").map((e) => e.line), ["intro"]);
  assert.ok(!all.some((e) => e.type === "npc"), "the npc is still far");
  for (let i = 0; i < 400 && !all.some((e) => e.type === "npc"); i++) { sim.step({ right: true }, STEP); all.push(...sim.events); }
  assert.equal(all.filter((e) => e.type === "npc").length, 1);
  assert.equal(all.find((e) => e.type === "npc").line, "vendor");
  sim.player.y = 5000; // die, respawn at the start and walk through both again
  for (let i = 0; i < 200 && sim.lives === 3; i++) sim.step({}, STEP);
  for (let i = 0; i < 600; i++) { sim.step({ right: true }, STEP); all.push(...sim.events); }
  assert.equal(sim.lives, 2);
  assert.equal(all.filter((e) => e.type === "talk" || e.type === "npc").length, 2);
});

const LEVEL = "game/assets/level1.tmj";
test("he runs after two seconds going the same way; stopping or turning starts again", () => {
  const runs = autoRun(), go = (dir, ms) => { let r; for (let i = 0; i < ms / STEP; i++) r = runs(dir, STEP); return r; };
  assert.equal(RUN_AFTER_MS, 2000);
  assert.equal(go(1, 1900), false); assert.equal(go(1, 300), true);
  assert.equal(go(-1, 1900), false); assert.equal(go(-1, 300), true);
  go(0, 20); assert.equal(go(-1, 1000), false);
});

test("level1 can be completed by a simple bot in under 3 minutes", { skip: existsSync(LEVEL) ? false : "game/assets/level1.tmj does not exist yet" }, async () => {
  const m = await loadTiled(LEVEL, { world: world({ cell: 1024 }), loadJson: async (u) => JSON.parse(readFileSync(new URL("../" + u, import.meta.url), "utf8")), loadImage: async () => ({ width: 1, height: 1 }) });
  const sim = createSim(m, { viewW: 1920 }); let was = false, short = false; const runs = autoRun();
  const bot = () => {
    const p = sim.player, cx = p.x + p.w / 2, feet = p.y + p.h, ahead = (d) => cx + d;
    const solidAt = (x, y) => { const c = Math.floor(x / TS), r = Math.floor(y / TS); const t = m.tileAt("ground", c, r)?.properties; return !!t && (t.solid === true || t.oneWay === true); };
    const gap = !solidAt(ahead(70), feet + 20) && !solidAt(ahead(70), feet + 20 + TS) && !solidAt(ahead(70), feet + 20 + 2 * TS);
    const wall = solidAt(ahead(p.w / 2 + 50), feet - 40) || solidAt(ahead(p.w / 2 + 50), feet - 40 - TS);
    const foe = sim.enemies.some((e) => !e.dead && e.flat <= 0 && e.x > p.x && e.x - p.x < 260 && Math.abs(e.y - p.y) < 150);
    // a platform top about two tiles above his feet, 0 to 2 tiles ahead, with room above it
    const up = sim.frameList.some((f) => !f.got && f.x > p.x && f.x - p.x < 15 * TS && f.y < feet - 150); // an awning only when a frame is up there
    const step = [0, 1, 2].some((k) => { const c = Math.floor(ahead(70 + 96 * k) / TS); return [...Array(9).keys()].some((r) => { const t = m.tileAt("ground", c, r)?.properties; const rise = feet - r * TS; return (t?.solid || (t?.oneWay && up)) && !m.tileAt("ground", c, r - 1)?.properties?.solid && rise > 150 && rise < 220; }); });
    const want = p.grounded && (gap || wall || foe || step), airHold = !p.grounded && p.vy < 0;
    const jumpPressed = want && !was, jumpPressedNow = jumpPressed; was = want;
    if (jumpPressedNow) short = sim.lives < 3 && gap && !wall && [...Array(12).keys()].some((i) => solidAt(ahead(70 + 24 * i), feet + 20) && i < 9); // a gap under ~200 wide // after a death, cut gap jumps short to land before the enemy
    return { right: true, run: runs(1, STEP), jumpPressed, jumpHeld: want || (airHold && !short) };
  };
  let steps = 0;
  while (sim.state !== "won" && sim.state !== "over" && steps < 10800) { sim.step(bot(), STEP); steps++; }
  assert.equal(sim.frames, 5, `frames ${sim.frames} state ${sim.state} x=${Math.round(sim.player.x / TS * 10) / 10} y=${Math.round(sim.player.y)} lives ${sim.lives} t=${(steps / 60).toFixed(0)}`);
  assert.equal(sim.gate, null, "went through the gate");
  assert.ok(steps < 10800, "under 3 minutes");
  assert.equal(sim.state, "won", `bot ended ${sim.state} at x=${Math.round(sim.player.x)} of ${m.width} after ${(steps / 60).toFixed(1)}s, lives ${sim.lives}`);
});
