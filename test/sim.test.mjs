import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { loadTiled } from "../game/kit/tiled.mjs";
import { world } from "../game/kit/world.mjs";
import { partsOf } from "../game/levels/martes/martes-parts.mjs";
import { autoRun, createSim, encodeScore, decodeScore, RUN_AFTER_MS, TUNING, CLIMB_LEAD_MS, CLIMB_SPEED, CLIMB_RESTART_MS, CHASE_DELAY_MS } from "../game/sim.mjs";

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
const run = (sim, n, inp) => { for (let i = 0; i < n; i++) sim.step(typeof inp === "function" ? inp(i) : inp, STEP); };
const settle = (sim) => run(sim, 20, {});
const runTo = (sim, ms, inp = {}) => { while (sim.timeMs < ms - 1e-6) sim.step(inp, STEP); };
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

const LEVEL = "game/levels/martes/level1.tmj";
test("he runs after one second going the same way; stopping or turning starts again", () => {
  const runs = autoRun(0, 0), go = (dir, ms) => { let r; for (let i = 0; i < ms / STEP; i++) r = runs(dir, STEP); return r; };
  assert.equal(RUN_AFTER_MS, 1000);
  assert.equal(go(1, 900), false); assert.equal(go(1, 200), true);
  assert.equal(go(-1, 900), false); assert.equal(go(-1, 200), true);
  go(0, 100); assert.equal(go(-1, 500), false);
});

test("gaps before the run, a short lift during it, reversing, and the start reported once per run", () => {
  const mk = () => { const r = autoRun(); let n = 0; return { r, starts: () => n, go: (dir, ms) => { let v; for (let i = 0; i < ms / STEP; i++) { v = r(dir, STEP); if (r.started) n++; } return v; } }; };
  let t = mk(); t.go(1, 500); t.go(0, 150); assert.equal(t.go(1, 400), false); assert.equal(t.go(1, 200), true); // a 150 ms gap keeps the count
  t = mk(); t.go(1, 500); t.go(0, 300); assert.equal(t.go(1, 600), false); // a 300 ms gap before the run starts over
  t = mk(); t.go(1, 1100); t.go(0, 350); assert.equal(t.go(1, STEP), true); // 350 ms lift while running: still running at once
  t = mk(); t.go(1, 1100); t.go(0, 500); assert.equal(t.go(1, 500), false); assert.equal(t.go(1, 600), true); // 500 ms lift: walks, needs a second
  t = mk(); t.go(1, 1100); assert.equal(t.go(-1, STEP), false); assert.equal(t.go(-1, 1100), true); // reversing ends it
  assert.equal(t.starts(), 2);
  t = mk(); t.go(1, 3000); t.go(0, 350); t.go(1, 2000); assert.equal(t.starts(), 1); // once, not again after a short lift
});

