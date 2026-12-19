// Kino Salta: a side-scrolling platformer for the phone, landscape only, with on-screen touch buttons.
// The rules live in sim.mjs (pure, tested in Node); this file loads the assets and draws, plays sounds and reads touch/keys.
import { box, box as box_, dialogue, imageUrl, input, loadAssets, loadTiled, loop, particles, pointers, menu, button, label, panel, records, scenes, t, kinoTheme, world } from "./kit/index.mjs";
import { INK, pen } from "./pixel-pen.mjs";
import { LEVEL_ART } from "./level-art.mjs";
import { BOOTH, CINE, POSTER, SLOTS } from "./cine-art.mjs";
import { comments, loadCartelera, recommend } from "./cartelera.mjs";
import { KINDS, paintSky } from "./street-art.mjs";
import { createStreet, createTraffic, FLOOR, LANES, rng } from "./street.mjs";
import { autoRun, createSim, encodeScore, decodeScore, TUNING } from "./sim.mjs";

const H = 864; // logical height = the 9 tile rows; the width follows the screen ratio
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// Pixel art: the canvas is small (about 270 rows) and the browser shows each of its pixels as a whole block of screen pixels.
// fitScreen would leave bars around a view of this shape, so the fit is done here. view.scale: screen pixels per logical unit
// (what touches need); view.art: canvas pixels per logical unit (what drawing needs).
const ROWS = 270;
const view = { scale: 1, art: 1, block: 1, viewW: 1920, viewH: H, offsetX: 0, offsetY: 0, dpr: 1 };
// Text is the exception: it goes on a second canvas, over the game, at the screen's full resolution, so a sentence stays
// readable. Every fillText of the game and of the kit's menus and dialogue lands there (see ctx.fillText below).
const ui = document.body.appendChild(document.createElement("canvas")), uiCtx = ui.getContext("2d");
Object.assign(ui.style, { position: "absolute", left: "0px", top: "0px", pointerEvents: "none" });
const applyDevice = (d) => {
  const dpr = d.dpr || 1, devW = Math.round(d.width * dpr), devH = Math.round(d.height * dpr);
  const block = Math.max(1, Math.round(devH / ROWS));
  canvas.width = Math.ceil(devW / block); canvas.height = Math.round(devH / block);
  Object.assign(view, { dpr, block, scale: devH / H, art: canvas.height / H, viewW: devW / (devH / H) });
  ui.width = devW; ui.height = devH; Object.assign(ui.style, { width: d.width + "px", height: d.height + "px" });
  Object.assign(canvas.style, { position: "absolute", left: "0px", top: "0px", width: (canvas.width * block) / dpr + "px", height: d.height + "px", imageRendering: "pixelated" });
  ctx.setTransform(view.art, 0, 0, view.art, 0, 0);
  ctx.imageSmoothingEnabled = false;
};
applyDevice(kino.device);
kino.device.onChange?.(applyDevice);
/** A logical coordinate on the pixel grid. */
const snap = (v) => Math.round(v * view.art) / view.art;
const toLogical = (x, y) => ({ x: (x * view.dpr) / view.scale, y: (y * view.dpr) / view.scale });

