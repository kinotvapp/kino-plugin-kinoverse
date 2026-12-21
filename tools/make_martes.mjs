#!/usr/bin/env node
// Generates game/levels/martes/level1.tmj ("Regreso al Martes", design v2: the town is the level). Deterministic; fails loudly.
// Building sizes and parts are the real ones: they come from MARTES via game/levels/martes/martes-parts.mjs.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { buildingOf, partsOf } from "../game/levels/martes/martes-parts.mjs";

// The chase (act 2, tramo 3) needs a long street: everything from SPLIT on moves right by D, and the new stretch SPLIT..SPLIT+D is built below.
const T = 96, FLOOR = 672, SPLIT = 10380, D = 524 * T, D2 = 25 * T, COLS = 165 + D / T + D2 / T, ROWS = 9, W = COLS * T, E = D + D2, TOWER_X = 14800 + E; // E: everything after the boss arena (x0 13500 + D .. x1 15300 + D) moves right by D2 as well
const objs = [];
let nid = 1;
const add = (type, x, y, w, h, props) => {
  const o = { id: nid++, name: "", type, x, y, width: w, height: h, rotation: 0, visible: true };
  if (props) o.properties = Object.entries(props).map(([name, value]) => ({ name, type: typeof value === "string" ? "string" : typeof value === "boolean" ? "bool" : Number.isInteger(value) ? "int" : "float", value }));
  objs.push(o);
  return o;
};
const fail = (m) => { throw new Error("make_martes: " + m); };
const check = (c, m) => { if (!c) fail(m); };

// ---- buildings: [name, kind, seed, x]. Street buildings end before the tower area; the last two are the tower base.
const LAYOUT = [
  ["diner1", "diner", 2, 700], ["barber1", "barber", 1, 1536], ["soda1", "soda", 1, 2191], ["house1", "house50", 2, 3004],
  ["hardware1", "hardware", 2, 3874], ["flatsA", "flats50", 1, 4408], ["hotelA", "hotel50", 1, 5173], ["cinema", "cinema50", 1, 5868],
  ["flatsB", "flats50", 3, 6881], ["house2", "house50", 5, 10400 + D], ["barber2", "barber", 2, 10930 + D], ["diner2", "diner", 3, 11700 + D],
  ["house3", "house50", 8, 12400 + D], ["gateHouse", "hardware", 2, 13700 + E], ["towerA", "hotel50", 2, 14380 + E], ["towerClock", "clocktower", 0, 14800 + E],
  // landmarks along the chase street (their awnings bounce; the obstacles below keep well clear of them)
  ["chaseDiner", "diner", 4, 14000], ["chaseBarber", "barber", 3, 18600], ["chaseHardware", "hardware", 3, 23400], ["chaseSoda", "soda", 4, 27300], ["chaseFlats", "flats50", 3, 32200], ["chaseHotel", "hotel50", 2, 38600],
];
const TOWER_FLOORS = 5; // the finale is a climb: the tower is 860 + 200 per floor tall
const B = {};
for (const [name, kind, seed, x] of LAYOUT) {
  const props = name === "gateHouse" ? { kind, seed, solidRoof: true } : kind === "clocktower" ? { kind, seed, floors: TOWER_FLOORS } : { kind, seed };
  const art = buildingOf({ properties: props }); // measured with its own properties (the tower's floors make it taller)
  B[name] = { name, kind, seed, x, w: art.w, h: art.h, y: FLOOR - art.h, art };
  B[name].obj = add("building", x, FLOOR - art.h, art.w, art.h, props);
  B[name].parts = partsOf({ properties: props }).map((q) => ({ ...q, x: x + q.x, y: B[name].y + q.y }));
}
const blds = Object.values(B);
const part = (name, i) => B[name].parts[i];
const roofTop = (name) => part(name, 0).y; // part 0 of every building here is its roof

// ---- objects
const small = (type, cx, cy, props) => add(type, Math.round(cx - 32), Math.round(cy - 32), 64, 64, props);
add("spawn", 2 * T, 6 * T, T, T);
add("talk", 96, 384, 300, 288, { line: "intro" });
add("decor", 420, FLOOR - 260, 220, 260, { kind: "newsstand" });
add("npc", 900, FLOOR - 170, 110, 170, { line: "vendor" });
add("decor", 2300, FLOOR - 130, 90, 130, { kind: "mailbox" });
add("decor", 7650, FLOOR - 220, 90, 220, { kind: "sign88" });
add("npc", 7500, FLOOR - 170, 110, 170, { line: "mailman" });
add("decor", 9400, FLOOR - 120, 250, 120, { kind: "bench" });
add("decor", 11500 + D, FLOOR - 100, 70, 100, { kind: "hydrant" });
add("npc", 13200 + D, FLOOR - 170, 110, 170, { line: "flyer" });
add("decor", 13450 + E, FLOOR - 120, 250, 120, { kind: "bench" });

