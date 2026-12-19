// The endless street: lanes of things made up as he walks, from one seed. Pure (no canvas): the page paints what visible() gives.
// Every thing comes from (seed, lane, place in the row), so walking back shows the same street, and the same seed the same one.
import { KINDS, between, pick } from "./street-art.mjs";

export const FLOOR = 676, HEIGHT = 864;
const KERB = 618; // where the buildings stand

/** A small seeded random source (mulberry32) from any integers. */
export function rng(...ints) {
  let a = 0x9e3779b9;
  for (const n of ints) { a = Math.imul(a ^ (n | 0), 0x85ebca6b); a ^= a >>> 13; a = Math.imul(a, 0xc2b2ae35); a ^= a >>> 16; }
  return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
const weighted = (r, table) => { let k = r() * table.reduce((s, [, w]) => s + w, 0); for (const [v, w] of table) if ((k -= w) < 0) return v; return table[0][0]; };

// next(r, n, row) -> { kind, gap }: gap is the space left before it. `row` is what already stands on that side, nearest last.
export const LANES = [
  { name: "far", factor: 0.12, bottom: () => 640, next: () => ({ kind: "hill", gap: 0 }) },
  { name: "city", factor: 0.35, bottom: () => 640, next: (r) => ({ kind: "tower", gap: pick(r, [0, 0, 24, 70]) }) },
  { name: "ground", factor: 1, bottom: () => HEIGHT, next: () => ({ kind: "ground", gap: 0 }) },
  {
    name: "buildings", factor: 1, bottom: () => KERB,
    next(r, n, row) {
      const last = row.at(-1)?.kind, cinemaNear = row.slice(-9).some((o) => o.kind === "cinema");
      const kind = weighted(r, [["house", 38], ["shop", 40], ["flats", last === "flats" ? 0 : 16], ["fence", !last || last === "fence" ? 0 : 14], ["cinema", cinemaNear ? 0 : 7]]);
      return { kind, gap: kind === "fence" || last === "fence" ? 10 : kind === "shop" && last === "shop" ? 0 : between(r, 8, 110) };
    },
  },
  { name: "props", factor: 1, bottom: (r) => KERB + between(r, 20, 32), next: (r, n) => ({ kind: n % 3 === 0 ? "lamp" : weighted(r, [["tree", 4], ["bench", 3], ["mailbox", 2], ["hydrant", 2]]), gap: between(r, 150, 420) }) },
  { name: "kerb", factor: 1, bottom: () => 732, next: (r) => ({ kind: weighted(r, [["can", 4], ["planter", 3], ["bags", 1]]), gap: between(r, 900, 2400) }) },
];

/** The traffic: now and then one car crosses the road in front of him, either way. */
export function createTraffic(seed) {
  let n = 0, wait = 2500, car = null;
  return {
    /** The car on the road (x in street units), or null. */
    step(dtMs, cam, viewW) {
      if (!car && (wait -= dtMs) <= 0) {
        const r = rng(seed, 99, n++), made = KINDS.car.make(r), dir = r() < 0.5 ? 1 : -1;
        car = { ...made, kind: "car", dir, speed: between(r, 780, 1050), x: dir > 0 ? cam - made.w - 40 : cam + viewW + 40, y: 850 - made.h };
        wait = between(r, 5000, 14000);
      }
      if (car) {
        car.x += (car.dir * car.speed * dtMs) / 1000;
        if (car.dir > 0 ? car.x > cam + viewW + 60 : car.x + car.w < cam - 60) car = null;
      }
      return car;
    },
  };
}

export function createStreet(seed, lanes = LANES, kinds = KINDS) {
  const rows = lanes.map(() => ({ right: [], left: [], end: 0, start: 0 }));
  // shortcut: everything ever made stays in memory (a few numbers each, about 6 a second running); drop the far ends if walks last hours.
  function grow(i, side) {
    const lane = lanes[i], row = rows[i], list = row[side], n = side === "right" ? list.length : -1 - list.length;
    const r = rng(seed, i, n), { kind, gap } = lane.next(r, n, list), made = kinds[kind].make(r);
    const o = { ...made, kind, x: side === "right" ? row.end + gap : row.start - gap - made.w, y: lane.bottom(r) - made.h };
    if (side === "right") row.end = o.x + o.w; else row.start = o.x;
    list.push(o);
  }
  return {
    seed,
    /** The things of lane `i` touching x0..x1 in the lane's own units, made up now when nobody had been there. */
    visible(i, x0, x1) {
      const row = rows[i];
      while (row.end < x1) grow(i, "right");
      while (row.start > x0) grow(i, "left");
      const out = [];
      for (const list of [row.left, row.right]) for (const o of list) if (o.x < x1 && o.x + o.w > x0) out.push(o);
      return out;
    },
  };
}
