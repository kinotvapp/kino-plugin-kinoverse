// Which of Kino's pixel-art frames (kino-art.mjs) to show, from a plain snapshot of the player and his animation clocks.
/** s = { dead, deadMs, grounded, vy, skid, speed, running, phase, idleMs, landMs } -> frame name. */
export function kinoPose(s) {
  if (s.dead) return "hurt" + Math.min(5, Math.floor(s.deadMs / 140));
  if (!s.grounded) return s.vy < -600 ? "jump1" : s.vy < -150 ? "jump2" : s.vy <= 150 ? "jump3" : "jump4";
  if (s.landMs > 0) return "jump5";
  if (s.skid) return "skid" + (Math.floor(s.idleMs / 100) % 2);
  if (s.speed > 20) return (s.running ? "run" : "walk") + (Math.floor(s.phase) % 8);
  if (s.idleMs % 3600 > 3460) return "idle3"; // blink
  return ["idle0", "idle4", "idle5", "idle4"][Math.floor(s.idleMs / 350) % 4];
}
