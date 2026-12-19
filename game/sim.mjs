// Kino Salta simulation: pure logic, no DOM, canvas or kino access, so it runs in Node.
// createSim(map, { viewW }) takes the map from loadTiled (minX / width may be infinite: the endless street); step(input, dtMs) advances one fixed step and returns the events it caused.
// sim.viewW is the logical view width (it may change when the screen does).
// Collision and gravity come from the kit: map.world (tile colliders from loadTiled) + physics() + controller().
// Level objects by type: frame (collect all to open the gate), gate (solid until then), talk (trigger, `line`), npc (speaks when near, `line`), goal.
// Extra events: { type: frame, x, y, count }, { type: gateOpen }, { type: talk, line, x, y }, { type: npc, line, x, y }. talk and npc fire once per run: a death does not replay them.
// input: { left, right, run, jumpPressed, jumpHeld }. Events: { type: jump|coin|stomp|bump|break|hurt|win|over, x, y }.

export const TUNING = {
  gravity: 2600, jumpSpeed: 1250, jumpCut: 450, maxFall: 1800,
  walkMax: 420, runMax: 640,
  accel: 3200, airAccel: 2200, friction: 3600, airFriction: 500, skid: 6500, overMaxDecel: 900,
  coyoteMs: 100, bufferMs: 120,
  playerW: 64, playerH: 88,
  enemySpeed: 140, enemyBox: 80, enemyActivateMargin: 96, flatMs: 400,
  stompBounce: 700, stompBounceHeld: 1100, stompGrace: 40,
  lives: 3, deathMs: 900, deathHop: 1000,
  lookAhead: 150, camSmooth: 5,
};
import { physics, controller } from "./kit/physics.mjs";
import { box } from "./kit/world.mjs";

const T = TUNING;

const SCORE_SPAN = 1e7; // score = coins * SCORE_SPAN + (SCORE_SPAN - 1 - timeMs): more coins first, then less time
export const encodeScore = (coins, timeMs) => coins * SCORE_SPAN + (SCORE_SPAN - 1 - Math.min(timeMs, SCORE_SPAN - 1));
export const decodeScore = (s) => ({ coins: Math.floor(s / SCORE_SPAN), timeMs: SCORE_SPAN - 1 - (s % SCORE_SPAN) });

const ov = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** There is no run button: he breaks into a run after RUN_AFTER_MS walking the same way. Call it every step with -1, 0 or 1. */
export const RUN_AFTER_MS = 2000;
export function autoRun() {
  let way = 0, held = 0;
  return (dir, dtMs) => { held = dir && dir === way ? held + dtMs : 0; way = dir; return held >= RUN_AFTER_MS; };
}

