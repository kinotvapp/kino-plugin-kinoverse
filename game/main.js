// Kino Salta: a side-scrolling platformer for the phone, landscape only, with on-screen touch buttons.
// The rules live in sim.mjs (pure, tested in Node); this file loads the assets and draws, plays sounds and reads touch/keys.
import { box, input, loadAssets, loadTiled, loop, parallax, particles, pointers, menu, button, label, panel, records, scenes, t, kinoTheme, world } from "./kit/index.mjs";
import { pen } from "./pixel-pen.mjs";
import { KINDS, paintSky } from "./street-art.mjs";
import { createStreet, createTraffic, FLOOR, LANES, rng } from "./street.mjs";
import { createSim, encodeScore, decodeScore, TUNING } from "./sim.mjs";

const H = 864; // logical height = the 9 tile rows; the width follows the screen ratio
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// Pixel art: the canvas is small (about 270 rows) and the browser shows each of its pixels as a whole block of screen pixels.
// fitScreen would leave bars around a view of this shape, so the fit is done here. view.scale: screen pixels per logical unit
// (what touches need); view.art: canvas pixels per logical unit (what drawing needs).
const ROWS = 270;
const view = { scale: 1, art: 1, viewW: 1920, viewH: H, offsetX: 0, offsetY: 0, dpr: 1 };
const applyDevice = (d) => {
  const dpr = d.dpr || 1, devW = Math.round(d.width * dpr), devH = Math.round(d.height * dpr);
  const block = Math.max(1, Math.round(devH / ROWS));
  canvas.width = Math.ceil(devW / block); canvas.height = Math.round(devH / block);
  Object.assign(view, { dpr, scale: devH / H, art: canvas.height / H, viewW: devW / (devH / H) });
  Object.assign(canvas.style, { position: "absolute", left: "0px", top: "0px", width: (canvas.width * block) / dpr + "px", height: d.height + "px", imageRendering: "pixelated" });
  ctx.setTransform(view.art, 0, 0, view.art, 0, 0);
  ctx.imageSmoothingEnabled = false;
};
applyDevice(kino.device);
kino.device.onChange?.(applyDevice);
/** A logical coordinate on the pixel grid. */
const snap = (v) => Math.round(v * view.art) / view.art;
const toLogical = (x, y) => ({ x: (x * view.dpr) / view.scale, y: (y * view.dpr) / view.scale });

// Big cells: the kit re-buckets the whole tile collider every step, about 30 times slower with its default of 64.
const map = await loadTiled("assets/level1.tmj", { world: world({ cell: 1024 }) });
const assets = await loadAssets({
  images: { player: "sprites/player.png", bgFar: "sprites/bg_far.png", bgNear: "sprites/bg_near.png", enemy: "sprites/enemy.png", enemyFlat: "sprites/enemy_flat.png", blockItem: "sprites/block_item.png", blockUsed: "sprites/block_used.png", brick: "sprites/brick.png", goal: "sprites/goal.png" },
  sheets: { coin: { image: "sprites/coin.png", grid: { frameW: 64, frameH: 64 } }, hero72: { image: "sprites/player-72.png", grid: { frameW: 72, frameH: 72 } }, hero54: { image: "sprites/player-54.png", grid: { frameW: 54, frameH: 54 } } },
  sounds: Object.fromEntries(["jump", "coin", "stomp", "bump", "break", "hurt", "win", "over"].map((n) => [n, `audio/${n}.wav`])),
});
const img = assets.images, sound = assets.sound;
const BIG = assets.sheets.hero72, SMALL = assets.sheets.hero54, coinSheet = assets.sheets.coin;
const keys = input();
const best = records("salta.records");
const manager = scenes({ size: () => view });
const bg = parallax([{ sheetOrImage: img.bgFar, factor: 0.2 }, { sheetOrImage: img.bgNear, factor: 0.5 }]);
const fx = particles({ max: 300 });
const style = { ...kinoTheme(), font: "bold 52px sans-serif", padding: 30, gap: 26, minWidth: 440 }; // the kit sizes menus for a small view; this one is 864 high

const fmtTime = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const drawText = (text, x, y, size = 44, align = "left", color = "#fff") => {
  ctx.font = `bold ${size}px sans-serif`; ctx.textAlign = align; ctx.textBaseline = "alphabetic";
  ctx.lineWidth = size / 6; ctx.strokeStyle = "rgba(0,0,0,.65)"; ctx.lineJoin = "round"; ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
};
const inset = (side) => ((kino.device.insets?.[side] || 0) * view.dpr) / view.scale; // notch / rounded corners, when Kino reports them
const pad = (side) => 48 + inset(side);
const drawBackdrop = (x = 0) => bg.draw(ctx, { x, y: 0 }, view.viewW, H);