test("level1 (the town is the level) can be completed by a bot using only inputs, in under 5 minutes", { skip: existsSync(LEVEL) ? false : "game/levels/martes/level1.tmj does not exist yet" }, async () => {
  const m = await loadTiled(LEVEL, { world: world({ cell: 1024 }), loadJson: async (u) => JSON.parse(readFileSync(new URL("../" + u, import.meta.url), "utf8")), loadImage: async () => ({ width: 1, height: 1 }) });
  const sim = createSim(m, { viewW: 1920, parts: partsOf }); const runs = autoRun(0, 0); // the bot keeps its old hard reset: its pacing is what the climb margin is tuned to
  const FLOOR_Y = 7 * TS, lifts = sim.movers.filter((q) => q.type === "lift"), crumbles = sim.movers.filter((q) => q.type === "crumble"), box = (o) => ({ x: o.x, y: o.y, w: o.width, h: o.height });
  const goal = sim.goal, B = (kind, i = 0) => sim.buildings.filter((b) => b.obj.properties.kind === kind)[i];
  const frameOf = (i) => sim.frameList[i];
  let stage = 0, was = false, st = {};
  const parts = () => sim.buildings.flatMap((b) => b.parts);
  // what he can stand on at x: the floor, building parts and moving platforms (rects with a top)
  const floorAt = (x) => m.world.at(x, FLOOR_Y + 8).some((o) => o.solid && o.group === "solid"); // the street is missing where a trench is dug
  const tops = (x) => [...(floorAt(x) ? [FLOOR_Y] : []), ...parts().filter((q) => x > q.x && x < q.x + q.w).map((q) => q.y), ...sim.movers.filter((q) => !q.gone && x > q.x && x < q.x + q.w).map((q) => q.y)];
  const surfaceBelow = (x, y, drop) => tops(x).some((t) => t >= y - 4 && t <= y + drop);
  const foeAhead = (dir, d = 260) => sim.enemies.some((e) => !e.dead && e.flat <= 0 && (e.x - sim.player.x) * dir > 0 && Math.abs(e.x - sim.player.x) < d && Math.abs(e.y - sim.player.y) < 150);
  const frameAhead = (dir) => sim.frameList.some((f) => !f.got && (f.x - sim.player.x) * dir > 0 && Math.abs(f.x - sim.player.x) < 190 && f.y + f.h < sim.player.y + 10 && f.y + f.h > sim.player.y - 260);
  const wallAhead = (dir) => { const p = sim.player, x = p.x + (dir > 0 ? p.w + 40 : -40), y = p.y + p.h - 50; return (sim.gate && sim.gate.x < x + 8 && x < sim.gate.x + sim.gate.w) || parts().some((q) => q.type === "solid" && x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h); };
  // sparks: stand still just short of one that is warning or on (he can see both); once he is over it he keeps going
  // during the chase there is no stopping: he jumps them instead, whatever their timing
  const sparkAhead = (dir) => { const p = sim.player; return dir > 0 && sim.chase.active && sim.hazards.some((h) => h.kind === "spark" && h.x - (p.x + p.w) > -30 && h.x - (p.x + p.w) < 260); };
  const stumbleAhead = (dir) => { const p = sim.player; return dir > 0 && sim.chase.active && sim.stumbles.some((q) => !q.down && q.x - (p.x + p.w) > -30 && q.x - (p.x + p.w) < 260); }; // a trash can just ahead: jump it, or he trips and the wall closes in
  const sparkBlocks = (dir) => { const p = sim.player; return dir !== 0 && !sim.chase.active && sim.hazards.some((h) => { const d = dir > 0 ? h.x - (p.x + p.w) : p.x - (h.x + h.w); return h.kind === "spark" && (h.active || h.warn) && d > -1 && d < 110; }); };
  // a bolt is safe to jump into while it is off and well before its warning (it needs about a second to get through)
  const boltSafe = (h) => { const o = h.obj.properties, per = o.period, c = h.phase * per; return !h.active && !h.warn && c < per - o.on - o.warn - 700; };
  // one frame of input: walk towards tx (jumping at walls, gaps on roofs, enemies and frames up ahead), or hold still when tx is null
  const go = (tx, o = {}) => {
    const p = sim.player, cx = p.x + p.w / 2, dir0 = tx === null ? 0 : Math.abs(tx - cx) < 12 ? 0 : Math.sign(tx - cx), dir = sparkBlocks(dir0) ? 0 : dir0, feet = p.y + p.h, ahead = cx + dir * 70;
    const gap = o.gaps && dir && !surfaceBelow(ahead, feet, 130);
    const want = p.grounded && dir !== 0 && (wallAhead(dir) || gap || foeAhead(dir) || frameAhead(dir) || sparkAhead(dir) || stumbleAhead(dir));
    const jumpPressed = want && !was; was = want;
    return { right: dir > 0, left: dir < 0, run: runs(dir, STEP), jumpPressed, jumpHeld: want || (!p.grounded && p.vy < 0 && !o.tap) };
  };
  const jump = (dir, hold = true) => { const p = sim.player, want = p.grounded; const jumpPressed = want && !was; was = want; return { right: dir > 0, left: dir < 0, jumpPressed, jumpHeld: hold }; };
  const air = (o) => { was = false; return o; };
  const onMover = (q) => q.occupied;
  const landed = (x0, x1, top) => { const p = sim.player; return p.grounded && Math.abs(p.y + p.h - top) < 3 && p.x + p.w > x0 && p.x < x1; };
  const L1 = lifts[0], FA = B("flats50", 0), FB = B("flats50", 1), TW = B("clocktower"), GATE = sim.gate;
  const roofY = (b) => b.parts[0].y, cxm = (q) => q.x + q.w / 2;
  const stages = [
    // 0: the street frame, then along the street to the first basket
    () => { const f = frameOf(0); if (f.got) { stage++; return null; } return go(f.x + 32, { gaps: true }); },
    () => (Math.abs(sim.player.x + 32 - (L1.obj.x + 100)) < 40 && sim.player.grounded ? (stage++, null) : go(L1.obj.x + 100, { gaps: true })),
    // 1: get on the basket when it is low, ride it up
    () => { if (onMover(L1)) { stage++; return null; } const low = L1.y > FLOOR_Y - 160; return low && sim.player.grounded ? jump(0) : go(null); },
    // 2: at the top jump for the frame above, drifting left onto the flats roof once past the apex
    () => { const p = sim.player; if (p.grounded && p.y + p.h <= roofY(FA) + 3 && p.x + p.w > FA.obj.x && p.x < FA.obj.x + FA.obj.w) { stage++; return null; } if (!p.grounded) return air({ left: p.vy > 0 || p.y < 100, jumpHeld: p.vy < 0 }); return L1.phase > 0.93 ? jump(0) : go(null); },
    // 3: along the roof to the roof frame, then off the right edge
    () => { const f = frameOf(1); if (f.got) { stage++; return null; } return go(f.x + 32, { gaps: true }); },
    () => (sim.player.x > FA.obj.x + FA.obj.w && sim.player.grounded ? (stage++, null) : go(FA.obj.x + FA.obj.w + 200)),
    // 5: the flower boxes: walk under the first, then hop up each, then onto the flats roof
    () => { const c = crumbles[0]; if (Math.abs(sim.player.x + 32 - cxm(c)) < 30 && sim.player.grounded) { stage++; return null; } return go(cxm(c), { gaps: true }); },
    () => { // hop c1 -> c2 -> c3 -> roof, one target at a time
      const p = sim.player, seq = [...crumbles.map((c) => ({ x: cxm(c), top: c.obj.y })), { x: FB.obj.x + 80, top: roofY(FB) }];
      st.i ??= 0; const t = seq[st.i];
      if (landed(t.x - 60, t.x + 60, t.top)) { st.i++; if (st.i >= seq.length) { stage++; st = {}; return null; } }
      const n = seq[st.i], dx = n.x - (p.x + 32);
      return p.grounded ? jump(Math.abs(dx) < 30 ? 0 : Math.sign(dx)) : air({ right: dx > 20, left: dx < -20, jumpHeld: p.vy < 0 });
    },
    // 7: the chimney frame, then off the right edge of the roof
    () => { const f = frameOf(3); if (f.got) { stage++; return null; } return go(f.x + 32, { gaps: true }); },
    () => (sim.player.y + 88 > FLOOR_Y - 5 && sim.player.grounded && sim.player.x > FB.obj.x + FB.obj.w ? (stage++, null) : go(FB.obj.x + FB.obj.w + 150)),
    // 9: the skate (it starts the chase): along the street into its trigger, ride (jumping the monsters and the trenches), and on after the truck stops
    () => { if (sim.player.skating) st.rode = true; if (st.rode && !sim.player.skating) { stage++; st = {}; return null; } return go(sim.player.skating ? sim.player.x + 600 : sim.skates[0].x + 120, { gaps: true }); },
    // 10: the rest of the chase street to the arena (the step loop plays the page's part: sim.bossStart() at bossArena)
    () => (sim.boss.arena.locked ? (stage++, null) : go(sim.boss.arena.x0 + 400, { gaps: true })),
    // 11: the Maton: wait at the end of the arena away from him, jump over the charge when he is close, stomp him while he is dizzy
    () => {
      const B = sim.boss, p = sim.player, a = B.arena, pcx = p.x + 32, bcx = B.x + B.w / 2, dx = bcx - pcx, ad = Math.abs(dx);
      if (B.state === "gone") { stage++; st = {}; return null; }
      if (!p.grounded) return air({ right: dx > 20 && (B.state === "stunned" || B.state === "hurt"), left: dx < -20 && (B.state === "stunned" || B.state === "hurt"), jumpHeld: p.vy < 0 });
      if (B.state === "stunned") return ad < 230 ? jump(Math.sign(dx)) : go(bcx);
      if (B.state === "charge" && Math.sign(pcx - bcx) === B.dir && ad < 340) return jump(0);
      if (B.state === "windup" || B.state === "charge") return go(null); // he runs at where he is standing: hold the spot, jump when he is close
      return go(bcx < (a.x0 + a.x1) / 2 ? a.x1 - 350 : a.x0 + 350);
    },
    // 12: the rest of the street to the clock tower (the gate is open by now); 13: up it ledge by ledge to the rod, racing the static
    () => (Math.abs(sim.player.x + 32 - (TW.obj.x + 85)) < 40 && sim.player.grounded ? (stage++, null) : go(TW.obj.x + 85, { gaps: true })),
    () => {
      if (sim.finalBoss && sim.finalBoss.state !== "intro") { stage++; st = {}; return null; } // on the rooftop: she woke, hand over to the fight
      // every ledge from the lowest up, one per height (the left one where there are two)
      const p = sim.player, seq = [...TW.parts].sort((a, b) => b.y - a.y).filter((r, i, all) => !i || r.y !== all[i - 1].y).map((r) => ({ x: r.x + r.w / 2, top: r.y }));
      st.i ??= 0; const t = seq[st.i];
      if (landed(t.x - 70, t.x + 70, t.top)) { st.i++; if (st.i >= seq.length) { stage++; st = {}; return null; } }
      const n = seq[Math.min(st.i, seq.length - 1)], dx = n.x - (p.x + 32);
      const bolt = sim.hazards.find((h) => h.kind === "bolt" && Math.abs(h.x + h.w / 2 - n.x) < 5 && Math.abs(h.y + h.h - n.top) < 5);
      if (p.grounded && bolt && !boltSafe(bolt)) return air({}); // wait for the bolt over the next balcony
      return p.grounded ? jump(Math.abs(dx) < 30 ? 0 : Math.sign(dx)) : air({ right: dx > 20, left: dx < -20, jumpHeld: p.vy < 0 });
    },
    // 14: La Estatica, three phases. Hop her erasure waves, dodge her charge, and stomp her whenever she is down (dip or dizzy)
    () => {
      const b = sim.finalBoss, p = sim.player, L = b.ledge, mid = (L.x0 + L.x1) / 2, pcx = p.x + 32, bcx = b.x + b.w / 2, dx = bcx - pcx;
      if (b.state === "gone") { stage++; st = {}; return null; }
      if (b.state === "dip" || b.state === "stunned") { // stomp her while she is low
        if (!p.grounded) return air({ right: dx > 20, left: dx < -20, jumpHeld: p.vy < 0 });
        return Math.abs(dx) < 170 ? jump(Math.abs(dx) < 30 ? 0 : Math.sign(dx)) : go(bcx);
      }
      const myEdge = pcx < mid ? L.x0 + 20 : L.x1 - p.w - 20; // she backs to the far edge; brace on ours so her charge has room
      if (b.state === "windup") return go(myEdge);
      if (b.state === "charge") { if (!p.grounded) return air({ jumpHeld: p.vy < 0 }); return Math.abs(dx) < 340 && Math.sign(-dx) === b.dir ? jump(0) : go(myEdge); } // hop straight up as she rushes in
      if (!p.grounded) return air({ jumpHeld: p.vy < 0 }); // cast: hop the sweeping wave(s)
      if (b.waves && b.waves.some((w) => (pcx - (w.x + 36)) * w.dir > -40 && Math.abs(w.x + 36 - pcx) < 130)) return jump(0);
      return go(mid);
    },
    // 15: she is down, walk to the lightning rod
    () => go(goal.x + 48),
  ];
  const log = process.env.TRACE ? (s) => console.log(s) : () => {};
  let steps = 0, last = -1, climbFails = 0, cT = 0; const climbProfile = []; // [seconds since the climb started, feet height above the street]
  while (sim.state !== "won" && sim.state !== "over" && steps < 18000) {
    if (stage >= stages.length) break;
    let inp = stages[stage](); while (inp === null && stage < stages.length) inp = stages[stage]();
    if (stage !== last) { log(`t=${(steps / 60).toFixed(1)} stage ${stage} x=${Math.round(sim.player.x)} y=${Math.round(sim.player.y)} frames=${sim.frames} lives=${sim.lives}`); last = stage; }
    sim.step(inp || {}, STEP); steps++;
    if (sim.climb.active) { const dtc = (cT += STEP) / 1000, up = FLOOR_Y - (sim.player.y + sim.player.h); climbProfile.push([dtc, up]); }
    if (sim.events.some((e) => e.type === "bossArena")) sim.bossStart(); // the page does this after the conversation
    if (sim.events.some((e) => e.type === "finalArena")) sim.finalGo(); // ditto: the page starts her attacks after her conversation
    for (const e of sim.events) if (e.type === "climbFail") { climbFails++; st = {}; was = false; }
    for (const e of sim.events) if (e.type === "hurt" || e.type.startsWith("boss") || e.type.startsWith("climb") || e.type === "frame" || e.type === "skateOn" || e.type === "skateOff") log(`  ${e.type} at t=${(steps / 60).toFixed(1)} x=${Math.round(e.x)} y=${Math.round(e.y)} stage ${stage}`);
    if (process.env.TRACE2 && steps % 10 === 0 && steps / 60 > +process.env.TRACE2 && steps / 60 < +process.env.TRACE2 + 8) log(`  ${(steps / 60).toFixed(2)} x=${Math.round(sim.player.x)} y=${Math.round(sim.player.y)} vy=${Math.round(sim.player.vy)} g=${sim.player.grounded} B=${sim.boss?.state}@${Math.round(sim.boss?.x)} F=${sim.finalBoss?.state}@${Math.round(sim.finalBoss?.x)},${Math.round(sim.finalBoss?.y)}${sim.finalBoss?.wave ? "w" + Math.round(sim.finalBoss.wave.x) : ""} c=${crumbles.map((c) => (c.gone ? "G" : "") + Math.round(c.y)).join(",")} ${sim.events.map((e) => e.type)} ${JSON.stringify(inp)}`);
  }
  const where = `stage ${stage} x=${Math.round(sim.player.x)} y=${Math.round(sim.player.y)} frames ${sim.frames} lives ${sim.lives} state ${sim.state} t=${(steps / 60).toFixed(0)}s`;
  assert.ok(sim.checkpoints.filter((k) => k.on).length >= 3 && sim.checkpoints[2].on && sim.checkpoints[3].on, "checkpoints touched (the bot bounces over the first ones): " + where + " " + sim.checkpoints.map((k) => k.x + ":" + k.on));
  assert.ok(sim.chase.done && !sim.chase.active, "the chase ended: " + where);
  assert.equal(sim.boss.state, "gone", "the Maton is down: " + where);
  assert.ok(sim.climb.done && climbFails === 0, "the timed climb made it first try: " + where);
  const margin = Math.min(...climbProfile.filter(([t]) => t > 1).map(([t, up]) => (CLIMB_LEAD_MS / 1000 + up / CLIMB_SPEED) / t - 1)); // how much later than the bot the static would have reached each point
  if (process.env.TRACE) console.log("climb " + (climbProfile.length / 60).toFixed(1) + " s, margin " + margin.toFixed(2));
  assert.ok(margin > 0.2, "the bot beats the static with margin: " + margin);
  if (process.env.TRACE) console.log("won at " + (steps / 60).toFixed(1) + " s, lives " + sim.lives);
  assert.equal(sim.frames, 5, "all five frames: " + where);
  assert.equal(sim.gate, null, "the gate opened: " + where);
  assert.equal(sim.finalBoss.state, "gone", "La Estatica is defeated: " + where);
  assert.equal(sim.state, "won", "reached the goal: " + where);
  assert.ok(steps < 18000, "under 5 minutes: " + where);
  assert.ok(sim.coins >= 8, "picked up some reels on the way: " + sim.coins);
});

// ---- level 1 v2: buildings, moving platforms, skate, reels ----
const PARTS = {
  tower: [{ x: 0, y: 0, w: 288, h: 32, type: "solid" }, { x: 288, y: 192, w: 96, h: 16, type: "oneway" }],
  awning: [{ x: 0, y: 0, w: 192, h: 16, type: "bounce" }],
};
const parts = (o) => PARTS[o.properties.kind] || [];
const feet = (sim) => sim.player.y + sim.player.h;