// moving platforms (properties as sim.mjs reads them; the rect is where he stands)
const LIFT_Y = FLOOR - 22, RANGE = -420;
const lift1 = add("lift", 4938, LIFT_Y, 200, 22, { range: RANGE, period: 4000 }); // window-washer basket between the flats and the hotel
add("swing", 3564, FLOOR - 230, 180, 16, { amplitude: 80, period: 3000 }); // a shop sign over the gap between the house and the hardware store
add("swing", 11374 + D, FLOOR - 230, 180, 16, { amplitude: 80, period: 3200 });
add("slide", 2696, part("soda1", 0).y, 200, 20, { dx: 60, period: 3500, hold: 800 }); // roll-out awning off the soda roof
add("slide", 5668, part("cinema", 0).y, 200, 20, { dx: -60, period: 4000, hold: 900 }); // and one off the cinema roof towards the hotel
add("sag", 1236, part("diner1", 0).y - 12, 300, 12, { sag: 40 }); // clothesline from the diner roof to the barber wall
for (const [x, y] of [[6480, FLOOR - 150], [6610, FLOOR - 300], [6740, FLOOR - 450]]) add("crumble", x, y, 120, 34, { delay: 600, respawn: 3000 }); // flower boxes up to the flats roof
// the skate that starts the chase: right after checkpoint 3 (10360); the truck pulls him over the first chase stretch
const SKATE_X = 10620, TRUCK_X = 10850, TO_X = TRUCK_X + 560 * 60; // a minute of ride (speed 560), ending on clear street before SPLIT + D at 560: he jumps the chase trenches, sparks and monsters on the board
const truck = add("truck", TRUCK_X, FLOOR - 194, 270, 24, { toX: TO_X, speed: 560, trigger: 450 });
add("skate", SKATE_X, FLOOR - 24, 90, 24, { truck: truck.id });
add("rewindStop", SKATE_X, 0, 8, FLOOR, {}); // rewind only works before this line: the ride, chase, boss and tower have none

// traps: street trenches (gaps in the ground layer: [first column, width in tiles]), electric puddles on the street, and lightning bolts over three tower balconies
// 3552..3840 (between the house and the hardware store), 5664..5856 (hotel / cinema), then five along the chase street and 11232..11424 (+D, before the swing sign)
// the skate ride: no monsters, a gap or a spark to jump every ~1.9 s (gaps 2 or 3 tiles; a spark every fourth)
// (never near a building: its awnings bounce him, so an obstacle there would be unfair; it moves past the building instead.
// On to the end of the chase, on foot after the ride; the spot where he steps off the board stays clear)
const nearBld = (x) => blds.find((b) => x + 160 + 900 > b.x && x - 900 < b.x + b.w);
const RIDE = [];
for (let x = 11900, i = 0; x < 11232 + D - 700; i++) {
  const b = nearBld(x); if (b) x = b.x + b.w + 920;
  if (x < 11232 + D - 700 && Math.abs(x - TO_X) > 900) RIDE.push({ x, i, kind: x > TO_X + 900 ? ["trench", "stumble", "spark", "stumble"][i % 4] : i % 4 === 3 ? "spark" : "trench" }); // on foot (past the ride): trash cans too
  x += 900 + (i % 3) * 150;
}
RIDE.push({ x: TO_X - 1050, i: RIDE.length, kind: "trench" }); // the last jump on the board
const CHASE_TRENCHES = RIDE.filter((o) => o.kind === "trench").map((o) => [Math.round(o.x / T), 2 + (o.i % 2)]);
const TRENCHES = [[37, 3], [59, 2], ...CHASE_TRENCHES, [117 + D / T, 2]];
for (const [x, offset] of [[1260, 0], [1880, 800], [14190 + E, 1500]]) add("hazard", x, FLOOR - 24, 160, 24, { kind: "spark", period: 2400, on: 1100, offset, warn: 800 }); // the middle one sits under the street frame
[[2, 0], [4, 1400], [6, 2800]].forEach(([i, offset]) => { const q = B.towerClock.parts[i]; add("hazard", q.x, q.y - 200, q.w, 200, { kind: "bolt", period: 4200, on: 600, offset, warn: 1800 }); }); // balconies of floors 4, 2 and 0: the ones between are safe

