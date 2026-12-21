// Kinoverse simulation: pure logic, no DOM, canvas or kino access, so it runs in Node.
// createSim(map, { viewW }) takes the map from loadTiled (minX / width may be infinite: the endless street); step(input, dtMs) advances one fixed step and returns the events it caused.
// sim.viewW is the logical view width (it may change when the screen does).
// Collision and gravity come from the kit: map.world (tile colliders from loadTiled) + physics() + controller().
// Level objects by type: frame (collect all to open the gate), gate (solid until then), talk (trigger, `line`), npc (speaks when near, `line`), goal.
// Extra events: { type: frame, x, y, count }, { type: gateOpen }, { type: talk, line, x, y }, { type: npc, line, x, y }. talk and npc fire once per run: a death does not replay them.
// v2: createSim(map, { viewW, parts }): parts(buildingObj) -> [{ x, y, w, h, type: solid|oneway|bounce, bounce? }] relative to the building's top-left (bounce = launch speed, default 1500; x1.15 with jump held). sim.buildings = [{ obj, parts:[{ x, y, w, h, type, squash }] }].
// Moving map objects (all deterministic from time since reset): lift, swing, slide, sag, crumble, truck, skate (trigger; property `truck` = truck object id). sim.movers = [{ type, obj, x, y, w, h, phase, gone, occupied }], sim.skates; sim.player.skating.
// Extra events: bounce { x, y, part }, crumble, skateOn, skateOff. `reel` objects count exactly like `coin`.
// v3 Rewind (powers: { rewind: true }): sim.rewind = { enabled, charges, max, reelsPerCharge, active, progress 0..1 }; sim.useRewind() starts one by hand. The player travels back to where he was REWIND_BACK_MS ago over REWIND_MS while the world freezes; then sim.player.safe = SAFE_MS of invulnerability.
// With a charge, a fatal hit or fall rewinds instead of costing a life. Events: rewindStart { auto? }, rewindEnd, charge { charges } (every reelsPerCharge reels, up to max).
// v4 Traps: landing more than TUNING.fallKill below the surface he last stood on (takeoff, not apex) is a hurt { type: hurt, fall: true } (it rewinds with a charge). `hazard` objects (kind spark|bolt; period 3000, on 1000, offset 0, warn 800 ms) hurt while active, i.e. when ((t + offset) mod period) >= period - on.
// sim.hazards = [{ obj, kind, x, y, w, h, active, warn, phase 0..1 }]; event { type: hazardOn, kind, x, y } when one turns on within 1500 units of the player.
// v5 Checkpoints and the chase. `checkpoint` objects (64 x 128, standing on a surface): touching one fires { type: checkpoint, x, y } once and, when he loses a life, he respawns standing on the last one touched (SAFE_MS of invulnerability) instead of at the spawn. sim.checkpoints = [{ obj, x, y, w, h, on }].
// A `chaser` object (a wall w wide, full height; properties from, to) makes the chase: it is ARMED by the skate (skateOn) and CHASE_DELAY_MS later the wall appears CHASE_GAP behind him and advances at 70% of runMax and, over CHASE_RAMP_MS, settles into CHASE_WAVE: a lull (75%) and a surge (105%) every periodMs (chaseSurge event at each surge), rushing in at catchUp x runMax whenever he is more than `leash` ahead; touching it is a hurt (rewinds with a charge; after a rewind it is put back CHASE_GAP behind). Past `to` it stops and dissolves. `from` only says where the wall waits (from - CHASE_GAP - w) before it starts. A death resets everything: it arms again when he takes the skate again.
// sim.chase = { active, armed, x, w, speed, from, to, done } (null when the map has no chaser; x = left edge). Events { type: chaseStart }, { type: chaseEnd }, { type: chaseSurge, x, y }.
// `stumble` objects (80 x 70, a street trash can; property kind): running (not skating) into one that is upright knocks it down, emits { type: stumble, x, y } and for STUMBLE.ms clamps his speed to STUMBLE.slow x runMax (no life lost); jumping over avoids it. sim.stumbles = [{ obj, x, y, w, h, down }]; a lost life stands them up again.
// v6 The Maton (mid boss). A `boss` object (drawn 220 x 260, hitbox BOSS.w x BOSS.h standing on its bottom; properties x0, x1 = arena bounds). Crossing x0 + 200 fires { type: bossArena } and puts invisible solid walls at x0 and x1; the boss waits in "intro" until the page calls sim.bossStart().
// States: intro, walk (towards him), windup (BOSS.windupMs, then charges), charge (straight at a wall), stunned (BOSS.stunMs after the wall; bossStun event), hurt (BOSS.hurtMs after a hit), gone. hp 3; every lost hp makes walk and charge x1.25.
// Stomping him while stunned = hit ({ type: bossHit, hp }); stomping otherwise just bounces; touching him from the side unless stunned / hurt hurts the player. hp 0: state gone, { type: bossDefeated }, walls removed. A lost life resets him (full hp, intro, fresh bossArena).
// sim.boss = { x, y, w, h (hitbox), hp, maxHp, state, dir, arena: { x0, x1, locked } } (null when the map has none); sim.bossStart().
// v7 The tower is a race. A `climb` object (trigger at the tower base): once the gate is open, entering it fires { type: climbStart }; the static starts at the street level (the trigger's bottom), waits CLIMB_LEAD_MS, then rises CLIMB_SPEED units/s. If it reaches his feet: { type: climbFail }, he is put back standing in the trigger (safe window), no life lost; it starts again when he leaves and re-enters the trigger, or after CLIMB_RESTART_MS standing in it. Reaching the goal ends it.
// sim.climb = { active, y (top edge of the static), speed (0 until it rises), done } (null when the map has none).
// v9 Skate ride rules: while skating a fall into a hole is fatal (die(), no auto-rewind; he respawns at the checkpoint and the ride starts again), he cannot move backwards, and on foot inside the ride (past a skate trigger, truck still driving) he cannot walk left.
// v10 Rewind only in the first part: a `rewindStop` object (a vertical line: its x). At or past it (p.x + p.w/2 >= x) sim.rewind.allowed is false: useRewind() returns false, hurt() never auto-rewinds (he dies), reels give no charges and emit no charge event (they are simply not counted there). A rewind already running finishes; respawning before the line allows it again. No rewindStop: allowed is always true.
// `life` objects (64 x 64): touching one gives +1 life (cap 9) and emits { type: life, x, y }; one-time pickups: a death does not bring them back (only a new sim, i.e. a restarted level, does). sim.lifeList = [{ x, y, w, h, got }].
// v11 Past the rewindStop the rewind charges can be traded: sim.chargeToLife() -> boolean; only when !rewind.allowed, charges > 0, lives < 9 and state play; spends one charge for +1 life and emits { type: lifeTrade, x, y }.
// v11 The climb also starts when he is within the trigger's x-range at any height above the street (landing on the tower from a roof); the static then starts at min(street, his feet + CLIMB_HIGH_LEAD).
// v13 sim.reviveWithCharge() -> boolean: only when state is "over" and charges > 0; spends a charge, lives = 1, respawns at the last checkpoint like a death (frames, gate, bosses, lives found, stats kept), state "play", emits { type: revive } (between steps, like lifeTrade). Counted in stats.revives.
// v12 sim.stats (survives deaths; a new sim starts at zero): { stomps (enemies stomped), enemiesTotal, falls (fatal falls, auto-rewound ones too), hits (other hurts), livesLost, rewinds (started, auto or manual), revives (charges spent after a game over), livesFound (life pickups), livesTotal, reelsTotal, reelsBest (most sim.coins reached; sim.coins resets on a death), frames, framesTotal, timeMs }. Fed to game/rating.mjs at the end of a level.
// input: { left, right, run, jumpPressed, jumpHeld }. Events: { type: jump|coin|stomp|bump|break|hurt|win|over, x, y }.

