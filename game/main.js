// Kinoverse: a side-scrolling platformer for the phone, landscape only, with on-screen touch buttons.
// The rules live in sim.mjs (pure, tested in Node); this file loads the assets and draws, plays sounds and reads touch/keys.
import { box, box as box_, dialogue, imageUrl, input, loadAssets, loadTiled, loop, particles, pointers, menu, button, label, panel, records, scenes, skin, t, kinoTheme, world } from "./kit/index.mjs";
import { INK, pen } from "./pixel-pen.mjs";
import { LEVEL_ART } from "./level-art.mjs";
import { PEDS } from "./peds-art.mjs";
import { groundRuns, pedPatches, pedX } from "./ped-walk.mjs";
import * as NPCS from "./npcs-art.mjs";
import { claudiaPose, enemyPose, estaticaPose, npcPose, pedPose, rolloPose, recolor, NPC_LOOKS } from "./npc-sprite.mjs";
import { BOOTH, CINE, POSTER, SLOTS } from "./cine-art.mjs";
import { CHARACTERS } from "./characters-art.mjs";
import { MATON_CELL, MATON_CODES, MATON_FRAMES, MATON_PALETTE } from "./maton-art.mjs";
import { decodeFrame, matonPose } from "./maton-sprite.mjs";
import { KINO54_CELL, KINO54_CODES, KINO54_FRAMES, KINO54_PALETTE, KINO72_CELL, KINO72_CODES, KINO72_FRAMES, KINO72_PALETTE } from "./kino-art.mjs";
import { kinoPose } from "./kino-sprite.mjs";
import { POSTERS } from "./posters-art.mjs";
import { TRAPS_ART } from "./traps-art.mjs";
import { DOOR_SIGN, DVD_COVER, POSTER_TEXT, SHELF_BAND, SHELF_SLOTS, TITLE_ART, TV_KNOBS, TV_SCREEN } from "./title-art.mjs";
import { LEVELS, checkLevel, introCard, levelStates, loadProgress, nextPack, recordLines, saveProgress, say } from "./levels.mjs";
import { FACTS, heardLines, loadCharlas, OWN, rememberHeard, speaker } from "./charlas.mjs";
import { loadHomage } from "./homage.mjs";
import { comments, loadCartelera, recommend } from "./cartelera.mjs";
import { smoke } from "./smoke.mjs";
import { postfx } from "./kit/postfx.mjs";
import { SONGS, ONE_UP, renderSong } from "./music.mjs";
import { KINDS, paintSky } from "./street-art.mjs";
import { createStreet, createTraffic, FLOOR, LANES, rng } from "./street.mjs";
import { padDir } from "./pad.mjs";
import { rate, betterRank } from "./rating.mjs";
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
  // The page's own box, not the whole screen: on a phone with a camera cut-out the page can be narrower than kino.device says.
  const cssW = Math.min(d.width, globalThis.innerWidth || d.width), cssH = Math.min(d.height, globalThis.innerHeight || d.height);
  const dpr = d.dpr || 1, devW = Math.round(cssW * dpr), devH = Math.round(cssH * dpr);
  const block = Math.max(1, Math.round(devH / ROWS));
  canvas.width = Math.ceil(devW / block); canvas.height = Math.round(devH / block);
  Object.assign(view, { dpr, block, scale: devH / H, art: canvas.height / H, viewW: devW / (devH / H) });
  ui.width = devW; ui.height = devH; Object.assign(ui.style, { width: cssW + "px", height: cssH + "px" });
  Object.assign(canvas.style, { position: "absolute", left: "0px", top: "0px", width: (canvas.width * block) / dpr + "px", height: cssH + "px", imageRendering: "pixelated" });
  ctx.setTransform(view.art, 0, 0, view.art, 0, 0);
  ctx.imageSmoothingEnabled = false;
};
applyDevice(kino.device);
kino.device.onChange?.(applyDevice);
globalThis.addEventListener?.("resize", () => applyDevice(kino.device));
/** A logical coordinate on the pixel grid. */
const snap = (v) => Math.round(v * view.art) / view.art;
const toLogical = (x, y) => ({ x: (x * view.dpr) / view.scale, y: (y * view.dpr) / view.scale });

// Night lights for the films (WebGL, opt-in): a dark ambient with up to 8 coloured lights, bloom on what shines, a vignette.
// The canvas is small, so uploading it each frame is cheap. Without WebGL it is a no-op and the plain canvas shows.
const glow = postfx(canvas, { effects: ["lights", "bloom", "vignette"], layout: { get scale() { return view.art; } }, bloom: { threshold: 0.82, intensity: 0.55, radius: 2 }, vignette: { strength: 0.35 } });
if (glow.canvas) glow.canvas.style.imageRendering = "pixelated";

// --- Painting: every thing is painted once, pixel by pixel, into a bitmap, and let go when a frame goes by without it ---
const ART = { ...KINDS, ...LEVEL_ART, ...CINE, ...CHARACTERS, ...POSTERS, ...TITLE_ART, ...TRAPS_ART };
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
const thing = Object.fromEntries(Object.entries({ ...LEVEL_ART, ...CHARACTERS, ...POSTERS, ...TRAPS_ART }).map(([kind, { w, h }]) => [kind, { kind, w, h }]));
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
/** The powers he has earned (kino.storage, this device): { rewind: true } after film 1. */
const powers = await kino.storage.get("salta.powers").then((v) => JSON.parse(v || "{}"), () => ({}));
let map = null; // the map of the level being played (see loadLevel)
const assets = await loadAssets({
  images: { mascot: "sprites/player-title.png" },
  sounds: Object.fromEntries(["jump", "coin", "stomp", "bump", "break", "hurt", "win", "over"].map((n) => [n, `audio/${n}.ogg`])),
});
const img = assets.images, sound = assets.sound;
// Pixel art as code: one art per size (BIG in the town/cinema, SMALL in the level) and the Matón; each frame gets its canvas on first use.
const BIG = { cell: KINO72_CELL, codes: KINO72_CODES, palette: KINO72_PALETTE, frames: KINO72_FRAMES, cache: new Map() };
const SMALL = { cell: KINO54_CELL, codes: KINO54_CODES, palette: KINO54_PALETTE, frames: KINO54_FRAMES, cache: new Map() };
const MATON = { cell: MATON_CELL, codes: MATON_CODES, palette: MATON_PALETTE, frames: MATON_FRAMES, cache: new Map() };
const keys = input();
// Music: composed in code (game/music.mjs), rendered once to PCM and looped straight in Web Audio like the effects. Not an
// <audio> element: playing one makes the WebView take the audio focus from the game, Kino tells the page "loss" and the
// music pauses for good. Rendered after the first frames so start-up is not held up; muted with the TV knob, paused with the app.
const RATE = 22050, MUSIC_VOL = 0.3, songs = {}, tuneData = { ...SONGS }, ac = sound.ac; // tuneData: name -> song; a level adds its own when it loads
sound.onMute = () => { if (sound.master) sound.master.gain.value = sound.muted ? 0 : 1; };
sound.onMute();
const renderTune = (name) => {
  if (songs[name] || !ac?.createBuffer || !tuneData[name]) return;
  const pcm = renderSong(tuneData[name], RATE), buf = ac.createBuffer(1, pcm.length, RATE);
  buf.getChannelData(0).set(pcm); songs[name] = buf;
};
let tune = null; // { name, src, gain }
const playTune = (name, ms) => {
  const now = ac.currentTime, end = now + ms / 1000;
  if (tune) { const g = tune.gain.gain; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, end); tune.src.stop(end + 0.05); }
  const src = ac.createBufferSource(), gain = ac.createGain();
  src.buffer = songs[name]; src.loop = true; src.connect(gain); gain.connect(sound.master || ac.destination);
  gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(MUSIC_VOL, end);
  src.start(); tune = { name, src, gain };
};
const SCENE_TUNE = { get play() { return active?.level.id ?? null; }, pause: null, over: null, win: "results" }; // null: keep what is playing
let tunesReady = false;
setTimeout(() => { try { renderTune("sala"); } catch { /* no music on this device */ } setTimeout(() => { for (const name of Object.keys(tuneData)) try { renderTune(name); } catch { /* idem */ } tunesReady = true; }, 400); }, 600);
// Kino's WebView lets audio start on its own, so the sofa's song plays from the first second. A browser that wants a gesture
// keeps the context suspended until one: every touch or key resumes it.
const wake = () => { ac?.resume?.(); setTimeout(followTune, 0); };
const followTune = () => {
  if (!tunesReady || !ac) return;
  const want = manager.current in SCENE_TUNE ? SCENE_TUNE[manager.current] : "sala";
  if (want && songs[want] && tune?.name !== want) { ac.resume?.(); try { playTune(want, 1200); } catch { /* no music */ } }
  else if (tune) try { applyStatic(); } catch { /* no static sound */ }
};
// After every touch (bubbling, so the scene has already reacted): start or switch the track while the gesture counts.
addEventListener("pointerup", wake);
// Synth voices for what has no recorded sound: talk blips (a pitch per speaker) and the Static's hiss, which also lowers the music.
const blip = (hz) => {
  if (!ac?.createOscillator || sound.muted || ac.state !== "running") return;
  const now = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = "square"; o.frequency.value = hz * (0.95 + Math.random() * 0.1);
  g.gain.setValueAtTime(0.05, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
  o.connect(g); g.connect(sound.sfx || ac.destination); o.start(now); o.stop(now + 0.06);
};
// The extra-life jingle: ONE_UP rendered once to a buffer, played over the effects.
let oneUpBuf = null;
const oneUp = () => {
  if (!ac?.createBuffer || sound.muted || ac.state !== "running") return;
  if (!oneUpBuf) { const pcm = renderSong(ONE_UP, RATE); oneUpBuf = ac.createBuffer(1, pcm.length, RATE); oneUpBuf.getChannelData(0).set(pcm); }
  const src = ac.createBufferSource(); src.buffer = oneUpBuf; src.connect(sound.sfx || ac.destination); src.start();
};
const LOW_VOICES = /est[aá]tica|static|mat[oó]n|bully/i;
const pitchOf = (who = "") => LOW_VOICES.test(who) ? 170 : 420 + ([...who].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 8) * 60;
let hiss = null, hissLevel = 0, musicDuck = 1; // the play scene sets both every update; followTune applies them
const applyStatic = () => {
  if (!ac?.createBuffer) return;
  if (!hiss && hissLevel > 0) {
    const buf = ac.createBuffer(1, RATE, RATE), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), gain = ac.createGain();
    src.buffer = buf; src.loop = true; bp.type = "bandpass"; bp.frequency.value = 1800; bp.Q.value = 0.6; gain.gain.value = 0;
    src.connect(bp); bp.connect(gain); gain.connect(sound.master || ac.destination); src.start();
    hiss = gain;
  }
  const now = ac.currentTime, playing = manager.current === "play";
  hiss?.gain.setTargetAtTime(playing ? hissLevel : 0, now, 0.25);
  tune?.gain.gain.setTargetAtTime(MUSIC_VOL * (playing ? musicDuck : 1), now, 0.3);
};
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
const inset = (side) => ((kino.device.safeArea?.[side] || 0) * view.dpr) / view.scale; // notch, rounded corners, gesture bar (Kino's safeArea)
const pad = (side) => 48 + inset(side);