// reels: lines along roofs, arcs over gaps, trails up the fire escapes
const reel = (cx, cy) => small("reel", cx, cy);
const line = (x0, n, dx, cy) => { for (let i = 0; i < n; i++) reel(x0 + i * dx, cy); };
const arc = (x0, n, dx, base, peak) => { for (let i = 0; i < n; i++) reel(x0 + i * dx, base - Math.sin(((i + 0.5) / n) * Math.PI) * peak); };
const CHASE_SPARKS = RIDE.filter((o) => o.kind === "spark").map((o, k) => [o.x, 100 + k * 230]); // [x, offset]: a rider jumps them whatever the timing; offsets all differ
for (const [x, offset] of CHASE_SPARKS) add("hazard", x, FLOOR - 24, 160, 24, { kind: "spark", period: 2400, on: 1100, offset, warn: 800 });
const CHASE_STUMBLES = RIDE.filter((o) => o.kind === "stumble").map((o) => o.x); // trash cans on the street: he trips (slows down, no life lost) if he does not jump them
for (const x of CHASE_STUMBLES) add("stumble", x, FLOOR - 70, 80, 70, { kind: "trashcan" });
const CHASE_ENEMIES = []; // owner: no monsters on the skate ride (and on foot, with the wall behind, one costs a life too fast)
// checkpoints (64 x 128 on the street): the start of the roofs, back on the street after them, just before the chase, the boss arena entrance, in front of the gate
const ARENA_X0 = 13500 + D, ARENA_X1 = 15300 + D;
const CHECKPOINTS = [4700, 7440, 10360, 13300 + D, 13780 + E];
for (const x of CHECKPOINTS) add("checkpoint", x, FLOOR - 128, 64, 128);
// the chaser: a static wall 300 wide, full height; it waits 700 behind `from` and starts CHASE_DELAY_MS after he takes the skate
const CHASE_FROM = 10600, CHASE_TO = 13100 + D;
add("chaser", CHASE_FROM - 700 - 300, 0, 300, ROWS * T, { kind: "static", from: CHASE_FROM, to: CHASE_TO });
const ST = FLOOR - 70;
line(1000, 3, 80, ST);
arc(1290, 3, 90, 322, 0);
arc(2760, 3, 70, 292, 30);
arc(3520, 3, 100, 340, 40);
line(5160, 1, 0, 560); line(5160, 1, 0, 440); line(5160, 1, 0, 320);
line(4480, 2, 80, 34); line(4780, 1, 70, 34);
line(5300, 3, 80, 36);
line(6540, 1, 0, FLOOR - 200); line(6670, 1, 0, FLOOR - 350); line(6800, 1, 0, FLOOR - 500);
line(7050, 3, 100, 36);
line(8300, 3, 90, ST);
arc(11350 + D, 3, 100, 340, 40);
for (const [c, n] of CHASE_TRENCHES) arc(c * T + 48, 3, 100, 400, 40); // reels over each new trench
// the chase landmarks: a reel over each awning (it bounces him up from the board) and a row along the roof
for (const name of ["chaseDiner", "chaseBarber", "chaseHardware", "chaseSoda", "chaseFlats", "chaseHotel"]) {
  const roof = part(name, 0), awning = B[name].parts.find((q, i) => i && q.h === 20);
  reel(awning.x + awning.w / 2, awning.y - 120);
  line(roof.x + 60, 4, (roof.w - 120) / 3, roof.y - 60);
}
line(13000 + D, 3, 80, ST);
line(14795 + E, 1, 0, 560); line(14795 + E, 1, 0, 440); line(14795 + E, 1, 0, 320);
line(15110 + E, 2, 70, 34); line(15350 + E, 1, 0, 34);

// extra lives (+1 each, cap 9): a high rooftop, over the last trench of the skate ride (a jump timed at its apex), and a balcony of the clock tower climb
const lastRideTrench = CHASE_TRENCHES.filter(([c, n]) => (c + n) * T < TO_X).pop();
check(lastRideTrench, "no trench on the skate ride for a life");
small("life", part("hotelA", 0).x + 120, roofTop("hotelA") - 130);
small("life", lastRideTrench[0] * T + lastRideTrench[1] * T / 2, FLOOR - 330);
small("life", part("towerClock", 3).x + part("towerClock", 3).w / 2, part("towerClock", 3).y - 70);