// --- Touch controls: the thumb is hit-tested by position every frame, so it can slide left <-> right or run -> jump without lifting ---
let canJump = true; // the walk has no jump button
const BTN = () => {
  const L = pad("left"), R = view.viewW - pad("right");
  return {
    left: { x: L + 90, y: H - 130, r: 90, label: "◀" }, right: { x: L + 300, y: H - 130, r: 90, label: "▶" },
    ...(canJump ? { jump: { x: R - 110, y: H - 140, r: 110, label: t({ es: "Saltar", en: "Jump" }) } } : {}),
    run: { x: R - (canJump ? 360 : 100), y: H - 120, r: 90, label: t({ es: "Correr", en: "Run" }) },
  };
};
const P = pointers({ target: canvas, toLogical });
const PAUSE = () => ({ x: view.viewW - pad("right") - 30, y: pad("top") + 20, r: 50 });
const touchOn = () => !["keyboard", "gamepad", "remote"].includes(keys.source);
P.onDown((q) => { if (q.type !== "mouse") keys.touched(q); });
const touchState = () => {
  const out = { left: false, right: false, run: false, jump: false }, b = BTN();
  for (const q of P.map.values()) {
    if (!q.pressed) continue;
    let name = null, bestD = Infinity;
    for (const [k, c] of Object.entries(b)) { const d = Math.hypot(q.x - c.x, q.y - c.y); if (d <= c.r * 1.3 && d < bestD) { bestD = d; name = k; } }
    if (name) out[name] = true;
  }
  return out;
};
const drawTouch = (s) => {
  if (!touchOn()) return;
  ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 6;
  for (const [k, c] of Object.entries(BTN())) {
    const a = s[k] ? 0.7 : 0.38;
    ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = a * 0.4; ctx.fill();
    ctx.globalAlpha = 0.9; ctx.font = `bold ${k === "left" || k === "right" ? 56 : 34}px sans-serif`; ctx.fillText(c.label, c.x, c.y);
  }
  const p = PAUSE();
  ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillRect(p.x - 16, p.y - 20, 10, 40); ctx.fillRect(p.x + 6, p.y - 20, 10, 40);
  ctx.restore();
};

let prevJump = false, ts = {};
/** This frame's player input, from the touch buttons, the keyboard or a gamepad. */
function read() {
  ts = touchState();
  const h = (...k) => k.some((x) => keys.held(x)), jumpHeld = canJump && (ts.jump || h("a", "up", "ok"));
  const inp = { left: ts.left || h("left"), right: ts.right || h("right"), run: ts.run || h("x", "y"), jumpHeld, jumpPressed: jumpHeld && !prevJump };
  prevJump = jumpHeld;
  return inp;
}

// --- Player drawing: standing he faces the camera, moving he is seen from the side (sheets from tools/make_player_frames.py, one
// per size, drawn pixel for pixel); code adds stretch and landing squash ---
const FEET = 0.953; // where the feet stand in a cell
const SIDE = 22; // sheet frames per looking side: 0 idle, 1 blink, 2 hurt, 3-10 walk, 11-18 run, 19 jump, 20 fall, 21 skid
const WALK_STRIDE = 32, RUN_STRIDE = 38; // logical units per cycle frame
const anim = { phase: 0, idleT: 0, landT: 0, wasGrounded: true, vyBefore: 0 };
const running = (p) => Math.abs(p.vx) > TUNING.walkMax + 40;
function heroFrame(p, dead) {
  const side = p.facing < 0 ? SIDE : 0, speed = Math.abs(p.vx);
  if (dead) return side + 2;
  if (!p.grounded) return side + (p.vy < 0 ? 19 : 20);
  if (p.skid) return side + 21;
  if (speed > 20) return side + (running(p) ? 11 : 3) + (Math.floor(anim.phase) % 8);
  return side + (anim.idleT % 3600 > 3480 ? 1 : 0); // blink every ~3.6 s
}
/** Steps the sim and the animation clocks; `sheet` is the one he is drawn with (bigger means longer strides). */
function advance(sim, dt, sheet = SMALL) {
  anim.idleT += dt; sim.viewW = view.viewW;
  const vyBefore = sim.player.vy, lives = sim.lives, events = sim.step(read(), dt), p = sim.player;
  if (p.grounded && !anim.wasGrounded && vyBefore > 400) anim.landT = 130;
  anim.wasGrounded = p.grounded; anim.landT = sim.lives < lives ? 0 : Math.max(0, anim.landT - dt);
  anim.phase = p.grounded ? anim.phase + (Math.abs(p.vx) * dt) / 1000 / ((running(p) ? RUN_STRIDE : WALK_STRIDE) * sheet.frames[0].w / SMALL.frames[0].w) : 0;
  return events;
}
function drawHero(sim, sheet = SMALL) {
  const p = sim.player, f = sheet.frames[heroFrame(p, sim.state === "dying")];
  let sx = 1, sy = 1;
  if (!p.grounded && p.vy < 0) { sy = 1 + Math.min(0.12, (-p.vy / TUNING.jumpSpeed) * 0.12); sx = 1 / sy; }
  if (anim.landT > 0) { const k = anim.landT / 130; sy = 1 - 0.14 * k; sx = 1 + 0.14 * k; }
  const w = Math.round((f.w * sx) / 2) * 2, h = Math.round(f.h * sy), feet = Math.round(h * FEET); // whole pixels, whatever the stretch
  ctx.drawImage(sheet.image, f.x, f.y, f.w, f.h, snap(p.x + p.w / 2) - w / 2 / view.art, snap(p.y + p.h) - feet / view.art, w / view.art, h / view.art);
}