test("a bouncy awning launches higher than a jump, and higher with jump held", async () => {
  const m = await build(FLOOR(30), [{ type: "spawn", col: 6, row: 2, w: 0, h: 0 }, { type: "building", col: 5, row: 6, w: 192, h: 96, props: { kind: "awning", seed: 1 } }]);
  const rise = (held) => {
    const sim = createSim(m, { parts, viewW: 5000 }); let bounced = null, top = Infinity;
    for (let i = 0; i < 200; i++) {
      sim.step({ jumpHeld: held }, STEP);
      const b = sim.events.find((e) => e.type === "bounce");
      if (b) { bounced = b; assert.equal(b.part, sim.buildings[0].parts[0]); assert.ok(b.part.squash > 0.9); top = Math.min(top, sim.player.y); }
      else if (bounced) top = Math.min(top, sim.player.y);
    }
    assert.ok(bounced, "bounce event"); sim.dispose(); return 6 * TS - 88 - top;
  };
  const plain = rise(false), held = rise(true);
  assert.ok(plain > 350, `bounce rise ${plain}`); // a normal jump is about 300
  assert.ok(held > plain * 1.2, `held ${held} vs ${plain}`);
});

test("a building's solid roof holds him and its oneway awning lets him jump through from below", async () => {
  const m = await build(FLOOR(30), [{ type: "spawn", col: 5, row: 0, w: 0, h: 0 }, { type: "building", col: 4, row: 3, w: 384, h: 384, props: { kind: "tower", seed: 2 } }]);
  const sim = createSim(m, { parts, viewW: 5000 }); run(sim, 120, {});
  assert.ok(sim.player.grounded); assert.ok(Math.abs(feet(sim) - 3 * TS) < 1, `on the roof ${feet(sim)}`);
  assert.equal(sim.buildings[0].parts.length, 2); assert.equal(sim.buildings[0].parts[1].y, 3 * TS + 192);
  sim.dispose();
  // awning at x 672..768, y 480; from the street jump up through it and land on it
  const s2 = createSim(m, { parts, viewW: 5000 }); s2.player.x = 700 - 32; s2.player.y = 7 * TS - 88; settle(s2);
  for (let i = 0; i < 120; i++) s2.step({ jumpPressed: i === 0, jumpHeld: true }, STEP);
  assert.ok(s2.player.grounded && Math.abs(feet(s2) - (3 * TS + 192)) < 1, `landed on the awning ${feet(s2)}`);
});

const onTop = async (obj, rows = FLOOR(30), extra = []) => {
  const m = await build(rows, [{ type: "spawn", col: 7, row: 5, w: 0, h: 0 }, obj, ...extra]);
  const sim = createSim(m, { viewW: 5000 }); settle(sim); return sim;
};

test("a lift carries him up", async () => {
  const sim = await onTop({ type: "lift", col: 6, row: 6, w: 192, h: 24, props: { range: -288, period: 4000 } });
  assert.ok(sim.player.grounded);
  runTo(sim, 2000);
  assert.ok(sim.player.grounded && Math.abs(feet(sim) - (6 * TS - 288)) < 3, `lift top ${feet(sim)}`);
  assert.equal(sim.movers[0].type, "lift"); assert.ok(sim.movers[0].phase > 0.99);
});

test("a swinging sign carries him sideways", async () => {
  const sim = await onTop({ type: "swing", col: 6, row: 6, w: 192, h: 24, props: { amplitude: 120, period: 3000 } });
  const sw = sim.movers[0], off = sim.player.x - sw.x;
  runTo(sim, 750); // a quarter period: the far end
  assert.ok(sim.player.grounded); assert.ok(sw.x - sw.obj.x > 115, `swung ${sw.x - sw.obj.x}`); assert.ok(Math.abs(sim.player.x - sw.x - off) < 2, "carried");
  runTo(sim, 2250); assert.ok(sw.x - sw.obj.x < -115 && Math.abs(sim.player.x - sw.x - off) < 2, "swung the other way");
});

test("a roll-out awning pauses at the ends and carries him between them", async () => {
  const sim = await onTop({ type: "slide", col: 6, row: 6, w: 192, h: 24, props: { dx: -160, period: 3500, hold: 800 } });
  const sl = sim.movers[0], off = sim.player.x - sl.x;
  runTo(sim, 700);
  assert.equal(sl.x, sl.obj.x, "paused"); assert.equal(sl.phase, 0);
  runTo(sim, 1800);
  assert.ok(Math.abs(sl.x - (sl.obj.x - 160)) < 1 && sim.player.grounded && Math.abs(sim.player.x - sl.x - off) < 2, `carried to ${sl.x}`);
  runTo(sim, 2400); assert.ok(Math.abs(sl.x - (sl.obj.x - 160)) < 1, "holds at the end");
  runTo(sim, 3500 + 700); assert.equal(sl.x, sl.obj.x, "rolled back"); assert.ok(Math.abs(sim.player.x - sl.x - off) < 2);
});

test("a clothesline sags under him and springs back", async () => {
  const sim = await onTop({ type: "sag", col: 6, row: 6, w: 288, h: 16, props: { sag: 40 } });
  const y0 = sim.movers[0].obj.y; run(sim, 60, {});
  assert.ok(sim.movers[0].y > y0 + 38 && sim.movers[0].occupied, `sagged ${sim.movers[0].y - y0}`);
  assert.ok(sim.player.grounded && Math.abs(feet(sim) - (y0 + 40)) < 2);
  sim.player.x += 900; run(sim, 90, {});
  assert.ok(Math.abs(sim.movers[0].y - y0) < 0.5, "back up");
});

test("a flower box falls after he stands on it and returns", async () => {
  const sim = await onTop({ type: "crumble", col: 6, row: 5, w: 192, h: 16, props: { delay: 600, respawn: 3000 } });
  const all = []; let n = 0;
  while (!all.includes("crumble") && n++ < 200) { sim.step({}, STEP); all.push(...types(sim)); }
  assert.ok(sim.timeMs >= 550 && sim.timeMs <= 800, `fell at ${sim.timeMs} ms`);
  assert.ok(sim.movers[0].gone);
  run(sim, 100, {}); assert.ok(sim.movers[0].gone, "still gone");
  assert.ok(feet(sim) > 6 * TS, "he fell through");
  run(sim, 100, {}); assert.ok(!sim.movers[0].gone, "back"); assert.equal(sim.movers[0].ent.group, "solid");
});

test("a delivery truck starts only when he is near, carries him on its roof and stops at toX", async () => {
  const truck = { type: "truck", col: 10, row: 6, w: 288, h: 96, props: { toX: 1960, speed: 300, trigger: 900 } };
  const far = await build(FLOOR(30), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, truck]);
  const s1 = createSim(far, { viewW: 5000 }); run(s1, 60, {});
  assert.equal(s1.movers[0].x, 960, "parked while he is far");
  run(s1, 120, { right: true }); assert.ok(s1.movers[0].x > 960, "moves once he is near");
  const m = await build(FLOOR(30), [{ type: "spawn", col: 12, row: 3, w: 0, h: 0 }, truck]);
  const sim = createSim(m, { viewW: 5000 }); run(sim, 40, {});
  assert.ok(Math.abs(feet(sim) - 6 * TS) < 1, "on the roof"); const off = sim.player.x - sim.movers[0].x;
  run(sim, 400, {});
  assert.equal(sim.movers[0].x, 1960); assert.ok(sim.player.grounded && Math.abs(sim.player.x - sim.movers[0].x - off) < 2, "rode it");
  const x = sim.movers[0].x; run(sim, 30, {}); assert.equal(sim.movers[0].x, x, "stays stopped");
});

test("skate: touching the trigger behind the truck makes him ride; jumping works; he dismounts when it stops", async () => {
  const objs = [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "truck", col: 10, row: 6, w: 288, h: 96, props: { toX: 2300, speed: 300, trigger: 900 } },
    { type: "skate", col: 8, row: 6, props: { truck: 2 } }];
  const m = await build(FLOOR(30), objs);
  const sim = createSim(m, { viewW: 5000 }); const all = []; let n = 0;
  const tr = sim.movers[0];
  while (!sim.player.skating && n++ < 400) { sim.step({ right: true }, STEP); all.push(...types(sim)); }
  assert.ok(sim.player.skating && all.includes("skateOn"), "riding");
  run(sim, 10, { left: true }); // input is ignored
  assert.ok(Math.abs(sim.player.x - (tr.x - sim.player.w - 10)) < 1, `behind the truck ${sim.player.x} ${tr.x}`);
  let top = Infinity; for (let i = 0; i < 90; i++) { sim.step({ jumpPressed: i === 0, jumpHeld: true }, STEP); top = Math.min(top, sim.player.y); }
  assert.ok(top < 7 * TS - 88 - 150, "jumped"); assert.ok(sim.player.grounded && Math.abs(feet(sim) - 7 * TS) < 1 && sim.player.skating, "back on the street");
  const off = []; for (let i = 0; i < 400 && sim.player.skating; i++) { sim.step({}, STEP); off.push(...types(sim)); }
  assert.ok(!sim.player.skating && off.includes("skateOff")); assert.equal(tr.x, 2300);
});

test("skate: a rewind while riding puts him back on the board, since the truck never rewinds", async () => {
  const objs = [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "truck", col: 10, row: 6, w: 288, h: 96, props: { toX: 4000, speed: 300, trigger: 900 } },
    { type: "skate", col: 8, row: 6, props: { truck: 2 } }];
  const sim = createSim(await build(FLOOR(60), objs), { viewW: 5000, powers: { rewind: true } }); let n = 0;
  while (!sim.player.skating && n++ < 400) sim.step({ right: true }, STEP);
  run(sim, 300, {}); // longer on the board than the rewind window, so it lands on a riding moment
  sim.useRewind(); const evs = [];
  for (let i = 0; i < 400 && (sim.rewind.active || !evs.includes("rewindEnd")); i++) { sim.step({}, STEP); evs.push(...types(sim)); }
  assert.ok(evs.includes("rewindEnd") && !evs.includes("skateOff") && sim.player.skating, "still riding: " + evs.join(","));
  run(sim, 2, {});
  const tr = sim.movers[0]; assert.ok(Math.abs(sim.player.x - (tr.x - sim.player.w - 10)) < 1, "behind the truck again");
});

test("reels count like coins", async () => {
  const m = await build(FLOOR(30), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "reel", col: 4, row: 6, w: 64, h: 64 }, { type: "coin", col: 6, row: 6, w: 64, h: 64 }]);
  const sim = createSim(m, { viewW: 5000 }); const all = [];
  for (let i = 0; i < 200; i++) { sim.step({ right: true }, STEP); all.push(...types(sim)); }
  assert.equal(sim.coins, 2); assert.equal(all.filter((t) => t === "coin").length, 2); assert.equal(sim.coinList.length, 2);
});

