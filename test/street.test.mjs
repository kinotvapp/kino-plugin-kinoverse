import test from "node:test";
import assert from "node:assert/strict";
globalThis.kino ??= { device: { language: "es" } };
const { createStreet, createTraffic, LANES, FLOOR } = await import("../game/street.mjs");
globalThis.OffscreenCanvas ??= class { constructor(w, h) { this.width = w; this.height = h; } getContext() { return { measureText: (t) => ({ width: t.length * 7 }), fillText() {}, getImageData: (x, y, w, h) => ({ data: new Uint8Array(w * h * 4).fill(255) }) }; } };
const { KINDS, paintSky } = await import("../game/street-art.mjs");
const { pen } = await import("../game/pixel-pen.mjs");
const { LEVEL_ART } = await import("../game/level-art.mjs");
const { rng } = await import("../game/street.mjs");
const { createSim } = await import("../game/sim.mjs");
const { box, world } = await import("../game/kit/world.mjs");

const lane = (name) => LANES.findIndex((l) => l.name === name);
const plain = (list) => JSON.stringify(list.map((o) => ({ ...o })).sort((a, b) => a.x - b.x));

test("the same seed gives the same street, whatever the way it is walked; another seed another street", () => {
  for (let i = 0; i < LANES.length; i++) {
    const a = createStreet(7), b = createStreet(7), c = createStreet(8);
    for (let x = 0; x < 20000; x += 500) a.visible(i, x, x + 1920);
    for (let x = 0; x > -20000; x -= 500) a.visible(i, x, x + 1920);
    b.visible(i, -20000, -19000); b.visible(i, 19000, 20000);
    assert.equal(plain(a.visible(i, -9000, 9000)), plain(b.visible(i, -9000, 9000)), LANES[i].name);
    assert.notEqual(plain(a.visible(i, -9000, 9000)), plain(c.visible(i, -9000, 9000)), LANES[i].name);
  }
});

test("nothing overlaps in its lane, the ground has no holes and everything fits the screen", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = createStreet(seed);
    LANES.forEach((l, i) => {
      const list = s.visible(i, -30000, 30000).sort((a, b) => a.x - b.x);
      list.forEach((o, k) => {
        assert.ok(o.y >= 0 && o.y + o.h <= 864, `${l.name} ${o.kind} y ${o.y} h ${o.h}`);
        if (k) { const gap = o.x - (list[k - 1].x + list[k - 1].w); assert.ok(gap >= 0, `${l.name} overlaps`); if (l.name === "ground") assert.equal(gap, 0); }
      });
    });
  }
});

test("the city scrolls slower, and what stands on the kerb is small, sparse and in front of him", () => {
  assert.equal(LANES.at(-1).name, "kerb");
  assert.ok(LANES[lane("far")].factor < LANES[lane("city")].factor && LANES[lane("city")].factor < 1 && LANES[lane("kerb")].factor === 1);
  const list = createStreet(3).visible(lane("kerb"), 0, 60000);
  for (const o of list) { assert.ok(o.y < FLOOR - 40, `${o.kind} hides part of him`); assert.ok(o.h < 180, `${o.kind} is smaller than him`); }
  assert.ok(list.length < 60000 / 900, String(list.length));
});

test("cars come now and then, one at a time, cross the whole screen and leave", () => {
  const traffic = createTraffic(5), dirs = new Set();
  let cars = 0, busy = 0, last = null;
  for (let i = 0; i < 60 * 300; i++) {
    const cam = i * 7, c = traffic.step(1000 / 60, cam, 1840);
    if (c && c !== last) { cars++; dirs.add(c.dir); assert.ok(c.dir > 0 ? c.x + c.w <= cam : c.x >= cam + 1840, "starts off screen"); }
    if (c) busy++;
    last = c;
  }
  assert.ok(cars >= 15 && cars <= 50, `${cars} cars in 5 minutes`); assert.equal(dirs.size, 2); assert.ok(busy < 60 * 300 * 0.6);
});