// --- Title ---
const title = (() => {
  let top = null;
  const m = menu({ fit: view, style, gap: 26, anchor: "bottom", onBack: () => kino.app.exit() });
  m.add(button(t({ es: "Pasear", en: "Walk" }), () => manager.switch("walk", null, { type: "fade", duration: 250 })));
  m.add(button(t({ es: "Nivel 1", en: "Level 1" }), () => manager.switch("play", null, { type: "fade", duration: 250 })));
  m.add(button(t({ es: "Salir", en: "Exit" }), () => kino.app.exit()));
  return {
    enter() { top = null; best.top().then((l) => { top = l[0] ?? null; }); },
    update: (dt) => m.update(dt),
    draw() {
      drawBackdrop(0);
      const ph = H * 0.62; ctx.drawImage(img.player, 70 + inset("left"), H - ph - 60, ph * (img.player.width / img.player.height), ph);
      drawText("Kino Salta", view.viewW / 2, 190, 110, "center");
      if (top !== null) { const r = decodeScore(top); drawText(`${t({ es: "Mejor", en: "Best" })}: ${r.coins} ${t({ es: "monedas", en: "coins" })} · ${fmtTime(r.timeMs)}`, view.viewW / 2, 260, 40, "center"); }
      m.draw(ctx, view.viewW, H);
    },
    input: (e) => m.handle(e),
  };
})();

// --- Pause (an overlay on the scene whose name it gets) ---
const pause = (() => {
  let scene = null;
  const m = menu({ fit: view, style, onBack: () => manager.pop() });
  m.add(panel([
    label(t({ es: "Pausa", en: "Paused" })),
    button(t({ es: "Continuar", en: "Continue" }), () => manager.pop()),
    button(t({ es: "Reiniciar", en: "Restart" }), () => manager.switch(scene, null, { type: "fade", duration: 250 })),
    button(t({ es: "Salir", en: "Exit" }), () => kino.app.exit()),
  ]));
  return { enter(name) { scene = name; }, update: (dt) => m.update(dt), draw() { ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, 0, view.viewW, H); m.draw(ctx, view.viewW, H); }, input: (e) => m.handle(e) };
})();

// --- Game over / win: a result and one button back to the title ---
const ending = (heading, lines) => {
  let data = null;
  const m = menu({ fit: view, style, anchor: "bottom", onBack: () => manager.switch("title") });
  m.add(button(t({ es: "Continuar", en: "Continue" }), () => manager.switch("title", null, { type: "fade", duration: 250 })));
  return {
    enter(d) { data = d; },
    update: (dt) => m.update(dt),
    draw() {
      drawBackdrop(0); ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(0, 0, view.viewW, H);
      drawText(heading, view.viewW / 2, 250, 100, "center");
      lines(data).forEach((l, i) => drawText(l, view.viewW / 2, 350 + i * 64, 48, "center"));
      m.draw(ctx, view.viewW, H);
    },
    input: (e) => m.handle(e),
  };
};
const gameOver = ending(t({ es: "Fin del juego", en: "Game over" }), () => []);
const win = ending(t({ es: "¡Lo lograste!", en: "You made it!" }), (d) => [
  `${t({ es: "Monedas", en: "Coins" })}: ${d?.coins ?? 0}`, `${t({ es: "Tiempo", en: "Time" })}: ${fmtTime(d?.timeMs ?? 0)}`,
  ...(d?.rank === 1 ? [t({ es: "¡Nuevo récord!", en: "New best!" })] : []),
]);