// --- Touch controls: the thumb is hit-tested by position every frame, so it can slide left <-> right without lifting ---
const BTN = () => {
  const L = pad("left"), R = view.viewW - pad("right");
  return {
    left: { x: L + 90, y: H - 130, r: 90, label: "◀" }, right: { x: L + 300, y: H - 130, r: 90, label: "▶" },
    jump: { x: R - 110, y: H - 140, r: 110, label: t({ es: "Saltar", en: "Jump" }) },
    ...(manager.current === "play" ? { rewind: { x: R - 330, y: H - 120, r: 86, label: "" } } : {}), // shortcut: only level teaches Rewind; when a level teaches another power, gate this on the level's power
  };
};
const P = pointers({ target: canvas, toLogical });
const PAUSE = () => ({ x: view.viewW - pad("right") - 30, y: pad("top") + 20, r: 50 });
const touchOn = () => !["keyboard", "gamepad", "remote"].includes(keys.source);
P.onDown((q) => { if (q.type !== "mouse") keys.touched(q); });
let padPrev = 0;
const touchState = () => {
  const out = { left: false, right: false, jump: false, rewind: false }, b = BTN();
  padPrev = padDir([...P.map.values()], b, padPrev, view.viewW); out.left = padPrev < 0; out.right = padPrev > 0;
  for (const q of P.map.values()) {
    if (!q.pressed) continue;
    let name = null, bestD = Infinity;
    for (const [k, c] of Object.entries(b)) {
      if (k === "left" || k === "right") continue; const d = Math.hypot(q.x - c.x, q.y - c.y); if (d <= c.r * 1.3 && d < bestD) { bestD = d; name = k; } }
    if (name) out[name] = true;
  }
  return out;
};
let charges = 0, tradeBtn = false, tradeOk = false; // the rewind charges the touch button shows; past the rewindStop it is the "+1 vida" button (tradeOk: a charge to spend and room for a life). Set by the film being played
let pulse = 0; // ms left of the pulse on the +1 button (the level asks for it with S.pulse)
let healCan = null; // a reused offscreen where the grey copy is masked to the un-healed zone
const drawTouch = (s) => {
  if (!touchOn()) return;
  ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 6;
  for (const [k, c] of Object.entries(BTN())) {
    const a = s[k] ? 0.7 : 0.38;
    ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = a * 0.4; ctx.fill();
    ctx.globalAlpha = 0.9;
    if (k === "rewind") { // the remote's own pixel button, and its charges as little lights under it
      if (pulse > 0) { const u = (Date.now() % 500) / 500; ctx.globalAlpha = 1 - u; ctx.strokeStyle = "#ffc53d"; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(c.x, c.y, c.r * (1 + 0.5 * u), 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 6; ctx.globalAlpha = 0.9; }
      if (tradeBtn) { ctx.globalAlpha = tradeOk ? 1 : 0.4; ensure(thing.photo); ctx.drawImage(thing.photo.img, c.x - 52, c.y - 56, 56, 67); ctx.fillStyle = "#ffc53d"; ctx.font = "bold 40px sans-serif"; ctx.fillText("+1", c.x + 30, c.y - 24); ctx.globalAlpha = 1; }
      else { ctx.globalAlpha = charges > 0 ? 1 : 0.4; blit(thing.rewindIcon, c.x - 48, c.y - 56); ctx.globalAlpha = 1; }
      for (let i = 0; i < 3; i++) blit(i < charges ? thing.chargePip : thing.chargePipOff, c.x - 50 + i * 36, c.y + 44);
      ctx.fillStyle = "#fff"; continue;
    }
    ctx.font = `bold ${k === "left" || k === "right" ? 56 : 48}px sans-serif`; ctx.fillText(c.label, c.x, c.y);
  }
  const p = PAUSE();
  ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillRect(p.x - 16, p.y - 20, 10, 40); ctx.fillRect(p.x + 6, p.y - 20, 10, 40);
  ctx.restore();
};

let prevJump = false, ts = {}, runKick = false; // runKick: he just broke into a run (read by the play scene)
const runs = autoRun();
/** This frame's player input, from the touch buttons, the keyboard or a gamepad. */
function read(dt) {
  ts = touchState();
  const h = (...k) => k.some((x) => keys.held(x)), jumpHeld = ts.jump || h("a", "up", "ok"), left = ts.left || h("left"), right = ts.right || h("right");
  const inp = { left, right, run: runs(right - left, dt), jumpHeld, jumpPressed: jumpHeld && !prevJump };
  if (runs.started) runKick = true;
  prevJump = jumpHeld;
  return inp;
}

// --- Player drawing: pixel art from kino-art.mjs (one per size, drawn pixel for pixel, mirrored when he looks left); the pose comes from kinoPose ---
const WALK_STRIDE = 32, RUN_STRIDE = 38; // logical units per cycle frame
const anim = { phase: 0, idleT: 0, landT: 0, deadT: 0, wasGrounded: true, vyBefore: 0 };
const running = (p) => Math.abs(p.vx) > TUNING.walkMax + 40;
/** Steps the sim and the animation clocks; `art` is the one he is drawn with (bigger means longer strides). */
function advance(sim, dt, art = SMALL, frozen = false) {
  anim.idleT += dt; sim.viewW = view.viewW;
  const vyBefore = sim.player.vy, lives = sim.lives, events = sim.step(frozen ? {} : read(dt), dt), p = sim.player;
  if (p.grounded && !anim.wasGrounded && vyBefore > 400) anim.landT = 130;
  anim.wasGrounded = p.grounded; anim.landT = sim.lives < lives ? 0 : Math.max(0, anim.landT - dt);
  anim.deadT = sim.state === "dying" ? anim.deadT + dt : 0;
  anim.phase = p.grounded ? anim.phase + (Math.abs(p.vx) * dt) / 1000 / ((running(p) ? RUN_STRIDE : WALK_STRIDE) * art.cell.w / SMALL.cell.w) : 0;
  return events;
}
/** One small canvas per pixel-art frame, built the first time it is drawn. */
function artFrame(art, name) {
  let c = art.cache.get(name);
  if (!c) {
    const { w, h } = art.cell, px = decodeFrame(art, name), rgb = art.palette.map((x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)));
    c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"), im = g.createImageData(w, h);
    px.forEach((v, i) => { if (v) im.data.set([...rgb[v - 1], 255], i * 4); });
    g.putImageData(im, 0, 0); art.cache.set(name, c);
  }
  return c;
}
const matonFrame = (name) => artFrame(MATON, name);
const npcArt = (P) => ({ cell: NPCS[P + "_CELL"], codes: NPCS[P + "_CODES"], palette: NPCS[P + "_PALETTE"], frames: NPCS[P + "_FRAMES"], cache: new Map() });
const NPC = Object.fromEntries(["VENDOR", "MAILMAN", "FLYER", "CLAUDIA", "ROLLO", "ENEMY", "ESTATICA", "PED0", "PED1", "PED2", "PED3", "PED4", "PED5"].map((P) => [P, npcArt(P)]));
// Clothing variants: same cell/codes/frames, recoloured palette, own frame cache. Look 0 is the original art.
const LOOK_ARTS = Object.fromEntries(Object.entries(NPC_LOOKS).map(([P, rules]) => [P, rules.map((r) => (r ? { ...NPC[P], palette: recolor(NPC[P].palette, r), cache: new Map() } : NPC[P]))]));
const lookOf = (P, n) => LOOK_ARTS[P][n % LOOK_ARTS[P].length];
let PED_PATCHES = []; // where the townsfolk may walk: street ground between the holes (set when the play scene enters a map)
const patchesOf = (m) => pedPatches(groundRuns((x) => m.world.at(x, 680).some((o) => o.solid && o.group === "solid"), 0, m.width), 0, m.width);
/** The townsfolk of the street behind Kino, each stuck in the same walk; tint(x) is the canvas filter for the one at x (a level may grey them). */
let newsboyX = null; // where the newsboy (PED2, the boy with the cap) is on the street this frame, if on screen
function drawPeds(cx, cy, W, clock, tint) {
  newsboyX = null;
  const py = 674 - cy;
  for (const s of PED_PATCHES) if (s.b > cx - 150 && s.a < cx + W + 150) {
    const qi = s.k % PEDS.length, q = PEDS[qi], px = lookOf("PED" + q.v, qi), pw = px.cell.w / view.art;
    const { x: wx, dir } = pedX(s, (q.ph + s.k * 0.618) % 1, clock, pw), sx = wx - cx;
    ctx.filter = tint(wx); if (q.v === 2) newsboyX = wx + pw / 2;
    drawNpc(px, pedPose(clock + q.ph * 1000), sx + pw / 2, py, dir < 0);
  }
  ctx.filter = "none";
}
/** Rollo, centred on the middle of the 90 x 90 box that starts at (x, y). */
function drawRollo(x, y, flip, talking, clock) {
  const k = 1 / view.art, c = NPC.ROLLO.cell;
  drawNpc(NPC.ROLLO, rolloPose(clock, talking), x + 45, y + 45 - c.h * k / 2 + (c.feet + 1) * k, flip);
}
/** A frame of an NPC's art (it faces right) with its soles on `ground` and its middle on `x`; mirrored when `flip`. */
function drawNpc(art, name, x, ground, flip = false) {
  const f = artFrame(art, name), k = 1 / view.art;
  ctx.save(); ctx.translate(snap(x), 0); if (flip) ctx.scale(-1, 1);
  ctx.drawImage(f, -f.width / 2 * k, snap(ground) - (art.cell.feet + 1) * k, f.width * k, f.height * k); ctx.restore();
}
function drawHero(sim, art = SMALL) {
  const p = sim.player, dead = sim.state === "dying";
  const f = artFrame(art, kinoPose({ dead, deadMs: anim.deadT, grounded: p.grounded, vy: p.vy, skid: p.skid, speed: Math.abs(p.vx), running: running(p), phase: anim.phase, idleMs: anim.idleT, landMs: anim.landT })), k = 1 / view.art;
  ctx.save(); ctx.translate(snap(p.x + p.w / 2), 0); if (p.facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(f, -f.width / 2 * k, snap(p.y + p.h) - (art.cell.feet + 1) * k, f.width * k, f.height * k); ctx.restore();
}

// --- Title: a living room at night. Kino, seen from behind, watches an old TV, and the room is the menu: the TV's screen plays
// (its dial changes channel: Play, Go to the cinema; the other knob mutes), the poster on the wall goes for a walk, the door
// leaves, and the video-store shelf holds the films this person watched in Kino (the library, read after their first tap).
const title = (() => {
  const DW = 2200; // the room is composed this wide and painted smaller, pixel-crisp, when the screen is narrower
  const at = { room: [0, 0], shelf: [580, 20], poster: [1110, 10], door: [1940, 24], plant: [20, 520], lamp: [540, 240], cat: [860, 790], kino: [810, 506], sofa: [700, 540], tv: [1240, 240] };
  const piece = (kind, more = {}) => ({ kind, w: TITLE_ART[kind].w, h: TITLE_ART[kind].h, ...more });
  const room = { kind: "livingRoom", w: DW, h: 864 }, P = { shelf: piece("shelf"), poster: piece("posterWalk"), door: piece("door"), plant: piece("plant"), lamp: piece("floorLamp"), cat: piece("cat"), kino: piece("kinoSit"), kino2: piece("kinoSit2"), kino3: piece("kinoSit3"), sofa: piece("sofaSide"), lampOff: piece("floorLampOff"), tv: piece("tvSet"), logo: piece("logo"), dvd: piece("dvdCase"), blank: piece("dvdCaseBlank") };
  const statics = [1, 2, 3, 4].map((seed) => ({ kind: "staticCover", w: 240, h: 360, seed }));
  const CHANNELS = [{ es: "Jugar", en: "Play", go: "films" }, { es: "Ir al cine", en: "Go to the cinema", go: "cine" }];
  let lampOn = true, k = 1, ox = 0, oy = 0, ch = 0, noise = 0, clock = 0, top = null, shelf = [], asked = false, note = null;
  const cache = new Map(); // painted pieces for this size
  const layout = () => { k = Math.min(1, view.viewW / DW); ox = (view.viewW - DW * k) / 2; oy = H - 864 * k; };
  /** A piece at design coordinates, painted at this screen's scale (crisp pixels, never stretched). */
  function put(o, x, y, w = o.w, h = o.h) {
    const key = `${view.art * k}`;
    let c = cache.get(o);
    if (c?.key !== key) { c = { key, img: paint(Math.ceil(w * view.art * k), Math.ceil(h * view.art * k), (g) => ART[o.kind].paint(pen(g, view.art * k), o)) }; cache.set(o, c); }
    ctx.drawImage(c.img, snap(ox + x * k), snap(oy + y * k), c.img.width / view.art, c.img.height / view.art);
  }
  const sx = (x) => ox + x * k, sy = (y) => oy + y * k;
  const inRect = (q, x, y, w, h) => q.x >= sx(x) && q.x <= sx(x + w) && q.y >= sy(y) && q.y <= sy(y + h);
  async function loadShelf(list) {
    shelf = (Array.isArray(list) ? list : []).slice(0, 10).map((f) => ({ title: typeof f?.title === "string" ? f.title : "", poster: f?.poster, img: null })).filter((f) => f.title);
    for (const f of shelf) if (typeof f.poster === "string" && /^https:\/\/image\.tmdb\.org\/t\/p\/w\d+\/[\w-]+\.(jpg|png)$/.test(f.poster)) {
      imageUrl({ remote: f.poster, maxBytes: 200000 }).then(async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = new OffscreenCanvas(Math.round(DVD_COVER.w * view.art * k), Math.round(DVD_COVER.h * view.art * k)), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, c.width, c.height); f.img = c.transferToImageBitmap(); }).catch(() => {});
    }
  }
  function go(i) {
    const c = CHANNELS[i];
    manager.switch(c.go, null, { type: "fade", duration: 300 });
  }
  const zap = (d) => { ch = (ch + d + CHANNELS.length) % CHANNELS.length; noise = 260; sound.play("bump"); };
  return {
    enter() {
      top = null; best.top().then((l) => { top = l[0] ?? null; });
      kino.storage.get("salta.shelf").then((v) => loadShelf(JSON.parse(v || "[]")), () => {});
    },
    update(dt) { clock += dt; noise = Math.max(0, noise - dt); if (note) { note.t -= dt; if (note.t <= 0) note = null; } },
    draw() {
      layout();
      ctx.fillStyle = "#171230"; ctx.fillRect(0, 0, view.viewW + 4, H); // the ceiling above the room, when it is painted smaller
      ctx.fillStyle = "#2b2150"; ctx.fillRect(0, snap(oy - 14), view.viewW + 4, 14);
      put(room, 0, 0);
      put(P.shelf, ...at.shelf);
      SHELF_SLOTS.forEach((sl, i) => {
        const x = at.shelf[0] + sl.x, y = at.shelf[1] + sl.y, f = shelf[i];
        if (!f) return put(P.blank, x, y);
        put(P.dvd, x, y);
        if (f.img) ctx.drawImage(f.img, snap(sx(x + DVD_COVER.x)), snap(sy(y + DVD_COVER.y)), f.img.width / view.art, f.img.height / view.art);
        else { ctx.font = "bold 16px sans-serif"; drawText(f.title.slice(0, 10), sx(x + 40), sy(y + 66), 15 * k, "center", "#ffe9b8"); }
      });
      drawText(t({ es: "TU COLECCIÓN", en: "YOUR COLLECTION" }), sx(at.shelf[0] + SHELF_BAND.x + SHELF_BAND.w / 2), sy(at.shelf[1] + SHELF_BAND.y + 30), 30 * k, "center", "#fff4fb");
      put(P.poster, ...at.poster);
      drawText(t({ es: "Pasear", en: "Take a walk" }), sx(at.poster[0] + POSTER_TEXT.x + POSTER_TEXT.w / 2), sy(at.poster[1] + POSTER_TEXT.y + 36), 34 * k, "center", "#ffe9b8");
      put(P.door, ...at.door);
      drawText(t({ es: "SALIR", en: "EXIT" }), sx(at.door[0] + DOOR_SIGN.x + DOOR_SIGN.w / 2), sy(at.door[1] + DOOR_SIGN.y + 30), 30 * k, "center", "#fff4f0");
      put(P.plant, ...at.plant); put(lampOn ? P.lamp : P.lampOff, ...at.lamp); put(P.cat, ...at.cat);
      put(P.sofa, ...at.sofa); put(clock % 3100 > 2950 ? P.kino3 : clock % 2600 > 2300 ? P.kino2 : P.kino, ...at.kino); // he blinks, his antennas twitch
      if (!lampOn) { ctx.fillStyle = "rgba(6,5,22,0.45)"; ctx.fillRect(0, 0, view.viewW + 4, H); } // lamp off: only the TV lights the room
      put(P.tv, ...at.tv);
      // The TV's screen: the channel, or a burst of static while it changes.
      const scr = { x: at.tv[0] + TV_SCREEN.x, y: at.tv[1] + TV_SCREEN.y, w: TV_SCREEN.w, h: TV_SCREEN.h }, cxs = sx(scr.x + scr.w / 2);
      if (noise > 0) { const st = statics[Math.floor(clock / 60) % statics.length]; ctx.save(); ctx.beginPath(); ctx.rect(snap(sx(scr.x)), snap(sy(scr.y)), scr.w * k, scr.h * k); ctx.clip(); put(st, scr.x, scr.y, 240, 360); put(st, scr.x + 230, scr.y, 240, 360); ctx.restore(); }
      else {
        drawText(`CH ${ch + 1}`, sx(scr.x + 24), sy(scr.y + 40), 26 * k, "left", "#7cff9a");
        if (ch === 0) {
          put(P.logo, scr.x + 20, scr.y + 50);
          if (Math.floor(clock / 500) % 2 === 0) drawText(t({ es: "▶  JUGAR", en: "▶  PLAY" }), cxs, sy(scr.y + 250), 54 * k, "center", "#ffffff");
          if (top !== null) { const rr = decodeScore(top); drawText(`${t({ es: "Mejor", en: "Best" })}: ${rr.coins} ${t({ es: "latas", en: "reels" })} · ${fmtTime(rr.timeMs)}`, cxs, sy(scr.y + 310), 24 * k, "center", "#cfc8e0"); }
        } else {
          drawText(t({ es: "EL CINE", en: "THE CINEMA" }), cxs, sy(scr.y + 120), 56 * k, "center", "#ffc53d");
          drawText(t({ es: "La cartelera de hoy, con ClaudIA", en: "Today's films, with ClaudIA" }), cxs, sy(scr.y + 180), 28 * k, "center", "#ffffff");
          if (Math.floor(clock / 500) % 2 === 0) drawText(t({ es: "▶  ENTRAR", en: "▶  GO IN" }), cxs, sy(scr.y + 260), 48 * k, "center", "#ffffff");
        }
        ctx.fillStyle = "rgba(0,0,0,0.18)"; for (let y = 0; y < scr.h; y += 8) ctx.fillRect(snap(sx(scr.x)), snap(sy(scr.y + y)), scr.w * k, 1 / view.art); // scanlines
      }
      drawText(t({ es: "Toca la pantalla del televisor · la perilla cambia de canal", en: "Tap the TV screen · the dial changes channel" }), view.viewW / 2, H - 16, 24, "center", "#8f86a8");
      if (note) bubble(note.text, note.x, note.y);
      // The TV lights the room, and Kino's back.
      glow.lights.clear(); glow.set("lights", { ambient: lampOn ? 0.5 : 0.3 });
      glow.lights.add({ x: cxs, y: sy(scr.y + scr.h / 2), radius: 900 * k, color: noise > 0 ? "#dddddd" : "#9fc4ff", intensity: 1.1 });
      if (lampOn) glow.lights.add({ x: sx(at.lamp[0] + 75), y: sy(at.lamp[1] + 40), radius: 420 * k, color: "#ffcf7a", intensity: 1 });
      glow.lights.add({ x: sx(at.door[0] + 200), y: sy(at.door[1] + 400), radius: 360 * k, color: "#ffd98a", intensity: 0.9 });
      glow.lights.add({ x: sx(at.shelf[0] + 260), y: sy(at.shelf[1] + 30), radius: 380 * k, color: "#ff7ad9", intensity: 0.6 });
    },
    input(e) {
      if (e.type === "swipe" && (e.dir === "left" || e.dir === "right")) return zap(e.dir === "left" ? 1 : -1);
      if (e.type === "down") { if (e.key === "left") zap(-1); else if (e.key === "right") zap(1); else if (e.key === "ok") go(ch); return; }
      if (e.type !== "tap") return;
      const q = toLogical(e.x, e.y);
      // The first tap is the person's own press: now Kino lets the game read what they watched, for the shelf.
      if (!asked) { asked = true; kino.script.call("shelf", {}).then((list) => { if (Array.isArray(list)) { loadShelf(list); kino.storage.set("salta.shelf", JSON.stringify(list.map(({ title, poster }) => ({ title, poster })))).catch(() => {}); } }, () => {}); }
      const [tx, ty] = at.tv, scr = TV_SCREEN;
      if (inRect(q, tx + scr.x, ty + scr.y, scr.w, scr.h)) return go(ch);
      if (TV_KNOBS[0] && Math.hypot(q.x - sx(tx + TV_KNOBS[0].x), q.y - sy(ty + TV_KNOBS[0].y)) < 70 * k) return zap(1);
      if (TV_KNOBS[1] && Math.hypot(q.x - sx(tx + TV_KNOBS[1].x), q.y - sy(ty + TV_KNOBS[1].y)) < 70 * k) { sound.setMuted(!sound.muted); note = { text: sound.muted ? t({ es: "🔇 Sin sonido", en: "🔇 Sound off" }) : t({ es: "🔊 Con sonido", en: "🔊 Sound on" }), x: sx(tx + 600), y: sy(ty + 330), t: 1500 }; return; }
      if (inRect(q, ...at.poster, P.poster.w, P.poster.h)) return manager.switch("walk", null, { type: "fade", duration: 300 });
      if (inRect(q, at.lamp[0] - 40, at.lamp[1] - 20, P.lamp.w + 80, P.lamp.h + 20)) { lampOn = !lampOn; sound.play("bump"); return; } // anywhere on the lamp: click
      if (inRect(q, ...at.door, P.door.w, P.door.h)) return kino.app.exit();
      SHELF_SLOTS.forEach((sl, i) => {
        if (!inRect(q, at.shelf[0] + sl.x, at.shelf[1] + sl.y, sl.w, sl.h)) return;
        const f = shelf[i];
        note = { text: f ? `«${f.title}»` : t({ es: "Aquí van las películas que ves en Kino", en: "The films you watch in Kino go here" }), x: sx(at.shelf[0] + sl.x + 40), y: sy(at.shelf[1] + sl.y), t: 3000 };
        if (f) comments(globalThis.kino?.plugins || { call: () => Promise.reject(new Error("none")) }, [{ title: f.title }]).then(([line]) => { if (note?.text.startsWith(`«${f.title}»`)) note = { ...note, text: `«${f.title}» ${line}`, t: 5000 }; }, () => {});
      });
    },
  };
})();