// --- Painting: every thing is painted once, pixel by pixel, into a bitmap, and let go when a frame goes by without it ---
const ART = { ...KINDS, ...LEVEL_ART, ...CINE };
const easel = new OffscreenCanvas(1, 1), ec = easel.getContext("2d", { willReadFrequently: true });
const paint = (w, h, draw) => { easel.width = w; easel.height = h; draw(ec); return easel.transferToImageBitmap(); }; // in pixels
const painted = new Set();
let frame = 0;
const drop = (o) => { o.img.close(); o.img = null; painted.delete(o); };
/** Paints thing `o` ({ kind, w, h, dir? }) if it isn't yet, and keeps it for this frame. */
function ensure(o) {
  if (!o.img) { o.img = paint(Math.ceil((o.w + 2) * view.art), Math.ceil(o.h * view.art), (c) => ART[o.kind].paint(pen(c, view.art, o.dir < 0 ? o.w : 0), o)); painted.add(o); }
  o.seen = frame;
}
const blit = (o, x, y) => { ensure(o); ctx.drawImage(o.img, snap(x), snap(y), o.img.width / view.art, o.img.height / view.art); };
const thing = Object.fromEntries(Object.entries(LEVEL_ART).map(([kind, { w, h }]) => [kind, { kind, w, h }]));
const COINS = [thing.coin0, thing.coin1, thing.coin2, thing.coin3];
let sky = null;
function drawSky() {
  if (sky?.width !== canvas.width || sky.height !== canvas.height) sky = paint(canvas.width, canvas.height, (c) => paintSky(c, canvas.width, canvas.height, view.art, rng(1)));
  ctx.drawImage(sky, 0, 0, sky.width / view.art, sky.height / view.art);
}
/** Lane `i` of a street, seen from `cam`. What is up to AHEAD past the screen is painted in advance, one thing per frame. */
const AHEAD = 900;
let spare = 1;
function drawLane(street, i, cam) {
  const x0 = cam * LANES[i].factor, W = view.viewW;
  for (const o of street.visible(i, x0 - AHEAD, x0 + W + AHEAD)) {
    if (o.x < x0 + W && o.x + o.w > x0) blit(o, o.x - x0, o.y);
    else if (o.img || spare-- > 0) ensure(o);
  }
}
const cityStreet = createStreet(11), CITY = LANES.findIndex((l) => l.factor === 1); // the lanes before the ground are the far city
/** The far city: in the level it goes on down behind the pits, on the menus it stands on a street. */
const drawBackdrop = (cam = null) => {
  drawSky();
  for (let i = 0; i < CITY; i++) drawLane(cityStreet, i, cam ?? 0);
  if (cam === null) drawLane(cityStreet, CITY, 0); else { ctx.fillStyle = "#2a1d40"; ctx.fillRect(0, snap(638), view.viewW + 4, H); }
};

// Text, the kit's menus and dialogue included, is drawn on the full-resolution canvas `ui`, with the game canvas's transform.
ctx.fillText = (text, x, y) => {
  const m = ctx.getTransform(), k = view.block;
  uiCtx.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, m.e * k, m.f * k);
  Object.assign(uiCtx, { font: ctx.font, fillStyle: ctx.fillStyle, textAlign: ctx.textAlign, textBaseline: ctx.textBaseline, globalAlpha: ctx.globalAlpha });
  uiCtx.fillText(text, x, y);
};

// The tileset image is painted too (tools/tiles.png is only for the Tiled editor). Big cells: the kit re-buckets the whole tile
// collider every step, about 30 times slower with its default of 64.
const tileset = () => {
  const { w, h } = thing.tiles, small = paint(Math.round(w * view.art), Math.round(h * view.art), (c) => LEVEL_ART.tiles.paint(pen(c, view.art))), out = new OffscreenCanvas(w, h), c = out.getContext("2d");
  c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, w, h);
  return out;
};
const map = await loadTiled("assets/level1.tmj", { world: world({ cell: 1024 }), loadImage: async () => tileset() });
const assets = await loadAssets({
  images: { mascot: "sprites/player-title.png" },
  sheets: { hero72: { image: "sprites/player-72.png", grid: { frameW: 72, frameH: 72 } }, hero54: { image: "sprites/player-54.png", grid: { frameW: 54, frameH: 54 } } },
  sounds: Object.fromEntries(["jump", "coin", "stomp", "bump", "break", "hurt", "win", "over"].map((n) => [n, `audio/${n}.ogg`])),
});
const img = assets.images, sound = assets.sound, BIG = assets.sheets.hero72, SMALL = assets.sheets.hero54;
const keys = input();
const best = records("salta.records");
const manager = scenes({ size: () => view });
const fx = particles({ max: 300 });
const style = { ...kinoTheme(), font: "bold 52px sans-serif", padding: 30, gap: 26, minWidth: 440, focusScale: 1 }; // the kit sizes menus for a small view; this one is 864 high

const fmtTime = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const drawText = (text, x, y, size = 44, align = "left", color = "#fff") => {
  ctx.font = `bold ${size}px sans-serif`; ctx.textAlign = align; ctx.textBaseline = "alphabetic";
  const px = 1.4 / view.scale; ctx.fillStyle = INK; // a thin outline in screen pixels, so it reads over the scene
  for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [2, 2], [-2, 2], [2, -2], [-2, -2]]) ctx.fillText(text, x + a * px, y + b * px);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
};
const inset = (side) => ((kino.device.insets?.[side] || 0) * view.dpr) / view.scale; // notch / rounded corners, when Kino reports them
const pad = (side) => 48 + inset(side);