const SCENES = ["walk", "play"]; // the scenes that can be paused
const openPause = () => { if (SCENES.includes(manager.current)) manager.push("pause", manager.current, undefined, { overlay: true }); };
const pauseKey = (e) => { if (e.type === "down" && e.key === "b") openPause(); };

// --- Walk: an endless street made up as he goes (street.mjs decides what stands where, street-art.mjs paints it) ---
const walk = (() => {
  const AHEAD = 900; // how far past the screen things are painted in advance
  const small = new OffscreenCanvas(1, 1), sc = small.getContext("2d");
  let sim, street, traffic, car, floor, sky, frame = 0;
  const painted = new Set();
  // Each thing is painted once, pixel by pixel, into a bitmap. w and h in pixels.
  const paint = (w, h, draw) => { small.width = w; small.height = h; draw(sc); return small.transferToImageBitmap(); };
  const drop = (o) => { o.img.close(); o.img = null; painted.delete(o); };
  const ensure = (o) => { if (!o.img) { o.img = paint(Math.ceil((o.w + 2) * view.art), Math.ceil(o.h * view.art), (c) => KINDS[o.kind].paint(pen(c, view.art, o.dir < 0 ? o.w : 0), o)); painted.add(o); } o.seen = frame; };
  return {
    enter() {
      canJump = false; anim.landT = 0;
      for (const o of [...painted]) drop(o);
      street = createStreet(Math.floor(Math.random() * 2 ** 31)); traffic = createTraffic(street.seed); car = null;
      sky?.img.close(); sky = { img: paint(canvas.width, canvas.height, (c) => paintSky(c, canvas.width, canvas.height, view.art, rng(street.seed))) };
      const w = world({ cell: 1024 });
      floor = w.add({ x: -3000, y: FLOOR, w: 6000, h: 188, collider: box({ w: 6000, h: 188 }), solid: true, group: "solid", collidesWith: ["player"] });
      sim = createSim({ world: w, minX: -Infinity, width: Infinity, height: H, objects: [{ type: "spawn", x: 0, y: FLOOR - 96, w: 96, h: 96 }] }, { viewW: view.viewW });
    },
    update(dt) {
      floor.x = sim.player.x - 3000; // the floor goes with him: the street has no end
      advance(sim, dt, BIG);
      car = traffic.step(dt, sim.cam.x, view.viewW);
    },
    draw() {
      const cam = snap(sim.cam.x), W = view.viewW;
      let spare = 1; // things off screen are painted one per frame, so nothing stutters when it comes into view
      frame++;
      ctx.drawImage(sky.img, 0, 0, sky.img.width / view.art, sky.img.height / view.art);
      LANES.forEach((lane, i) => {
        const x0 = cam * lane.factor;
        if (lane.name === "kerb") { // he walks behind what stands on the kerb
          const p = sim.player;
          ctx.save(); ctx.translate(-cam, 0);
          ctx.fillStyle = "rgba(20,14,30,.28)"; for (const [w, y] of [[46, -2], [60, -1], [66, 0], [60, 1], [46, 2]]) ctx.fillRect(snap(p.x + p.w / 2) - w / 2 / view.art, snap(FLOOR) + y / view.art, w / view.art, 1 / view.art);
          drawHero(sim, BIG);
          ctx.restore();
        }
        for (const o of street.visible(i, x0 - AHEAD, x0 + W + AHEAD)) {
          const on = o.x < x0 + W && o.x + o.w > x0;
          if (on || o.img || spare-- > 0) ensure(o);
          if (on) ctx.drawImage(o.img, snap(o.x - x0), snap(o.y), o.img.width / view.art, o.img.height / view.art);
        }
      });
      if (car) {
        ensure(car);
        const bump = Math.floor(car.x / 90) % 2 / view.art; // one pixel up and down as it rolls
        ctx.drawImage(car.img, snap(car.x - cam), snap(car.y) - bump, car.img.width / view.art, car.img.height / view.art);
      }
      for (const o of painted) if (o.seen !== frame) drop(o); // left far behind: painted again if he comes back
      drawTouch(ts);
    },
    input: pauseKey,
  };
})();