/** A choice in a dialogue as a little cinema sign, like the box below it: lit (gold rim, chasing bulbs, a pointer that sways
 * just outside its left edge) when it has the focus, dim otherwise. Painted once per size and state; the bulbs move. */
const chips = new Map();
const choiceSign = (lit) => ({ w: 1, h: 1, draw(c2, x, y, w, h) {
  const key = `${Math.round(w)}x${Math.round(h)}@${view.art}:${lit}`;
  let b = chips.get(key);
  if (!b) {
    b = paint(Math.ceil(w * view.art), Math.ceil(h * view.art), (c) => {
      const p = pen(c, view.art), RED = lit ? "#b4323f" : "#6e2a33";
      p.volume(p.box(0, 0, w, h, RED, 10), RED, 3);
      p.box(12, 12, w - 24, h - 24, lit ? "#ffc53d" : "#8a6a3a", 5, 0);
      const v = p.box(16, 16, w - 32, h - 32, lit ? "#2a1532" : "#1c1022", 4, 3);
      p.rows(v, (a, z, py, j) => { if (j < 2) p.rect(a, py, z - a, 1, lit ? "#4a2a52" : "#2e1a34"); }); // velvet sheen
    });
    chips.set(key, b);
  }
  c2.drawImage(b, snap(x), snap(y), b.width / view.art, b.height / view.art);
  if (!lit) return;
  const ak = `arrow@${view.art}`; let a = chips.get(ak);
  if (!a) { a = paint(Math.ceil(30 * view.art), Math.ceil(40 * view.art), (c) => pen(c, view.art).poly([[2, 2], [2, 38], [28, 20]], "#ffc53d", 4)); chips.set(ak, a); }
  c2.drawImage(a, snap(x - 40 + Math.round(Math.sin(performance.now() / 180) * 4)), snap(y + h / 2 - 20), a.width / view.art, a.height / view.art);
  const step = 40, bulb = 3 / view.art, tick = Math.floor(performance.now() / 220), n = Math.max(1, Math.floor((w - 24) / step));
  for (let i = 0; i <= n; i++) {
    const bx = x + 12 + i * ((w - 24) / n);
    for (const [by, k] of [[y + 6, i], [y + h - 6, n * 2 - i]]) { c2.fillStyle = (k + tick) % 3 ? "#ffe27a" : "#7a4a2a"; c2.fillRect(snap(bx) - bulb / 2, snap(by) - bulb / 2, bulb, bulb); }
  }
} });
const CHOICE = { ...style, padding: 36, focusRing: false, color: "#e8d9c0", focused: { color: "#ffc53d" }, skin: skin({ normal: choiceSign(false), focused: choiceSign(true), pressed: choiceSign(true) }) };

// --- Pause (an overlay on the scene whose name it gets) ---
const pause = (() => {
  let scene = null;
  const m = menu({ fit: view, style, onBack: () => manager.pop() });
  m.add(panel([
    label(t({ es: "Pausa", en: "Paused" })),
    button(t({ es: "Continuar", en: "Continue" }), () => manager.pop()),
    button(t({ es: "Reiniciar", en: "Restart" }), () => manager.switch(scene, null, { type: "fade", duration: 250 })),
    button(t({ es: "Volver al sofá", en: "Back to the sofa" }), () => manager.switch("title", null, { type: "fade", duration: 250 })),
    button(t({ es: "Salir", en: "Exit" }), () => kino.app.exit()),
  ]));
  return { enter(name) { scene = name; }, update: (dt) => m.update(dt), draw() { ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, 0, view.viewW, H); m.draw(ctx, view.viewW, H); }, input: (e) => m.handle(e) };
})();

