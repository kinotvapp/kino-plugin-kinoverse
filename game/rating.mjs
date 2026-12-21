// The end-of-level grade, pure. rate(sim.stats, { parMs }) -> { score 0..100, rank S|A|B|C|D, parts }.
// reels 35 + monsters 15 + time 20 (full at <= parMs, 0 at 2 x parMs) + clean play 30 (-10 per life lost, -4 per fall, -2 per hit).
// S needs >= 90 and no life lost; A >= 75; B >= 60; C >= 40; else D.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ratio = (a, b) => (b > 0 ? clamp(a / b, 0, 1) : 1); // nothing to collect = full marks
export const RANKS = ["D", "C", "B", "A", "S"];
export const betterRank = (a, b) => (RANKS.indexOf(a) >= RANKS.indexOf(b) ? a : b);

export function rate(s, { parMs = 360000 } = {}) {
  const parts = {
    reels: 35 * ratio(s.reelsBest, s.reelsTotal),
    monsters: 15 * ratio(s.stomps, s.enemiesTotal),
    time: 20 * clamp(2 - s.timeMs / parMs, 0, 1),
    clean: Math.max(0, 30 - 10 * s.livesLost - 4 * s.falls - 2 * s.hits),
  };
  const score = Math.round(clamp(parts.reels + parts.monsters + parts.time + parts.clean, 0, 100));
  const rank = score >= 90 && s.livesLost === 0 ? "S" : score >= 75 ? "A" : score >= 60 ? "B" : score >= 40 ? "C" : "D";
  return { score, rank: score >= 90 && s.livesLost > 0 ? "A" : rank, parts };
}