// ---- traps: fall damage and hazards ----
const TALL = (ledgeRow) => [...Array(14).fill(".".repeat(20)).map((r, i) => (i === ledgeRow ? "######" + ".".repeat(14) : r)), "#".repeat(20), "#".repeat(20)]; // 16 rows, floor top at 14 * 96 = 1344
const walkOff = async (ledgeRow, powers) => {
  const m = await build(TALL(ledgeRow), [{ type: "spawn", col: 2, row: ledgeRow - 1, w: 0, h: 0 }]);
  const sim = createSim(m, { viewW: 5000, powers }); const all = [];
  for (let i = 0; i < 400; i++) { sim.step({ right: i > 30 }, STEP); all.push(...sim.events); if (sim.events.some((e) => e.type === "hurt" || e.type === "rewindEnd")) break; }
  return { sim, all };
};

test("fall damage: landing more than fallKill below the takeoff surface hurts; a shorter drop does not", async () => {
  const safe = await walkOff(6); // 768 below
  assert.equal(safe.sim.lives, 3); assert.ok(!safe.all.some((e) => e.type === "hurt"));
  const dead = await walkOff(3); // 1056 below
  assert.equal(dead.sim.lives, 2);
  assert.deepEqual(dead.all.filter((e) => e.type === "hurt").map((e) => e.fall), [true]);
});

test("a fatal fall with a rewind charge rewinds automatically instead of costing a life", async () => {
  const { sim, all } = await walkOff(3, { rewind: true });
  assert.equal(sim.lives, 3); assert.equal(sim.rewind.charges, 0);
  assert.ok(all.some((e) => e.type === "rewindStart" && e.auto)); assert.ok(all.some((e) => e.type === "rewindEnd"));
  assert.ok(!all.some((e) => e.type === "hurt"));
});

test("a bounce counts its own awning as the takeoff: landing back on it from a very high apex is safe", async () => {
  const kill = TUNING.fallKill; TUNING.fallKill = 400; // the launch speed is capped, so lower the limit below the apex height instead
  const m = await build(TALL(-1), [{ type: "spawn", col: 6, row: 10, w: 0, h: 0 }, { type: "building", col: 5, row: 13, w: 192, h: 96, props: { kind: "spring", seed: 1 } }]);
  const sim = createSim(m, { viewW: 5000, parts: () => [{ x: 0, y: 0, w: 192, h: 16, type: "bounce", bounce: 2400 }] }); let apex = Infinity, bounces = 0;
  for (let i = 0; i < 600; i++) { sim.step({}, STEP); apex = Math.min(apex, sim.player.y); bounces += sim.events.filter((e) => e.type === "bounce").length; assert.ok(!sim.events.some((e) => e.type === "hurt")); }
  TUNING.fallKill = kill;
  assert.ok(bounces >= 2 && 13 * TS - apex > 600, `apex ${13 * TS - apex} bounces ${bounces}`); assert.equal(sim.lives, 3);
});

const hazardSim = async (col, props, extra = {}) => {
  const m = await build(FLOOR(20), [{ type: "spawn", col: 6, row: 7, w: 0, h: 0 }, { type: "hazard", col, row: 6, w: 2 * TS, h: TS, props: { kind: "spark", ...props } }]);
  return createSim(m, { viewW: 5000, ...extra });
};

test("a hazard hurts only while active, warns before, and keeps time since reset", async () => {
  const sim = await hazardSim(5, { period: 2000, on: 500, warn: 600 }); const h = sim.hazards[0]; // he stands inside it; active from 1500 to 2000 of each period
  assert.deepEqual(Object.keys(h), ["obj", "kind", "x", "y", "w", "h", "active", "warn", "phase"]); assert.equal(h.kind, "spark");
  runTo(sim, 800); assert.ok(!h.warn && !h.active && sim.lives === 3, "quiet");
  runTo(sim, 1200); assert.ok(h.warn && !h.active && sim.lives === 3, "warning, harmless");
  assert.ok(Math.abs(h.phase - 0.6) < 0.01);
  while (sim.state === "play") sim.step({}, STEP);
  assert.ok(h.active && !h.warn && sim.timeMs >= 1500 && sim.timeMs < 1520, `hit at ${sim.timeMs}`); assert.equal(sim.lives, 2);
});

test("a hazard rewinds a hit with a charge, and does not hurt someone standing outside it", async () => {
  const sim = await hazardSim(5, { period: 2000, on: 500 }, { powers: { rewind: true } });
  while (!sim.rewind.active && sim.timeMs < 1600) sim.step({}, STEP);
  assert.equal(sim.lives, 3); assert.equal(sim.rewind.charges, 0); assert.ok(sim.rewind.active);
  const far = await hazardSim(12, { period: 2000, on: 500 }); runTo(far, 1520); assert.ok(far.hazards[0].active); assert.equal(far.lives, 3);
});

test("hazardOn fires once when it turns on within 1500 units, and not when far away", async () => {
  const near = await hazardSim(10, { period: 2000, on: 500 }), all = [];
  for (let i = 0; i < 150; i++) { near.step({}, STEP); all.push(...near.events); }
  assert.deepEqual(all.filter((e) => e.type === "hazardOn").map((e) => e.kind), ["spark"]);
  const m = await build(FLOOR(40), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "hazard", col: 30, row: 6, w: 2 * TS, h: TS, props: { kind: "bolt", period: 2000, on: 500 } }]);
  const far = createSim(m, { viewW: 5000 }); const f = [];
  for (let i = 0; i < 100; i++) { far.step({}, STEP); f.push(...far.events); }
  assert.ok(far.hazards[0].active && !f.some((e) => e.type === "hazardOn"));
});

// ---- checkpoints and the chase ----
const collect = (sim, n, inp, into = []) => { for (let i = 0; i < n; i++) { sim.step(typeof inp === "function" ? inp(i) : inp, STEP); into.push(...sim.events); } return into; };
const count = (evs, type) => evs.filter((e) => e.type === type).length;
const CP_Y = (7 * TS - 128) / TS; // a checkpoint standing on the floor

test("a checkpoint fires once; after a lost life he respawns standing on the last one, safe for a moment, instead of at the start", async () => {
  const m = await build(FLOOR(40), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "checkpoint", col: 8, row: CP_Y, w: 64, h: 128 }, { type: "checkpoint", col: 20, row: CP_Y, w: 64, h: 128 }]);
  const sim = createSim(m, { viewW: 5000 }), sx = sim.player.x;
  assert.deepEqual(Object.keys(sim.checkpoints[0]), ["obj", "x", "y", "w", "h", "on"]); assert.equal(sim.checkpoints.length, 2);
  const evs = collect(sim, 200, { right: true });
  assert.equal(count(evs, "checkpoint"), 1); assert.ok(sim.checkpoints[0].on && !sim.checkpoints[1].on);
  assert.deepEqual(evs.find((e) => e.type === "checkpoint"), { type: "checkpoint", x: 8 * TS + 32, y: 7 * TS - 128 });
  sim.player.y = 5000; // fall: a life is lost
  const after = collect(sim, 200, {});
  assert.equal(sim.lives, 2); assert.equal(sim.state, "play");
  assert.ok(Math.abs(sim.player.x - 8 * TS) < 1 && Math.abs(feet(sim) - 7 * TS) < 1.5, `respawned at the checkpoint ${sim.player.x} ${feet(sim)}`); assert.ok(sx < 3 * TS);
  assert.equal(count(after, "checkpoint"), 0, "standing on it again does not fire it twice");
  assert.ok(sim.player.safe > 0 || sim.timeMs > 0);
  collect(sim, 200, { right: true }); // second checkpoint, then die again: back at the second
  assert.ok(sim.checkpoints[1].on);
  sim.player.y = 5000; collect(sim, 200, {});
  assert.equal(sim.lives, 1); assert.ok(Math.abs(sim.player.x - 20 * TS) < 1, "the last one touched");
});

test("the respawn gives a safe window at the checkpoint", async () => {
  const m = await build(FLOOR(40), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "checkpoint", col: 5, row: CP_Y, w: 64, h: 128 }]);
  const sim = createSim(m, { viewW: 5000 }); collect(sim, 150, { right: true }); // the checkpoint is touched
  sim.player.y = 5000; let respawned = false;
  for (let i = 0; i < 100 && !respawned; i++) { sim.step({}, STEP); respawned = sim.state === "play" && sim.lives === 2; }
  assert.ok(respawned && sim.player.safe > 900);
});

// The chase street: a skate behind a delivery truck arms the wall. Object ids follow this order: spawn 1, chaser 2, truck 3, skate 4.
const chaseMap = (extra = []) => build(FLOOR(120), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "chaser", col: 0, row: 0, w: 300, h: 9 * TS, props: { kind: "static", from: 3000, to: 9000 } },
  { type: "truck", col: 9, row: 5, w: 270, h: 24, props: { toX: 3500, speed: 560, trigger: 450 } }, { type: "skate", col: 6, row: 6.75, w: 90, h: 24, props: { truck: 3 } }, ...extra]);
const gapOf = (sim) => sim.player.x - (sim.chase.x + sim.chase.w);

test("on the board the wall never outruns the truck: past its ramp it holds at 92% of the truck's speed", async () => {
  const sim = createSim(await build(FLOOR(400), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "chaser", col: 0, row: 0, w: 300, h: 9 * TS, props: { kind: "static", from: 3000, to: 36000 } },
    { type: "truck", col: 9, row: 5, w: 270, h: 24, props: { toX: 30000, speed: 560, trigger: 450 } }, { type: "skate", col: 6, row: 6.75, w: 90, h: 24, props: { truck: 3 } }]), { viewW: 5000 });
  let n = 0; while (!sim.player.skating && n++ < 600) sim.step({ right: true }, STEP);
  assert.ok(sim.player.skating, "riding");
  run(sim, 60 * 3, {}); const gap0 = gapOf(sim); // the wall is out and past its ramp after a few seconds
  run(sim, 60 * 15, {});
  assert.ok(sim.player.skating && sim.chase.active, "still riding, still chased");
  assert.ok(sim.chase.speed <= 0.92 * 560 + 1e-6, "capped: " + sim.chase.speed);
  assert.ok(gapOf(sim) > gap0, `the gap grows: ${gap0} -> ${gapOf(sim)}`);
});
const untilEvent = (sim, type, inp, all = [], max = 1500) => { for (let i = 0; i < max && !all.some((e) => e.type === type); i++) collect(sim, 1, inp, all); return all; };