/** A context that only knows fillRect, and refuses anything off the pixel grid. */
const grid = () => ({ n: 0, fillRect(x, y, w, h) { this.n++; for (const v of [x, y, w, h]) assert.ok(Number.isInteger(v), `not a whole pixel: ${v}`); assert.ok(w > 0 && h > 0); assert.match(this.fillStyle, /^(#[0-9a-f]{6}|rgba\([\d.,]+\))$/); } });

test("every kind can be made and painted, always on whole pixels, on any screen", () => {
  for (const art of [0.3125, 0.28, 0.35]) {
    for (const [kind, k] of Object.entries(KINDS)) for (let n = 0; n < 25; n++) {
      const c = grid(), o = k.make(rng(n, kind.length)); assert.ok(o.w > 0 && o.h > 0);
      k.paint(pen(c, art, n % 2 ? o.w : 0), o); assert.ok(c.n > 0, kind);
    }
    paintSky(grid(), 575, 270, art, rng(1));
  }
});

test("everything of the platform level can be painted on whole pixels", () => {
  for (const art of [0.3125, 0.28, 0.35]) for (const [kind, o] of Object.entries(LEVEL_ART)) { const c = grid(); o.paint(pen(c, art), o); assert.ok(c.n > 0, kind); }
});

test("the pen: outlines are whole, one pixel wide and inside the shape; a mirrored drawing is the same one flipped", () => {
  const draw = (mirror) => { const px = new Map(); const p = pen({ fillStyle: "", fillRect(x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px.set(`${x + i},${y + j}`, this.fillStyle); } }, 1, mirror); p.box(2, 1, 8, 6, "#ffffff", 0, 1); return px; };
  const px = draw(0);
  assert.equal(px.size, 48); assert.equal([...px.values()].filter((c) => c === "#211c1e").length, 24); assert.equal(px.get("2,1"), "#211c1e"); assert.equal(px.get("3,2"), "#ffffff");
  for (const [k, c] of draw(20)) { const [x, y] = k.split(",").map(Number); assert.equal(px.get(`${19 - x},${y}`), c); }
});

test("he can walk for minutes both ways on a floor that follows him", () => {
  for (const dir of ["right", "left"]) {
    const w = world({ cell: 1024 });
    const floor = w.add({ x: -3000, y: FLOOR, w: 6000, h: 188, collider: box({ w: 6000, h: 188 }), solid: true, group: "solid", collidesWith: ["player"] });
    const sim = createSim({ world: w, minX: -Infinity, width: Infinity, height: 864, objects: [{ type: "spawn", x: 0, y: FLOOR - 96, w: 96, h: 96 }] });
    for (let i = 0; i < 60 * 180; i++) { floor.x = sim.player.x - 3000; sim.step({ [dir]: true, run: true }, 1000 / 60); if (i > 5) assert.ok(sim.player.grounded, `fell at ${i}`); }
    assert.ok(Math.abs(sim.player.x) > 100000, String(sim.player.x)); assert.equal(sim.lives, 3);
    assert.ok(Math.abs(sim.player.x - sim.cam.x) < 1920, "the camera follows");
  }
});

const { MARTES, MARTES_LANES, paintStorm } = await import("../game/martes-art.mjs");

test("the Tuesday town paints on whole pixels, and its lanes never overlap and fit the screen", () => {
  for (const art of [0.3125, 0.28, 0.35]) {
    for (const [kind, k] of Object.entries(MARTES)) for (let n = 0; n < 25; n++) {
      const c = grid(), o = k.make(rng(n, kind.length)); assert.ok(o.w > 0 && o.h > 0);
      k.paint(pen(c, art, n % 2 ? o.w : 0), o); assert.ok(c.n > 0, kind);
    }
    for (const [kind, o] of Object.entries(LEVEL_ART)) { const c = grid(); o.paint(pen(c, art), { ...o, seed: 3 }); assert.ok(c.n > 0, kind); }
    paintStorm(grid(), 575, 270, art, rng(1));
  }
  for (let seed = 1; seed <= 20; seed++) {
    const s = createStreet(seed, MARTES_LANES, MARTES);
    MARTES_LANES.forEach((l, i) => {
      const list = s.visible(i, -30000, 30000).sort((a, b) => a.x - b.x);
      assert.ok(list.length > 10, l.name);
      list.forEach((o, k) => {
        assert.ok(o.y >= 0 && o.y + o.h <= 864, `${l.name} ${o.kind} y ${o.y} h ${o.h}`);
        if (k) assert.ok(o.x - (list[k - 1].x + list[k - 1].w) >= 0, `${l.name} overlaps`);
      });
    });
  }
});

const BUILDINGS = ["diner", "barber", "soda", "house50", "cinema50", "hardware", "flats50", "hotel50"];
const NEW_ART = ["reel", "reel1", "reel2", "reel3", "basket", "hangsign", "rollawning", "clothesline", "flowerbox", "truck50", "skateboard", "sign88", "newsstand", "flyer", "photo", "mailman", "flyergirl", "rodcable"];

test("the new pieces (reels, moving platforms, decorations, neighbours, awnings) paint on whole pixels", () => {
  for (const art of [0.3125, 0.28, 0.35]) {
    for (const kind of NEW_ART) { const o = LEVEL_ART[kind]; assert.ok(o, kind); const c = grid(); o.paint(pen(c, art), o); assert.ok(c.n > 0, kind); }
    for (const kind of [...BUILDINGS, "awning"]) for (const extra of [{}, { noAwning: true }, { squash: 0.7 }]) { const c = grid(), o = { ...MARTES[kind].make(rng(4, kind.length)), ...extra }; MARTES[kind].paint(pen(c, art), o); assert.ok(c.n > 0, kind); }
  }
  for (const kind of NEW_ART.filter((k) => LEVEL_ART[k].platform)) { const { w, h, platform: q } = LEVEL_ART[kind]; assert.ok(q.x >= 0 && q.y >= 0 && q.x + q.w <= w && q.y + q.h <= h, kind); }
});

test("each building's parts lie inside it, are wide enough, include a solid roof and can be climbed from the street", () => {
  for (const kind of BUILDINGS) for (let n = 0; n < 25; n++) {
    const o = MARTES[kind].make(rng(n, kind.length)), parts = MARTES[kind].parts(o);
    assert.ok(parts.some((q) => q.type === "solid"), `${kind} has no solid roof`);
    for (const q of parts) {
      assert.ok(["solid", "oneway", "bounce"].includes(q.type), kind); assert.ok(q.type !== "bounce" || q.bounce > 1, kind);
      assert.ok(q.w >= 90, `${kind} part ${q.w} wide`); assert.ok(q.x >= 0 && q.y >= 0 && q.x + q.w <= o.w && q.y + q.h <= o.h, `${kind} part outside: ${JSON.stringify(q)}`);
    }
    // from the floor (y = h) upwards: each part is at most 300 above something lower (or the floor) that is next to it
    const below = [{ x: -1e9, y: o.h, w: 2e9 }];
    for (const q of [...parts].sort((a, b) => b.y - a.y)) {
      assert.ok(below.some((b) => b.y >= q.y && b.y - q.y <= 300 && Math.max(b.x, q.x) - Math.min(b.x + b.w, q.x + q.w) <= 200), `${kind} ${n}: unreachable ${JSON.stringify(q)}`);
      below.push(q);
    }
    assert.ok(o.h >= 340 && o.h <= 720, `${kind} ${o.h}`);
  }
});

test("the trash can and the fallen one exist, with a size, and paint on whole pixels", async () => {
  const { TRAPS_ART } = await import("../game/traps-art.mjs");
  for (const kind of ["trashcan", "trashcanDown"]) { const o = TRAPS_ART[kind]; assert.ok(o && o.w > 0 && o.h > 0, kind); for (const art of [0.3125, 0.28]) { const c = grid(); o.paint(pen(c, art), o); assert.ok(c.n > 0, kind); } }
  assert.deepEqual([TRAPS_ART.trashcan.w, TRAPS_ART.trashcan.h], [80, 70]);
});

test("six different passers-by, four walk frames each, a bit bigger than before", async () => {
  const { PEDS_ART, PED_KINDS, PED_FRAMES } = await import("../game/peds-art.mjs");
  assert.equal(PED_KINDS, 6); assert.equal(PED_FRAMES, 4);
  const shot = (o) => { const px = new Set(); const c = { fillRect(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px.add(`${i},${j},${this.fillStyle}`); } }; o.paint(pen(c, 0.3125), o); return [...px].sort().join("|"); };
  const firsts = new Set();
  for (let v = 0; v < 6; v++) {
    const frames = new Set();
    for (let f = 0; f < 4; f++) { const o = PEDS_ART[`ped${v}_${f}`]; assert.ok(o, `ped${v}_${f}`); assert.equal(o.w, 90); assert.equal(o.h, 150); frames.add(shot(o)); }
    assert.equal(frames.size, 4, `person ${v} has four different frames`);
    firsts.add(shot(PEDS_ART[`ped${v}_0`]));
  }
  assert.equal(firsts.size, 6, "six different people");
  assert.equal(LEVEL_ART.ped5_3, PEDS_ART.ped5_3, "the level art still carries them");
});

test("one walker per person: the sidewalk band is barely wider than the screen, so a repeat would show twice at once", async () => {
  const { PEDS, PED_KINDS } = await import("../game/peds-art.mjs");
  assert.deepEqual(PEDS.map((q) => q.v).sort(), [...Array(PED_KINDS).keys()]);
  for (const q of PEDS) { assert.ok(q.ph >= 0 && q.ph < 1); assert.ok(q.dir === 1 || q.dir === -1); }
});