// --- Play ---
const play = (() => {
  let sim, endT, pops, clock;
  const onEvent = (e) => {
    sound.play(e.type);
    if (e.type === "coin") { pops.push({ x: e.x, y: e.y, t: 0 }); fx.burst(e.x, e.y, { count: 6, speed: [80, 220], life: [250, 450], size: [8, 14], colors: ["#ffd23f", "#fff3b0"], shape: "circle", gravity: 600 }); }
    else if (e.type === "break") fx.burst(e.x, e.y, { count: 14, speed: [250, 700], angle: -Math.PI / 2, spread: Math.PI * 1.2, life: [500, 900], size: [14, 26], gravity: 2600, colors: ["#b5651d", "#8a4b12", "#d98b3a"], fade: false });
    else if (e.type === "stomp") fx.burst(e.x, e.y, { count: 8, speed: [120, 320], life: [250, 450], size: [10, 18], colors: ["#fff", "#cfd8dc"], shape: "circle" });
  };
  return {
    enter() { canJump = true; sim?.dispose(); sim = createSim(map, { viewW: view.viewW }); prevJump = false; endT = 0; pops = []; clock = 0; anim.landT = 0; },
    resume() { prevJump = true; },
    update(dt) {
      clock += dt;
      for (const e of advance(sim, dt)) onEvent(e);
      for (const o of pops) o.t += dt;
      pops = pops.filter((o) => o.t < 450);
      fx.update(dt);
      if (sim.state === "won" || sim.state === "over") {
        endT += dt;
        if (endT > 900) {
          if (sim.state === "over") manager.switch("over", null, { type: "fade", duration: 300 });
          else { const d = { coins: sim.coins, timeMs: sim.timeMs }; endT = -1e9; best.add(encodeScore(d.coins, d.timeMs)).then((rank) => manager.switch("win", { ...d, rank }, { type: "fade", duration: 300 })); }
        }
      }
    },
    draw() {
      const cx = snap(sim.cam.x);
      drawBackdrop(cx);
      map.draw(ctx, { x: cx, y: 0, w: view.viewW, h: H });
      ctx.save(); ctx.translate(-cx, 0);
      const vis = (o) => o.x + o.w > cx - 100 && o.x < cx + view.viewW + 100;
      for (const b of sim.blocks) {
        if (b.broken || !vis(b)) continue;
        const bump = b.hitT > 0 ? Math.sin((b.hitT / 160) * Math.PI) * 18 : 0;
        ctx.drawImage(b.content === "brick" ? img.brick : b.used ? img.blockUsed : img.blockItem, b.x, b.y - bump, b.w, b.h);
      }
      const cf = coinSheet.frames[Math.floor(clock / 110) % coinSheet.frames.length], coin = (x, y, w, h) => ctx.drawImage(coinSheet.image, cf.x, cf.y, cf.w, cf.h, x, y, w, h);
      for (const k of sim.coinList) if (!k.got && vis(k)) coin(k.x, k.y, k.w, k.h);
      for (const o of pops) { ctx.globalAlpha = 1 - o.t / 450; coin(o.x - 32, o.y - 40 - o.t * 0.35, 64, 64); ctx.globalAlpha = 1; }
      for (const e of sim.enemies) if (!e.dead && vis(e)) ctx.drawImage(e.flat > 0 ? img.enemyFlat : img.enemy, snap(e.x + e.w / 2 - 48), snap(e.y + e.h - 96), 96, 96);
      if (sim.goal) ctx.drawImage(img.goal, sim.goal.x, sim.goal.y, sim.goal.w, sim.goal.h);
      drawHero(sim);
      fx.draw(ctx);
      ctx.restore();
      // HUD: lives, coins, time
      const L = pad("left"), base = pad("top") + 30, ih = 56;
      ctx.drawImage(img.player, L, base - ih + 8, ih * (img.player.width / img.player.height), ih);
      drawText(`× ${sim.lives}`, L + 70, base + 6, 44);
      coin(L + 190, base - 50, 56, 56);
      drawText(`× ${sim.coins}`, L + 256, base + 6, 44);
      drawText(fmtTime(sim.timeMs), view.viewW / 2, base + 6, 44, "center");
      drawTouch(ts);
    },
    input: pauseKey,
  };
})();

manager.add("title", title); manager.add("walk", walk); manager.add("play", play); manager.add("pause", pause); manager.add("over", gameOver); manager.add("win", win);
manager.switch("title");
kino.input.on((e) => manager.input(e)); // input() above listens to kino.input itself for held keys
P.onDown((q) => { const b = PAUSE(); if (Math.hypot(q.x - b.x, q.y - b.y) <= b.r * 1.4) openPause(); });
loop({ update: (dt) => { manager.update(dt); keys.endFrame(); }, draw: () => manager.draw(ctx) });
