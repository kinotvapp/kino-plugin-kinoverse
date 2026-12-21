/** Direction of the on-screen arrows: -1, 0 or 1. A thumb that landed on an arrow keeps it while it stays on the left-hand pad (it drifts and rolls); sliding onto the other arrow switches. */
export function padDir(pointers, btn, prevDir, viewW) {
  const near = (q, c) => Math.hypot(q.x - c.x, q.y - c.y) <= c.r * 1.3;
  let held = 0;
  for (const q of pointers) {
    if (!q.pressed) continue;
    const l = near(q, btn.left), r = near(q, btn.right);
    if (l || r) return l && r ? (Math.hypot(q.x - btn.left.x, q.y - btn.left.y) <= Math.hypot(q.x - btn.right.x, q.y - btn.right.y) ? -1 : 1) : l ? -1 : 1;
    if (prevDir && q.x < (btn.right.x + viewW / 2) / 2 && q.y > btn.left.y - 200) held = prevDir; // shortcut: any thumb on the pad inherits it, not tracked per pointer
  }
  return held;
}