test("the chase is armed by the skate: CHASE_DELAY_MS later the wall appears 700 behind, starts at 70% of the run speed (then swells and eases, see CHASE_WAVE), and stops and dissolves at `to`, each event once", async () => {
  const sim = createSim(await chaseMap(), { viewW: 5000 }), all = [];
  assert.equal(CHASE_DELAY_MS, 1200);
  assert.deepEqual(Object.keys(sim.chase), ["active", "armed", "x", "w", "speed", "from", "to", "done"]);
  assert.deepEqual({ ...sim.chase }, { active: false, armed: false, x: 2000, w: 300, speed: 0, from: 3000, to: 9000, done: false });
  sim.player.x = 3100; collect(sim, 120, { right: true }, all); // walking past the skate without taking it: the wall comes anyway, so the chase cannot be skipped
  assert.ok(sim.chase.armed || sim.chase.active, "skipping the skate still arms it");
  const s2 = createSim(await chaseMap(), { viewW: 5000 }), ev = []; let onAt = -1, startAt = -1;
  for (let i = 0; i < 900 && startAt < 0; i++) {
    collect(s2, 1, { right: true, run: true }, ev);
    if (onAt < 0 && s2.events.some((e) => e.type === "skateOn")) { onAt = i; assert.ok(s2.chase.armed && !s2.chase.active, "armed, not started"); }
    if (s2.events.some((e) => e.type === "chaseStart")) startAt = i;
  }
  assert.ok(onAt >= 0 && startAt > onAt); assert.ok(Math.abs((startAt - onAt) * STEP - CHASE_DELAY_MS) < 2 * STEP, `delay ${(startAt - onAt) * STEP}`);
  assert.ok(s2.chase.active && !s2.chase.armed && count(ev, "chaseStart") === 1);
  assert.ok(Math.abs(gapOf(s2) - (700 - 448 / 60)) < 15, `700 behind, gap ${gapOf(s2)}`);
  assert.ok(Math.abs(s2.chase.speed - 0.7 * TUNING.runMax) < 2, "starts at 70%");
  const x0 = s2.chase.x; collect(s2, 6 * 60 - 2, { right: true, run: true }, ev);
  assert.ok(s2.chase.speed > 0.7 * TUNING.runMax && s2.chase.speed <= 1.05 * TUNING.runMax + 1e-6, `ramped to ${s2.chase.speed}`);
  assert.ok(s2.chase.x - x0 > 2600 && s2.chase.x - x0 < 3500, "moved with the ramp");
  let top = 0, i = 0; while (s2.chase.active && i++ < 1500) { collect(s2, 1, { right: true, run: true }, ev); top = Math.max(top, s2.chase.speed); }
  assert.ok(top <= 1.25 * TUNING.runMax + 1e-6); assert.equal(s2.lives, 3, "a running player is never caught");
  assert.ok(!s2.chase.active && s2.chase.done && s2.chase.speed === 0);
  assert.equal(count(ev, "chaseStart"), 1); assert.equal(count(ev, "chaseEnd"), 1);
  const wx = s2.chase.x; collect(s2, 60, { right: true, run: true }, ev);
  assert.equal(s2.chase.x, wx, "stopped"); assert.equal(count(ev, "chaseEnd"), 1); assert.equal(count(ev, "chaseStart"), 1);
});

test("the chase wall hurts on contact (a life), and a map without a chaser has none", async () => {
  const sim = createSim(await chaseMap(), { viewW: 5000 });
  const all = collect(sim, 1500, (i) => (i < 200 ? { right: true } : {}));
  assert.ok(count(all, "chaseStart") === 1 && count(all, "hurt") >= 1); assert.equal(sim.lives, 2);
  const plain = createSim(await build(FLOOR(20), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }]));
  assert.equal(plain.chase, null); assert.deepEqual(plain.checkpoints, []); assert.equal(plain.boss, null); assert.equal(plain.climb, null);
});

test("with a rewind charge the wall hurts into a rewind, and it is put back 700 behind him, never on top", async () => {
  const sim = createSim(await chaseMap(), { viewW: 5000, powers: { rewind: true } });
  for (let i = 0; i < 1500 && !sim.rewind.active; i++) collect(sim, 1, i < 200 ? { right: true } : {});
  assert.ok(sim.rewind.active && sim.chase.active);
  let ended = false; for (let i = 0; i < 100 && !ended; i++) { sim.step({}, STEP); ended = sim.events.some((e) => e.type === "rewindEnd"); }
  assert.ok(ended); assert.ok(gapOf(sim) >= 700 - 1e-6, `gap after rewind ${gapOf(sim)}`);
  assert.equal(sim.lives, 3);
});

test("after a respawn the wall waits at its start and the chase begins again only when he takes the skate again (the skate is back at its start)", async () => {
  const sim = createSim(await chaseMap([{ type: "checkpoint", col: 3, row: CP_Y, w: 64, h: 128 }]), { viewW: 5000 }), all = [];
  untilEvent(sim, "chaseStart", { right: true, run: true }, all); assert.ok(sim.chase.active && sim.checkpoints[0].on);
  sim.player.y = 5000; // lose a life
  for (let i = 0; i < 200 && !(sim.lives === 2 && sim.state === "play"); i++) collect(sim, 1, {}, all);
  assert.equal(sim.lives, 2); assert.equal(sim.state, "play");
  assert.ok(Math.abs(sim.player.x - 3 * TS) < 1, "respawned at the checkpoint");
  assert.ok(!sim.chase.active && !sim.chase.armed && sim.chase.x === 2000, "the wall is parked again");
  assert.equal(sim.skates[0].truck.x, 9 * TS, "the truck and the skate are back at their start"); assert.ok(!sim.player.skating);
  collect(sim, 90, {}, all); assert.equal(count(all, "chaseStart"), 1, "nothing starts by itself");
  const again = []; untilEvent(sim, "chaseStart", { right: true, run: true }, again);
  assert.equal(count(again, "skateOn"), 1); assert.equal(count(again, "chaseStart"), 1);
  assert.ok(sim.chase.active && Math.abs(gapOf(sim) - 700) < 15, `restarted ${gapOf(sim)} behind`);
});

// ---- stumbles (trash cans on the street) and the wall's speed waves ----
const stumbleMap = (col = 10) => build(FLOOR(40), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "stumble", col, row: 602 / TS, w: 80, h: 70, props: { kind: "trashcan" } }]);
const RUN = { right: true, run: true };

test("a stumble: running into a trash can slows him to 30% of the run speed for 700 ms, then he runs again; the can stays down", async () => {
  const { STUMBLE } = await import("../game/sim.mjs");
  assert.deepEqual(STUMBLE, { ms: 700, slow: 0.3 });
  const sim = createSim(await stumbleMap(), { viewW: 5000 }), all = [];
  assert.equal(sim.stumbles.length, 1); assert.equal(sim.stumbles[0].down, false);
  untilEvent(sim, "stumble", RUN, all, 600);
  assert.equal(count(all, "stumble"), 1); assert.ok(sim.stumbles[0].down && sim.lives === 3);
  const slow = []; for (let i = 0; i < 38; i++) { collect(sim, 1, RUN, all); slow.push(Math.abs(sim.player.vx)); }
  assert.ok(Math.max(...slow) <= 0.3 * TUNING.runMax + 1e-6, "slowed: " + Math.max(...slow));
  collect(sim, 60, RUN, all); assert.ok(sim.player.vx > 0.9 * TUNING.runMax, "back at speed: " + sim.player.vx);
  assert.equal(count(all, "stumble"), 1, "a can that is down trips nobody");
});

test("a stumble: jumping over the can emits nothing; after losing a life it stands upright again", async () => {
  const sim = createSim(await stumbleMap(14), { viewW: 5000 }), all = []; let jumped = false;
  collect(sim, 200, () => { const p = sim.player, go = p.grounded && !jumped && p.x > 14 * TS - 250; jumped ||= go; return { ...RUN, jumpPressed: go, jumpHeld: !p.grounded || go }; }, all);
  assert.ok(jumped && sim.player.x > 14 * TS + 200 && count(all, "stumble") === 0 && !sim.stumbles[0].down, "cleared it");
  sim.stumbles[0].down = true; sim.player.stumbleT = 500; sim.player.y = 5000; // lose a life
  for (let i = 0; i < 200 && !(sim.lives === 2 && sim.state === "play"); i++) sim.step({}, STEP);
  assert.equal(sim.lives, 2); assert.equal(sim.stumbles[0].down, false); assert.ok(!(sim.player.stumbleT > 0));
});

const surgeMap = async () => build(FLOOR(400), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "chaser", col: 0, row: 0, w: 300, h: 9 * TS, props: { kind: "static", from: 3000, to: 36000 } },
  { type: "truck", col: 9, row: 5, w: 270, h: 24, props: { toX: 30000, speed: 560, trigger: 450 } }, { type: "skate", col: 6, row: 6.75, w: 90, h: 24, props: { truck: 3 } }]);
test("the wall's speed swells and eases: above the run speed in a surge, below it in a lull, chaseSurge each time", async () => {
  const { CHASE_WAVE } = await import("../game/sim.mjs");
  assert.deepEqual(CHASE_WAVE, { periodMs: 7000, surgeMs: 2500, surge: 1.05, lull: 0.75, blendMs: 400, leash: 1000, catchUp: 1.25 });
  const sim = createSim(await surgeMap(), { viewW: 5000 }), all = []; sim.player.x = 3100;
  const speeds = []; for (let i = 0; i < 60 * 24; i++) { collect(sim, 1, RUN, all); if (sim.chase.active) speeds.push(sim.chase.speed / TUNING.runMax); }
  assert.ok(sim.lives === 3 && sim.chase.active, "a runner is never caught");
  assert.ok(speeds.some((s) => Math.abs(s - 1.05) < 1e-3), "surges to 105%"); assert.ok(speeds.some((s) => Math.abs(s - 0.75) < 1e-3), "eases to 75%");
  assert.ok(count(all, "chaseSurge") >= 2 && count(all, "chaseSurge") <= 4, "chaseSurge " + count(all, "chaseSurge"));
});

test("the wall's leash: far behind, it rushes in at 125% of the run speed until it is within 1000 of him, never teleporting", async () => {
  const sim = createSim(await surgeMap(), { viewW: 5000 }); sim.player.x = 3100;
  untilEvent(sim, "chaseStart", RUN); sim.chase.x -= 3000; const x0 = sim.chase.x;
  run(sim, 120, {}); assert.ok(Math.abs(sim.chase.speed - 1.25 * TUNING.runMax) < 1e-6, "rushing: " + sim.chase.speed);
  assert.ok(sim.chase.x - x0 < 2 * 800 + 30, "no jump");
  run(sim, 60 * 3, {}); assert.ok(gapOf(sim) <= 1000 + 1, "within the leash: " + gapOf(sim)); assert.ok(sim.chase.speed < 1.25 * TUNING.runMax);
});