// --- Game over / win: a result and one button back to the title ---
const ending = (heading, lines) => {
  let data = null;
  const m = menu({ fit: view, style, anchor: "bottom", onBack: () => manager.switch("title") });
  m.add(button(t({ es: "Continuar", en: "Continue" }), () => manager.switch("films", null, { type: "fade", duration: 250 }), { style: CHOICE }));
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
// With charges left, the first button trades one for a life and goes back to the same play scene (data = the sim that ended).
const gameOver = (() => {
  let sim = null;
  const back = () => manager.switch("films", null, { type: "fade", duration: 250 });
  const plain = menu({ fit: view, style, anchor: "bottom", onBack: () => manager.switch("title") });
  plain.add(button(t({ es: "Continuar", en: "Continue" }), back, { style: CHOICE }));
  const trade = menu({ fit: view, style, anchor: "bottom", onBack: () => manager.switch("title") });
  const swap = button("", () => {
    if (!sim.reviveWithCharge()) return;
    try { kino.haptics?.vibrate?.(30, { strength: 0.4 })?.catch?.(() => {}); } catch {}
    oneUp(); manager.switch("play", { revive: sim }, { type: "fade", duration: 250 });
  }, { style: CHOICE });
  trade.add(swap);
  trade.add(button(t({ es: "Continuar", en: "Continue" }), back, { style: CHOICE }));
  let m = plain, hinted = false, hint = false; // the hint under the title: only the first time the trade is offered
  return {
    enter(d) {
      sim = d; m = sim?.rewind.charges > 0 ? trade : plain; hint = m === trade && !hinted; if (hint) hinted = true;
      swap.text = t({ es: `Canjear una carga por una vida (te quedan ${sim?.rewind.charges})`, en: `Trade a charge for a life (${sim?.rewind.charges} left)` });
      trade.focus(swap); // the trade is the default choice
    },
    update: (dt) => m.update(dt),
    draw() { drawBackdrop(); ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(0, 0, view.viewW, H); drawText(t({ es: "Fin del juego", en: "Game over" }), view.viewW / 2, 250, 100, "center"); if (hint) drawText(t({ es: "¡Aún tienes cargas! Cámbialas por vidas y sigue.", en: "You still have charges! Trade them for lives and go on." }), view.viewW / 2, 330, 40, "center", "#ffc53d"); m.draw(ctx, view.viewW, H); },
    input: (e) => m.handle(e),
  };
})();
// The win screen: the level's statistics appear row by row, then the rank lands as a stamp.
const RANK_COLOR = { S: "#ffc53d", A: "#9fc8ff", B: "#6fd08c", C: "#ff9a3d", D: "#9a9aa8" };
const ROW_MS = 250, COUNT_MS = 450, STAMP_MS = 450;
const win = (() => {
  let data = null, clock = 0, shown = 0, stamped = false;
  const m = menu({ fit: view, style, anchor: "bottom", onBack: () => manager.switch("title") });
  m.add(button(t({ es: "Continuar", en: "Continue" }), () => manager.switch("films", { after: active?.level.id }, { type: "fade", duration: 250 }), { style: CHOICE }));
  const rows = () => {
    const s = data.stats;
    return [
      [t({ es: "Tiempo", en: "Time" }), s.timeMs, fmtTime], [t({ es: "Latas", en: "Reels" }), s.reelsBest, (v) => `${v}/${s.reelsTotal}`],
      [t({ es: "Cintas", en: "Tapes" }), s.frames, (v) => `${v}/${s.framesTotal}`], [t({ es: "Monstruos", en: "Monsters" }), s.stomps, (v) => `${v}/${s.enemiesTotal}`],
      [t({ es: "Caídas", en: "Falls" }), s.falls], [t({ es: "Golpes", en: "Hits" }), s.hits], [t({ es: "Vidas perdidas", en: "Lives lost" }), s.livesLost],
      [t({ es: "Rebobinados", en: "Rewinds" }), s.rewinds], [t({ es: "Vidas extra", en: "Extra lives" }), s.livesFound, (v) => `${v}/${s.livesTotal}`],
    ];
  };
  return {
    enter(d) { data = d; clock = 0; shown = 0; stamped = false; },
    update(dt) {
      clock += dt * 1000; m.update(dt);
      const n = Math.min(rows().length, Math.floor(clock / ROW_MS) + 1);
      while (shown < n) { blip(520 + shown * 45); shown++; } // a soft tick per row
      if (!stamped && clock >= rows().length * ROW_MS + 400) {
        stamped = true; sound.play("win");
        try { kino.haptics?.vibrate?.([0, 40, 60, 40], { strength: 0.6 })?.catch?.(() => {}); } catch {}
      }
    },
    draw() {
      drawBackdrop(); ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(0, 0, view.viewW, H);
      const W = Math.min(view.viewW - 80, 1100), x0 = (view.viewW - W) / 2, y0 = 130, h = 560;
      drawText(t({ es: "¡Lo lograste!", en: "You made it!" }), view.viewW / 2, 100, 72, "center");
      drawBoard(x0, y0, W, h);
      rows().forEach(([label, v, f = String], i) => {
        const k = (clock - i * ROW_MS) / COUNT_MS; if (k < 0) return;
        const u = Math.min(1, k), y = y0 + 110 + i * 48;
        drawText(label, x0 + 80, y, 34, "left", "#ffe9b8"); drawText(f(Math.round(v * (1 - (1 - u) ** 3))), x0 + 560, y, 34, "right");
      });
      const T0 = rows().length * ROW_MS + 400, u = (clock - T0) / STAMP_MS;
      if (u >= 0) {
        const e = Math.min(1, u), sc = 1 + 2.2 * (1 - e) ** 2, rot = -0.2 + 0.5 * (1 - e) ** 2, cx = x0 + W - 260, cy = y0 + 230;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha = Math.min(1, e * 2);
        drawText(data.res.rank, 0, 90, 260, "center", RANK_COLOR[data.res.rank]);
        ctx.restore();
        if (e >= 1) {
          drawText(`${data.res.score}/100`, cx, cy + 150, 36, "center", "#ffe9b8");
          if (data.record) drawText(t({ es: "¡Nuevo récord!", en: "New best!" }), cx, cy + 200, 40, "center", "#ffc53d");
        }
      }
      m.draw(ctx, view.viewW, H);
    },
    input: (e) => m.handle(e),
  };
})();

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

// --- The Kinoverse's listings: the level selector. A cinema wall of film posters; a film fills with colour while it downloads ---
const films = (() => {
  const GAP = 380, FW = 280, FH = 400, TOP = 168;
  const statics = [1, 2, 3, 4].map((seed) => ({ kind: "staticCover", w: 240, h: 360, seed }));
  let list = levelStates(LEVELS, [], {}), sel = 0, pos = 0, clock = 0, progress = {}, off = null, wall = null, teaser = null;
  const packs = () => globalThis.kino?.packs, asked = new Set();
  async function refresh() {
    progress = await loadProgress(kino.storage);
    list = levelStates(LEVELS, await (packs()?.list?.() ?? Promise.resolve([])).catch(() => []), progress);
    const id = nextPack(list); // the next film comes down by itself, once per session (a failed one shows the button again)
    if (id && !asked.has(id)) { asked.add(id); packs()?.download(id, { background: true }).catch(() => {}); }
  }
  function act(l) {
    if (l.state === "ready" || l.state === "saved") {
      // Film 1 starts at the cinema the first time (the story), then straight in. Every film runs in the same play scene, with its own level module.
      loadLevel(l).then((lv) => { active = lv; manager.switch(l.id === "martes" && !progress.martes?.introSeen ? "cine" : "play", null, { type: "fade", duration: 300 }); }, () => {});
    } else if (l.state === "download") packs()?.download(l.pack, { background: true }).catch(() => {});
    else if (l.state === "downloading") packs()?.cancel(l.pack).catch(() => {});
  }
  const blitAt = (o, x, y) => blit(o, x, y);
  function drawPoster(l, x, focused) {
    const fx = x - FW / 2, fy = TOP + (focused ? 0 : 26), px = fx + 20, py = fy + 20, art = thing[l.poster] || { kind: "fakePoster", w: 240, h: 360, n: 0, title: say(l.title) };
    blitAt(thing.posterFrame, fx, fy);
    if (l.state === "soon") blitAt(statics[Math.floor(clock / 110) % statics.length], px, py);
    else if (l.state === "download") { ctx.filter = "grayscale(1) brightness(0.65)"; blitAt(art, px, py); ctx.filter = "none"; }
    else if (l.state === "downloading") { // grey static above, colour rising from the bottom as the bytes arrive
      blitAt(statics[Math.floor(clock / 110) % statics.length], px, py);
      ctx.save(); ctx.beginPath(); ctx.rect(snap(px), snap(py + 360 * (1 - l.progress)), 240, 360 * l.progress + 1); ctx.clip(); blitAt(art, px, py); ctx.restore();
    } else blitAt(art, px, py);
    ctx.font = "bold 26px sans-serif";
    const lines = wrapLines(say(l.title), 220).slice(0, 2);
    lines.forEach((ln, i) => drawText(ln, x, py + 322 - (lines.length - 1) * 16 + i * 32, 26, "center", l.state === "soon" ? "#9a96a8" : "#ffe9b8"));
    if (l.state === "soon") drawText(t({ es: "PRÓXIMAMENTE", en: "COMING SOON" }), x, py + 160, 34, "center", "#ffffff");
    if (l.state === "saved" && thing.stampSaved) blitAt(thing.stampSaved, fx + FW - 190, fy + 40);
    if (l.state === "saved" && l.record?.bestRank) { // the rank seal: dark disc, gold ring, a little tilted
      const r = focused ? 35 : 28;
      ctx.save(); ctx.translate(snap(fx + FW - 46), snap(fy + 250)); ctx.rotate(0.21); // under the "¡SALVADA!" stamp, not on it
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = "#17101f"; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = "#ffc53d"; ctx.stroke();
      drawText(l.record.bestRank, 0, r * 0.38, r * 1.15, "center", RANK_COLOR[l.record.bestRank] ?? "#fff");
      ctx.restore();
    }
    if (!focused) { ctx.fillStyle = "rgba(10,6,16,0.45)"; ctx.fillRect(snap(fx), snap(fy), FW, FH); }
  }
  return {
    enter(d) {
      sel = Math.min(sel, list.length - 1); pos = sel;
      // Back from a finished film: the next one is teased (Rollo hints at it and its poster glows), if it has a teaser line.
      const i = LEVELS.findIndex((l) => l.id === d?.after) + 1, next = i > 0 ? LEVELS[i] : null;
      teaser = next?.teaser ? { i, text: next.teaser, at: clock } : null; refresh().catch(() => {}); off?.(); off = packs()?.on?.(() => refresh().catch(() => {})) ?? null; },
    exit() { off?.(); off = null; },
    update(dt) {
      clock += dt; pos += (sel - pos) * Math.min(1, dt / 110);
      if (teaser && !teaser.moved && clock - teaser.at > 700) { teaser.moved = true; sel = teaser.i; blip(660); }
      if (teaser && clock - teaser.at > 6500) teaser = null;
    },
    draw() {
      const W = view.viewW, cx = W / 2;
      if (wall?.width !== canvas.width || wall.height !== canvas.height) wall = paint(canvas.width, canvas.height, (c) => {
        const p = pen(c, view.art), w = W + 4, red = "#4a1f2a";
        p.bricks(p.box(0, 0, w, H, red, 0, 0), red); p.shadow(0, 0, w, 30, red);
        p.box(0, 772, w, 92, "#8c1d2c", 0, 0); p.box(0, 772, w, 8, "#5e1220", 0, 0); // the carpet
      });
      ctx.drawImage(wall, 0, 0, wall.width / view.art, wall.height / view.art);
      drawBoard(cx - 540, 18, 1080, 128);
      if (!(teaser?.moved && Math.round(pos) === teaser.i)) drawText(t({ es: "CARTELERA DEL KINOVERSE", en: "KINOVERSE: NOW SHOWING" }), cx, 98, 52, "center", "#ffc53d"); // Rollo's teaser takes the sign's place
      drawBoard(pad("left"), 30, 300, 100); drawText(t({ es: "◀ Volver al sofá", en: "◀ Back to the sofa" }), pad("left") + 150, 92, 30, "center", "#ffffff");
      list.forEach((l, i) => { const d = i - pos; if (Math.abs(d) <= 2.6 && Math.round(pos) !== i) drawPoster(l, cx + d * GAP, false); });
      const cur = list[Math.round(pos)];
      if (cur) drawPoster(cur, cx + (Math.round(pos) - pos) * GAP, true);
      if (teaser?.moved && Math.round(pos) === teaser.i) { // the teased poster glows, and Rollo hints at it
        const x = cx + (Math.round(pos) - pos) * GAP, a = 0.5 + 0.5 * Math.sin((clock - teaser.at) / 180);
        ctx.save(); ctx.globalAlpha = 0.4 + 0.6 * a; ctx.lineWidth = 10; ctx.strokeStyle = "#ffc53d"; ctx.strokeRect(snap(x - FW / 2 - 6), snap(TOP - 6), FW + 12, FH + 12); ctx.restore();
        bubble(`Rollo: ${say(teaser.text)}`, x, TOP + 4);
      }
      // The film in front: what it is, its power, the player's record, and what the button does.
      const l = list[sel], y0 = TOP + FH + 34;
      drawText(say(l.blurb), cx, y0 + 10, 34, "center", "#ffffff");
      const got = l.state === "saved", icon = thing[l.power];
      if (icon) blitAt(icon, cx - 300, y0 + 28);
      drawText(`${got ? t({ es: "Poder ganado", en: "Power earned" }) : t({ es: "Te enseñará", en: "Teaches you" })}: ${say(l.powerName)}`, cx - 210, y0 + 76, 32, "left", got ? "#ffc53d" : "#cfc8e0");
      if (l.record) {
        const rl = recordLines(l.record, l.frames, fmtTime);
        if (got) { // finished: "Completada ✓" in gold, then grade and time on the same row, tapes and reels below
          const a = t({ es: "Completada ✓", en: "Completed ✓" }), b = rl.top ? `  ·  ${t(rl.top)}` : "";
          ctx.font = "bold 26px sans-serif"; const wa = ctx.measureText(a).width; ctx.font = "26px sans-serif"; const wb = ctx.measureText(b).width, x0 = cx - (wa + wb) / 2;
          drawText(a, x0, y0 + 112, 26, "left", "#ffc53d"); drawText(b, x0 + wa, y0 + 112, 26, "left", "#ffe9b8");
          drawText(t(rl.bottom), cx, y0 + 142, 24, "center", "#ffe9b8");
        } else drawText(t(rl.bottom), cx, y0 + 126, 28, "center", "#ffe9b8");
      }
      const label = { ready: t({ es: "▶  Jugar", en: "▶  Play" }), saved: t({ es: "▶  Jugar otra vez", en: "▶  Play again" }),
        download: `${t({ es: "Descargar", en: "Download" })}${l.bytes ? ` · ${Math.max(1, Math.round(l.bytes / 1e6))} MB` : ""}`,
        downloading: `${t({ es: "Descargando", en: "Downloading" })} ${Math.round(l.progress * 100)} % · ${t({ es: "toca para cancelar", en: "tap to cancel" })}`,
        soon: t({ es: "Próximamente", en: "Coming soon" }) }[l.state];
      drawBoard(cx - 300, y0 + 150, 600, 110);
      drawText(label, cx, y0 + 216, 40, "center", l.state === "soon" ? "#9a96a8" : "#ffffff");
      if (sel > 0) drawText("◀", cx - 420, y0 + 236, 80, "center", "#ffc53d"); // beside the button, clear of the posters
      if (sel < list.length - 1) drawText("▶", cx + 420, y0 + 236, 80, "center", "#ffc53d");
    },
    input(e) {
      if (e.type === "tap" || e.type === "down" || e.type === "swipe") teaser = null; // the player's own move ends the teaser
      const go = (d) => { sel = Math.max(0, Math.min(list.length - 1, sel + d)); };
      if (e.type === "swipe") return e.dir === "left" ? go(1) : e.dir === "right" ? go(-1) : undefined;
      if (e.type === "down") { if (e.key === "left") go(-1); else if (e.key === "right") go(1); else if (e.key === "ok") act(list[sel]); else if (e.key === "b") manager.switch("title", null, { type: "fade", duration: 250 }); return; }
      if (e.type !== "tap") return;
      const q = toLogical(e.x, e.y), W = view.viewW;
      if (q.x < pad("left") + 300 && q.y < 140) return manager.switch("title", null, { type: "fade", duration: 250 });
      if (q.x < W / 2 - FW / 2 - 20) go(-1); else if (q.x > W / 2 + FW / 2 + 20) go(1); else act(list[sel]);
    },
  };
})();

// --- Act 1, the cinema: today's films from ClaudIA and API KIMDb (cartelera.mjs), ClaudIA at the box office, and Rollo ---
/** A speech bubble in whole pixels: text over a dark rounded box, its tail pointing down at (x, y). */
function bubble(text, x, y, maxW = Math.min(view.viewW - 60, 1500)) {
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
/** A cinema sign: a red frame with chasing bulbs around a velvet panel. The board is painted once per size; the bulbs move. */
const boards = new Map();
function drawBoard(x, y, w, h) {
  const key = `${Math.round(w)}x${Math.round(h)}@${view.art}`;
  let b = boards.get(key);
  if (!b) {
    b = paint(Math.ceil(w * view.art), Math.ceil(h * view.art), (c) => {
      const p = pen(c, view.art), RED = "#b4323f";
      p.volume(p.box(0, 0, w, h, RED, 14), RED, 3);
      p.box(26, 26, w - 52, h - 52, "#ffc53d", 6, 0);
      const s = p.box(32, 32, w - 64, h - 64, "#2a1532", 4, 4);
      p.rows(s, (a, z, py, j) => { if (j < 2) p.rect(a, py, z - a, 1, "#4a2a52"); else for (let i = a + ((j >> 1) % 2); i < z; i += 4) p.rect(i, py, 1, 1, "#22102a"); }); // velvet
    });
    boards.set(key, b);
  }
  ctx.drawImage(b, snap(x), snap(y), b.width / view.art, b.height / view.art);
  const step = 44, bulb = 3 / view.art, tick = Math.floor(performance.now() / 220), dot = (bx, by, i) => {
    ctx.fillStyle = (i + tick) % 3 ? "#ffe27a" : "#7a4a2a"; ctx.fillRect(snap(bx) - bulb / 2, snap(by) - bulb / 2, bulb, bulb);
  };
  const nx = Math.floor((w - 30) / step), ny = Math.floor((h - 30) / step);
  for (let i = 0; i <= nx; i++) { const bx = x + 15 + i * ((w - 30) / nx); dot(bx, y + 13, i); dot(bx, y + h - 13, nx * 2 - i); }
  for (let i = 1; i < ny; i++) { const by = y + 15 + i * ((h - 30) / ny); dot(x + 13, by, nx * 3 + ny - i); dot(x + w - 13, by, nx + i); }
}
/** The dialogue box sits on a cinema sign: the kit draws only its text. */
const BOX = { h: 260, margin: 30 };
const boxStyle = { font: "bold 42px sans-serif", nameFont: "bold 34px sans-serif", nameColor: "#ffc53d", background: "rgba(0,0,0,0)", accent: "#ffc53d", padding: 50 };
const boardUnder = (box) => { if (box.open) drawBoard(BOX.margin, H - BOX.h - BOX.margin, view.viewW - 2 * BOX.margin, BOX.h); };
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
  drawBoard(x0, y0, W, h);
  const pw = BIG_POSTER.w, ph = BIG_POSTER.h, px = x0 + 70, py = y0 + (h - ph) / 2;
  if (poster?.big) ctx.drawImage(poster.big, snap(px), snap(py), pw, ph); else if (poster) blit({ ...poster.thing, kind: "fakePoster" }, px, py);
  const tx = px + pw + 60, tw = x0 + W - tx - 70;
  let y = y0 + 110;
  ctx.font = "bold 56px sans-serif"; for (const l of wrapLines(f.title, tw).slice(0, 2)) { drawText(l, tx, y, 56, "left", "#ffc53d"); y += 64; }
  const facts = [f.year, f.runtime ? `${f.runtime} min` : null, f.genres].filter(Boolean).join(" · ");
  if (facts) { drawText(facts, tx, y, 34, "left"); y += 50; }
  const stars = [f.imdbRating ? `IMDb ★ ${f.imdbRating.toFixed(1)}` : null, f.rating ? `TMDB ★ ${f.rating.toFixed(1)}` : null].filter(Boolean).join("   ");
  if (stars) { drawText(stars, tx, y, 34, "left", "#ffe27a"); y += 50; }
  if (f.director) { drawText(t({ es: "Dirección: ", en: "Directed by " }) + f.director, tx, y, 32, "left", "#cfc8e0"); y += 56; }
  ctx.font = "bold 32px sans-serif";
  const about = f.overview ? (/[.!?…]$/.test(f.overview) ? f.overview : f.overview + "…") : t({ es: "Sin sinopsis por ahora.", en: "No synopsis yet." });
  for (const l of wrapLines(about, tw).slice(0, Math.max(1, Math.floor((y0 + h - 130 - y) / 44)))) { drawText(l, tx, y, 32, "left", "#ffffff"); y += 44; }
  if (f.trailer) drawText(`▶ ${f.trailer}`, tx, y0 + h - 90, 30, "left", "#a8e6ff");
  drawText(t({ es: "Toca para cerrar", en: "Tap to close" }), x0 + W - 70, y0 + h - 50, 26, "right", "#8f86a8");
}
const cine = (() => {
  // The way there has no cinema of its own: there is only one in this story.
  const NO_CINEMA = LANES.map((l) => (l.name !== "buildings" ? l : { ...l, next: (r, n, row) => { const x = l.next(r, n, row); return x.kind === "cinema" ? { ...x, kind: "shop" } : x; } }));
  const CX = 2600, END = CX + 1360; // the facade starts at CX; he can walk up to its doors
  const facade = { kind: "cinemaKino", w: 1500, h: 620 }, facadeDark = { ...facade, lit: false };
    const box = dialogue({ speed: 45, lines: 2, margin: BOX.margin, h: BOX.h, fit: view, toLogical, style: boxStyle, choiceStyle: CHOICE });
  const CLAUDIA = "ClaudIA", KINO = "Kino", ROLLO = "Rollo", STATIC = t({ es: "La Estática", en: "The Static" });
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
        // Right after the press (Kino lets the game read what this person watched only then): her pick is for this person.
        const tastes = await kino.script.call("tastes", {}).catch(() => null);
        const rec = await recommend(plugins() || { call: () => Promise.reject(new Error("none")) }, films, tastes);
        return rec.index === null ? rec.line : `«${films[rec.index].title}». ${rec.line}`;
      }).catch(() => box.say(CLAUDIA, t({ es: "Hoy todas valen la pena.", en: "They're all worth it today." }))); // ask() shows her answer itself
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
    await say(ROLLO, "Cada película es un universo, Kino. Y la Estática se los está comiendo uno por uno.", "Every film is a universe, Kino. And the Static is eating them one by one.");
    await say(ROLLO, "Solo alguien con pantalla puede entrar a uno. Y solo alguien con antenas puede volver.", "Only someone with a screen can enter one. And only someone with antennas can come back.");
    await say(KINO, "¿Y si me da miedo?", "What if I get scared?");
    await say(ROLLO, "Perfecto. Los valientes de verdad siempre tienen un poco.", "Perfect. The truly brave always are, a little.");
    const i = await box.choose(KINO, "…", [t({ es: "¡Vamos!", en: "Let's go!" }), t({ es: "¿Y las palomitas?", en: "And the popcorn?" })]);
    if (i === 1) await say(ROLLO, "Si salvas el cine, te invito el balde grande.", "Save the cinema and the big bucket is on me.");
    await say(ROLLO, "Primera película: «Regreso al Martes». ¡Salta a la pantalla!", "First film: «Back to Tuesday». Jump into the screen!");
    stage = "gone";
    saveProgress(kino.storage, "martes", { introSeen: true }).catch(() => {});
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
          if (!dark) { const k = 1 / view.art; drawNpc(NPC.CLAUDIA, claudiaPose(clock, { blink: blinkNow, talking: box.open && box.speaker === CLAUDIA && box.state === "typing" }), CX + BOOTH.x + 35 + 60 - cam, 618 - facade.h + 370 + (NPC.CLAUDIA.cell.feet + 1) * k); } // her 120 x 130 window spot
        }
      });
      if (car) blit(car, car.x - cam, car.y - (Math.floor(car.x / 90) % 2) / view.art);
      if (dark) { ctx.fillStyle = `rgba(8,6,20,${Math.min(0.55, darkT / 1500)})`; ctx.fillRect(0, 0, view.viewW + 4, H); }
      ctx.save(); ctx.translate(-cam, 0); drawHero(sim, BIG); ctx.restore();
      if (rollo) drawRollo(rollo.x - cam, rollo.y + (stage === "reel" ? Math.round(Math.sin(clock / 300) * 6) : 0), sim.player.x < rollo.x, box.open && box.speaker === ROLLO, clock);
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
      boardUnder(box); box.draw(ctx, view.viewW, H);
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

