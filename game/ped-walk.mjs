// The street's passers-by walk back and forth on a stretch of solid ground and never over a hole. Pure: x comes from the clock alone.

/** Runs of solid ground along [from, to): [{ a, b }], sampled every `step` units with solid(x). */
export function groundRuns(solid, from, to, step = 16) {
  const runs = []; let a = null;
  for (let x = from; x <= to; x += step) {
    if (solid(x)) { if (a === null) a = x; } else if (a !== null) { runs.push({ a, b: x - step }); a = null; }
  }
  if (a !== null) runs.push({ a, b: to });
  return runs;
}

/** One walking stretch per `cell` of street: the widest run piece inside the cell, if it is at least `minW` wide. Each carries its cell number k. */
export function pedPatches(runs, from, to, cell = 520, minW = 220) {
  const out = [];
  for (let k = Math.floor(from / cell); k * cell < to; k++) {
    let best = null;
    for (const r of runs) { const a = Math.max(r.a, k * cell), b = Math.min(r.b, (k + 1) * cell); if (b - a >= minW && (!best || b - a > best.b - best.a)) best = { a, b }; }
    if (best) out.push({ ...best, k });
  }
  return out;
}

/** Left edge and heading of a w-wide walker on the stretch { a, b }: ping-pong at `speed` units/ms, starting at `phase` (0..1) of the round trip. Always a <= x <= b - w. */
export function pedX(seg, phase, clock, w, speed = 0.03) {
  const L = Math.max(1, seg.b - seg.a - w), u = (((phase * 2 * L + clock * speed) % (2 * L)) + 2 * L) % (2 * L);
  return u < L ? { x: seg.a + u, dir: 1 } : { x: seg.a + 2 * L - u, dir: -1 };
}