// --- Touch controls: the thumb is hit-tested by position every frame, so it can slide left <-> right without lifting ---
const BTN = () => {
  const L = pad("left"), R = view.viewW - pad("right");
  return {
    left: { x: L + 90, y: H - 130, r: 90, label: "◀" }, right: { x: L + 300, y: H - 130, r: 90, label: "▶" },
    jump: { x: R - 110, y: H - 140, r: 110, label: t({ es: "Saltar", en: "Jump" }) },
  };
};
const P = pointers({ target: canvas, toLogical });
const PAUSE = () => ({ x: view.viewW - pad("right") - 30, y: pad("top") + 20, r: 50 });
const touchOn = () => !["keyboard", "gamepad", "remote"].includes(keys.source);
P.onDown((q) => { if (q.type !== "mouse") keys.touched(q); });
const touchState = () => {
  const out = { left: false, right: false, jump: false }, b = BTN();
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
    ctx.globalAlpha = 0.9; ctx.font = `bold ${k === "left" || k === "right" ? 56 : 48}px sans-serif`; ctx.fillText(c.label, c.x, c.y);
  }
  const p = PAUSE();
  ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillRect(p.x - 16, p.y - 20, 10, 40); ctx.fillRect(p.x + 6, p.y - 20, 10, 40);
  ctx.restore();
};