// the five frames
const F = {
  street: small("frame", 1960, 572), // on the street
  roof: small("frame", 4650, 32), // flats A roof, up the washer's basket
  lift: small("frame", 5038, 32), // high above the basket: only the basket gets him there
  flowers: small("frame", 6941, 32), // flats B roof, behind its chimney, up the flower boxes
  skate: small("frame", 9050, FLOOR - 162), // on the skate stretch
};

// enemies: on the street (never within 6 tiles of the spawn) and on two long flat roofs
for (const x of [2100, 7700, 8750, 10100, 13350 + E]) add("enemy", x, FLOOR - 96, 96, 96);
add("enemy", 1000, roofTop("diner1") - 96, 96, 96);
add("enemy", 6100, roofTop("cinema") - 96, 96, 96);

// posters (decoration): on plain wall at eye level, in order along the level
const poster = (n, x, y) => add("poster", x, y, 120, 180, { n });
const landing = (name) => { const l = part(name, 3); return [l.x + 148, l.y - 40 - 180]; }; // above the first fire-escape landing, right of the third one
poster(0, B.house1.x + 8, FLOOR - 60 - 180);
poster(1, ...landing("flatsA"));
poster(2, ...landing("flatsB"));
poster(3, B.house2.x + 8, FLOOR - 60 - 180);
poster(4, B.house3.x + 8, FLOOR - 60 - 180);

// the gate: tall, and under the roof of the hardware store so it cannot be jumped over
const gx = B.gateHouse.x + 330;
add("talk", gx - 400, 384, 300, 288, { line: "gate" });
add("gate", gx, FLOOR - 288, 96, 288);
add("talk", 14400 + E, 384, 300, 288, { line: "tower" });
const LEDGE_Y = B.towerClock.y + 56; // the rooftop surface where La Estatica is fought (the widened spire ledge)
add("goal", B.towerClock.x + 440, LEDGE_Y - 96, 96, 96); // the lightning rod, at the far end of the rooftop: reached once she is down
add("final", B.towerClock.x + 210, LEDGE_Y - 300, 190, 170, { kind: "estatica", hp: 3, x0: B.towerClock.x + 20, x1: B.towerClock.x + 580, ledgeY: LEDGE_Y });
// the Matón (tramo 4): a parking lot arena right after the chase; he stands at its right end
add("boss", ARENA_X1 - 450 - 220, FLOOR - 260, 220, 260, { kind: "maton", x0: ARENA_X0, x1: ARENA_X1 });
// the climb (tramo 5): entering this trigger at the tower base, with the gate open, starts the static rising
add("climb", B.towerClock.x - 60, FLOOR - 200, B.towerClock.w + 120, 200); // the whole tower width: arriving from a rooftop onto either side starts the race

// ---- validation (fails loudly)
const rect = (o) => ({ x: o.x, y: o.y, w: o.width ?? o.w, h: o.height ?? o.h });
const ov = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const all = blds.flatMap((b) => b.parts.map((q) => ({ ...q, b: b.name })));
const solid = all.filter((q) => q.type === "solid");
const of = (t) => objs.filter((o) => o.type === t);
const P = (o, k) => o.properties?.find((p) => p.name === k)?.value;