// --- Act 2: a film's level. The scene is generic: it runs the level module it is given (`active`, see loadLevel; the contract is in
// docs/superpowers/specs/2026-12-20-ficha-de-nivel-design.md). Camera, HUD, Kino, reels, frames and gate, checkpoints, lives, enemies,
// movers, townsfolk, the dialogue plumbing, death and the ending are here; the script, the town, the weather and the bosses are the level's.
// The level's hooks get `S`, the scene's state (below).
const play = (() => {
  let lvl = null, built = null; // the level being played; the one the map-derived lists below were built for
  const objs = (type) => map.objects.filter((o) => o.type === type);
  let trenches, decor, posters; // from the map: the street's trenches (columns where the ground has a hole: road works), the scenery, the wall posters
  const REELS = [thing.reel, thing.reel1, thing.reel2, thing.reel3], gates = [1, 2, 3, 4].map((seed) => ({ kind: "gate", w: 96, h: 288, seed }));
  const box = dialogue({ speed: 45, lines: 2, margin: BOX.margin, h: BOX.h, fit: view, toLogical, style: boxStyle, choiceStyle: CHOICE, onChar: (ch, i) => { if (i % 2 === 0) blip(pitchOf(box.speaker)); } });
  const ROLLO = "Rollo";
  let facts, card = null, gateNag = 0, camY = 0, boxLift = 0, sim, pops, clock, talking, said, rollo, flash, ending = false, wasGround, charlas, voices, bubbles, bubbleQ, idleT, nextWhisper, reading, prevRewind, homage = null;
  const CAM_LIFT = 170; // while the dialogue box is open, lift the scene so the speakers clear the box
  const fog = smoke({ max: 220 });
  const tell = (id) => { const c = lvl.lines.chat[id]; if (c && !said.has(id)) said.add(id), talking = talking.then(async () => { for (const [who, es, en, cue] of (typeof c === "function" ? c(S) : c)) { cue?.(S); await box.say(who, t({ es, en })); } }); return talking; };
  const showBubble = (b) => { bubbles.push(b); blip(560); setTimeout(() => blip(620), 70); };
  /** A line someone says in passing (does not stop the game), remembered so ClaudIA does not write it again next time.
   *  Only one shows at a time; the rest wait their turn so two speakers never talk at once. */
  const pass = (text, x, y, ms = 4500) => { if (!text) return; if (bubbles.some((b) => b.text === text) || bubbleQ.some((b) => b.text === text)) return; const b = { text, x, y, t: ms, rollo: !!rollo && x === rollo.x + 45 && y === rollo.y }; if (bubbles.length) bubbleQ.push(b); else showBubble(b); rememberHeard(kino.storage, [text]); };
  /** Rollo says one of the level's loose lines (lines.say[key], text or a function of `arg`). */
  const say = (key, ms, arg) => { const s = lvl.lines.say?.[key]; if (s) pass(t(typeof s === "function" ? s(arg) : s), rollo.x + 45, rollo.y, ms); };
  const finish = () => { if (!ending) { ending = true; theEnd().catch(() => {}); } };
  // What the level's hooks get: the scene's state (read-only unless a setter is shown) and its plumbing.
  const S = {
    get sim() { return sim; }, get clock() { return clock; }, get said() { return said; }, get rollo() { return rollo; }, get voices() { return voices; },
    get flash() { return flash; }, set flash(v) { flash = v; },
    box, fx, fog, tell, pass, say, finish, map: null, cx: 0, cy: 0, W: 0,
    pulse: 0, // ms the +1 button pulses (the level sets it, the scene counts it down)
    hold: null, // set by the level while something plays on its own (a finale): the world waits and the touch buttons hide
    hiss: 0, duck: 1, wind: 70, // the level's sound (the Static's hiss, how far the music steps back) and the steam's wind, read each frame
    queue: (fn) => { talking = talking.then(fn); return talking; }, // a conversation after the ones already queued
    vis: (o, m = 100) => o.x + (o.w ?? o.width ?? 0) > S.cx - m && o.x < S.cx + S.W + m,
  };
  async function pictures() { // the wall posters: the homaged film's pictures, at the size they are shown
    if (homage) return;
    homage = await loadHomage({ plugins: kino.plugins, script: kino.script }, lvl.homage, { thumbW: 96, bigW: 320, lang: (kino.device.lang || "es").slice(0, 2) }) || { pictures: [] };
    // A picture never stretched: "cover" crops it to fill w x h (the wall frames); "fit" keeps all of it inside w x h, at its own
    // shape (the reading sign), and says the size it took.
    const shrink = async (url, w, h, mode = "cover") => {
      const im = new Image(); im.src = await imageUrl({ remote: url, maxBytes: 600000 }); await im.decode();
      const ar = im.naturalWidth / im.naturalHeight || 1;
      if (mode === "fit") { if (ar > w / h) h = w / ar; else w = h * ar; }
      const c = new OffscreenCanvas(Math.round(w * view.art), Math.round(h * view.art)), g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      let sw = im.naturalWidth, sh = im.naturalHeight;
      if (mode === "cover") { if (ar > w / h) sw = sh * (w / h); else sh = sw / (w / h); }
      g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, 0, 0, c.width, c.height);
      const b = c.transferToImageBitmap(); b.lw = w; b.lh = h; return b;
    };
    for (const p of posters) { const pic = homage.pictures[p.n % Math.max(1, homage.pictures.length)]; if (pic) shrink(pic.thumb, 120, 180).then((b) => { p.img = b; p.pic = pic; }, () => {}); }
    homage.shrink = shrink;
  }
  /** The card of a first pickup (see introCard): the world waits, Rollo's talk after it waits for it to close. */
  const openCard = (c, n) => {
    const m = menu({ fit: view, style, anchor: "bottom", padding: 204, onBack: closeCard });
    m.add(button(t(c.ok ?? { es: "¡Vamos!", en: "Let's go!" }), closeCard, { style: CHOICE }));
    card = { c, m, at: clock, n };
    talking = talking.then(() => new Promise((r) => { if (card) card.done = r; else r(); }));
  };
  const closeCard = () => { const d = card?.done; card = null; prevJump = true; d?.(); };
  const onEvent = (e) => {
    const SFX = { frame: "coin", charge: "coin", bounce: "jump", rewindStart: "bump", jump: "jump", coin: "coin", stomp: "stomp", bump: "bump", break: "break", hurt: "hurt", win: "win", over: "over" };
    if (SFX[e.type]) sound.play(SFX[e.type]); // events with their own sound below (checkpoint, chase, hazards) play it there
    if (e.type === "coin") pops.push({ x: e.x, y: e.y, t: 0 });
    else if (e.type === "life" || e.type === "lifeTrade") { if (e.type === "lifeTrade") try { kino.haptics?.vibrate?.(30, { strength: 0.4 })?.catch?.(() => {}); } catch {} oneUp(); pops.push({ x: e.x, y: e.y, t: 0 }); fx.burst(e.x, e.y, { count: 14, speed: [100, 300], life: [300, 700], size: [8, 14], colors: ["#ffffff", "#ffc53d", "#9fd3c7"], gravity: 200 }); }
    else if (e.type === "frame") { fx.burst(e.x, e.y, { count: 16, speed: [120, 420], life: [400, 800], size: [10, 18], colors: ["#ffd23f", "#ffffff", "#ef4444"], gravity: 300 }); const c = introCard(lvl, e.count); if (c) openCard(c, sim.frameList.findIndex((f) => f.x + f.w / 2 === e.x) + 1 || 1); }
    else if (e.type === "gateOpen") tell("gateOpen");
    else if (e.type === "talk") { tell(e.line); if (e.line === "gate" && sim.frames < sim.framesTotal) tell("gateShut"); }
    else if (e.type === "npc") { const n = sim.npcs.find((x) => x.line === e.line); pass(voices[e.line]?.(), n.x + n.w / 2, n.y); }
    else if (e.type === "bounce") for (let i = 0; i < 5; i++) fog.puff(e.x + (i - 2) * 22, e.y, { vx: (i - 2) * 60, vy: -40, size: 9, grow: 20, life: 450, color: "#d8c8b0" });
    else if (e.type === "crumble") fx.burst(e.x ?? sim.player.x, e.y ?? sim.player.y + 88, { count: 10, speed: [80, 260], life: [300, 600], size: [8, 14], gravity: 1800, colors: ["#b8653a", "#2f8f5b", "#ef4444"], fade: false });
    else if (e.type === "checkpoint") { sound.play("coin"); fx.burst(e.x, e.y, { count: 14, speed: [100, 300], life: [300, 700], size: [8, 14], colors: ["#ffffff", "#ffc53d"], gravity: 200 }); say("checkpoint", 2500); }
    else if (e.type === "skateOn" && sim.chase && !sim.chase.done) { // the chase is armed by the skate: the line plays (the world waits), then the wall comes
      if (!said.has("skate")) tell("skate"); else say("skateAgain", 2500);
    }
    else if (e.type === "climbStart") { if (!said.has("climb")) tell("climb"); else say("climbAgain", 2500); }
    else if (e.type === "climbFail") { sound.play("hurt"); flash = 300; say("climbFail", 3000); }
    else if (e.type === "chaseStart") { sound.play("hurt"); say("chaseStart", 3500); }
    else if (e.type === "chaseSurge") { if (!said.has("surge")) { said.add("surge"); say("chaseSurge", 2500); } }
    else if (e.type === "stumble") { sound.play("bump"); if (!said.has("stumble")) { said.add("stumble"); say("stumble", 3000); } }
    else if (e.type === "chaseEnd") say("chaseEnd", 3000);
    else if (e.type === "hazardOn") sound.play(e.kind === "bolt" ? "hurt" : "bump");
    else if (e.type === "rewindStart" && e.auto && !said.has("saved")) { said.add("saved"); say("saved", 3500); }
    else if (e.type === "hurt" && e.fall && sim.rewind.charges < 1 && !said.has("fell")) { said.add("fell"); say("fell", 3500); }
    else if (e.type === "charge") say("charge", 2500, e);
    else if (e.type === "stomp") fx.burst(e.x, e.y, { count: 8, speed: [120, 320], life: [250, 450], size: [10, 18], colors: ["#fff", "#cfd8dc"], shape: "circle" });
    lvl.onEvent?.(S, e);
  };
  async function theEnd() { // the level's outro (a finale) is over: his power, the record, the result
    await lvl.outro?.(S);
    await tell("end");
    if (lvl.power && !powers[lvl.power]) { powers[lvl.power] = true; await kino.storage.set("salta.powers", JSON.stringify(powers)).catch(() => {}); }
    await tell("power");
    const stats = { ...sim.stats, reelsBest: Math.max(sim.stats.reelsBest, sim.coins) }, res = rate(stats, { parMs: lvl.parMs });
    const was = (await loadProgress(kino.storage).catch(() => ({})))[lvl.id] || {};
    const beaten = !was.saved || betterRank(res.rank, was.bestRank ?? "D") !== (was.bestRank ?? "D") || sim.timeMs < (was.bestMs ?? Infinity);
    await saveProgress(kino.storage, lvl.id, { saved: true, frames: sim.frames, reels: sim.coins, reelsTotal: sim.stats.reelsTotal, bestMs: sim.timeMs, bestRank: res.rank, bestScore: res.score }).catch(() => {});
    const place = await best.add(encodeScore(sim.coins, sim.timeMs));
    manager.switch("win", { stats, res, record: place === 1 || beaten }, { type: "fade", duration: 500 });
  }
  /** The first-pickup card: a cinema sign with the collectible big on the left, what it is and a button. */
  function drawCard() {
    const { c } = card, W = Math.min(view.viewW - 80, 1200), x0 = (view.viewW - W) / 2, y0 = 90, h = 600, big = thing["tapeBig" + card.n];
    ctx.fillStyle = "rgba(8,6,20,0.6)"; ctx.fillRect(0, 0, view.viewW + 4, H);
    drawBoard(x0, y0, W, h);
    ensure(big); blit(big, x0 + 90, y0 + 190 + Math.sin((clock - card.at) / 300) * 8); // the cassette at its card size, bobbing
    const tx = x0 + 90 + 256 + 60, tw = x0 + W - tx - 90;
    let y = y0 + 110;
    ctx.font = "bold 52px sans-serif"; for (const l of wrapLines(t(c.title), tw)) { drawText(l, tx, y, 52, "left", "#ffc53d"); y += 62; }
    y += 14; ctx.font = "bold 36px sans-serif"; for (const l of wrapLines(t(c.body), tw)) { drawText(l, tx, y, 36, "left", "#ffffff"); y += 46; }
    card.m.draw(ctx, view.viewW, H);
  }
  /** The sign with a wall poster: the picture big, what it shows, and a movie fact from Rollo. Any tap closes it. */
  function drawReading(p) {
    const W = Math.min(view.viewW - 80, 1500), x0 = (view.viewW - W) / 2, y0 = 60, h = H - 120;
    ctx.fillStyle = "rgba(8,6,20,0.6)"; ctx.fillRect(0, 0, view.viewW + 4, H);
    drawBoard(x0, y0, W, h);
    // The picture at its own shape: a still is wide, a poster tall. The text takes the rest of the sign.
    const pic = p.big || p.img, pw = pic?.lw ?? 360, ph = pic?.lh ?? 540, px = x0 + 70, py = y0 + (h - ph) / 2;
    if (pic) ctx.drawImage(pic, snap(px), snap(py), pw, ph); else blit(p.fake, px, py);
    const tx = px + pw + 60, tw = x0 + W - tx - 70;
    let y = y0 + 96;
    drawText(t({ es: "La película", en: "The film" }), tx, y, 44, "left", "#ffc53d"); y += 58;
    ctx.font = "bold 30px sans-serif";
    for (const l of wrapLines(t(lvl.synopsis), tw).slice(0, 7)) { drawText(l, tx, y, 30, "left", "#ffffff"); y += 40; }
    y += 20;
    drawText(t({ es: "Dato de cine", en: "Movie fact" }), tx, y, 44, "left", "#ffc53d"); y += 58;
    ctx.font = "bold 30px sans-serif";
    for (const l of [p.pic?.caption, p.fact].filter(Boolean).flatMap((s) => [...wrapLines(s, tw), ""]).slice(0, 4)) { if (l) drawText(l, tx, y, 30, "left", "#ffffff"); y += l ? 40 : 18; }
    drawText(t({ es: "Toca para cerrar", en: "Tap to close" }), x0 + W - 70, y0 + h - 50, 26, "right", "#8f86a8");
  }
  return {
    async enter(d) {
      if (d?.revive && sim === d.revive) { // back from the game over with a traded charge: same sim, same level state, he is already respawned
        prevJump = true; prevRewind = false; bubbles = []; bubbleQ = []; card = null; S.hold = null; S.pulse = 0; flash = 0;
        rollo.x = sim.player.x - 120; rollo.y = sim.player.y - 80;
        return;
      }
      lvl = active.level; map = active.map; S.map = map; S.pulse = 0;
      if (built !== active) { // the lists made from this map, once per level (the posters keep their pictures between games)
        built = active; homage = null;
        trenches = [];
        for (let c = 0; c < map.cols; c++) if (!map.tileAt("ground", c, 7)) { const last = trenches.at(-1); if (last && last.c1 === c - 1) last.c1 = c; else trenches.push({ c0: c, c1: c }); }
        decor = objs("decor").map((o) => ({ o, t: thing[o.properties.kind] || { kind: o.properties.kind, ...ART[o.properties.kind] } })).filter((d) => d.t?.w);
        posters = objs("poster").map((o) => ({ o, n: o.properties.n ?? 0, img: null, big: null, fake: { kind: "fakePoster", w: 120, h: 180, n: o.properties.n ?? 0, title: "?" } }));
        PED_PATCHES = patchesOf(map);
      }
      sim?.dispose(); camY = 0; boxLift = 0;
      sim = createSim(map, { viewW: view.viewW, parts: lvl.parts, powers: { rewind: true, rewindCharges: 3 } }); box.close(); // shortcut: every level so far has Rewind all through; when a level teaches another power, gate this on lvl.power
      prevJump = true; prevRewind = false; pops = []; clock = 0; anim.landT = 0; talking = Promise.resolve(); said = new Set(); flash = 0; S.hold = null;
      bubbles = []; bubbleQ = []; idleT = 0; nextWhisper = 6000; reading = null; card = null; ending = false;
      rollo = { x: sim.player.x - 120, y: sim.player.y - 80 }; wasGround = true;
      lvl.enter?.(S);
      const own = OWN(); facts = speaker(FACTS());
      charlas = own; voices = Object.fromEntries(Object.keys(own).map((k) => [k, speaker(own[k])]));
      tell("intro"); // Rollo speaks first: the town waits; meanwhile ClaudIA writes everyone's lines
      const heard = await heardLines(kino.storage);
      loadCharlas(kino.plugins || { call: () => Promise.reject(new Error("old Kino")) }, { level: lvl.name, homage: lvl.homage, heard }).then((c) => { charlas = c; voices = Object.fromEntries(Object.keys(c).map((k) => [k, speaker(c[k])])); }, () => {});
      pictures().catch(() => {});
    },
    resume() { prevJump = true; },
    update(dt) {
      clock += dt;
      if (!sim) return;
      // While someone speaks, or a poster is read, the whole town waits; a finale plays on its own.
      const rw = !!ts.rewind || keys.held("x");
      if (!box.open && !S.hold && !reading && !card) {
        if (rw && !prevRewind && (sim.rewind.allowed ? sim.useRewind() : sim.chargeToLife())) { if (sim.rewind.allowed) sound.play("bump"); }
        for (const e of advance(sim, dt, SMALL)) onEvent(e);
      }
      if (runKick) { // the feel of breaking into a run: a buzz, a soft sound and dust at his feet
        runKick = false;
        try { kino.haptics?.vibrate?.(35, { strength: 0.5 })?.catch?.(() => {}); } catch {}
        sound.play("bump");
        const q = sim.player; for (let i = 0; i < 5; i++) fog.puff(q.x + q.w / 2 - (q.vx < 0 ? -1 : 1) * 10 + (i - 2) * 14, q.y + q.h, { vx: (q.vx < 0 ? 1 : -1) * (60 + i * 30), vy: -30, size: 9, grow: 16, life: 450, color: "#d8c8b0" });
      }
      prevRewind = rw;
      box.update(dt); card?.m.update(dt);
      for (const o of pops) o.t += dt;
      pops = pops.filter((o) => o.t < 450);
      for (const b of bubbles) b.t -= dt;
      bubbles = bubbles.filter((b) => b.t > 0);
      if (!bubbles.length && bubbleQ.length) showBubble(bubbleQ.shift()); // next speaker takes the stage when the last one finishes
      fx.update(dt);
      const p = sim.player;
      rollo.x += (p.x + p.w / 2 - p.facing * 110 - 45 - rollo.x) * Math.min(1, dt / 220);
      rollo.y += (p.y - 70 + Math.sin(clock / 260) * 10 - rollo.y) * Math.min(1, dt / 220);
      flash = Math.max(0, flash - dt);
      // Bumping into the closed gate again: a reminder in passing, not a stop.
      gateNag = Math.max(0, gateNag - dt);
      if (sim.gate && said.has("gate") && !gateNag && Math.abs(p.x + p.w - sim.gate.x) < 40 && p.grounded) { gateNag = 7000; say("gateNag", 3000, sim.framesTotal - sim.frames); }
      // The camera looks up when he climbs high: the level is one screen tall, the roofs reach its top edge.
      let toY = Math.min(0, Math.max(Math.min(-520, lvl.camTop?.() ?? -520), p.y - 330));
      if (sim.climb?.active) toY = Math.min(toY, sim.climb.y - 744); // the rising static pushes the camera up: it stays at the bottom of the view
      camY += (toY - camY) * Math.min(1, dt / 160); // up to the top of the tower
      boxLift += ((box.open ? CAM_LIFT : 0) - boxLift) * Math.min(1, dt / 220); // raise the stage out from under the dialogue box
      // Rollo fills a pause with a movie fact; the static monsters whisper now and then.
      idleT = p.grounded && Math.abs(p.vx) < 10 && !box.open && !reading && !card ? idleT + dt : 0;
      if (idleT > 7000) { idleT = -20000; pass(voices.rollo?.(), rollo.x + 45, rollo.y, 6000); }
      if (newsboyX !== null && !said.has("newsboy") && !box.open && Math.abs(newsboyX - (p.x + p.w / 2)) < 450 && lvl.lines.say?.newsboy) { // easter egg: the newsboy shouts, Kino and Rollo answer
        said.add("newsboy"); const sy = lvl.lines.say;
        pass(t(sy.newsboy), newsboyX, 674 - 110, 3500); pass(t(sy.newsKino), p.x + p.w / 2, p.y, 3500); pass(t(sy.newsRollo), rollo.x + 45, rollo.y, 3500);
      }
      if ((nextWhisper -= dt) <= 0) {
        nextWhisper = 9000 + Math.random() * 7000;
        const e = sim.enemies.find((e) => !e.dead && e.flat <= 0 && Math.abs(e.x - p.x) < 700 && Math.abs(e.x - p.x) > 150);
        if (e) pass(voices.estatica?.(), e.x + e.w / 2, e.y, 3000);
      }
      if (p.grounded && !wasGround && !S.hold) for (let i = 0; i < 4; i++) fog.puff(p.x + p.w / 2 + (i - 1.5) * 18, p.y + p.h, { vx: (i - 1.5) * 50, vy: -25, size: 10, grow: 18, life: 500, color: "#8d7f78" });
      wasGround = p.grounded;
      if (sim.state === "won") finish();
      lvl.update?.(S, dt);
      pulse = S.pulse = Math.max(0, S.pulse - dt);
      hissLevel = S.hiss; musicDuck = S.duck;
      fog.update(dt, S.wind);
      if (sim.state === "over") manager.switch("over", sim, { type: "fade", duration: 300 });
    },
    draw() {
      if (!sim) return;
      const cx = snap(sim.cam.x), cy = snap(camY + boxLift), W = view.viewW, P0 = sim.player, vis = S.vis;
      Object.assign(S, { cx, cy, W });
      lvl.drawBack?.(S); // the sky, the far town, the town he climbs
      ctx.filter = "none";
      for (const d of decor) if (vis(d.o)) blit(d.t, d.o.x - cx, d.o.y + d.o.height - d.t.h - cy);
      ctx.filter = "none";
      ctx.fillStyle = "rgba(255,240,200,0.35)";
      for (const b of sim.buildings) for (const q of b.parts) if (vis(q)) ctx.fillRect(snap(q.x - cx), snap(q.y - cy + (q.squash ? q.squash * 10 : 0)), snap(q.w), 1 / view.art);
      map.draw(ctx, { x: cx, y: cy, w: W, h: H });
      ctx.save(); ctx.translate(-cx, -cy);
      for (const p of posters) if (vis(p.o)) {
        const { x, y } = p.o;
        ctx.fillStyle = INK; ctx.fillRect(snap(x - 8), snap(y - 8), 136, 196); ctx.fillStyle = "#ffc53d"; ctx.fillRect(snap(x - 4), snap(y - 4), 128, 188);
        if (p.img) ctx.drawImage(p.img, snap(x), snap(y), 120, 180); else blit(p.fake, x, y);
      }
      if (sim.gate && vis(sim.gate)) {
        blit(gates[Math.floor(clock / 90) % gates.length], sim.gate.x, sim.gate.y);
        blit(thing.frame, sim.gate.x, sim.gate.y + 60);
        drawText(`${sim.frames}/${sim.framesTotal}`, sim.gate.x + 48, sim.gate.y + 190, 52, "center", "#ffc53d"); // the lock: frames found of the needed ones
      }
      const { npcs: NPC_ART, movers: MOVER } = lvl.cast;
      for (const n of sim.npcs) if (vis(n)) { // each NPC loops its doomed routine, with a breath on top
        const ph = clock + n.x * 7, bob = Math.round(Math.sin(ph / 600) * 2);
        drawNpc(lookOf(NPC_ART[n.line] || "VENDOR", Math.floor(n.x / 97)), npcPose(ph), n.x + n.w / 2, n.y + n.h - bob);
      }
      for (const m of sim.movers) {
        const look = MOVER[m.type];
        if (!look || m.gone || !vis(m, 300)) continue;
        const a = thing[look[0]], shake = m.type === "crumble" && m.phase > 0 ? Math.round(Math.sin(clock / 30) * 4) : 0;
        if (m.type === "sag") ctx.drawImage((ensure(a), a.img), snap(m.x), snap(m.y), m.w, a.h); else blit(a, m.x - look[1] + shake + (m.type === "truck" ? 0 : (m.w - (a.platform?.w ?? m.w)) / 2), m.y - look[2]);
      }
      for (const e of sim.enemies) if (!e.dead && vis(e)) drawNpc(NPC.ENEMY, enemyPose(e, clock), e.x + e.w / 2, e.y + e.h, e.dir < 0);
      for (const tr of trenches) { // road works: cones and a barrier at both edges of a hole in the street
        const x0 = tr.c0 * 96, x1 = (tr.c1 + 1) * 96;
        if (!vis({ x: x0 - 200, w: x1 - x0 + 400 })) continue;
        blit(thing.barrier, x0 - 180, 672 - 90); blit(thing.cone, x0 - 50, 672 - 64); blit(thing.cone, x1 + 6, 672 - 64); blit(thing.barrier, x1 + 40, 672 - 90);
      }
      for (const q of sim.stumbles) if (vis(q)) { const a = q.down ? thing.trashcanDown : thing.trashcan; blit(a, q.x + (q.w - a.w) / 2, q.y + q.h - a.h); } // street trash cans: upright, or knocked over
      lvl.drawWorld?.(S, 0);
      for (const c of sim.checkpoints ?? []) if (vis(c)) blit(c.on ? thing.checkpoint_on : thing.checkpoint, c.x + c.w / 2 - 45, c.y + c.h - 150);
      const ch = sim.chase;
      if (ch?.active) blit(thing["staticWall" + (Math.floor(clock / 70) % 3)], ch.x + ch.w / 2 - 150, cy - 48); // the wall chasing him, as tall as the view
      for (const z of sim.hazards ?? []) {
        if (!vis(z, 300)) continue;
        if (z.kind === "spark") {
          blit(thing.cable, z.x - 200, z.y + z.h - 120); blit(thing.puddle, z.x, z.y);
          if (z.active || (z.warn && Math.floor(clock / 90) % 2 === 0)) { // arcs of electricity: a few jagged lines, new every frame
            ctx.fillStyle = z.active ? "#bfefff" : "#ffe27a";
            for (let i = 0; i < (z.active ? 7 : 2); i++) { let x = z.x + 10 + Math.random() * (z.w - 20), y = z.y + z.h - 4; for (let k = 0; k < 6; k++) { ctx.fillRect(snap(x), snap(y), 2 / view.art, 2 / view.art); x += (Math.random() - 0.5) * 24; y -= 10 + Math.random() * 12; } }
          }
        } else if (z.kind === "bolt") {
          if (z.warn) { // the whole warning: a glow that grows and flickers faster towards the strike, sparks and a "!"
            const o = z.obj.properties, per = o.period ?? 3000, wn = o.warn ?? 800, u = Math.min(1, Math.max(0, (z.phase * per - (per - (o.on ?? 1000) - wn)) / wn)), fl = Math.floor(clock / (150 - 100 * u)) % 2 === 0;
            ctx.fillStyle = `rgba(255,240,180,${(0.12 + 0.4 * u) * (fl ? 1 : 0.5)})`; ctx.fillRect(snap(z.x), snap(z.y), z.w, z.h);
            ctx.fillStyle = "#fff6d0"; for (let i = 0; i < 2 + Math.round(8 * u); i++) { let x = z.x + Math.random() * z.w, y = z.y + z.h - 4; for (let k = 0; k < 5; k++) { ctx.fillRect(snap(x), snap(y), 3, 3); x += (Math.random() - 0.5) * 30; y -= 14 + Math.random() * 18; } }
            if (fl) drawText("!", z.x + z.w / 2, z.y + 80, 90 + 40 * u, "center", "#ffe27a");
          }
          if (z.active) blit(thing.bolt, z.x + z.w / 2 - 60, z.y + z.h - 700);
        }
      }
      lvl.drawWorld?.(S, 1);
      if (sim.goal) blit(thing.goal, sim.goal.x + sim.goal.w / 2 - 72, sim.goal.y + sim.goal.h - 384);
      ctx.restore();
      ctx.save(); ctx.translate(-cx, -cy);
      lvl.drawWorld?.(S, 2);
      const reel = REELS[Math.floor(clock / 110) % REELS.length];
      for (const k of sim.coinList) if (!k.got && vis(k)) blit(reel, k.x, k.y);
      for (const l of sim.lifeList) if (!l.got && vis(l)) { ensure(thing.photo); ctx.drawImage(thing.photo.img, snap(l.x), snap(l.y - 6 + Math.sin(clock / 260 + l.x) * 6), 56, 67); } // the HUD's photo of Kino, small and bobbing: an extra life
      sim.frameList.forEach((f, i) => { if (!f.got && vis(f)) { const by = f.y + 4 + Math.round(Math.sin(clock / 300 + f.x) * 6); ctx.globalAlpha = 0.45 + 0.4 * Math.sin(clock / 220 + i); blit(thing.tapeGlow, f.x - 20, by - 4); ctx.globalAlpha = 1; blit(thing["frame" + (i + 1)] ?? thing.frame, f.x - 16, by); } });
      for (const o of pops) { ctx.globalAlpha = 1 - o.t / 450; blit(reel, o.x - 32, o.y - 40 - o.t * 0.35); ctx.globalAlpha = 1; }
      drawRollo(rollo.x, rollo.y, P0.facing < 0, bubbles.some((b) => b.rollo) || (box.open && box.speaker === ROLLO), clock);
      if (P0.skating) blit(thing.skateboard, P0.x + P0.w / 2 - 45, P0.y + P0.h - 8);
      if (!(P0.safe > 0 && Math.floor(clock / 80) % 2)) drawHero(sim);
      lvl.drawWorld?.(S, 3);
      fx.draw(ctx);
      fog.draw(ctx, snap);
      ctx.restore();
      lvl.drawFront?.(S); // the weather
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (flash > 0) { ctx.fillStyle = `rgba(255,255,240,${Math.min(0.7, flash / 220)})`; ctx.fillRect(0, 0, canvas.width, canvas.height); }
      // Rewinding: a tape going back, with tracking lines.
      if (sim.rewind.active) {
        ctx.fillStyle = "rgba(40,30,90,0.35)"; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = "rgba(255,255,255,0.18)";
        for (let i = 0; i < 4; i++) ctx.fillRect(0, Math.floor((clock * 0.7 + i * 71) % canvas.height), canvas.width, 2 + (i % 2));
      }
      ctx.restore();
      if (sim.rewind.active) { blit(thing.rewindIcon, 50, 110); drawText(t({ es: "REBOBINANDO", en: "REWINDING" }), 160, 176, 54, "left", "#ffffff"); }
      // The night lights: his own screen, Rollo, the frames, the hazards, then the level's.
      glow.lights.clear();
      glow.set("lights", { ambient: flash > 0 ? 1 : lvl.ambient?.(S) ?? 0.5 });
      const light = (x, y, radius, c, intensity = 1) => glow.lights.add({ x, y, radius, color: c, intensity });
      light(P0.x + P0.w / 2 - cx, P0.y - 30 - cy, 220, "#9fc4ff", 0.55);
      light(rollo.x + 45 - cx, rollo.y + 45 - cy, 150, "#ffd98a", 0.8);
      for (const f of sim.frameList) if (!f.got && vis(f)) light(f.x + 32 - cx, f.y + 32 - cy, 170, "#ffc53d");
      for (const z of sim.hazards ?? []) if (z.active && vis(z)) light(z.x + z.w / 2 - cx, z.y + z.h / 2 - cy, z.kind === "bolt" ? 420 : 220, z.kind === "bolt" ? "#fff6d0" : "#8fd8ff", z.kind === "bolt" ? 1.6 : 1.1);
      lvl.lights?.(S, light);
      for (const b of bubbles) bubble(b.text, b.x - cx, b.y - cy);
      lvl.drawHud?.(S);
      const wall = sim.chase;
      if (wall?.active && wall.x + wall.w < cx) { // the wall is off screen behind him: a static band on the left edge, thicker as it gets closer
        const near = Math.max(0, 1 - (cx - wall.x - wall.w) / 900);
        ctx.globalAlpha = 0.35 + near * 0.5; blit(thing["staticWall" + (Math.floor(clock / 70) % 3)], -300 + near * 90, -48); ctx.globalAlpha = 1;
      }
      if (sim.gate && said.has("gate") && !S.hold) {
        const missing = sim.frameList.filter((f) => !f.got), f = missing.sort((a, b) => Math.abs(a.x - P0.x) - Math.abs(b.x - P0.x))[0];
        if (f && !vis(f, -40)) {
          const left = f.x < cx, ax = left ? pad("left") + 60 : W - pad("right") - 60, ay = Math.max(220, Math.min(560, f.y - cy)), bob = Math.sin(clock / 160) * 10;
          blit(thing.frame, ax - 48 + (left ? bob : -bob), ay - 90);
          drawText(left ? "◀" : "▶", ax + (left ? bob : -bob), ay + 30, 70, "center", "#ffe27a");
        }
      }
      const near = posters.find((p) => Math.abs(p.o.x + 60 - (P0.x + P0.w / 2)) < 110 && P0.y + P0.h > p.o.y && P0.y < p.o.y + 260);
      if (near && !reading && !box.open) bubble(t({ es: "Toca para leer", en: "Tap to read" }), near.o.x + 60 - cx, near.o.y - 10 - cy);
      // HUD: the photo fades with the lives, the frames, the reels, the time, the rewind charges.
      const L = pad("left"), base = pad("top") + 30;
      ctx.globalAlpha = Math.max(0.25, sim.lives / 3); blit(thing.photo, L, base - 70); ctx.globalAlpha = 1; drawText(`× ${sim.lives}`, L + 84, base + 6, 44);
      blit(thing.tapeHud, L + 222, base - 26); drawText(`${sim.frames}/${sim.framesTotal}`, L + 276, base + 6, 44, "left", "#ffc53d");
      blit(thing.reel, L + 410, base - 48); drawText(`× ${sim.coins}`, L + 476, base + 6, 44);
      drawText(fmtTime(sim.timeMs), W / 2, base + 6, 44, "center");
      if (sim.rewind.enabled) for (let i = 0; i < sim.rewind.max; i++) blit(i < sim.rewind.charges ? thing.chargePip : thing.chargePipOff, W / 2 + 120 + i * 40, base - 22);
      if (reading) drawReading(reading);
      if (card) drawCard();
      boardUnder(box); box.draw(ctx, W, H);
      charges = sim.rewind.charges; tradeBtn = !sim.rewind.allowed; tradeOk = charges > 0 && sim.lives < 9; // past the rewindStop the button trades a charge for a life
      if (!box.open && !S.hold && !reading && !card) drawTouch(ts);
    },
    input(e) {
      if (card) { if (e.type === "down" && ["ok", "b", "a", "up"].includes(e.key)) closeCard(); else card.m.handle(e); return; }
      if (box.open) { box.handle(e); return; }
      if (reading) { if (e.type === "tap" || (e.type === "down" && (e.key === "ok" || e.key === "b"))) reading = null; return; }
      if (e.type === "tap" && sim) {
        const P0 = sim.player, q = toLogical(e.x, e.y), near = posters.find((p) => Math.abs(p.o.x + 60 - (P0.x + P0.w / 2)) < 110 && P0.y + P0.h > p.o.y && P0.y < p.o.y + 260);
        if (near && q.y < H - 280) {
          reading = near; near.fact = facts();
          if (near.pic && !near.big && homage?.shrink) homage.shrink(near.pic.big, 640, 540, "fit").then((b) => { near.big = b; }, () => {});
          return;
        }
      }
      pauseKey(e);
    },
  };
})();

