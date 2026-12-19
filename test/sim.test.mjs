import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { loadTiled } from "../game/kit/tiled.mjs";
import { world } from "../game/kit/world.mjs";
import { partsOf } from "../game/martes-parts.mjs";
import { autoRun, createSim, encodeScore, decodeScore, RUN_AFTER_MS, TUNING } from "../game/sim.mjs";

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

const LEVEL = "game/assets/level1.tmj";
test("he runs after two seconds going the same way; stopping or turning starts again", () => {
  const runs = autoRun(), go = (dir, ms) => { let r; for (let i = 0; i < ms / STEP; i++) r = runs(dir, STEP); return r; };
  assert.equal(RUN_AFTER_MS, 2000);
  assert.equal(go(1, 1900), false); assert.equal(go(1, 300), true);
  assert.equal(go(-1, 1900), false); assert.equal(go(-1, 300), true);
  go(0, 20); assert.equal(go(-1, 1000), false);
});

test("level1 (the town is the level) can be completed by a bot using only inputs, in under 4 minutes", { skip: existsSync(LEVEL) ? false : "game/assets/level1.tmj does not exist yet" }, async () => {
  const m = await loadTiled(LEVEL, { world: world({ cell: 1024 }), loadJson: async (u) => JSON.parse(readFileSync(new URL("../" + u, import.meta.url), "utf8")), loadImage: async () => ({ width: 1, height: 1 }) });
  const sim = createSim(m, { viewW: 1920, parts: partsOf }); const runs = autoRun();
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
  const sparkBlocks = (dir) => { const p = sim.player; return dir !== 0 && !sim.chase.active && sim.hazards.some((h) => { const d = dir > 0 ? h.x - (p.x + p.w) : p.x - (h.x + h.w); return h.kind === "spark" && (h.active || h.warn) && d > -1 && d < 110; }); };
  // a bolt is safe to jump into while it is off and well before its warning (it needs about a second to get through)
  const boltSafe = (h) => { const o = h.obj.properties, per = o.period, c = h.phase * per; return !h.active && !h.warn && c < per - o.on - o.warn - 700; };
  // one frame of input: walk towards tx (jumping at walls, gaps on roofs, enemies and frames up ahead), or hold still when tx is null
  const go = (tx, o = {}) => {
    const p = sim.player, cx = p.x + p.w / 2, dir0 = tx === null ? 0 : Math.abs(tx - cx) < 12 ? 0 : Math.sign(tx - cx), dir = sparkBlocks(dir0) ? 0 : dir0, feet = p.y + p.h, ahead = cx + dir * 70;
    const gap = o.gaps && dir && !surfaceBelow(ahead, feet, 130);
    const want = p.grounded && dir !== 0 && (wallAhead(dir) || gap || foeAhead(dir) || frameAhead(dir) || sparkAhead(dir));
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
    // 9: the skate: along the street into its trigger, ride (jumping the monsters and the frame), and on after the truck stops
    () => { if (sim.player.skating) st.rode = true; if (st.rode && !sim.player.skating) { stage++; st = {}; return null; } return go(sim.player.skating ? sim.player.x + 600 : sim.skates[0].x + 120); },
    // 10: the rest of the street to the clock tower (the gate is open by now), then up it ledge by ledge to the rod
    () => (Math.abs(sim.player.x + 32 - (TW.obj.x + 85)) < 40 && sim.player.grounded ? (stage++, null) : go(TW.obj.x + 85, { gaps: true })),
    () => {
      // every ledge from the lowest up, one per height (the left one where there are two)
      const p = sim.player, seq = [...TW.parts].sort((a, b) => b.y - a.y).filter((r, i, all) => !i || r.y !== all[i - 1].y).map((r) => ({ x: r.x + r.w / 2, top: r.y }));
      st.i ??= 0; const t = seq[st.i];
      if (landed(t.x - 70, t.x + 70, t.top)) { st.i++; if (st.i >= seq.length) { stage++; st = {}; return null; } }
      const n = seq[Math.min(st.i, seq.length - 1)], dx = n.x - (p.x + 32);
      const bolt = sim.hazards.find((h) => h.kind === "bolt" && Math.abs(h.x + h.w / 2 - n.x) < 5 && Math.abs(h.y + h.h - n.top) < 5);
      if (p.grounded && bolt && !boltSafe(bolt)) return air({}); // wait for the bolt over the next balcony
      return p.grounded ? jump(Math.abs(dx) < 30 ? 0 : Math.sign(dx)) : air({ right: dx > 20, left: dx < -20, jumpHeld: p.vy < 0 });
    },
    () => go(goal.x + 48),
  ];
  const log = process.env.TRACE ? (s) => console.log(s) : () => {};
  let steps = 0, last = -1;
  while (sim.state !== "won" && sim.state !== "over" && steps < 14400) {
    if (stage >= stages.length) break;
    let inp = stages[stage](); while (inp === null && stage < stages.length) inp = stages[stage]();
    if (stage !== last) { log(`t=${(steps / 60).toFixed(1)} stage ${stage} x=${Math.round(sim.player.x)} y=${Math.round(sim.player.y)} frames=${sim.frames} lives=${sim.lives}`); last = stage; }
    sim.step(inp || {}, STEP); steps++;
    for (const e of sim.events) if (e.type === "hurt" || e.type === "frame" || e.type === "skateOn" || e.type === "skateOff") log(`  ${e.type} at t=${(steps / 60).toFixed(1)} x=${Math.round(e.x)} y=${Math.round(e.y)} stage ${stage}`);
    if (process.env.TRACE2 && steps % 10 === 0 && steps / 60 > +process.env.TRACE2 && steps / 60 < +process.env.TRACE2 + 8) log(`  ${(steps / 60).toFixed(2)} x=${Math.round(sim.player.x)} y=${Math.round(sim.player.y)} vy=${Math.round(sim.player.vy)} g=${sim.player.grounded} c=${crumbles.map((c) => (c.gone ? "G" : "") + Math.round(c.y)).join(",")} ${sim.events.map((e) => e.type)} ${JSON.stringify(inp)}`);
  }
  const where = `stage ${stage} x=${Math.round(sim.player.x)} y=${Math.round(sim.player.y)} frames ${sim.frames} lives ${sim.lives} state ${sim.state} t=${(steps / 60).toFixed(0)}s`;
  assert.ok(sim.checkpoints.filter((k) => k.on).length >= 3 && sim.checkpoints[2].on && sim.checkpoints[3].on, "checkpoints touched (the bot bounces over the first ones): " + where + " " + sim.checkpoints.map((k) => k.x + ":" + k.on));
  assert.ok(sim.chase.done && !sim.chase.active, "the chase ended: " + where);
  if (process.env.TRACE) console.log("won at " + (steps / 60).toFixed(1) + " s, lives " + sim.lives);
  assert.equal(sim.frames, 5, "all five frames: " + where);
  assert.equal(sim.gate, null, "the gate opened: " + where);
  assert.equal(sim.state, "won", "reached the goal: " + where);
  assert.ok(steps < 14400, "under 4 minutes: " + where);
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

const chaseMap = (extra = []) => build(FLOOR(120), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }, { type: "chaser", col: 0, row: 0, w: 300, h: 9 * TS, props: { kind: "static", from: 3000, to: 9000 } }, ...extra]);
const gapOf = (sim) => sim.player.x - (sim.chase.x + sim.chase.w);