check(of("spawn").length === 1 && of("spawn")[0].x === 192, "spawn must be at col 2");
check(of("frame").length === 5 && of("gate").length === 1 && of("goal").length === 1, "frames/gate/goal count");
check(blds.length >= 14 && blds.length <= 22, "building count " + blds.length);
for (const k of ["diner", "barber", "soda", "house50", "cinema50", "hardware", "flats50", "hotel50"]) check(blds.some((b) => b.kind === k), "kind missing " + k);
const counts = { lift: 1, swing: 2, slide: 2, crumble: 3, truck: 1, skate: 1 };
for (const [k, n] of Object.entries(counts)) check(of(k).length === n, `${k} count`);
check(of("sag").length >= 1 && of("sag").length <= 2, "sag count");
const nReels = of("reel").length; check(nReels >= 35 && nReels <= 130, "reel count " + nReels);
const en = of("enemy"), streetEn = en.filter((e) => e.y + e.height === FLOOR);
check(streetEn.length >= 4 && streetEn.length <= 14 && en.length - streetEn.length >= 1 && en.length - streetEn.length <= 2, "enemy counts");
for (const e of streetEn) check(e.x - 192 > 6 * T, "enemy too close to the spawn at " + e.x);
check(of("poster").length >= 5 && of("poster").length <= 6, "poster count");
const sorted = [...blds].sort((a, b) => a.x - b.x);
sorted.forEach((b, i) => { if (i) check(b.x >= sorted[i - 1].x + sorted[i - 1].w, `buildings overlap at ${b.name}`); });
for (const b of blds) { check(b.y + b.h === FLOOR, "building bottom " + b.name); if (!b.name.startsWith("tower")) check(b.x + b.w < TOWER_X, "street building in the tower area: " + b.name); }
for (const o of objs.filter((o) => o.type !== "building")) check(o.x >= 0 && o.x + o.width <= W && o.y >= -2000 && o.y + o.height <= ROWS * T, `object outside the map: ${o.type} ${o.x},${o.y}`); // the tower rises above the top row: the camera looks up there

// swept rectangles of the moving platforms
const swept = (o) => {
  const r = rect(o), g = (k, d) => Number(P(o, k) ?? d);
  if (o.type === "lift") return { x: r.x, y: r.y + Math.min(0, g("range", 288)), w: r.w, h: r.h + Math.abs(g("range", 288)) };
  if (o.type === "swing") return { x: r.x - g("amplitude", 120), y: r.y, w: r.w + 2 * g("amplitude", 120), h: r.h };
  if (o.type === "slide") return { x: r.x + Math.min(0, g("dx", -160)), y: r.y, w: r.w + Math.abs(g("dx", -160)), h: r.h };
  if (o.type === "sag") return { ...r, h: r.h + g("sag", 40) };
  if (o.type === "truck") return { x: Math.min(r.x, g("toX", r.x)), y: r.y, w: Math.abs(g("toX", r.x) - r.x) + r.w, h: r.h };
  return r;
};
for (const t of ["lift", "swing", "slide", "sag", "crumble", "truck"]) for (const o of of(t)) for (const q of all) check(!ov(swept(o), q), `${t} at ${o.x},${o.y} overlaps a part of ${q.b}`);
check(of("life").length === 3, "life count");
for (const o of of("life")) for (const q of all) check(!ov(rect(o), q), `life at ${o.x},${o.y} overlaps a part of ${q.b}`);
for (const t of ["enemy", "gate", "poster"]) for (const o of of(t)) for (const q of all) check(!ov(rect(o), q), `${t} at ${o.x},${o.y} overlaps a part of ${q.b} (${q.type})`);
for (const t of ["npc", "decor"]) for (const o of of(t)) for (const q of solid) check(!ov(rect(o), q), `${t} at ${o.x},${o.y} overlaps the solid part of ${q.b}`);
for (const p of of("poster")) {
  const b = blds.find((b) => p.x >= b.x && p.x + p.width <= b.x + b.w && p.y >= b.y && p.y + p.height <= b.y + b.h);
  check(b, "poster outside any building at " + p.x);
  const base = [FLOOR, ...b.parts.filter((q) => q.type !== "bounce" && q.x < p.x + p.width + 30 && p.x - 30 < q.x + q.w && q.y >= p.y + p.height).map((q) => q.y)].sort((a, c) => a - c)[0];
  const gap = base - (p.y + p.height); check(gap >= 40 && gap <= 80, `poster ${P(p, "n")} bottom is ${gap} above its surface`);
}
for (const e of en) { // stands on the floor or on a roof part
  const on = e.y + e.height === FLOOR || all.some((q) => q.type !== "bounce" && q.y === e.y + e.height && e.x >= q.x && e.x + e.width <= q.x + q.w);
  check(on, "enemy not standing on anything at " + e.x);
}
// the gate cannot be jumped: a solid part sits above it with less than a player's height (88) of room, and nothing tall stands near before it
const g0 = of("gate")[0];
check(g0.height === 288 && g0.width === 96 && g0.y + g0.height === FLOOR, "gate shape");
check(solid.some((q) => q.x < g0.x + g0.width && g0.x < q.x + q.w && q.y + q.h <= g0.y && g0.y - (q.y + q.h) < 88), "gate can be jumped over");
for (const b of blds) if (b.name !== "gateHouse" && b.x + b.w > g0.x - 900 && b.x < g0.x + 900 && !b.name.startsWith("tower")) check(false, `${b.name} is too near the gate (a roof route would skip it)`);
// the truck path and its skate trigger
const tr = of("truck")[0], sk = of("skate")[0], cps0 = of("checkpoint");
check(of("rewindStop").length === 1 && of("rewindStop")[0].x === sk.x, "one rewindStop, at the skate trigger");
check(P(tr, "toX") - tr.x >= 1700 && P(sk, "truck") === tr.id && sk.x + sk.width < tr.x && sk.x > cps0[2].x + 64 && sk.x < CHASE_FROM + 300 && P(tr, "toX") < P(of("chaser")[0], "to"), "truck / skate: the skate starts the chase, right after checkpoint 3");

