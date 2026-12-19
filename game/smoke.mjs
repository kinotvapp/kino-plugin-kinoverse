// Pixel smoke, steam and dust: puffs that rise, drift with the wind and grow, thinning out in three steps instead of a smooth
// fade (pixel art). Pure: draw() takes the context and a snap function that puts a logical value on the pixel grid.
export function smoke({ max = 180, random = Math.random } = {}) {
  const P = [];
  return {
    get count() { return P.length; },
    /** One puff at x, y (logical units). Speeds in units/s, life in ms, grow in units/s. */
    puff(x, y, { vx = 0, vy = -60, size = 14, grow = 30, life = 1600, color = "#a8a4b8" } = {}) {
      if (P.length >= max) return;
      P.push({ x, y, vx: vx + (random() - 0.5) * 24, vy: vy * (0.8 + random() * 0.4), size, grow, life: life * (0.8 + random() * 0.4), age: 0, color });
    },
    update(dt, wind = 0) {
      const s = dt / 1000;
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        if ((p.age += dt) >= p.life) { P.splice(i, 1); continue; }
        p.x += (p.vx + wind * (p.age / p.life)) * s; p.y += p.vy * s; p.vy *= 0.99; p.size += p.grow * s;
      }
    },
    /** A blocky round puff: two crossed rectangles. Opacity drops in steps as it ages. */
    draw(ctx, snap) {
      for (const p of P) {
        const k = p.age / p.life;
        ctx.globalAlpha = k < 0.45 ? 0.5 : k < 0.75 ? 0.32 : 0.16; ctx.fillStyle = p.color;
        const d = snap(p.size), e = snap(p.size * 0.66);
        ctx.fillRect(snap(p.x - p.size / 2), snap(p.y - p.size * 0.33), d, e);
        ctx.fillRect(snap(p.x - p.size * 0.33), snap(p.y - p.size / 2), e, d);
      }
      ctx.globalAlpha = 1;
    },
  };
}