export function createSim(map, { viewW = 1920 } = {}) {
  const minX = map.minX ?? 0, levelW = map.width, levelH = map.height, world = map.world;
  const phys = physics(world, { gravity: { x: 0, y: T.gravity } });
  const objs = (type) => map.objects.filter((o) => o.type === type);
  const spawnObj = objs("spawn")[0] || { x: 0, y: 0, w: 0, h: 0 };

  const sim = { map, viewW, levelW, levelH, events: [], lives: T.lives, timeMs: 0, state: "play", cam: { x: 0 } };
  const said = new Set(); // talk / npc objects already announced this run (survives deaths)
  let blocks, enemies, coins, frames, gate, p, goal, ctl, deathT, jumping, prevBottom, inp0 = {};

  const emit = (type, x, y) => sim.events.push({ type, x, y });
  const solidAt = (x, y) => world.at(x, y).some((o) => o.solid && !o.trigger && o.group === "solid");
  const dispose = () => { for (const e of [p, gate, ...(blocks || []), ...(enemies || [])]) if (e) world.remove(e); };

  function reset() {
    dispose();
    blocks = objs("block").map((o) => world.add({ x: o.x, y: o.y, w: o.w, h: o.h, collider: box({ w: o.w, h: o.h }), solid: true, group: "solid", collidesWith: ["player", "enemy"],
      content: o.properties.content === "coin" ? "coin" : "brick", used: false, broken: false, hitT: 0 }));
    enemies = objs("enemy").map((o) => world.add({ x: o.x + (o.w - T.enemyBox) / 2, y: o.y + o.h - T.enemyBox, w: T.enemyBox, h: T.enemyBox, vx: 0, vy: 0,
      collider: box({ w: T.enemyBox, h: T.enemyBox }), body: { maxSpeed: { y: T.maxFall } }, group: "enemy", collidesWith: ["solid"],
      dir: -1, active: false, grounded: false, flat: 0, dead: false }));
    coins = objs("coin").map((o) => ({ x: o.x, y: o.y, w: o.w, h: o.h, got: false }));
    frames = objs("frame").map((o) => ({ x: o.x, y: o.y, w: o.w, h: o.h, got: false }));
    const gt = objs("gate")[0];
    gate = gt ? world.add({ x: gt.x, y: gt.y, w: gt.w, h: gt.h, collider: box({ w: gt.w, h: gt.h }), solid: true, group: "solid", collidesWith: ["player", "enemy"] }) : null;
    sim.npcs = objs("npc").map((o) => ({ x: o.x, y: o.y, w: o.w, h: o.h, line: o.properties.line, src: o }));
    sim.frameList = frames; sim.frames = 0; sim.framesTotal = frames.length; sim.gate = gate;
    const g = objs("goal")[0];
    goal = g ? { x: g.x, y: g.y, w: g.w, h: g.h } : null;
    p = world.add({ x: spawnObj.x + (spawnObj.w - T.playerW) / 2, y: spawnObj.y + spawnObj.h - T.playerH, w: T.playerW, h: T.playerH, vx: 0, vy: 0,
      collider: box({ w: T.playerW, h: T.playerH }), body: { maxSpeed: { y: T.maxFall } }, group: "player", collidesWith: ["solid"],
      facing: 1, grounded: false, skid: false });
    ctl = controller(p, { jumpSpeed: T.jumpSpeed, coyoteMs: T.coyoteMs, bufferMs: T.bufferMs }); // jump timing only: horizontal motion is below
    sim.player = p; sim.blocks = blocks; sim.enemies = enemies; sim.coinList = coins; sim.goal = goal;
    sim.coins = 0; sim.state = "play"; deathT = 0; jumping = false; prevBottom = p.y + p.h;
    sim.cam.x = camTarget();
  }

  function camTarget() {
    const want = p.x + p.w / 2 - sim.viewW / 2 + p.facing * T.lookAhead;
    return Math.max(minX, Math.min(Math.max(minX, levelW - sim.viewW), want));
  }

  function die(hop) {
    if (sim.state !== "play") return;
    sim.state = "dying"; deathT = T.deathMs; sim.lives--;
    p.vx = 0; p.vy = hop ? -T.deathHop : 0;
    p.group = "ghost"; // matches no collider: gravity still moves it, the level no longer holds it
    emit("hurt", p.x + p.w / 2, p.y);
  }

  // The blocks whose underside touches the player's head; only the one closest to his centre reacts.
  function headHit() {
    const hits = blocks.filter((b) => !b.broken && Math.abs(b.y + b.h - p.y) < 1.5 && p.x + p.w > b.x + 0.01 && b.x + b.w > p.x + 0.01);
    if (!hits.length) return;
    const cx = p.x + p.w / 2;
    const b = hits.reduce((a, c) => (Math.abs(c.x + c.w / 2 - cx) < Math.abs(a.x + a.w / 2 - cx) ? c : a));
    b.hitT = 160;
    if (b.content === "coin" && !b.used) { b.used = true; sim.coins++; emit("coin", b.x + b.w / 2, b.y); }
    else if (b.content === "brick") { b.broken = true; world.remove(b); emit("break", b.x + b.w / 2, b.y + b.h / 2); }
    else emit("bump", b.x + b.w / 2, b.y);
  }

  // Horizontal motion is the game's own feel; gravity, jump timing and every collision belong to the kit.
  function prePlayer(inp, dt) {
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0), max = inp.run ? T.runMax : T.walkMax, g = p.grounded;
    p.skid = false;
    if (dir === 0) {
      const f = (g ? T.friction : T.airFriction) * dt;
      p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
    } else {
      p.facing = dir;
      if (p.vx * dir < 0) { p.vx += dir * (g ? T.skid : T.airAccel) * dt; p.skid = g && Math.abs(p.vx) > 150; }
      else if (Math.abs(p.vx) < max) p.vx = Math.max(-max, Math.min(max, p.vx + dir * (g ? T.accel : T.airAccel) * dt));
      else if (g) p.vx = Math.max(max, Math.abs(p.vx) - T.overMaxDecel * dt) * Math.sign(p.vx); // run released: slow down smoothly
    }
    if (inp.jumpPressed) ctl.jump();
    const vy0 = p.vy;
    ctl.update(dt * 1000);
    if (p.vy === -T.jumpSpeed && vy0 !== p.vy) { jumping = true; emit("jump", p.x + p.w / 2, p.y + p.h); }
    if (jumping && !inp.jumpHeld && p.vy < -T.jumpCut) p.vy = -T.jumpCut; // released while rising: short hop
    prevBottom = p.y + p.h;
  }

  function postPlayer() {
    p.grounded = p.contacts.ground;
    if (p.grounded) jumping = false;
    if (p.contacts.ceiling) headHit();
    if (p.x < minX) { p.x = minX; p.vx = 0; }
    if (p.x + p.w > levelW) { p.x = levelW - p.w; p.vx = 0; }
    if (p.y > levelH + 150) die(false);
  }

  function enemiesAfterPhysics(dt) {
    for (const e of enemies) {
      if (e.dead) continue;
      if (e.flat > 0) { e.flat -= dt * 1000; e.vx = 0; if (e.flat <= 0) { e.dead = true; world.remove(e); } continue; }
      e.grounded = e.contacts.ground;
      if (!e.active) { if (e.x < sim.cam.x + sim.viewW + T.enemyActivateMargin) { e.active = true; e.vx = e.dir * T.enemySpeed; } else continue; }
      if (e.contacts.left || e.contacts.right || e.x <= 0 || e.x + e.w >= levelW) e.dir = e.contacts.left ? 1 : e.contacts.right ? -1 : -e.dir;
      else if (e.grounded && !solidAt(e.dir > 0 ? e.x + e.w + 2 : e.x - 2, e.y + e.h + 4)) e.dir = -e.dir; // ledge ahead
      e.vx = e.dir * T.enemySpeed;
      if (e.y > levelH + 150) { e.dead = true; world.remove(e); continue; }
      if (sim.state !== "play" || !ov(p, e)) continue;
      if (p.vy > 0 && prevBottom <= e.y + T.stompGrace) {
        e.flat = T.flatMs; e.vx = 0;
        p.vy = inp0.jumpHeld ? -T.stompBounceHeld : -T.stompBounce; jumping = !!inp0.jumpHeld; p.grounded = false; p.contacts.ground = false;
        emit("stomp", e.x + e.w / 2, e.y);
      } else die(true);
    }
  }

  sim.dispose = dispose;
  sim.step = (inp = {}, dtMs = 1000 / 60) => {
    sim.events = [];
    const dt = dtMs / 1000;
    inp0 = inp;
    for (const b of blocks) b.hitT = Math.max(0, b.hitT - dtMs);
    if (sim.state === "play") {
      sim.timeMs += dtMs;
      prePlayer(inp, dt);
      phys.step(dtMs);
      postPlayer();
      enemiesAfterPhysics(dt);
      if (sim.state === "play") {
        for (const c of coins) if (!c.got && ov(p, c)) { c.got = true; sim.coins++; emit("coin", c.x + c.w / 2, c.y + c.h / 2); }
        for (const f of frames) if (!f.got && ov(p, f)) {
          f.got = true; sim.frames++; sim.events.push({ type: "frame", x: f.x + f.w / 2, y: f.y + f.h / 2, count: sim.frames });
          if (gate && sim.frames >= sim.framesTotal) { world.remove(gate); gate = sim.gate = null; sim.events.push({ type: "gateOpen" }); }
        }
        for (const o of objs("talk")) if (!said.has(o) && ov(p, o)) { said.add(o); sim.events.push({ type: "talk", line: o.properties.line, x: o.x + o.w / 2, y: o.y + o.h / 2 }); }
        for (const n of sim.npcs) if (!said.has(n.src) && Math.abs(p.x + p.w / 2 - (n.x + n.w / 2)) < 300) { said.add(n.src); sim.events.push({ type: "npc", line: n.line, x: n.x + n.w / 2, y: n.y }); }
        if (goal && ov(p, goal)) { sim.state = "won"; emit("win", p.x + p.w / 2, p.y); }
      }
    } else if (sim.state === "dying") {
      for (const e of enemies) if (!e.dead) e.vx = 0;
      phys.step(dtMs);
      if ((deathT -= dtMs) <= 0) {
        if (sim.lives > 0) reset(); else { sim.state = "over"; emit("over", p.x, p.y); }
      }
    }
    sim.cam.x += (camTarget() - sim.cam.x) * (1 - Math.exp(-T.camSmooth * dt));
    return sim.events;
  };
  reset();
  return sim;
}