// trenches: 2 or 3 tiles, away from the spawn, buildings and everything that stands on the street
check(TRENCHES.length === 3 + CHASE_TRENCHES.length && CHASE_TRENCHES.length >= 10, "trench count");
const xover = (a0, a1, b0, b1) => a0 < b1 && b0 < a1;
for (const [c, n] of TRENCHES) {
  const x0 = c * T, x1 = (c + n) * T;
  check(n >= 2 && n <= 3 && c >= 8, `trench at col ${c}`);
  for (const b of blds) check(!xover(x0, x1, b.x, b.x + b.w), `trench at ${x0} under ${b.name}`);
  for (const o of [...of("npc"), ...of("decor"), ...of("enemy"), ...of("skate"), ...of("lift"), ...of("hazard"), ...of("stumble")]) { const s = swept(o); check(!xover(x0, x1, s.x, s.x + s.w), `trench at ${x0} under a ${o.type} at ${o.x}`); }
}
// sparks: on the floor of the street, 6+ tiles from the spawn, on solid ground and clear of what stands there
const sparks = of("hazard").filter((o) => P(o, "kind") === "spark"), bolts = of("hazard").filter((o) => P(o, "kind") === "bolt");
check(sparks.length === 3 + CHASE_SPARKS.length && CHASE_SPARKS.length >= 3 && bolts.length === 3 && of("hazard").length === sparks.length + 3, `hazard counts ${sparks.length} ${CHASE_SPARKS.length} ${bolts.length} ${of("hazard").length}`);
check(new Set(sparks.map((o) => P(o, "offset"))).size === sparks.length, "spark offsets must differ");
for (const o of sparks) {
  check(o.y + o.height === FLOOR && o.width === 160 && o.height === 24 && P(o, "period") === 2400 && P(o, "on") === 1100 && o.x > 192 + 6 * T, "spark shape at " + o.x);
  for (const [c, n] of TRENCHES) check(!xover(o.x, o.x + o.width, c * T, (c + n) * T), "spark over a trench at " + o.x);
  for (const q of of("npc").concat(of("decor"), of("enemy"), of("skate"), of("lift"))) { const s = swept(q); check(!xover(o.x, o.x + o.width, s.x, s.x + s.w), `spark at ${o.x} under a ${q.type} at ${q.x}`); }
}
// bolts: one over each of three tower balconies (200 up), never two at once, and the balconies between them are free
const balconies = B.towerClock.parts.slice(2, 2 + TOWER_FLOORS);
for (const o of bolts) {
  check(P(o, "period") === 4200 && P(o, "on") === 600 && P(o, "warn") === 1800 && o.height === 200, "bolt shape");
  const q = balconies.find((b) => b.x === o.x && b.w === o.width && b.y === o.y + 200); check(q, "bolt not over a balcony at " + o.x + "," + o.y);
  for (const s of solid) check(!ov(rect(o), s), "bolt overlaps a solid part of " + s.b);
}
check(balconies.filter((q) => bolts.some((o) => o.y + 200 === q.y)).length === 3, "three distinct balconies");
for (let ms = 0; ms < 4200; ms += 50) check(bolts.filter((o) => (ms + P(o, "offset")) % 4200 >= 4200 - 600).length <= 1, "bolts strike together at " + ms);