let prevJump = false, ts = {};
const runs = autoRun();
/** This frame's player input, from the touch buttons, the keyboard or a gamepad. */
function read(dt) {
  ts = touchState();
  const h = (...k) => k.some((x) => keys.held(x)), jumpHeld = ts.jump || h("a", "up", "ok"), left = ts.left || h("left"), right = ts.right || h("right");
  const inp = { left, right, run: runs(right - left, dt), jumpHeld, jumpPressed: jumpHeld && !prevJump };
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
function advance(sim, dt, sheet = SMALL, frozen = false) {
  anim.idleT += dt; sim.viewW = view.viewW;
  const vyBefore = sim.player.vy, lives = sim.lives, events = sim.step(frozen ? {} : read(dt), dt), p = sim.player;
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
  m.add(button(t({ es: "Ir al cine", en: "Go to the cinema" }), () => manager.switch("cine", null, { type: "fade", duration: 250 })));
  m.add(button(t({ es: "Pasear", en: "Walk" }), () => manager.switch("walk", null, { type: "fade", duration: 250 })));
  m.add(button(t({ es: "Nivel 1", en: "Level 1" }), () => manager.switch("play", null, { type: "fade", duration: 250 })));
  m.add(button(t({ es: "Salir", en: "Exit" }), () => kino.app.exit()));
  return {
    enter() { top = null; best.top().then((l) => { top = l[0] ?? null; }); },
    update: (dt) => m.update(dt),
    draw() {
      drawBackdrop();
      { const m = img.mascot; ctx.drawImage(m, snap(20 + inset("left")), snap(H - 20) - m.height / view.art, m.width / view.art, m.height / view.art); }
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
      drawBackdrop(); ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(0, 0, view.viewW, H);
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

const SCENES = ["walk", "play", "cine"]; // the scenes that can be paused
const openPause = () => { if (SCENES.includes(manager.current)) manager.push("pause", manager.current, undefined, { overlay: true }); };
const pauseKey = (e) => { if (e.type === "down" && e.key === "b") openPause(); };

// --- Walk: an endless street made up as he goes (street.mjs decides what stands where, street-art.mjs paints it) ---
const walk = (() => {
  let sim, street, traffic, car, floor;
  return {
    enter() {
      prevJump = true; anim.landT = 0; // the tap that opened the walk is not a jump
      street = createStreet(Math.floor(Math.random() * 2 ** 31)); traffic = createTraffic(street.seed); car = null;
      const w = world({ cell: 1024 });
      floor = w.add({ x: -3000, y: FLOOR, w: 6000, h: 188, collider: box({ w: 6000, h: 188 }), solid: true, group: "solid", collidesWith: ["player"] });
      sim = createSim({ world: w, minX: -Infinity, width: Infinity, height: H, objects: [{ type: "spawn", x: 0, y: FLOOR - 96, w: 96, h: 96 }] }, { viewW: view.viewW });
    },
    resume() { prevJump = true; },
    update(dt) {
      floor.x = sim.player.x - 3000; // the floor goes with him: the street has no end
      advance(sim, dt, BIG);
      car = traffic.step(dt, sim.cam.x, view.viewW);
    },
    draw() {
      const cam = snap(sim.cam.x);
      drawSky();
      LANES.forEach((lane, i) => {
        if (lane.name === "kerb") { // he walks behind what stands on the kerb
          const p = sim.player;
          ctx.save(); ctx.translate(-cam, 0);
          ctx.fillStyle = "rgba(20,14,30,.28)"; for (const [w, y] of [[46, -2], [60, -1], [66, 0], [60, 1], [46, 2]]) ctx.fillRect(snap(p.x + p.w / 2) - w / 2 / view.art, snap(FLOOR) + y / view.art, w / view.art, 1 / view.art);
          drawHero(sim, BIG);
          ctx.restore();
        }
        drawLane(street, i, cam);
      });
      if (car) blit(car, car.x - cam, car.y - (Math.floor(car.x / 90) % 2) / view.art); // one pixel up and down as it rolls
      drawTouch(ts);
    },
    input: pauseKey,
  };
})();

// --- Act 1, the cinema: today's films from ClaudIA and API KIMDb (cartelera.mjs), ClaudIA at the box office, and Rollo ---
/** A speech bubble in whole pixels: text over a dark rounded box, its tail pointing down at (x, y). */
function bubble(text, x, y, maxW = 900) {
  const u = 1 / view.art; // one pixel
  ctx.font = "bold 36px sans-serif";
  const shown = ctx.measureText(text).width > maxW - 60 ? text.slice(0, Math.floor(text.length * (maxW - 60) / ctx.measureText(text).width) - 1) + "…" : text;
  const w = snap(Math.min(maxW, ctx.measureText(shown).width + 60)), h = snap(72), bx = snap(Math.max(16, Math.min(view.viewW - w - 16, x - w / 2))), by = snap(y - h - 26);
  ctx.fillStyle = INK; ctx.fillRect(bx - 2 * u, by - 2 * u, w + 4 * u, h + 4 * u);
  ctx.fillStyle = "#fff8e6"; ctx.fillRect(bx, by, w, h);
  ctx.fillStyle = INK; for (let i = 0; i < 6; i++) ctx.fillRect(snap(x) - (6 - i) * u, by + h + i * u, (12 - 2 * i) * u, u); // the tail
  ctx.fillStyle = "#fff8e6"; for (let i = 0; i < 4; i++) ctx.fillRect(snap(x) - (4 - i) * u, by + h + i * u - u, (8 - 2 * i) * u, u);
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = INK; ctx.fillText(shown, bx + w / 2, by + h / 2); // plain pixels: no outline on a light box
}
/** Lines of `text` no wider than `w` at the current font. */
function wrapLines(text, w) {
  const out = [];
  for (const word of String(text).split(" ")) { const last = out.at(-1); if (last !== undefined && ctx.measureText(last + " " + word).width <= w) out[out.length - 1] = last + " " + word; else out.push(word); }
  return out;
}
/** The sign with more about a film: the big poster, its facts and what it is about. Any tap closes it. */
const BIG_POSTER = { w: 340, h: 510 };
function drawDetail(f, poster) {
  const W = Math.min(view.viewW - 80, 1600), x0 = (view.viewW - W) / 2, y0 = 60, h = H - 120, u = 1 / view.art;
  ctx.fillStyle = "rgba(8,6,20,0.6)"; ctx.fillRect(0, 0, view.viewW + 4, H);
  ctx.fillStyle = "#ffc53d"; ctx.fillRect(snap(x0 - 3 * u), snap(y0 - 3 * u), snap(W + 6 * u), snap(h + 6 * u));
  ctx.fillStyle = "#211a33"; ctx.fillRect(snap(x0), snap(y0), snap(W), snap(h));
  const pw = BIG_POSTER.w, ph = BIG_POSTER.h, px = x0 + 50, py = y0 + (h - ph) / 2;
  if (poster?.big) ctx.drawImage(poster.big, snap(px), snap(py), pw, ph); else if (poster) blit({ ...poster.thing, kind: "fakePoster" }, px, py);
  const tx = px + pw + 60, tw = x0 + W - tx - 50;
  let y = y0 + 90;
  ctx.font = "bold 56px sans-serif"; for (const l of wrapLines(f.title, tw).slice(0, 2)) { drawText(l, tx, y, 56, "left", "#ffc53d"); y += 64; }
  const facts = [f.year, f.runtime ? `${f.runtime} min` : null, f.genres].filter(Boolean).join(" · ");
  if (facts) { drawText(facts, tx, y, 34, "left"); y += 50; }
  const stars = [f.imdbRating ? `IMDb ★ ${f.imdbRating.toFixed(1)}` : null, f.rating ? `TMDB ★ ${f.rating.toFixed(1)}` : null].filter(Boolean).join("   ");
  if (stars) { drawText(stars, tx, y, 34, "left", "#ffe27a"); y += 50; }
  if (f.director) { drawText(t({ es: "Dirección: ", en: "Directed by " }) + f.director, tx, y, 32, "left", "#cfc8e0"); y += 56; }
  ctx.font = "bold 32px sans-serif";
  const about = f.overview ? (/[.!?…]$/.test(f.overview) ? f.overview : f.overview + "…") : t({ es: "Sin sinopsis por ahora.", en: "No synopsis yet." });
  for (const l of wrapLines(about, tw).slice(0, Math.max(1, Math.floor((y0 + h - 110 - y) / 44)))) { drawText(l, tx, y, 32, "left", "#ffffff"); y += 44; }
  if (f.trailer) drawText(`▶ ${f.trailer}`, tx, y0 + h - 70, 30, "left", "#a8e6ff");
  drawText(t({ es: "Toca para cerrar", en: "Tap to close" }), x0 + W - 50, y0 + h - 30, 26, "right", "#8f86a8");
}
const cine = (() => {
  // The way there has no cinema of its own: there is only one in this story.
  const NO_CINEMA = LANES.map((l) => (l.name !== "buildings" ? l : { ...l, next: (r, n, row) => { const x = l.next(r, n, row); return x.kind === "cinema" ? { ...x, kind: "shop" } : x; } }));
  const CX = 2600, END = CX + 1360; // the facade starts at CX; he can walk up to its doors
  const facade = { kind: "cinemaKino", w: 1500, h: 620 }, facadeDark = { ...facade, lit: false };
  const clerk = { kind: "claudia", w: 120, h: 130 }, clerkBlink = { ...clerk, blink: true };
  const box = dialogue({ speed: 45, lines: 2, margin: 30, fit: view, toLogical,
    style: { font: "bold 42px sans-serif", nameFont: "bold 34px sans-serif", nameColor: "#ffc53d", background: "rgba(24,20,40,0.95)", accent: "#ffc53d", padding: 28 }, choiceStyle: style });
  const CLAUDIA = "ClaudIA", KINO = "Kino", ROLLO = "Rollo", STATIC = t({ es: "¿La Estática?", en: "The Static?" });
  let sim, floor, street, traffic, car, films, lines, posters, seen, stage, active, said, rollo, darkT, missing, clock, detail = -1;
  const plugins = () => globalThis.kino?.plugins;

  async function posterBitmaps(url) { // the real poster, shrunk to the pixel grid: the wall's size and the sign's
    const im = new Image(); im.src = await imageUrl({ remote: url, maxBytes: 800000 }); await im.decode();
    const at = (w, h) => { const c = new OffscreenCanvas(Math.round(w * view.art), Math.round(h * view.art)), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, c.width, c.height); return c.transferToImageBitmap(); };
    return { img: at(POSTER.w, POSTER.h), big: at(BIG_POSTER.w, BIG_POSTER.h) };
  }
  async function load() {
    const p = plugins();
    if (!p) { films = await loadCartelera({ call: () => Promise.reject(new Error("old Kino")) }); return; }
    const absent = new Set(), REPO = { claudia: "xuper-plugin/kino-plugin-claudia", imdb: "kinotvapp/kino-plugin-imdb-api" };
    const doors = { call: (alias, call, arg) => p.call(alias, call, arg).catch((e) => { if (e?.code === "provider_missing") absent.add(alias); throw e; }) };
    films = (await loadCartelera(doors, SLOTS.length)).slice(0, SLOTS.length);
    missing = [...absent].map((a) => REPO[a]);
    posters = films.map((f, n) => ({ thing: { kind: "fakePoster", w: POSTER.w, h: POSTER.h, n, title: f.title }, img: null }));
    films.forEach((f, i) => { if (f.poster) posterBitmaps(f.poster).then((b) => Object.assign(posters[i], b), () => {}); });
    lines = await comments(p, films); // one ask for all of them, while he walks there
  }

  async function boxOffice() {
    stage = "booth";
    await box.say(CLAUDIA, t({ es: "Bienvenido al Cine Kino. Soy ClaudIA. ¿Ya viste la cartelera?", en: "Welcome to Cine Kino. I'm ClaudIA. Seen today's films?" }));
    for (;;) {
      const i = await box.choose(CLAUDIA, t({ es: "¿Qué te doy?", en: "What can I get you?" }), [t({ es: "Recomiéndame una", en: "Recommend one" }), t({ es: "Un boleto, por favor", en: "A ticket, please" })]);
      if (i !== 0) break;
      await box.ask(CLAUDIA, async () => {
        const rec = await recommend(plugins() || { call: () => Promise.reject(new Error("none")) }, films);
        return rec.index === null ? rec.line : `«${films[rec.index].title}». ${rec.line}`;
      }).then((text) => text && box.say(CLAUDIA, text), () => box.say(CLAUDIA, t({ es: "Hoy todas valen la pena.", en: "They're all worth it today." })));
    }
    await box.say(CLAUDIA, t({ es: "Aquí tienes. Sala 1. Y oye, si la pantalla se pone gris, no es parte de la película.", en: "Here you go. Screen 1. And hey, if the screen goes grey, that's not part of the film." }));
    await box.say(KINO, t({ es: "¿Cómo que gris?", en: "What do you mean, grey?" }));
    await box.say(CLAUDIA, t({ es: "Nada, nada. ¡Disfruta la función!", en: "Nothing, nothing. Enjoy the show!" }));
    stage = "dark"; darkT = 0;
    rollo = { x: Math.min(END - 200, sim.player.x + 300), y: -200, vy: 0, landed: false };
  }
  async function chosen() {
    stage = "talk";
    const say = (who, es, en) => box.say(who, t({ es, en }));
    await say(ROLLO, "¡Auch! Cien años de cine y nadie me enseñó a aterrizar.", "Ouch! A hundred years of cinema and nobody taught me how to land.");
    await say(KINO, "¡Una cinta que habla!", "A talking film reel!");
    await say(ROLLO, "Un televisor que camina. Estamos a mano.", "A walking TV set. We're even.");
    await say(ROLLO, "Escucha bien, Kino: has sido elegido.", "Listen carefully, Kino: you have been chosen.");
    await say(KINO, "¿Yo? Yo solo venía por las palomitas.", "Me? I only came for the popcorn.");
    await say(ROLLO, "La Estática se está comiendo las películas. Primero los colores, luego las voces y al final nadie las recuerda.", "The Static is eating the films. First the colours, then the voices, and in the end nobody remembers them.");
    await say(STATIC, "Shhh. Pronto todo será silencio.", "Shhh. Soon all will be silence.");
    await say(ROLLO, "Solo alguien con pantalla puede entrar a una película. Y solo alguien con antenas puede volver.", "Only someone with a screen can enter a film. And only someone with antennas can come back.");
    await say(KINO, "¿Y si me da miedo?", "What if I get scared?");
    await say(ROLLO, "Perfecto. Los valientes de verdad siempre tienen un poco.", "Perfect. The truly brave always are, a little.");
    const i = await box.choose(KINO, "...", [t({ es: "¡Vamos!", en: "Let's go!" }), t({ es: "¿Y las palomitas?", en: "And the popcorn?" })]);
    if (i === 1) await say(ROLLO, "Si salvas el cine, te invito el balde grande.", "Save the cinema and the big bucket is on me.");
    await say(ROLLO, "Primera película: «Regreso al Martes». ¡Salta a la pantalla!", "First film: «Back to Tuesday». Jump into the screen!");
    stage = "gone";
    manager.switch("play", null, { type: "fade", duration: 600 });
  }

  return {
    enter() {
      box.close(); prevJump = true; anim.landT = 0; clock = 0; detail = -1;
      films = null; posters = []; lines = []; seen = new Set(); said = new Set(); stage = "walk"; active = -1; rollo = null; missing = [];
      street = createStreet(21, NO_CINEMA); traffic = createTraffic(21); car = null;
      const w = world({ cell: 1024 });
      floor = w.add({ x: -3000, y: FLOOR, w: 6000, h: 188, collider: box_({ w: 6000, h: 188 }), solid: true, group: "solid", collidesWith: ["player"] });
      sim = createSim({ world: w, minX: 0, width: END, height: H, objects: [{ type: "spawn", x: 120, y: FLOOR - 96, w: 96, h: 96 }] }, { viewW: view.viewW });
      said.add("start");
      load().catch(() => {});
    },
    resume() { prevJump = true; },
    /** Back from Kino's install sheet: the plugins it may have installed are asked again. */
    refresh() { if (missing.length) load().catch(() => {}); },
    update(dt) {
      clock += dt;
      floor.x = sim.player.x - 3000;
      advance(sim, dt, BIG, box.open || detail >= 0 || stage !== "walk" && stage !== "reel");
      box.update(dt);
      car = traffic.step(dt, sim.cam.x, view.viewW);
      const p = sim.player, cx = p.x + p.w / 2;
      active = SLOTS.findIndex((s) => cx > CX + s.x - 10 && cx < CX + s.x + POSTER.w + 10);
      if (active >= 0 && films && active < films.length) seen.add(active); else active = -1;
      if (stage === "walk" && cx > CX + BOOTH.x + 20) {
        if (seen.size) boxOffice().catch(() => {}); else said.add("look");
      }
      if (stage === "dark") {
        darkT += dt;
        if (darkT > 1200) { rollo.vy += 2600 * dt / 1000; rollo.y += rollo.vy * dt / 1000; }
        if (rollo.y >= FLOOR - 100) { rollo.y = FLOOR - 100; stage = "reel"; }
      }
      if (stage === "reel" && Math.abs(cx - rollo.x - 45) < 80) chosen().catch(() => {});
    },
    draw() {
      const cam = snap(sim.cam.x), dark = stage === "dark" || stage === "reel" || stage === "talk" || stage === "gone";
      drawSky();
      LANES.forEach((lane, i) => {
        if (lane.name === "kerb") return; // a clean pavement in front of the cinema
        if (lane.factor !== 1 || lane.name === "ground") { drawLane(street, i, cam); return; }
        const x0 = cam;
        for (const o of street.visible(i, x0 - AHEAD, Math.min(x0 + view.viewW + AHEAD, CX - 60))) if (o.x + o.w < CX - 40 && o.x < x0 + view.viewW && o.x + o.w > x0) blit(o, o.x - x0, o.y);
        if (lane.name === "buildings") {
          blit(dark ? facadeDark : facade, CX - cam, 618 - facade.h);
          SLOTS.forEach((s, n) => {
            const x = CX + s.x - cam, y = 618 - facade.h + s.y;
            if (!films) { ctx.fillStyle = "#2c2430"; ctx.fillRect(snap(x), snap(y), POSTER.w, POSTER.h); return; }
            if (n >= films.length) return;
            if (dark) ctx.filter = "grayscale(1) brightness(0.6)";
            if (posters[n].img) ctx.drawImage(posters[n].img, snap(x), snap(y), POSTER.w, POSTER.h); else blit(posters[n].thing, x, y);
            ctx.filter = "none";
            if (n === active && !dark) { ctx.strokeStyle = "#ffe27a"; ctx.lineWidth = 2 / view.art; ctx.strokeRect(snap(x - 6), snap(y - 6), POSTER.w + 12, POSTER.h + 12); }
          });
          const blinkNow = clock % 3800 > 3650;
          if (!dark) blit(blinkNow ? clerkBlink : clerk, CX + BOOTH.x + 35 - cam, 618 - facade.h + 370);
        }
      });
      if (car) blit(car, car.x - cam, car.y - (Math.floor(car.x / 90) % 2) / view.art);
      if (dark) { ctx.fillStyle = `rgba(8,6,20,${Math.min(0.55, darkT / 1500)})`; ctx.fillRect(0, 0, view.viewW + 4, H); }
      ctx.save(); ctx.translate(-cam, 0); drawHero(sim, BIG); ctx.restore();
      if (rollo && thing.rollo) blit(thing.rollo, rollo.x - cam, rollo.y + (stage === "reel" ? Math.round(Math.sin(clock / 300) * 6) : 0));
      const p = sim.player, head = p.y - 150;
      if (stage === "walk" && clock < 3500) bubble(t({ es: "¡Noche de cine! Hoy no me la pierdo.", en: "Movie night! I won't miss it." }), p.x + p.w / 2 - cam, head);
      if (stage === "walk" && said.has("look") && !seen.size) bubble(t({ es: "ClaudIA: ¡Mira la cartelera primero!", en: "ClaudIA: Look at today's films first!" }), CX + BOOTH.x + 95 - cam, 618 - facade.h + 330);
      if (active >= 0 && stage === "walk" && detail < 0) {
        const f = films[active], info = [f.year, f.imdbRating ? `IMDb ★ ${f.imdbRating.toFixed(1)}` : f.rating ? `★ ${f.rating.toFixed(1)}` : null, f.director].filter(Boolean).join(" · ");
        const x = view.viewW / 2, w = Math.min(view.viewW - 120, 1300);
        ctx.fillStyle = INK; ctx.fillRect(snap(x - w / 2 - 4), snap(36), snap(w + 8), snap(f.tmdb ? 214 : 160));
        ctx.fillStyle = "rgba(36,28,56,0.96)"; ctx.fillRect(snap(x - w / 2), snap(40), snap(w), snap(f.tmdb ? 206 : 152));
        drawText(f.title, x, 96, 48, "center", "#ffc53d");
        if (info) drawText(info, x, 146, 32, "center");
        drawText(lines[active] ? `«${lines[active]}»` : "…", x, 192, 30, "center", "#f9c6e0");
        if (f.tmdb) drawText(`▶ ${t({ es: "Toca aquí para saber más", en: "Tap here to learn more" })}`, x, 234, 28, "center", "#a8e6ff");
      }
      if (missing.length && stage === "walk") drawText(t({ es: "Toca aquí para instalar ", en: "Tap here to install " }) + (missing[0].includes("claudia") ? "ClaudIA" : "API KIMDb"), view.viewW / 2, H - 40, 30, "center", "#ffc53d");
      if (detail >= 0) drawDetail(films[detail], posters[detail]);
      box.draw(ctx, view.viewW, H);
      if (!box.open && detail < 0) drawTouch(ts);
    },
    input(e) {
      if (box.open) { box.handle(e); return; }
      if (detail >= 0) { if (e.type === "tap" || (e.type === "down" && (e.key === "ok" || e.key === "b"))) detail = -1; return; } // any tap closes the sign
      if (e.type !== "tap") return pauseKey(e);
      const q = toLogical(e.x, e.y);
      if (active >= 0 && films[active].tmdb && q.y < 260) detail = active;
      else if (missing.length && q.y > H - 90 && Math.abs(q.x - view.viewW / 2) < 400) kino.app.go({ installPlugin: { repo: missing[0] } }).catch(() => {});
    },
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
    enter() { sim?.dispose(); sim = createSim(map, { viewW: view.viewW }); prevJump = false; endT = 0; pops = []; clock = 0; anim.landT = 0; },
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
        blit(b.content === "brick" ? thing.brick : b.used ? thing.blockUsed : thing.blockItem, b.x, b.y - bump);
      }
      const coin = COINS[Math.floor(clock / 110) % COINS.length];
      for (const k of sim.coinList) if (!k.got && vis(k)) blit(coin, k.x, k.y);
      for (const o of pops) { ctx.globalAlpha = 1 - o.t / 450; blit(coin, o.x - 32, o.y - 40 - o.t * 0.35); ctx.globalAlpha = 1; }
      for (const e of sim.enemies) if (!e.dead && vis(e)) blit(e.flat > 0 ? thing.enemyFlat : thing.enemy, e.x + e.w / 2 - 48, e.y + e.h - 96);
      if (sim.goal) blit(thing.goal, sim.goal.x, sim.goal.y);
      drawHero(sim);
      fx.draw(ctx);
      ctx.restore();
      // HUD: lives, coins, time
      const L = pad("left"), base = pad("top") + 30;
      blit(thing.life, L, base - 48);
      drawText(`× ${sim.lives}`, L + 70, base + 6, 44);
      blit(COINS[0], L + 190, base - 48);
      drawText(`× ${sim.coins}`, L + 256, base + 6, 44);
      drawText(fmtTime(sim.timeMs), view.viewW / 2, base + 6, 44, "center");
      drawTouch(ts);
    },
    input: pauseKey,
  };
})();

manager.add("title", title); manager.add("walk", walk); manager.add("cine", cine); manager.add("play", play); manager.add("pause", pause); manager.add("over", gameOver); manager.add("win", win);
manager.switch("title");
kino.input.on((e) => manager.input(e)); // input() above listens to kino.input itself for held keys
P.onDown((q) => { const b = PAUSE(); if (Math.hypot(q.x - b.x, q.y - b.y) <= b.r * 1.4) openPause(); });
kino.app.onResume?.(() => { if (manager.current === "cine") cine.refresh(); });
loop({ update: (dt) => { manager.update(dt); keys.endFrame(); }, draw() {
  frame++; spare = 1;
  uiCtx.setTransform(1, 0, 0, 1, 0, 0); uiCtx.clearRect(0, 0, ui.width, ui.height);
  manager.draw(ctx);
  for (const o of painted) if (o.seen !== frame) drop(o); // out of sight: painted again if it comes back
} });