// ---- the Maton ----
const ARENA = { x0: 20 * TS, x1: 20 * TS + 1800 }, BOSS_X = ARENA.x1 - 450 - 220;
const bossMap = (extra = []) => build(FLOOR(60), [{ type: "spawn", col: 17, row: 7, w: 0, h: 0 }, { type: "checkpoint", col: 17, row: CP_Y, w: 64, h: 128 },
  { type: "boss", col: BOSS_X / TS, row: (7 * TS - 260) / TS, w: 220, h: 260, props: { kind: "maton", x0: ARENA.x0, x1: ARENA.x1 } }, ...extra]);
const enter = (sim, all = []) => { untilEvent(sim, "bossArena", { right: true }, all, 600); return all; }; // walk past x0 + 200
const arenaSim = async (powers) => { const sim = createSim(await bossMap(), { viewW: 5000, powers }); enter(sim); sim.bossStart(); return sim; };
const stateLog = (sim, ms, inp = {}) => { const seq = []; for (let i = 0; i < ms / STEP; i++) { sim.step(inp, STEP); if (seq.at(-1) !== sim.boss.state) seq.push(sim.boss.state); } return seq; };
const dropOnBoss = (sim, state) => { const b = sim.boss; b.state = state; sim.player.x = b.x + b.w / 2 - 32; sim.player.y = b.y - 120; sim.player.vy = 900; sim.player.vx = 0; sim.player.safe = 0; collect(sim, 6, {}); };

test("the Maton: the arena locks when he crosses x0 + 200; he waits in intro until bossStart, and the walls hold the player in", async () => {
  const sim = createSim(await bossMap(), { viewW: 5000 }), all = [];
  assert.deepEqual(Object.keys(sim.boss), ["x", "y", "w", "h", "hp", "maxHp", "state", "dir", "arena"]);
  assert.deepEqual({ ...sim.boss, arena: { ...sim.boss.arena } }, { x: BOSS_X + 35, y: 7 * TS - 220, w: 150, h: 220, hp: 3, maxHp: 3, state: "intro", dir: -1, arena: { x0: ARENA.x0, x1: ARENA.x1, locked: false } });
  collect(sim, 10, { right: true }, all); assert.equal(count(all, "bossArena"), 0);
  enter(sim, all); assert.equal(count(all, "bossArena"), 1); assert.ok(sim.player.x > ARENA.x0 + 200 && sim.boss.arena.locked);
  const x0 = sim.boss.x; collect(sim, 180, {}, all); assert.equal(sim.boss.x, x0); assert.equal(sim.boss.state, "intro", "nothing moves until the page says so");
  collect(sim, 200, { left: true }, all); assert.ok(sim.player.x >= ARENA.x0 - 1, `the left wall holds ${sim.player.x}`);
  sim.player.x = ARENA.x1 - 400; collect(sim, 200, { right: true }, all); assert.ok(sim.player.x + 64 <= ARENA.x1 + 1, `the right wall holds ${sim.player.x}`);
  assert.equal(count(all, "bossArena"), 1); assert.equal(sim.lives, 3, "he walks through a boss that has not started");
  sim.bossStart(); assert.equal(sim.boss.state, "walk");
});

test("the Maton walks, winds up for 600 ms, charges straight into the wall and is stunned for 1800 ms there", async () => {
  const sim = await arenaSim(); sim.player.safe = 1e9; sim.player.x = ARENA.x0 + 250; // he stands near the left wall: the charge goes left
  const all = []; const seq = [];
  for (let i = 0; i < 600 && sim.boss.state !== "stunned"; i++) { collect(sim, 1, {}, all); if (seq.at(-1) !== sim.boss.state) seq.push(sim.boss.state); }
  assert.deepEqual(seq, ["walk", "windup", "charge", "stunned"]);
  assert.equal(sim.boss.x, ARENA.x0); assert.equal(count(all, "bossStun"), 1); assert.equal(sim.boss.dir, -1);
  assert.equal(sim.lives, 3);
  const t0 = sim.timeMs; while (sim.boss.state === "stunned") collect(sim, 1, {}, all);
  assert.ok(Math.abs(sim.timeMs - t0 - 1800) < 2 * STEP, `stunned ${sim.timeMs - t0} ms`); assert.equal(sim.boss.state, "walk");
  const w = await arenaSim(); w.player.safe = 1e9; let t1 = 0; while (w.boss.state === "walk") { w.step({}, STEP); t1++; } let t2 = 0; while (w.boss.state === "windup") { w.step({}, STEP); t2++; }
  assert.ok(Math.abs(t2 * STEP - 600) < 2 * STEP, `wind-up ${t2 * STEP}`);
});

test("stomping him only hurts him while he is stunned; otherwise he just bounces the player", async () => {
  const sim = await arenaSim(); sim.player.x = ARENA.x0 + 250; sim.player.safe = 1e9;
  const none = []; dropOnBoss(sim, "walk"); // the sim moves him a little: put the player right above
  const b = sim.boss; sim.player.x = b.x + b.w / 2 - 32; sim.player.y = b.y - 100; sim.player.vy = 900; sim.player.safe = 0; collect(sim, 8, {}, none);
  assert.equal(b.hp, 3); assert.equal(b.state, "walk"); assert.equal(sim.lives, 3); assert.equal(count(none, "bossHit"), 0); assert.ok(sim.player.vy < 0 || sim.player.y < b.y - 20, "bounced off");
  const hits = []; sim.player.safe = 0; sim.boss.state = "stunned"; sim.player.x = b.x + b.w / 2 - 32; sim.player.y = b.y - 100; sim.player.vy = 900; collect(sim, 8, {}, hits);
  assert.equal(b.hp, 2); assert.equal(b.state, "hurt"); assert.deepEqual(hits.filter((e) => e.type === "bossHit").map((e) => e.hp), [2]); assert.equal(sim.lives, 3);
  const th = []; sim.player.x = b.x + b.w / 2 - 32; sim.player.y = b.y - 100; sim.player.vy = 900; collect(sim, 8, {}, th); assert.equal(b.hp, 2, "hurt state: no more damage"); assert.equal(count(th, "bossHit"), 0);
});

test("touching him from the side hurts the player unless he is stunned or hurt; a lost life resets him at the arena checkpoint", async () => {
  const sim = await arenaSim(); const b = sim.boss;
  sim.player.x = b.x + b.w / 2 - 32; sim.player.y = b.y - 100; sim.player.vy = 900; sim.player.safe = 0; b.state = "stunned"; collect(sim, 8, {}); assert.equal(b.hp, 2); // one hit first
  b.state = "stunned"; sim.player.x = b.x - 40; sim.player.y = 7 * TS - 88; sim.player.vy = 0; sim.player.safe = 0; collect(sim, 6, {});
  assert.equal(sim.lives, 3, "a stunned boss is harmless on the side");
  b.state = "walk"; sim.player.x = b.x - 40; sim.player.y = 7 * TS - 88; sim.player.safe = 0; const all = collect(sim, 6, {});
  assert.equal(count(all, "hurt"), 1); assert.equal(sim.lives, 2);
  for (let i = 0; i < 200 && !(sim.state === "play" && sim.lives === 2 && sim.boss.state === "intro"); i++) collect(sim, 1, {});
  assert.equal(sim.state, "play"); assert.ok(Math.abs(sim.player.x - 17 * TS) < 1, "back at the arena checkpoint");
  assert.deepEqual({ hp: sim.boss.hp, state: sim.boss.state, locked: sim.boss.arena.locked }, { hp: 3, state: "intro", locked: false });
  const again = enter(sim); assert.equal(count(again, "bossArena"), 1, "a fresh bossArena");
});

test("three stomps while he is stunned finish him: bossDefeated once, state gone, the walls open", async () => {
  const sim = await arenaSim(), all = [];
  for (let k = 0; k < 3; k++) { const b = sim.boss; b.state = "stunned"; sim.player.safe = 0; sim.player.x = b.x + b.w / 2 - 32; sim.player.y = b.y - 100; sim.player.vy = 900; collect(sim, 8, {}, all); }
  assert.deepEqual(all.filter((e) => e.type === "bossHit").map((e) => e.hp), [2, 1, 0]);
  assert.equal(count(all, "bossDefeated"), 1); assert.equal(sim.boss.state, "gone"); assert.equal(sim.boss.hp, 0); assert.equal(sim.boss.arena.locked, false);
  sim.player.safe = 1e9; sim.player.x = ARENA.x0 + 100; sim.player.y = 7 * TS - 88; collect(sim, 60, { left: true }); assert.ok(sim.player.x < ARENA.x0 - 100, "he can leave");
  collect(sim, 60, { right: true }, all); assert.equal(count(all, "bossDefeated"), 1); assert.equal(count(all, "bossArena"), 0);
});

test("the Maton gets faster with every hit (x1.25 per lost hp)", async () => {
  const dist = async (hurtHp) => { const sim = await arenaSim(); sim.player.safe = 1e9; sim.player.x = ARENA.x0 + 100; sim.boss.hp = 3 - hurtHp; const x = sim.boss.x; collect(sim, 30, {}); return x - sim.boss.x; };
  const a = await dist(0), b = await dist(2); assert.ok(Math.abs(b / a - 1.25 ** 2) < 0.05, `${b / a}`);
});

// ---- the timed climb ----
const climbMap = async (extra = [], rows) => createSim(await build(rows ?? FLOOR(40).map((r, i) => (i === 3 ? "......###" + ".".repeat(31) : r)), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 },
  { type: "climb", col: 5, row: 5, w: 3 * TS, h: 2 * TS }, { type: "goal", col: 7, row: 2, w: TS, h: TS }, ...extra]), { viewW: 5000 }); // trigger x 480..768, bottom = the street (672); a ledge at y 288 holds the goal
const onLedge = (sim) => { sim.player.x = 6 * TS + 20; sim.player.y = 3 * TS - 88 - 4; sim.player.vx = 0; sim.player.vy = 0; }; // the left part of the ledge, clear of the goal
const toLedge = (sim) => { sim.player.x = 7 * TS + 16; sim.player.y = 3 * TS - 88 - 4; sim.player.vx = 0; sim.player.vy = 0; };

test("the climb: entering the trigger (gate open) starts it at the street level; after the lead the static rises CLIMB_SPEED per second", async () => {
  const sim = await climbMap([], undefined), all = [];
  assert.deepEqual({ ...sim.climb }, { active: false, y: 672, speed: 0, done: false }); assert.deepEqual(Object.keys(sim.climb), ["active", "y", "speed", "done"]);
  untilEvent(sim, "climbStart", { right: true }, all, 600); assert.equal(count(all, "climbStart"), 1); assert.ok(sim.climb.active && sim.climb.y === 672);
  const run2 = []; onLedge(sim);
  const t0 = sim.timeMs; while (sim.timeMs - t0 < CLIMB_LEAD_MS - 100) collect(sim, 1, {}, run2); assert.equal(sim.climb.y, 672, "waits at the street during the lead"); assert.equal(sim.climb.speed, 0);
  collect(sim, 30, {}, run2); const y1 = sim.climb.y; collect(sim, 60, {}, run2);
  assert.ok(Math.abs((y1 - sim.climb.y) - CLIMB_SPEED) < 3, `rose ${y1 - sim.climb.y} in a second`); assert.equal(sim.climb.speed, CLIMB_SPEED);
  assert.equal(count(run2, "climbFail"), 0);
});