test("the chase: the wall appears 700 behind at `from`, ramps 70% to 95% of the run speed, and stops and dissolves at `to`, each event once", async () => {
  const sim = createSim(await chaseMap(), { viewW: 5000 }), all = [];
  assert.deepEqual(Object.keys(sim.chase), ["active", "x", "w", "speed", "from", "to", "done"]);
  assert.deepEqual({ ...sim.chase }, { active: false, x: 2000, w: 300, speed: 0, from: 3000, to: 9000, done: false });
  let started = 0;
  while (!sim.chase.active && started++ < 600) collect(sim, 1, { right: true, run: true }, all);
  assert.ok(sim.chase.active && count(all, "chaseStart") === 1);
  assert.ok(sim.player.x + 32 > 3000 && Math.abs(gapOf(sim) - (700 - 448 / 60)) < 2, `700 behind, gap ${gapOf(sim)}`);
  assert.ok(Math.abs(sim.chase.speed - 0.7 * TUNING.runMax) < 2, "starts at 70%");
  const x0 = sim.chase.x; collect(sim, 6 * 60 - 2, { right: true, run: true }, all);
  assert.ok(Math.abs(sim.chase.speed - 0.95 * TUNING.runMax) < 3, `ramped to ${sim.chase.speed}`);
  assert.ok(sim.chase.x - x0 > 2600 && sim.chase.x - x0 < 3500, "moved with the ramp");
  let top = 0, i = 0; while (sim.chase.active && i++ < 900) { collect(sim, 1, { right: true, run: true }, all); top = Math.max(top, sim.chase.speed); }
  assert.ok(top <= 0.95 * TUNING.runMax + 1e-6); assert.equal(sim.lives, 3, "a running player is never caught");
  assert.ok(!sim.chase.active && sim.chase.done && sim.chase.speed === 0);
  assert.equal(count(all, "chaseStart"), 1); assert.equal(count(all, "chaseEnd"), 1);
  const wx = sim.chase.x; collect(sim, 60, { right: true, run: true }, all);
  assert.equal(sim.chase.x, wx, "stopped"); assert.equal(count(all, "chaseEnd"), 1); assert.equal(count(all, "chaseStart"), 1);
});