export const CHASE_DELAY_MS = 1200, CHASE_GAP = 700, CHASE_RAMP_MS = 6000, CHASE_MIN = 0.7;
export const CHASE_WAVE = { periodMs: 7000, surgeMs: 2500, surge: 1.05, lull: 0.75, blendMs: 400, leash: 1000, catchUp: 1.25 };
export const STUMBLE = { ms: 700, slow: 0.3 };
export const REWIND_MS = 700, REWIND_BACK_MS = 3000, SAFE_MS = 1000;
export const BOSS = { hp: 3, w: 150, h: 220, walkSpeed: 110, chargeSpeed: 760, walkMs: 1500, windupMs: 600, stunMs: 1800, hurtMs: 800, faster: 1.25 };
export const CLIMB_SPEED = 95, CLIMB_LEAD_MS = 1500, CLIMB_RESTART_MS = 1500, CLIMB_HIGH_LEAD = 600; // CLIMB_SPEED: see the bot in test/sim.test.mjs
// v8 The final boss, La Estatica, over the widened tower-top ledge. A `final` object marks her arena (props x0, x1, ledgeY) and
// float spot. She wakes when he lands on the ledge (which also ends the climb: she faces him now). Phase per remaining hp:
// cast (hover, sweep an interference wave across the ledge that he jumps) -> dip (sink to the ledge, harmless, vulnerable) ->
// rise, repeat. Stomping her while she dips costs her a hp; at 0 she is gone and the lightning rod (goal) wins.
export const FINAL = { w: 190, h: 170, hover: 300, castMs: 2600, dipMs: 1500, riseMs: 600, waveSpeed: 520, waveW: 72, waveH: 150, windupMs: 1200, chargeSpeed: 600, stunMs: 1500 };
const RING = 512; // samples kept: > 3000 ms at any sane step size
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
  fallKill: 850, // landing more than this far below the surface he last stood on hurts
};
import { physics, controller } from "./kit/physics.mjs";
import { box } from "./kit/world.mjs";

const T = TUNING;

const SCORE_SPAN = 1e7; // score = coins * SCORE_SPAN + (SCORE_SPAN - 1 - timeMs): more coins first, then less time
export const encodeScore = (coins, timeMs) => coins * SCORE_SPAN + (SCORE_SPAN - 1 - Math.min(timeMs, SCORE_SPAN - 1));
export const decodeScore = (s) => ({ coins: Math.floor(s / SCORE_SPAN), timeMs: SCORE_SPAN - 1 - (s % SCORE_SPAN) });

const ov = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** There is no run button: he breaks into a run after RUN_AFTER_MS walking the same way. Call it every step with -1, 0 or 1. */
export const RUN_AFTER_MS = 1000;
export const RUN_GAP_MS = 200, RUN_KEEP_MS = 400; // before the run a blink does not lose the count; once running, a lift of up to 400 ms (same way again) does not stop it
export function autoRun(maxGap = RUN_GAP_MS, keep = RUN_KEEP_MS) {
  let way = 0, held = 0, gap = 0, on = false;
  const fn = (dir, dtMs) => {
    const was = on;
    if (!dir) { if ((gap += dtMs) > (on ? keep : maxGap)) { held = 0; way = 0; on = false; } }
    else { gap = 0; if (dir !== way) { held = dtMs; on = false; } else held += dtMs; way = dir; if (held >= RUN_AFTER_MS) on = true; }
    fn.started = on && !was; return on; // started: true only on the step the run begins
  };
  fn.started = false;
  return fn;
}