// --- Levels: each film is a module (LEVELS[i].load) that gets `engine`, what it may use of the game, and describes all its own. ---
const engine = { t, ctx, canvas, view, H, snap, thing, ART, blit, ensure, preload: (o) => { if (o.img || spare-- > 0) ensure(o); }, paint, drawText, INK, rng, createStreet, sound, AHEAD,
  drawNpc, drawPeds, NPC, estaticaPose, matonFrame, matonPose, MATON_CELL };
const loaded = new Map(); // film id -> { level, map }
let active = null; // the { level, map } the play scene runs
/** The film's level module, its map and its song, loaded once. */
async function loadLevel(def) {
  if (loaded.has(def.id)) return loaded.get(def.id);
  const level = checkLevel((await def.load()).default(engine));
  Object.assign(ART, level.kinds); // the art kinds the level's town paints with
  const lv = { level, map: await loadTiled(level.map, { world: world({ cell: 1024 }), loadImage: async () => tileset() }) };
  loaded.set(def.id, lv);
  tuneData[level.id] = level.song;
  if (tunesReady) try { renderTune(level.id); } catch { /* no music on this device */ }
  return lv;
}
active = await loadLevel(LEVELS[0]); // film 1 ships in the game: loaded at start-up, as the map always was

manager.add("title", title); manager.add("films", films); manager.add("walk", walk); manager.add("cine", cine); manager.add("play", play); manager.add("pause", pause); manager.add("over", gameOver); manager.add("win", win);
manager.switch("title");
kino.input.on((e) => { manager.input(e); if (e.type === "down" || e.type === "tap") wake(); }); // input() above listens to kino.input itself for held keys; a key or tap also wakes the music, as a touch does
P.onDown((q) => { const b = PAUSE(); if (Math.hypot(q.x - b.x, q.y - b.y) <= b.r * 1.4) openPause(); });
kino.app.onResume?.(() => { if (manager.current === "cine") cine.refresh(); });
loop({ update: (dt) => { manager.update(dt); followTune(); keys.endFrame(); }, draw() {
  frame++; spare = 1;
  uiCtx.setTransform(1, 0, 0, 1, 0, 0); uiCtx.clearRect(0, 0, ui.width, ui.height);
  manager.draw(ctx);
  if ((manager.current === "play" || manager.current === "title") && glow.available) glow.render(); else if (glow.canvas) glow.canvas.style.display = "none";
  for (const o of painted) if (o.seen !== frame) drop(o); // out of sight: painted again if it comes back
} });