// every reel and frame is within reach of something he can stand on (bottom at most 300 above it, within 250 sideways)
const surfaces = [{ x: 0, y: FLOOR, w: W, h: 0 }, ...all];
for (const o of objs) if (["lift", "swing", "slide", "sag", "crumble", "truck"].includes(o.type)) { const s = swept(o), n = Math.max(1, Math.round(s.h / 60)); for (let i = 0; i <= n; i++) surfaces.push({ x: s.x, y: s.y + (s.h - rect(o).h) * (i / n), w: s.w, h: 0 }); }
for (const o of [...of("reel"), ...of("frame"), ...of("life")]) {
  const cx = o.x + 32, bottom = o.y + o.height;
  check(surfaces.some((s) => Math.max(s.x - cx, cx - (s.x + s.w), 0) <= 250 && s.y - bottom <= 300), `${o.type} out of reach at ${o.x},${o.y}`);
}

// pacing for a person (seconds): walking the route at about 430 units/s plus the time each trick takes
const route = [192, 1960, 5038, 4650, 6941, 9050, g0.x, of("goal")[0].x];
const walkLen = route.reduce((s, x, i) => s + (i ? Math.abs(x - route[i - 1]) : 0), 0);
const pace = walkLen / 430 + 2 * 8 /* two lift rides, waiting for the basket */ + 10 /* flower boxes */ + 12 /* skate */ + 5 * 4 /* frames, looking around */ + 8 * 5 /* enemies and reels detours */ + 25 /* reading and chatting */;
check(pace >= 90 && pace <= 320, "pacing estimate " + Math.round(pace) + " s");

// checkpoints: five, on the street, away from trenches, sparks, movers and building parts, in order along the level
const cps = of("checkpoint"), chaser = of("chaser")[0];
check(cps.length === 5 && cps.every((o, i) => o.width === 64 && o.height === 128 && o.y + o.height === FLOOR && (!i || o.x > cps[i - 1].x)), "checkpoint shape / order");
for (const o of cps) {
  for (const [c, n] of TRENCHES) check(!xover(o.x, o.x + o.width, c * T, (c + n) * T), "checkpoint over a trench at " + o.x);
  for (const q of [...of("lift"), ...of("truck"), ...of("swing")]) check(!ov(swept(q), rect(o)), `checkpoint at ${o.x} in the way of a ${q.type} at ${q.x}`);
  for (const q of [...of("hazard").filter((h) => P(h, "kind") === "spark"), ...of("enemy"), ...of("stumble")]) check(!xover(o.x - 150, o.x + o.width + 150, q.x, q.x + q.width), `checkpoint at ${o.x} too near a ${q.type} at ${q.x}`);
  for (const q of all) check(!ov(rect(o), q), `checkpoint at ${o.x} overlaps a part of ${q.b}`);
}
check(cps[0].x < lift1.x && cps[1].x > B.flatsB.x + B.flatsB.w && cps[2].x < CHASE_FROM && cps[2].x > CHASE_FROM - 600 && cps[3].x > CHASE_TO && cps[3].x + 64 < ARENA_X0 - 100 && cps[4].x > ARENA_X1 && cps[4].x < g0.x, "checkpoint placement");
// the chase: wall 300 x full height behind the trigger, ends before the gate area, with trenches, sparks and enemies inside it
check(chaser.width === 300 && chaser.height === ROWS * T && chaser.x + 300 + 700 === P(chaser, "from") && P(chaser, "kind") === "static", "chaser shape");
const inChase = (x) => x > P(chaser, "from") && x < P(chaser, "to");
check(P(chaser, "to") - P(chaser, "from") >= 18000 && P(chaser, "to") < g0.x - 700, "chase length / end");
check(TRENCHES.filter(([c]) => inChase(c * T)).length >= 2 && sparks.filter((o) => inChase(o.x)).length >= 2 && streetEn.every((o) => !inChase(o.x)), "obstacles inside the chase (gaps and sparks, no monsters)");
check(CHASE_STUMBLES.length >= 4 && of("stumble").length === CHASE_STUMBLES.length && of("stumble").every((o) => o.width === 80 && o.height === 70 && o.y + o.height === FLOOR && o.x > TO_X + 900 && o.x < CHASE_TO), "stumbles: all on foot inside the chase ");
// no obstacle gap in the chase street is longer than ~4000 units (a building and its awnings fill the longer ones): [trenches, sparks, street enemies] sorted
const marks = [...TRENCHES.map(([c]) => c * T), ...sparks.map((o) => o.x), ...streetEn.map((o) => o.x), P(chaser, "from"), P(chaser, "to")].filter((x) => x >= P(chaser, "from") && x <= P(chaser, "to")).sort((a, b) => a - b);
marks.forEach((x, i) => { if (i) check(x - marks[i - 1] <= 4000, `empty stretch in the chase before ${x}`); });
// each obstacle is far from every awning (the bounce parts) so a runner's jump never lands on one by accident
for (const x of [...CHASE_SPARKS.map(([x]) => x), ...CHASE_STUMBLES, ...CHASE_ENEMIES]) for (const q of all.filter((q) => q.type === "bounce")) check(!xover(x - 700, x + 160 + 700, q.x, q.x + q.w), `obstacle at ${x} within 700 of an awning of ${q.b}`);
for (const [c, n] of CHASE_TRENCHES) for (const q of all.filter((q) => q.type === "bounce")) check(!xover(c * T - 700, (c + n) * T + 700, q.x, q.x + q.w), `trench at col ${c} within 700 of an awning of ${q.b}`);