test("the chase wall hurts on contact (a life), and a map without a chaser has none", async () => {
  const sim = createSim(await chaseMap(), { viewW: 5000 });
  collect(sim, 60, { right: true, run: true }); sim.player.x = 3100; // inside the trigger
  const all = collect(sim, 200, {});
  assert.equal(count(all, "hurt"), 1); assert.equal(sim.lives, 2);
  const plain = createSim(await build(FLOOR(20), [{ type: "spawn", col: 1, row: 7, w: 0, h: 0 }]));
  assert.equal(plain.chase, null); assert.deepEqual(plain.checkpoints, []);
});

test("with a rewind charge the wall hurts into a rewind, and it is put back 700 behind him, never on top", async () => {
  // right after a rewind the wall is behind him by at least 700
  const sim2 = createSim(await chaseMap(), { viewW: 5000, powers: { rewind: true } }); collect(sim2, 60, {}); sim2.player.x = 3100; collect(sim2, 1, {});
  while (!sim2.rewind.active) collect(sim2, 1, {});
  let ended = false; for (let i = 0; i < 100 && !ended; i++) { sim2.step({}, STEP); ended = sim2.events.some((e) => e.type === "rewindEnd"); }
  assert.ok(ended); assert.ok(gapOf(sim2) >= 700 - 1e-6, `gap after rewind ${gapOf(sim2)}`);
  assert.equal(sim2.lives, 3);
});

test("after a respawn the wall restarts 700 behind: from the checkpoint inside the chase, never on top of him", async () => {
  const sim = createSim(await chaseMap([{ type: "checkpoint", col: 40, row: CP_Y, w: 64, h: 128 }]), { viewW: 5000 }); // x 3840: inside the chase
  sim.player.x = 3700; collect(sim, 1, {});
  assert.ok(sim.chase.active);
  const all = collect(sim, 40, { right: true, run: true }); assert.ok(sim.checkpoints[0].on); assert.ok(sim.chase.active);
  collect(sim, 1, {}); sim.player.y = 5000; // lose a life
  for (let i = 0; i < 200 && !(sim.lives === 2 && sim.state === "play"); i++) collect(sim, 1, {}, all);
  assert.equal(sim.lives, 2); assert.equal(sim.state, "play");
  collect(sim, 2, {}, all);
  assert.ok(sim.chase.active && Math.abs(gapOf(sim) - 700) < 30, `restarted ${gapOf(sim)} behind`);
  assert.ok(Math.abs(sim.player.x - 40 * TS) < 1);
  assert.equal(count(all, "chaseStart"), 1, "it begins again after the respawn (the first start was before `all`)");
  // and a death before the chase puts the wall at its start again
  const s2 = createSim(await chaseMap(), { viewW: 5000 }); collect(s2, 1, {}); s2.player.y = 5000; collect(s2, 200, {});
  assert.ok(!s2.chase.active && s2.chase.x === 2000);
});