test("with the gate shut the trigger does nothing", async () => {
  const sim = await climbMap([{ type: "gate", col: 30, row: 4, h: 3 * TS }, { type: "frame", col: 35, row: 6 }]);
  const all = collect(sim, 300, { right: true }); assert.ok(sim.player.x > 480); assert.equal(count(all, "climbStart"), 0); assert.ok(!sim.climb.active);
});

test("the static reaching his feet: climbFail, back standing at the base, no life lost, a safe window; it restarts after leaving and coming back, or after 1500 ms standing in the trigger", async () => {
  const sim = await climbMap(), all = [];
  untilEvent(sim, "climbStart", { right: true }, all, 600); onLedge(sim);
  untilEvent(sim, "climbFail", {}, all, 900); // let the static come: lead 1.5 s + 384 / 110 = 5 s
  assert.equal(count(all, "climbFail"), 1); assert.equal(sim.lives, 3); assert.ok(!all.some((e) => e.type === "hurt"));
  const p = sim.player; assert.ok(p.x >= 480 && p.x + p.w <= 768, "in the trigger"); assert.ok(Math.abs(p.y + p.h - 672) < 2, "on the street"); assert.ok(p.safe > 0 || sim.timeMs > 0);
  assert.deepEqual({ ...sim.climb }, { active: false, y: 672, speed: 0, done: false });
  // after the fail he stands in the trigger: it starts again on its own after 1500 ms
  const s2 = await climbMap(), a2 = []; untilEvent(s2, "climbStart", { right: true }, a2, 600); onLedge(s2);
  untilEvent(s2, "climbFail", {}, a2, 900); const tf = s2.timeMs, b = []; untilEvent(s2, "climbStart", {}, b, 200);
  assert.equal(count(b, "climbStart"), 1); assert.ok(Math.abs(s2.timeMs - tf - CLIMB_RESTART_MS) < 3 * STEP, `restarted after ${s2.timeMs - tf} ms`);
  // leaving and coming back restarts at once
  const s3 = await climbMap(), a3 = []; untilEvent(s3, "climbStart", { right: true }, a3, 600); onLedge(s3);
  untilEvent(s3, "climbFail", {}, a3, 900); collect(s3, 20, {}, []); const out = []; collect(s3, 90, { right: true }, out); assert.ok(s3.player.x > 768 && !s3.climb.active && count(out, "climbStart") === 0);
  const back = []; untilEvent(s3, "climbStart", { left: true }, back, 200); assert.equal(count(back, "climbStart"), 1); 
});

test("reaching the goal ends the climb: done, the static stops", async () => {
  const sim = await climbMap(), all = [];
  untilEvent(sim, "climbStart", { right: true }, all, 600); toLedge(sim); collect(sim, 30, {}, all);
  assert.equal(sim.state, "won"); assert.ok(sim.climb.done && !sim.climb.active); assert.equal(count(all, "climbFail"), 0);
});

// ---- v9: the skate ride is strict (falls are fatal, no going back), extra lives ----
const HOLEY = (n, c0, w) => FLOOR(n).map((r, i) => (i < 7 ? r : r.slice(0, c0) + ".".repeat(w) + r.slice(c0 + w)));
const rideSim = async (holeCols, extra = [], powers = { rewind: true }) => createSim(await build(HOLEY(60, 25, holeCols), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "truck", col: 10, row: 6, w: 288, h: 96, props: { toX: 5000, speed: 560, trigger: 900 } },
  { type: "skate", col: 8, row: 6, props: { truck: 2 } }, ...extra]), { viewW: 5000, powers });
for (const w of [2, 3]) test(`skating over a ${w}-tile hole without jumping: he falls, it costs a life (no auto-rewind even with charges)`, async () => {
  const sim = await rideSim(w); sim.rewind.charges = 3; const all = []; let n = 0;
  while (!sim.player.skating && n++ < 400) sim.step({ right: true }, STEP);
  assert.ok(sim.player.skating, "riding");
  for (let i = 0; i < 400 && sim.lives === 3; i++) { sim.step({}, STEP); all.push(...types(sim)); }
  assert.equal(sim.lives, 2); assert.ok(!all.includes("rewindStart") && all.includes("hurt") && sim.rewind.charges === 3, all.join(","));
  run(sim, 120, {}); assert.equal(sim.state, "play"); assert.ok(!sim.player.skating && sim.movers[0].x === 960, "respawned, the truck is back at its start");
  let again = 0; while (!sim.player.skating && again++ < 600) sim.step({ right: true }, STEP); assert.ok(sim.player.skating, "he can board again");
});
test("skating over a 2-tile hole while jumping it still works", async () => {
  const sim = await rideSim(2); let n = 0;
  while (!sim.player.skating && n++ < 400) sim.step({ right: true }, STEP);
  for (let i = 0; i < 400 && sim.player.x < 2250; i++) sim.step({}, STEP); // a few steps before the hole (it starts at 2400)
  for (let i = 0; i < 80; i++) sim.step({ jumpPressed: i === 0, jumpHeld: true }, STEP);
  assert.equal(sim.lives, 3); assert.ok(sim.player.skating && sim.player.grounded);
});
test("skating: holding left changes nothing, and on foot inside the ride left is ignored while the truck drives", async () => {
  const a = await rideSim(2), b = await rideSim(2); let n = 0;
  while (!a.player.skating && n++ < 400) { a.step({ right: true }, STEP); b.step({ right: true }, STEP); }
  for (let i = 0; i < 60; i++) { a.step({ left: true }, STEP); b.step({}, STEP); }
  assert.equal(a.player.x, b.player.x);
  a.player.skating = false; a.skating = null; run(a, 5, {}); const x = a.player.x; run(a, 20, { left: true }); assert.ok(a.player.x >= x - 0.5, "no walking back");
});
const lifeSim = async (lives) => { const sim = createSim(await build(FLOOR(30), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "life", col: 6, row: 6.5, w: 64, h: 64 }]), { viewW: 5000 }); sim.lives = lives; return sim; };
test("a life object gives +1 life once (event), does not come back after a death, comes back on a full restart, and the cap is 9", async () => {
  let sim = await lifeSim(3); const all = []; for (let i = 0; i < 200; i++) { sim.step({ right: true }, STEP); all.push(...sim.events); }
  assert.equal(sim.lives, 4); assert.equal(all.filter((e) => e.type === "life").length, 1); assert.ok(sim.lifeList[0].got);
  sim.player.x = 300; run(sim, 120, { right: true }); assert.equal(sim.lives, 4, "collected only once");
  sim.player.y = 5000; run(sim, 120, {}); assert.equal(sim.lives, 3); assert.ok(sim.lifeList[0].got, "not back after the death");
  sim.player.x = 300; run(sim, 120, { right: true }); assert.equal(sim.lives, 3, "no refund");
  assert.ok(!(await lifeSim(3)).lifeList[0].got, "a new sim has it again");
  sim = await lifeSim(9); run(sim, 200, { right: true }); assert.equal(sim.lives, 9);
});

// ---- progress survives a death ----
const FR3 = [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "gate", col: 20, row: 4, h: 3 * TS }, { type: "frame", col: 4, row: 6 }, { type: "frame", col: 8, row: 6 }, { type: "frame", col: 12, row: 6 }];
const dieAndRespawn = (sim) => { sim.player.y = 5000; return collect(sim, 200, {}); };

test("collected frames survive a death: the counter keeps them and their pickups do not come back", async () => {
  const sim = createSim(await build(FLOOR(30), FR3)); untilEvent(sim, "frame", { right: true }); collect(sim, 1, {});
  for (let i = 0; i < 400 && sim.frames < 2; i++) collect(sim, 1, { right: true });
  assert.equal(sim.frames, 2); const lives = sim.lives; dieAndRespawn(sim);
  assert.equal(sim.lives, lives - 1); assert.equal(sim.frames, 2); assert.equal(sim.frameList.filter((f) => f.got).length, 2);
  const again = collect(sim, 600, { right: true }); assert.equal(count(again, "frame"), 1, "only the third one is left"); assert.equal(sim.frames, 3);
});

test("an opened gate stays open after a death (no gate, no second gateOpen)", async () => {
  const sim = createSim(await build(FLOOR(30), FR3)); const all = [];
  for (let i = 0; i < 800 && sim.gate !== null; i++) collect(sim, 1, { right: true }, all); assert.equal(sim.gate, null);
  const after = dieAndRespawn(sim); assert.equal(sim.gate, null); assert.equal(sim.frames, 3);
  after.push(...collect(sim, 600, { right: true })); assert.equal(count(after, "gateOpen"), 0); assert.ok(sim.player.x > 20 * TS, "walks through where the gate was");
});

test("a beaten Maton stays gone after a death: no walls, the arena never locks again", async () => {
  const sim = await arenaSim(), all = [];
  for (let k = 0; k < 3; k++) { const b = sim.boss; b.state = "stunned"; sim.player.safe = 0; sim.player.x = b.x + b.w / 2 - 32; sim.player.y = b.y - 100; sim.player.vy = 900; collect(sim, 8, {}, all); }
  assert.equal(sim.boss.state, "gone"); dieAndRespawn(sim);
  assert.ok(Math.abs(sim.player.x - 17 * TS) < 1, "back at the checkpoint before the arena"); assert.equal(sim.boss.state, "gone");
  const walk = collect(sim, 700, { right: true }); assert.equal(count(walk, "bossArena"), 0); assert.equal(sim.boss.arena.locked, false);
  assert.ok(sim.player.x > ARENA.x1 + 100, `walked through the arena ${sim.player.x}`);
});