// the boss arena: 1800 wide, flat street, no building, trench, spark, enemy or mover inside, the boss inside it; the climb trigger is at the tower base on the street
const boss = of("boss")[0], arena = { x: P(boss, "x0"), w: P(boss, "x1") - P(boss, "x0"), y: 0, h: ROWS * T };
check(of("boss").length === 1 && P(boss, "kind") === "maton" && boss.width === 220 && boss.height === 260 && boss.y + boss.height === FLOOR, "boss shape");
check(arena.w >= 1700 && arena.w <= 1900 && boss.x > P(boss, "x0") + 900 && boss.x + boss.width < P(boss, "x1"), "arena size / boss position");
check(arena.x > CHASE_TO && arena.x + arena.w < g0.x - 400, "arena between the chase and the gate");
for (const b of blds) check(!xover(arena.x - 300, arena.x + arena.w + 300, b.x, b.x + b.w), `${b.name} inside the boss arena`);
for (const [c, n] of TRENCHES) check(!xover(arena.x - 300, arena.x + arena.w + 300, c * T, (c + n) * T), "trench in the boss arena");
for (const o of [...of("npc"), ...of("decor"), ...of("enemy"), ...of("hazard"), ...of("frame"), ...of("reel"), ...of("checkpoint").filter((q) => q.x > arena.x)]) check(!xover(arena.x, arena.x + arena.w, o.x, o.x + o.width), `${o.type} at ${o.x} inside the boss arena`);
const cl = of("climb")[0];
check(of("climb").length === 1 && cl.y + cl.height === FLOOR && cl.x <= B.towerClock.x && cl.x + cl.width > B.towerClock.x + 200, "climb trigger at the tower base");
// the final boss, La Estatica: one `final` over the rooftop, the goal on that same ledge inside her arena
const fb = of("final")[0], gl = of("goal")[0];
check(of("final").length === 1 && P(fb, "kind") === "estatica" && P(fb, "ledgeY") === LEDGE_Y && P(fb, "x1") - P(fb, "x0") >= 400, "final boss over the rooftop");
check(gl.y + gl.height === LEDGE_Y && gl.x >= P(fb, "x0") && gl.x + gl.width <= P(fb, "x1"), "the lightning rod sits on the rooftop inside her arena");

// ---- write
const trench = (c) => TRENCHES.some(([c0, n]) => c >= c0 && c < c0 + n);
const ground = Array.from({ length: COLS * ROWS }, (_, i) => { const r = Math.floor(i / COLS); return r === 7 && !trench(i % COLS) ? 1 : r === 8 && !trench(i % COLS) ? 2 : 0; });
const map = {
  compressionlevel: -1, height: ROWS, infinite: false,
  layers: [
    { id: 1, name: "ground", type: "tilelayer", x: 0, y: 0, width: COLS, height: ROWS, opacity: 1, visible: true, data: ground },
    { id: 2, name: "objects", type: "objectgroup", x: 0, y: 0, opacity: 1, visible: true, draworder: "topdown", objects: objs },
  ],
  nextlayerid: 3, nextobjectid: nid, orientation: "orthogonal", renderorder: "right-down", tiledversion: "1.10.2",
  tileheight: T, tilesets: [{ firstgid: 1, source: "tiles.tsj" }], tilewidth: T, type: "map", version: "1.10", width: COLS,
};
const out = fileURLToPath(new URL("../game/levels/martes/level1.tmj", import.meta.url));
writeFileSync(out, JSON.stringify(map, null, 1) + "\n");
console.log(`level1.tmj: ${COLS} cols (${W} wide), ${blds.length} buildings, ${nReels} reels, ${en.length} enemies, ~${Math.round(pace)} s on foot`);