export function createSim(map, { viewW = 1920, parts, powers = {} } = {}) {
  const minX = map.minX ?? 0, levelW = map.width, levelH = map.height, world = map.world;
  const phys = physics(world, { gravity: { x: 0, y: T.gravity } });
  const objs = (type) => map.objects.filter((o) => o.type === type);
  const spawnObj = objs("spawn")[0] || { x: 0, y: 0, w: 0, h: 0 };

  const sim = { map, viewW, levelW, levelH, events: [], lives: T.lives, timeMs: 0, state: "play", cam: { x: 0 } };
  const rw = sim.rewind = { enabled: !!powers.rewind, charges: powers.rewindCharges ?? 1, max: 3, reelsPerCharge: 10, active: false, progress: 0, allowed: true, t: 0, onlyPlayer: true };
  const ring = new Float64Array(RING * 8); // per sample: ts x y vx vy facing grounded skating
  let head = 0, count = 0, given = 0, fromIdx = [], autoFall = false;
  const stats = sim.stats = { stomps: 0, enemiesTotal: objs("enemy").length, falls: 0, hits: 0, livesLost: 0, rewinds: 0, revives: 0, livesFound: 0, livesTotal: objs("life").length, reelsTotal: objs("coin").length + objs("reel").length, reelsBest: 0, frames: 0, framesTotal: objs("frame").length, timeMs: 0 };
  const lifeGot = new Set(); // life objects taken this run (survives deaths)
  const frameGot = new Set(); let gateOpened = false, bossDone = false, finalDone = false; // progress that survives deaths
  const said = new Set(); // talk / npc objects already announced this run (survives deaths)
  let blocks, enemies, coins, lifeUps, extras = [], movers = [], t = 0, trucks = [], frames, gate, p, goal, ctl, deathT, jumping, prevBottom, inp0 = {}, stand = 0, lastCp = null, chaseT = 0, armT = 0, bossT = 0, bossBounceT = 0, walls = [], climbIn = false, climbStand = 0, climbT = 0, surgedK = -1;

  const emit = (type, x, y) => sim.events.push({ type, x, y });
  const solidAt = (x, y) => world.at(x, y).some((o) => o.solid && !o.trigger && o.group === "solid");
  const dispose = () => { for (const e of [p, gate, ...(blocks || []), ...(enemies || []), ...extras]) if (e) world.remove(e); extras = []; };
  const num = (o, k, d) => (o.properties[k] === undefined || o.properties[k] === "" ? d : Number(o.properties[k]));
  const ease = (u) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, u)))) / 2;
  const addPlat = (r, extra) => { const e = world.add({ x: r.x, y: r.y, w: r.w, h: r.h, collider: box({ w: r.w, h: r.h }), solid: true, group: "solid", collidesWith: ["player", "enemy"], ...extra }); extras.push(e); return e; };

  sim.checkpoints = objs("checkpoint").map((o) => ({ obj: o, x: o.x, y: o.y, w: o.w, h: o.h, on: false }));
  const ch = objs("chaser")[0];
  sim.chase = ch ? { active: false, armed: false, x: 0, w: ch.w, speed: 0, from: num(ch, "from", ch.x + ch.w + CHASE_GAP), to: num(ch, "to", Infinity), done: false } : null;

  const stopX = objs("rewindStop")[0]?.x, canRewind = () => stopX === undefined || p.x + p.w / 2 < stopX;
  const bo = objs("boss")[0], cb = objs("climb")[0], floorY = cb ? cb.y + cb.h : 0;
  const fo = objs("final")[0];
  sim.boss = null;
  sim.finalBoss = null;
  sim.climb = cb ? { active: false, y: floorY, speed: 0, done: false } : null;
  sim.bossStart = () => { const b = sim.boss; if (b && b.state === "intro" && b.arena.locked) { b.state = "walk"; bossT = 0; } };
  sim.finalGo = () => { const b = sim.finalBoss; if (b && b.state === "ready") { b.state = "cast"; b.t = 0; b.wave = null; } }; // the page calls this after her conversation

  function reset() {
    dispose();
    if (sim.chase) Object.assign(sim.chase, { active: false, armed: false, done: false, speed: 0, x: sim.chase.from - CHASE_GAP - sim.chase.w }); chaseT = 0; armT = 0;
    if (bo) sim.boss = { x: bo.x + (bo.w - BOSS.w) / 2, y: bo.y + bo.h - BOSS.h, w: BOSS.w, h: BOSS.h, hp: BOSS.hp, maxHp: BOSS.hp, state: "intro", dir: -1, arena: { x0: num(bo, "x0", bo.x - 1200), x1: num(bo, "x1", bo.x + bo.w + 200), locked: false } };
    if (sim.boss && bossDone) { sim.boss.state = "gone"; sim.boss.hp = 0; }
    walls = []; bossT = 0; bossBounceT = 0;
    if (fo) { const ly = num(fo, "ledgeY", fo.y + fo.h), x0 = num(fo, "x0", fo.x - 300), x1 = num(fo, "x1", fo.x + fo.w + 300);
      sim.finalBoss = { w: FINAL.w, h: FINAL.h, hp: num(fo, "hp", 1), maxHp: num(fo, "hp", 1), state: "intro", t: 0, dir: 1,
        x: (x0 + x1) / 2 - FINAL.w / 2, y: ly - FINAL.hover, ledge: { x0, x1, y: ly }, wave: null, dipX: 0 }; if (finalDone) { sim.finalBoss.state = "gone"; sim.finalBoss.hp = 0; } }
    if (sim.climb) Object.assign(sim.climb, { active: false, y: floorY, speed: 0, done: false }); climbIn = false; climbStand = 0; climbT = 0;
    blocks = objs("block").map((o) => world.add({ x: o.x, y: o.y, w: o.w, h: o.h, collider: box({ w: o.w, h: o.h }), solid: true, group: "solid", collidesWith: ["player", "enemy"],
      content: o.properties.content === "coin" ? "coin" : "brick", used: false, broken: false, hitT: 0 }));
    enemies = objs("enemy").map((o) => world.add({ x: o.x + (o.w - T.enemyBox) / 2, y: o.y + o.h - T.enemyBox, w: T.enemyBox, h: T.enemyBox, vx: 0, vy: 0,
      collider: box({ w: T.enemyBox, h: T.enemyBox }), body: { maxSpeed: { y: T.maxFall } }, group: "enemy", collidesWith: ["solid"],
      dir: -1, active: false, grounded: false, flat: 0, dead: false }));
    sim.stumbles = objs("stumble").map((o) => ({ obj: o, x: o.x, y: o.y, w: o.w, h: o.h, down: false }));
    coins = [...objs("coin"), ...objs("reel")].map((o) => ({ x: o.x, y: o.y, w: o.w, h: o.h, got: false }));
    sim.lifeList = lifeUps = objs("life").map((o) => ({ x: o.x, y: o.y, w: o.w, h: o.h, got: lifeGot.has(o), src: o }));
    frames = objs("frame").map((o) => ({ x: o.x, y: o.y, w: o.w, h: o.h, got: frameGot.has(o), src: o }));
    const gt = objs("gate")[0];
    gate = gt && !gateOpened ? world.add({ x: gt.x, y: gt.y, w: gt.w, h: gt.h, collider: box({ w: gt.w, h: gt.h }), solid: true, group: "solid", collidesWith: ["player", "enemy"] }) : null;
    t = 0; extras = [];
    sim.hazards = objs("hazard").map((o) => ({ obj: o, kind: o.properties.kind || "spark", x: o.x, y: o.y, w: o.w, h: o.h, active: false, warn: false, phase: 0 }));
    updateHazards(false);
    sim.buildings = objs("building").map((o) => ({ obj: o, parts: (parts ? parts(o) : []).map((q) => {
      const r = { x: o.x + q.x, y: o.y + q.y, w: q.w, h: q.h, type: q.type, squash: 0 };
      r.ent = addPlat(r, q.type === "solid" ? {} : { oneWay: "up", bounceV: q.type === "bounce" ? (q.bounce ?? 1500) : 0 });
      return r;
    }) }));
    movers = objs("lift").concat(objs("swing"), objs("slide"), objs("sag"), objs("crumble"), objs("truck")).map((o) => {
      const m = { type: o.type, obj: o, x: o.x, y: o.y, w: o.w, h: o.h, phase: 0, gone: false, occupied: false, stand: 0, goneT: 0, s: 0, started: false, moving: false, dir: 1 };
      m.ent = addPlat(o, { vx: 0, vy: 0, body: { type: "kinematic" }, ...(o.type === "truck" ? {} : { oneWay: "up" }) });
      if (o.type === "truck") m.dir = Math.sign(num(o, "toX", o.x) - o.x) || 1;
      return m;
    });
    trucks = movers.filter((m) => m.type === "truck");
    sim.movers = movers;
    sim.skates = objs("skate").map((o) => ({ obj: o, x: o.x, y: o.y, w: o.w, h: o.h, truck: trucks.find((m) => m.obj.id === Number(o.properties.truck)) }));
    sim.npcs = objs("npc").map((o) => ({ x: o.x, y: o.y, w: o.w, h: o.h, line: o.properties.line, src: o }));
    sim.frameList = frames; sim.frames = frameGot.size; sim.framesTotal = frames.length; sim.gate = gate;
    const g = objs("goal")[0];
    goal = g ? { x: g.x, y: g.y, w: g.w, h: g.h } : null;
    const at = lastCp ? { x: lastCp.x + (lastCp.w - T.playerW) / 2, y: lastCp.y + lastCp.h - T.playerH } : { x: spawnObj.x + (spawnObj.w - T.playerW) / 2, y: spawnObj.y + spawnObj.h - T.playerH };
    p = world.add({ x: at.x, y: at.y, w: T.playerW, h: T.playerH, vx: 0, vy: 0,
      collider: box({ w: T.playerW, h: T.playerH }), body: { maxSpeed: { y: T.maxFall } }, group: "player", collidesWith: ["solid"],
      facing: 1, grounded: false, skid: false, skating: false });
    ctl = controller(p, { jumpSpeed: T.jumpSpeed, coyoteMs: T.coyoteMs, bufferMs: T.bufferMs }); // jump timing only: horizontal motion is below
    sim.player = p; sim.blocks = blocks; sim.enemies = enemies; sim.coinList = coins; sim.goal = goal;
    sim.coins = 0; sim.skating = null; sim.state = "play"; deathT = 0; jumping = false; prevBottom = p.y + p.h; stand = prevBottom;
    sim.cam.x = camTarget();
    p.stumbleT = 0; p.safe = lastCp ? SAFE_MS : 0; rw.active = false; rw.progress = 0; rw.allowed = canRewind(); given = 0; count = 0; record();
  }

  function record() {
    const o = head * 8;
    ring[o] = sim.timeMs; ring[o + 1] = p.x; ring[o + 2] = p.y; ring[o + 3] = p.vx; ring[o + 4] = p.vy; ring[o + 5] = p.facing; ring[o + 6] = p.grounded ? 1 : 0; ring[o + 7] = p.skating ? 1 : 0;
    head = (head + 1) % RING; count = Math.min(count + 1, RING);
  }
  const sample = (k) => ((head - 1 - k + 2 * RING) % RING) * 8; // k = 0 newest

  function startRewind(auto, fall) {
    stats.rewinds++; rw.charges--; rw.active = true; rw.t = 0; rw.progress = 0; autoFall = !!fall;
    let n = 1; while (n < count && sim.timeMs - ring[sample(n)] <= REWIND_BACK_MS) n++;
    rw.n = n; // samples in the window, newest first
    const ev = { type: "rewindStart", x: p.x + p.w / 2, y: p.y }; if (auto) ev.auto = true;
    sim.events.push(ev);
  }
  // v11: past the rewindStop a charge is worth a life.
  sim.chargeToLife = () => {
    if (canRewind() || rw.charges <= 0 || sim.lives >= 9 || sim.state !== "play") return false;
    rw.charges--; sim.lives++; emit("lifeTrade", p.x + p.w / 2, p.y); sim.events.at(-1).between = true; return true; // called between steps: kept for the next step's events
  };
  // v13: after a game over, a charge buys one more life: back at the last checkpoint like any death, anywhere in the level.
  sim.reviveWithCharge = () => {
    if (sim.state !== "over" || rw.charges <= 0) return false;
    rw.charges--; stats.revives++; reset(); sim.lives = 1;
    emit("revive", p.x + p.w / 2, p.y); sim.events.at(-1).between = true; return true;
  };
  sim.useRewind = () => {
    if (!rw.enabled || !canRewind() || rw.charges <= 0 || rw.active || sim.state !== "play") return false;
    startRewind(false, false); return true;
  };
  // A fatal hit or fall: rewind if a charge is left, else lose the life.
  function hurt(hop, fall) { if (sim.state === "play") stats[fall ? "falls" : "hits"]++; if (fall && p.skating) die(hop, fall); else if (rw.enabled && canRewind() && rw.charges > 0 && !rw.active && sim.state === "play") startRewind(true, fall); else die(hop, fall); }

  function rewindStep(dtMs) {
    rw.t += dtMs;
    const u = Math.min(1, rw.t / REWIND_MS), f = u * (rw.n - 1), k = Math.floor(f), a = sample(k), b = sample(Math.min(rw.n - 1, k + 1)), w = f - k;
    p.x = ring[a + 1] + (ring[b + 1] - ring[a + 1]) * w; p.y = ring[a + 2] + (ring[b + 2] - ring[a + 2]) * w;
    p.facing = ring[b + 5]; rw.progress = u;
    if (u < 1) return;
    const o = sample(rw.n - 1), fatal = autoFall || ring[o + 2] > levelH;
    p.x = ring[o + 1]; p.y = ring[o + 2]; p.vx = fatal ? 0 : ring[o + 3]; p.vy = fatal ? 0 : ring[o + 4]; p.facing = ring[o + 5];
    p.grounded = ring[o + 6] === 1; p.contacts = { ground: p.grounded, ceiling: false, left: false, right: false }; p._gr = p.grounded; p.body._on = null;
    // rewound onto the board: the truck never rewinds, so while it still drives he lands back on it
    if (p.skating && !(ring[o + 7] === 1 && sim.skating?.moving && !fatal)) { p.skating = false; sim.skating = null; emit("skateOff", p.x, p.y); }
    jumping = false; prevBottom = p.y + p.h; stand = prevBottom; p.safe = SAFE_MS; p.stumbleT = 0; rw.active = false; rw.progress = 0;
    const ar = sim.boss?.arena; if (ar?.locked) p.x = Math.max(ar.x0 + 8, Math.min(ar.x1 - p.w - 8, p.x)); // never outside the walls
    if (sim.chase?.active) sim.chase.x = Math.min(sim.chase.x, p.x - CHASE_GAP - sim.chase.w); // never on top of him
    count = 0; record();
    sim.events.push({ type: "rewindEnd", x: p.x + p.w / 2, y: p.y });
  }

  function camTarget() {
    const want = p.x + p.w / 2 - sim.viewW / 2 + p.facing * T.lookAhead;
    return Math.max(minX, Math.min(Math.max(minX, levelW - sim.viewW), want));
  }

  function die(hop, fall) {
    if (sim.state !== "play") return;
    sim.state = "dying"; deathT = T.deathMs; sim.lives--; stats.livesLost++;
    if (p.skating) { p.skating = false; emit("skateOff", p.x, p.y); }
    p.vx = 0; p.vy = hop ? -T.deathHop : 0;
    p.group = "ghost"; // matches no collider: gravity still moves it, the level no longer holds it
    emit("hurt", p.x + p.w / 2, p.y);
    if (fall) sim.events[sim.events.length - 1].fall = true;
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
    let dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0); const max = inp.run ? T.runMax : T.walkMax, g = p.grounded;
    p.skid = false;
    if (!p.skating && dir < 0 && sim.skates.some((k) => k.truck?.moving && p.x > k.x)) dir = 0; // on foot inside the ride: never back against it
    if (p.skating) {
      const m = sim.skating, e = m.ent, tx = m.dir > 0 ? e.x + e.vx * dt - p.w - 10 : e.x + e.vx * dt + e.w + 10;
      p.facing = m.dir;
      // Over a hole he is carried by the physics (vx), not teleported: a teleport into the far lip is resolved upwards whatever the sink, which saved him from short holes.
      if (g) { p.vx = 0; p.x = tx; } else p.vx = Math.max(-1500, Math.min(1500, (tx - p.x) / dt));
    }
    else if (dir === 0) {
      const f = (g ? T.friction : T.airFriction) * dt;
      p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f;
    } else {
      p.facing = dir;
      if (p.vx * dir < 0) { p.vx += dir * (g ? T.skid : T.airAccel) * dt; p.skid = g && Math.abs(p.vx) > 150; }
      else if (Math.abs(p.vx) < max) p.vx = Math.max(-max, Math.min(max, p.vx + dir * (g ? T.accel : T.airAccel) * dt));
      else if (g) p.vx = Math.max(max, Math.abs(p.vx) - T.overMaxDecel * dt) * Math.sign(p.vx); // run released: slow down smoothly
    }
    if (p.stumbleT > 0) { p.stumbleT -= dt * 1000; const cap = STUMBLE.slow * T.runMax; p.vx = Math.max(-cap, Math.min(cap, p.vx)); }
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
    if (p.y > levelH + 150) hurt(false, true);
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
      if (sim.state !== "play" || rw.active || !ov(p, e)) continue;
      if (p.vy > 0 && prevBottom <= e.y + T.stompGrace) {
        e.flat = T.flatMs; e.vx = 0;
        p.vy = inp0.jumpHeld ? -T.stompBounceHeld : -T.stompBounce; jumping = !!inp0.jumpHeld; p.grounded = false; p.contacts.ground = false;
        emit("stomp", e.x + e.w / 2, e.y); stats.stomps++;
      } else if (!(p.safe > 0)) hurt(true, false);
    }
    if (sim.state === "play" && !rw.active && !(p.safe > 0) && sim.hazards.some((h) => h.active && ov(p, h))) hurt(true, false);
  }

  function chaseStep(dtMs) {
    const c = sim.chase;
    if (!c || sim.state !== "play" || rw.active) return;
    const cx = p.x + p.w / 2;
    if (!c.armed && !c.active && !c.done && sim.skates[0] && cx > sim.skates[0].x + 600) { c.armed = true; armT = 0; } // he skipped the skate: the wall comes anyway
    if (c.armed && (armT += dtMs) >= CHASE_DELAY_MS) { c.armed = false; c.active = true; chaseT = 0; c.x = p.x - CHASE_GAP - c.w; surgedK = -1; emit("chaseStart", c.x + c.w, p.y + p.h); }
    if (!c.active && !c.done && cx >= c.to) { c.done = true; c.armed = false; }
    if (!c.active) return;
    if (cx > c.to) { c.active = false; c.done = true; c.speed = 0; emit("chaseEnd", p.x, p.y + p.h); return; }
    chaseT += dtMs;
    const W = CHASE_WAVE, k = Math.floor(chaseT / W.periodMs), cyc = chaseT - k * W.periodMs, lullEnd = W.periodMs - W.surgeMs;
    if (cyc >= lullEnd && surgedK !== k) { surgedK = k; emit("chaseSurge", c.x + c.w, p.y + p.h); }
    const s = cyc >= lullEnd ? Math.min(1, (cyc - lullEnd) / W.blendMs) : k > 0 ? Math.max(0, 1 - cyc / W.blendMs) : 0; // surge weight, blended at both ends
    const wave = W.lull + (W.surge - W.lull) * s;
    c.speed = T.runMax * (CHASE_MIN + (wave - CHASE_MIN) * Math.min(1, chaseT / CHASE_RAMP_MS));
    if (p.x - (c.x + c.w) > W.leash) c.speed = Math.max(c.speed, W.catchUp * T.runMax); // too far ahead: it rushes in, never teleports
    if (p.skating) c.speed = Math.min(c.speed, 0.92 * num(sim.skating.obj, "speed", 300)); // never outruns the board: on it, only a fall gets him caught
    c.x += c.speed * dtMs / 1000;
    if (!(p.safe > 0) && p.x < c.x + c.w && c.x < p.x + p.w) hurt(true, false);
  }

  const wallRect = (x) => addPlat({ x, y: -4000, w: 64, h: 4000 + levelH + 200 });
  function bossStep(dtMs) {
    const b = sim.boss;
    if (!b || b.state === "gone" || sim.state !== "play" || rw.active) return;
    const a = b.arena, dt = dtMs / 1000, pcx = p.x + p.w / 2;
    if (a.locked) p.x = Math.max(a.x0 + 8, Math.min(a.x1 - p.w - 8, p.x)); // safety net: never outside the walls
    if (!a.locked) {
      if (p.x > a.x0 + 200 && p.x + p.w < a.x1 - 150) { a.locked = true; walls = [wallRect(a.x0 - 64), wallRect(a.x1)]; emit("bossArena", b.x + b.w / 2, b.y); }
      return;
    }
    if (b.state === "intro") return;
    const k = Math.pow(BOSS.faster, b.maxHp - b.hp);
    bossT += dtMs; bossBounceT = Math.max(0, bossBounceT - dtMs);
    if (b.state === "walk") {
      b.dir = pcx < b.x + b.w / 2 ? -1 : 1; b.x = Math.max(a.x0, Math.min(a.x1 - b.w, b.x + b.dir * BOSS.walkSpeed * k * dt));
      if (bossT >= BOSS.walkMs / k) { b.state = "windup"; bossT = 0; }
    } else if (b.state === "windup") { if (bossT >= BOSS.windupMs) { b.state = "charge"; bossT = 0; } }
    else if (b.state === "charge") {
      b.x += b.dir * BOSS.chargeSpeed * k * dt;
      if (b.x <= a.x0 || b.x + b.w >= a.x1) { b.x = Math.max(a.x0, Math.min(a.x1 - b.w, b.x)); b.state = "stunned"; bossT = 0; emit("bossStun", b.x + b.w / 2, b.y + b.h); }
    } else if ((b.state === "stunned" && bossT >= BOSS.stunMs) || (b.state === "hurt" && bossT >= BOSS.hurtMs)) { b.state = "walk"; bossT = 0; }
    if (!ov(p, b)) return;
    if (p.vy > 0 && prevBottom <= b.y + T.stompGrace) {
      p.vy = inp0.jumpHeld ? -T.stompBounceHeld : -T.stompBounce; jumping = !!inp0.jumpHeld; p.grounded = false; p.contacts.ground = false; bossBounceT = 250;
      if (b.state !== "stunned") return;
      b.hp--; sim.events.push({ type: "bossHit", hp: b.hp, x: b.x + b.w / 2, y: b.y });
      if (b.hp <= 0) { b.state = "gone"; bossDone = true; a.locked = false; for (const w of walls) { world.remove(w); extras = extras.filter((e) => e !== w); } walls = []; emit("bossDefeated", b.x + b.w / 2, b.y); }
      else { b.state = "hurt"; bossT = 0; }
    } else if (b.state !== "stunned" && b.state !== "hurt" && bossBounceT <= 0 && !(p.safe > 0)) hurt(true, false);
  }

  function climbStep(dtMs) {
    const c = sim.climb;
    if (!c || c.done || sim.state !== "play" || rw.active) return;
    if (!c.active) {
      if (gate) { climbIn = false; return; } // the gate is still shut
      const inside = ov(p, cb) || (p.x + p.w > cb.x && p.x < cb.x + cb.w && p.y + p.h < floorY); // at the base, or anywhere above the street within the tower's width (he jumped on from a roof)
      if (inside && (!climbIn || (climbStand += dtMs) >= CLIMB_RESTART_MS)) { c.active = true; c.y = Math.min(floorY, p.y + p.h + CLIMB_HIGH_LEAD); c.speed = 0; climbT = 0; climbStand = 0; emit("climbStart", cb.x + cb.w / 2, c.y); }
      else if (!inside) climbStand = 0;
      climbIn = inside;
      return;
    }
    if ((climbT += dtMs) > CLIMB_LEAD_MS) { c.speed = CLIMB_SPEED; c.y -= CLIMB_SPEED * dtMs / 1000; }
    if (p.y + p.h > c.y + 1) { // the static got him: back to the base, no life lost
      Object.assign(c, { active: false, y: floorY, speed: 0 }); climbIn = true; climbStand = 0;
      emit("climbFail", p.x + p.w / 2, p.y + p.h);
      p.x = cb.x + (cb.w - p.w) / 2; p.y = floorY - p.h; p.vx = 0; p.vy = 0; p.grounded = true; jumping = false; prevBottom = floorY; stand = floorY; p.safe = SAFE_MS;
      count = 0; record();
    }
  }

  function finalStep(dtMs) {
    const b = sim.finalBoss;
    if (!b || b.state === "gone" || sim.state !== "play" || rw.active) return;
    const dt = dtMs / 1000, L = b.ledge, pcx = p.x + p.w / 2, hi = L.y - FINAL.hover, lo = L.y - b.h, clampX = (x) => Math.max(L.x0, Math.min(L.x1 - b.w, x));
    if (b.state === "intro") {
      if (p.grounded && p.y + p.h <= L.y + 8 && pcx > L.x0 && pcx < L.x1) {
        b.state = "ready"; b.t = 0;
        if (sim.climb) Object.assign(sim.climb, { active: false, speed: 0, done: true }); // she faces him: the climb is over
        emit("finalArena", b.x + b.w / 2, b.y);
      }
      return;
    }
    if (b.state === "ready") return; // waiting on the page's conversation (sim.finalGo); the bot calls it on finalArena
    b.t += dtMs;
    if (b.state === "cast") { // hp 3: one sweeping erasure wave to jump; hp 2: a pincer of two, from both ends
      b.x = clampX(b.x + ((pcx - b.w / 2) - b.x) * Math.min(1, dt * 1.2)); b.y = hi; b.dir = pcx < b.x + b.w / 2 ? -1 : 1;
      if (!b.waves || !b.waves.length) {
        const right = pcx > (L.x0 + L.x1) / 2;
        b.waves = b.hp >= 3 ? [{ x: right ? L.x0 - FINAL.waveW : L.x1, dir: right ? 1 : -1 }] : [{ x: L.x0 - FINAL.waveW, dir: 1 }, { x: L.x1, dir: -1 }];
        emit("finalWave", b.waves[0].x, L.y);
      }
      const spd = (b.hp >= 3 ? FINAL.waveSpeed : FINAL.waveSpeed * 0.72) * dt;
      for (const w of b.waves) w.x += w.dir * spd;
      b.waves = b.waves.filter((w) => w.x > L.x0 - FINAL.waveW * 2 && w.x < L.x1 + FINAL.waveW);
      if (!(p.safe > 0) && p.grounded) for (const w of b.waves) if (ov(p, { x: w.x, y: L.y - FINAL.waveH, w: FINAL.waveW, h: FINAL.waveH })) { hurt(true, false); break; }
      if (b.t >= FINAL.castMs) { b.state = "dip"; b.t = 0; b.waves = null; b.dipX = clampX(pcx - b.w / 2); }
    } else if (b.state === "dip") { b.x = b.dipX; b.y = hi + (lo - hi) * ease(Math.min(1, b.t / FINAL.riseMs)); if (b.t >= FINAL.dipMs) { b.state = "rise"; b.t = 0; } }
    else if (b.state === "rise") { b.y = lo + (hi - lo) * ease(Math.min(1, b.t / FINAL.riseMs)); if (b.t >= FINAL.riseMs) { b.state = "cast"; b.t = 0; } }
    else if (b.state === "windup") { b.y = lo; const edge = pcx < (L.x0 + L.x1) / 2 ? L.x1 - b.w : L.x0; b.x = clampX(b.x + (edge - b.x) * Math.min(1, dt * 2.5)); if (b.t >= FINAL.windupMs) { b.state = "charge"; b.t = 0; b.dir = pcx < b.x + b.w / 2 ? -1 : 1; } } // phase 3, the embiste: she backs to the far edge, then rushes across
    else if (b.state === "charge") {
      b.y = lo; b.x += b.dir * FINAL.chargeSpeed * dt;
      if (b.x <= L.x0 || b.x + b.w >= L.x1) { b.x = clampX(b.x); b.state = "stunned"; b.t = 0; emit("finalStun", b.x + b.w / 2, b.y + b.h); }
      if (!(p.safe > 0) && ov(p, b) && !(p.vy > 0 && prevBottom <= b.y + T.stompGrace)) hurt(true, false); // hit her head mid-charge is a stomp; her body is a wall
    } else if (b.state === "stunned") { b.y = lo; if (b.t >= FINAL.stunMs) { b.state = "windup"; b.t = 0; } }
    if ((b.state === "dip" || b.state === "stunned") && ov(p, b) && p.vy > 0 && prevBottom <= b.y + T.stompGrace) { // she is vulnerable when she dips (ph 1-2) or is dizzy (ph 3)
      p.vy = inp0.jumpHeld ? -T.stompBounceHeld : -T.stompBounce; jumping = !!inp0.jumpHeld; p.grounded = false; p.contacts.ground = false;
      b.hp--; sim.events.push({ type: "finalHit", hp: b.hp, x: b.x + b.w / 2, y: b.y });
      if (b.hp <= 0) { b.state = "gone"; finalDone = true; emit("finalDefeated", b.x + b.w / 2, b.y); }
      else if (b.hp === 1) { b.state = "windup"; b.t = 0; } // down to the last hit: now she charges
      else { b.state = "rise"; b.t = 0; }
    }
  }

  function updateMovers(dtMs) {
    const dt = dtMs / 1000, live = sim.state === "play", pcx = p.x + p.w / 2;
    for (const m of movers) {
      const o = m.obj, e = m.ent;
      m.occupied = live && !m.gone && p.contacts.ground && p.body._on === e;
      let tx = e.x, ty = e.y;
      if (m.type === "lift") { m.phase = (1 - Math.cos(2 * Math.PI * t / num(o, "period", 4000))) / 2; ty = o.y + num(o, "range", 288) * m.phase; }
      else if (m.type === "swing") { m.phase = Math.sin(2 * Math.PI * t / num(o, "period", 3000)); tx = o.x + num(o, "amplitude", 120) * m.phase; }
      else if (m.type === "slide") {
        const per = num(o, "period", 3500), hold = num(o, "hold", 800), leg = Math.max(1, (per - 2 * hold) / 2), c = t % per;
        m.phase = c < hold ? 0 : c < hold + leg ? ease((c - hold) / leg) : c < 2 * hold + leg ? 1 : 1 - ease((c - 2 * hold - leg) / leg);
        tx = o.x + num(o, "dx", -160) * m.phase;
      } else if (m.type === "sag") {
        m.s = Math.max(0, Math.min(1, m.s + (m.occupied ? dt / 0.35 : -dt / 0.6))); m.phase = m.s;
        ty = o.y + num(o, "sag", 40) * ease(m.s);
      } else if (m.type === "crumble") {
        if (m.gone) { if ((m.goneT -= dtMs) <= 0) { m.gone = false; m.stand = 0; e.group = "solid"; } }
        else if (m.occupied) { if ((m.stand += dtMs) >= num(o, "delay", 600)) { m.gone = true; m.goneT = num(o, "respawn", 3000); e.group = "gone"; emit("crumble", e.x + e.w / 2, e.y); } }
        else m.stand = 0;
        m.phase = m.gone ? 1 : Math.min(1, m.stand / num(o, "delay", 600));
      } else if (m.type === "truck") {
        const toX = num(o, "toX", o.x);
        if (!m.started && live && Math.abs(pcx - (e.x + e.w / 2)) < num(o, "trigger", 900) && toX !== o.x) { m.started = true; m.moving = true; }
        if (m.moving) {
          const step = num(o, "speed", 300) * dt, left = Math.abs(toX - e.x);
          if (left <= step) { tx = toX; m.moving = false; } else tx = e.x + m.dir * step;
        }
        m.phase = Math.min(1, Math.abs(e.x - o.x) / (Math.abs(toX - o.x) || 1));
      }
      e.vx = (tx - e.x) / dt; e.vy = (ty - e.y) / dt;
    }
    if (p.skating && !sim.skating.moving) { p.skating = false; sim.skating = null; emit("skateOff", p.x, p.y); }
    if (live && !p.skating && p.grounded) for (const k of sim.skates) if (k.truck?.moving && ov(p, k)) { p.skating = true; sim.skating = k.truck; emit("skateOn", p.x + p.w / 2, p.y + p.h); if (sim.chase && !sim.chase.done && !sim.chase.active) { sim.chase.armed = true; armT = 0; } break; }
  }

  function updateHazards(announce) {
    for (const h of sim.hazards) {
      const o = h.obj, per = num(o, "period", 3000), on = num(o, "on", 1000), c = (((t + num(o, "offset", 0)) % per) + per) % per, was = h.active;
      h.active = c >= per - on; h.warn = !h.active && c >= per - on - num(o, "warn", 800); h.phase = c / per;
      if (announce && h.active && !was && Math.hypot(h.x + h.w / 2 - (p.x + p.w / 2), h.y + h.h / 2 - (p.y + p.h / 2)) < 1500) emit("hazardOn", h.x + h.w / 2, h.y + h.h / 2), sim.events[sim.events.length - 1].kind = h.kind;
    }
  }

  function syncMovers(dt) {
    for (const m of movers) { m.x = m.ent.x; m.y = m.ent.y; }
    for (const b of sim.buildings) for (const q of b.parts) q.squash = Math.max(0, q.squash - dt * 3);
  }

  sim.dispose = dispose;
  sim.step = (inp = {}, dtMs = 1000 / 60) => {
    sim.events = sim.events.filter((e) => e.between).map(({ between, ...e }) => e); // what happened between steps (a trade) reaches the page
    const dt = dtMs / 1000;
    inp0 = inp;
    for (const b of blocks) b.hitT = Math.max(0, b.hitT - dtMs);
    if (rw.active) rewindStep(dtMs);
    else if (sim.state === "play") {
      sim.timeMs += dtMs;
      if (p.safe > 0) p.safe = Math.max(0, p.safe - dtMs);
      t += dtMs;
      updateMovers(dtMs); updateHazards(true);
      prePlayer(inp, dt);
      const wasG = p.grounded;
      phys.step(dtMs);
      postPlayer();
      if (p.grounded && sim.state === "play" && !rw.active) { if (!wasG && p.y + p.h - stand > T.fallKill) hurt(false, true); else stand = p.y + p.h; }
      const bv = sim.state === "play" && !rw.active && p.contacts.ground && !wasG && p.body._on?.bounceV;
      if (bv) {
        p.vy = -bv * (inp.jumpHeld ? 1.15 : 1); p.grounded = false; p.contacts.ground = false; jumping = false;
        const q = sim.buildings.flatMap((b) => b.parts).find((r) => r.ent === p.body._on);
        q.squash = 1; emit("bounce", p.x + p.w / 2, p.y + p.h); sim.events[sim.events.length - 1].part = q;
      }
      syncMovers(dt);
      enemiesAfterPhysics(dt);
      chaseStep(dtMs); bossStep(dtMs); climbStep(dtMs); finalStep(dtMs);
      if (sim.state === "play" && !rw.active) {
        for (const k of sim.checkpoints) if (!k.on && ov(p, k)) { k.on = true; lastCp = k; emit("checkpoint", k.x + k.w / 2, k.y); }
        if (!p.skating) for (const q of sim.stumbles) if (!q.down && ov(p, q)) { q.down = true; p.stumbleT = STUMBLE.ms; emit("stumble", q.x + q.w / 2, q.y); }
        for (const c of coins) if (!c.got && ov(p, c)) { c.got = true; sim.coins++; stats.reelsBest = Math.max(stats.reelsBest, sim.coins); emit("coin", c.x + c.w / 2, c.y + c.h / 2); }
        for (const l of lifeUps) if (!l.got && ov(p, l)) { l.got = true; lifeGot.add(l.src); stats.livesFound++; sim.lives = Math.min(9, sim.lives + 1); emit("life", l.x + l.w / 2, l.y + l.h / 2); }
        for (const f of frames) if (!f.got && ov(p, f)) {
          f.got = true; frameGot.add(f.src); sim.frames++; sim.events.push({ type: "frame", x: f.x + f.w / 2, y: f.y + f.h / 2, count: sim.frames });
          if (gate && sim.frames >= sim.framesTotal) { world.remove(gate); gate = sim.gate = null; gateOpened = true; sim.events.push({ type: "gateOpen" }); }
        }
        for (const o of objs("talk")) if (!said.has(o) && ov(p, o)) { said.add(o); sim.events.push({ type: "talk", line: o.properties.line, x: o.x + o.w / 2, y: o.y + o.h / 2 }); }
        for (const n of sim.npcs) if (!said.has(n.src) && Math.abs(p.x + p.w / 2 - (n.x + n.w / 2)) < 300) { said.add(n.src); sim.events.push({ type: "npc", line: n.line, x: n.x + n.w / 2, y: n.y }); }
        if (goal && ov(p, goal) && (!sim.finalBoss || sim.finalBoss.state === "gone")) { if (sim.climb?.active) Object.assign(sim.climb, { active: false, speed: 0, done: true }); sim.state = "won"; emit("win", p.x + p.w / 2, p.y); }
        rw.allowed = canRewind();
        if (rw.enabled && rw.allowed) {
          while (Math.floor(sim.coins / rw.reelsPerCharge) > given) { given++; if (rw.charges < rw.max) { rw.charges++; sim.events.push({ type: "charge", charges: rw.charges }); } }
          record();
        }
      }
    } else if (sim.state === "dying") {
      for (const e of enemies) if (!e.dead) e.vx = 0;
      t += dtMs; updateMovers(dtMs); updateHazards(true);
      phys.step(dtMs); syncMovers(dt);
      if ((deathT -= dtMs) <= 0) {
        if (sim.lives > 0) reset(); else { sim.state = "over"; emit("over", p.x, p.y); }
      }
    }
    stats.frames = sim.frames; stats.timeMs = sim.timeMs;
    sim.cam.x += (camTarget() - sim.cam.x) * (1 - Math.exp(-T.camSmooth * dt));
    return sim.events;
  };
  reset();
  return sim;
}