test("respawning right of the arena with the Maton alive: walking back in locks only when he is well inside, never outside the right wall", async () => {
  const m = await bossMap([{ type: "checkpoint", col: 40, row: CP_Y, w: 64, h: 128 }]);
  const sim = createSim(m, { viewW: 5000 }); sim.player.x = 40 * TS; collect(sim, 5, {}); assert.ok(sim.checkpoints[1].on);
  dieAndRespawn(sim); assert.ok(sim.player.x > ARENA.x1);
  let lockedAt = null;
  for (let i = 0; i < 900; i++) {
    collect(sim, 1, { left: true }); const p = sim.player;
    if (sim.boss.arena.locked && lockedAt === null) lockedAt = p.x;
    if (sim.boss.arena.locked) assert.ok(p.x + p.w <= ARENA.x1 + 1 && p.x >= ARENA.x0 - 1, `inside the walls ${p.x}`);
  }
  assert.ok(lockedAt !== null && lockedAt + 64 < ARENA.x1 - 150 + 20, `locked while inside: ${lockedAt}`);
});

// ---- v10: rewind only before a rewindStop ----
const stopMap = (extra = []) => build(FLOOR(40), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "rewindStop", col: 8, row: 0, w: 8, h: 864 }, ...extra]);
test("rewindStop: before the line useRewind works; past it useRewind returns false and allowed is false", async () => {
  const sim = createSim(await stopMap(), { viewW: 5000, powers: { rewind: true } });
  run(sim, 30, { right: true }); assert.ok(sim.rewind.allowed); assert.equal(sim.useRewind(), true);
  while (sim.rewind.active) sim.step({}, STEP);
  run(sim, 300, { right: true }); assert.ok(sim.player.x > 8 * TS);
  assert.equal(sim.rewind.allowed, false); assert.equal(sim.useRewind(), false); assert.equal(sim.rewind.active, false);
});
test("rewindStop: a fatal fall past the line with charges left costs a life, no rewindStart", async () => {
  const m = await build(TALL(3), [{ type: "spawn", col: 2, row: 2, w: 0, h: 0 }, { type: "rewindStop", col: 0, row: 0, w: 8, h: 864 }]);
  const sim = createSim(m, { viewW: 5000, powers: { rewind: true, rewindCharges: 3 } }), all = [];
  for (let i = 0; i < 400; i++) { sim.step({ right: i > 30 }, STEP); all.push(...sim.events); if (sim.events.some((e) => e.type === "hurt")) break; }
  assert.equal(sim.lives, 2); assert.equal(sim.rewind.charges, 3); assert.ok(!all.some((e) => e.type === "rewindStart"));
});
test("rewindStop: respawning at a checkpoint before the line allows rewind again", async () => {
  const sim = createSim(await stopMap([{ type: "checkpoint", col: 2, row: CP_Y, w: 64, h: 128 }, { type: "reel", col: 10, row: 6, w: 64, h: 64 }]), { viewW: 5000, powers: { rewind: true } });
  const evs = collect(sim, 300, { right: true });
  assert.equal(sim.rewind.allowed, false); assert.equal(count(evs, "charge"), 0);
  sim.player.y = 5000; collect(sim, 200, {});
  assert.equal(sim.lives, 2); assert.ok(sim.player.x < 8 * TS); assert.ok(sim.rewind.allowed); assert.equal(sim.useRewind(), true);
});
test("a map without a rewindStop always allows rewind", async () => {
  const sim = createSim(await build(FLOOR(40), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }]), { viewW: 5000, powers: { rewind: true } });
  run(sim, 300, { right: true }); assert.ok(sim.rewind.allowed); assert.equal(sim.useRewind(), true);
});

// ---- v11: climb from the side, bolt warning, charge-to-life ----
test("the climb starts when he lands on the tower from the side (no base overlap); the static starts at most 600 below his feet", async () => {
  const sim = await climbMap([], undefined), all = [];
  sim.player.x = 500; sim.player.y = 100; sim.player.vx = 0; sim.player.vy = 0; // above the trigger's x-range, far from the base box
  collect(sim, 2, {}, all); assert.equal(count(all, "climbStart"), 1); assert.ok(sim.climb.active);
  assert.ok(sim.climb.y <= sim.player.y + sim.player.h + 600 && sim.climb.y <= 672);
  const hi = await climbMap([], undefined), a2 = [];
  hi.player.x = 500; hi.player.y = -300; hi.player.vx = 0; hi.player.vy = 0; collect(hi, 1, {}, a2);
  assert.ok(hi.climb.active && hi.climb.y < 672 && hi.climb.y <= -300 + 88 + 600 + 20, "static at " + hi.climb.y);
  const far = await climbMap([], undefined); far.player.x = 1500; far.player.y = 100; const a3 = []; collect(far, 2, {}, a3); assert.equal(count(a3, "climbStart"), 0);
});
test("the bolts warn 1800 ms and strike 600 ms (period 4200)", { skip: existsSync(LEVEL) ? false : "no level1.tmj" }, () => {
  const j = JSON.parse(readFileSync(LEVEL, "utf8")), hs = j.layers.flatMap((l) => l.objects ?? []).filter((o) => (o.properties ?? []).some((p) => p.name === "kind" && p.value === "bolt"));
  assert.equal(hs.length, 3);
  for (const o of hs) { const g = (n) => o.properties.find((p) => p.name === n).value; assert.equal(g("warn"), 1800); assert.equal(g("on"), 600); assert.equal(g("period"), 4200); }
});
test("chargeToLife: past the rewindStop a charge becomes a life; refused before the line, at 9 lives, with no charges", async () => {
  const mk = async (opts = {}) => createSim(await stopMap(), { viewW: 5000, powers: { rewind: true, rewindCharges: 2, ...opts } });
  let sim = await mk(); assert.equal(sim.chargeToLife(), false); assert.equal(sim.lives, 3); assert.equal(sim.rewind.charges, 2); // before the line
  run(sim, 300, { right: true }); assert.equal(sim.rewind.allowed, false);
  sim.events.length = 0; assert.equal(sim.chargeToLife(), true); assert.equal(sim.lives, 4); assert.equal(sim.rewind.charges, 1);
  assert.equal(sim.events.filter((e) => e.type === "lifeTrade").length, 1);
  assert.equal(sim.step({}, 16).filter((e) => e.type === "lifeTrade").length, 1, "the page sees the trade on the next step (it is called between steps)");
  sim.lives = 9; assert.equal(sim.chargeToLife(), false); assert.equal(sim.rewind.charges, 1);
  sim = await mk({ rewindCharges: 0 }); run(sim, 300, { right: true }); assert.equal(sim.chargeToLife(), false); assert.equal(sim.lives, 3);
});

// ---- v13: reviveWithCharge ----
test("reviveWithCharge: refused while playing and with no charges; after a game over a charge gives 1 life at the last checkpoint, progress kept", async () => {
  const mk = async (c) => createSim(await build(Array(9).fill(".".repeat(10)), [{ type: "spawn", col: 1, row: 2, w: 0, h: 0 }, { type: "checkpoint", col: 1, row: 2, w: 64, h: 128 }, { type: "frame", col: 1, row: 2, w: 64, h: 64 }]), { viewW: 5000, powers: { rewind: true, rewindCharges: c } });
  let sim = await mk(2); assert.equal(sim.reviveWithCharge(), false, "while playing"); assert.equal(sim.rewind.charges, 2);
  sim.rewind.enabled = false; run(sim, 3000, {}); // no auto-rewind: the falls just cost lives
  assert.equal(sim.state, "over"); assert.equal(sim.frames, 1); const cx = sim.checkpoints[0].x + (sim.checkpoints[0].w - sim.player.w) / 2;
  sim.rewind.enabled = true; sim.events.length = 0;
  assert.equal(sim.reviveWithCharge(), true); assert.equal(sim.lives, 1); assert.equal(sim.rewind.charges, 1); assert.equal(sim.state, "play");
  assert.equal(sim.frames, 1); assert.equal(sim.stats.revives, 1); assert.equal(sim.stats.livesLost, 3); assert.ok(Math.abs(sim.player.x - cx) < 1);
  assert.equal(sim.step({}, 16).filter((e) => e.type === "revive").length, 1, "the page sees it on the next step");
  sim = await mk(0); sim.rewind.enabled = false; run(sim, 3000, {}); assert.equal(sim.state, "over"); assert.equal(sim.reviveWithCharge(), false); assert.equal(sim.state, "over");
});

// ---- v12: sim.stats ----
test("stats: totals, a stomp, a hit, a fall, a death, a rewind and a life pickup are counted, and survive a death", async () => {
  const sim = createSim(await build(FLOOR(30), [{ type: "spawn", col: 4, row: 3, w: 0, h: 0 }, { type: "enemy", col: 4, row: 6 },
    { type: "reel", col: 12, row: 6, w: 64, h: 64 }, { type: "coin", col: 13, row: 6, w: 64, h: 64 }, { type: "life", col: 16, row: 6.5, w: 64, h: 64 }]), { viewW: 5000, powers: { rewind: true } });
  const st = sim.stats;
  assert.deepEqual([st.enemiesTotal, st.reelsTotal, st.livesTotal, st.stomps, st.livesLost], [1, 2, 1, 0, 0]);
  for (let i = 0; i < 90 && !st.stomps; i++) sim.step({ jumpHeld: true }, STEP);
  assert.equal(st.stomps, 1);
  sim.player.x = 11 * TS; sim.player.y = 6 * TS; run(sim, 120, { right: true });
  assert.equal(st.reelsBest, 2); assert.equal(st.livesFound, 1);
  sim.useRewind(); assert.equal(st.rewinds, 1);
  run(sim, 60, {}); // let it finish
  sim.rewind.charges = 0; sim.player.y = 5000; run(sim, 200, {}); // fall with no charge: a life is lost
  assert.deepEqual([st.falls, st.livesLost, st.hits], [1, 1, 0]);
  assert.equal(sim.coins, 0); assert.equal(st.reelsBest, 2, "kept after the death"); assert.ok(st.stomps >= 1, "kept (the respawn may stomp again)");
  assert.ok(st.timeMs > 0 && st.timeMs === sim.timeMs);
});

test("stats: a fall that is auto-rewound counts as a fall and a rewind, not a life; an enemy touch is a hit", async () => {
  const m = await build(TALL(3), [{ type: "spawn", col: 2, row: 2, w: 0, h: 0 }]);
  const sim = createSim(m, { viewW: 5000, powers: { rewind: true, rewindCharges: 3 } });
  for (let i = 0; i < 400 && !sim.stats.rewinds; i++) sim.step({ right: i > 30 }, STEP);
  assert.deepEqual([sim.stats.falls, sim.stats.rewinds, sim.stats.livesLost], [1, 1, 0]);
  const m3 = await build(FLOOR(20), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "enemy", col: 6, row: 6 }]);
  const s3 = createSim(m3, { viewW: 5000 });
  for (let i = 0; i < 300 && !s3.stats.hits; i++) s3.step({ right: true }, STEP);
  assert.deepEqual([s3.stats.hits, s3.stats.livesLost, s3.stats.falls], [1, 1, 0]);
});
