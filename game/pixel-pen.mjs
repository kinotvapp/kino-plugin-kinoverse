// A pixel-art pen: shapes given in logical units are rasterised here, row by row, straight on the pixel grid. No smoothing, and
// every outline is an even number of whole pixels. It needs only fillStyle and fillRect from the context (text() also needs an
// OffscreenCanvas). Shapes are lists of one span per row, so a polygon may not have two separate parts on the same row.
export const INK = "#211c1e";
export const shade = (c, k) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k))).toString(16).padStart(2, "0")).join("");

/** art: pixels per logical unit. mirror: width in logical units of a drawing to flip left-right (its text stays readable). */
export function pen(c, art, mirror = 0) {
  const P = (v) => Math.round(v * art), W = P(mirror), thick = (w) => (w ? Math.max(1, Math.round(w * art * 0.8)) : 0);
  const rect = (x, y, w, h, color) => { if (w > 0 && h > 0) { c.fillStyle = color; c.fillRect(W ? W - x - w : x, y, w, h); } };
  const fill = (s, color) => s.rows.forEach(([a, b], j) => rect(a, s.y + j, b - a, 1, color));
  // One pixel off every side of a shape.
  const shrink = (s) => {
    const rows = s.rows.map(([a, b], j) => { const u = s.rows[j - 1], d = s.rows[j + 1]; return u && d ? [Math.max(a + 1, u[0], d[0]), Math.min(b - 1, u[1], d[1])] : [0, 0]; });
    return { y: s.y, rows };
  };
  // Fills a shape with its outline inside; returns what is left within the outline, for textures. No colour: only the outline.
  const put = (s, color, line) => {
    let inner = s;
    for (let k = thick(line); k > 0; k--) inner = shrink(inner);
    if (color) { if (line) fill(s, INK); fill(inner, color); }
    else s.rows.forEach(([a, b], j) => { const [p, q] = inner.rows[j]; if (q <= p) rect(a, s.y + j, b - a, 1, INK); else { rect(a, s.y + j, p - a, 1, INK); rect(q, s.y + j, b - q, 1, INK); } });
    return inner;
  };
  const pen_ = {
    P, rect, fill,
    box(x, y, w, h, color, r = 0, line = 5) {
      const x0 = P(x), y0 = P(y), x1 = P(x + w), y1 = P(y + h), n = y1 - y0, R = Math.min(P(r), n >> 1, (x1 - x0) >> 1), rows = [];
      for (let j = 0; j < n; j++) { const k = Math.min(j, n - 1 - j), d = R - k - 0.5, cut = k < R ? Math.round(R - Math.sqrt(Math.max(0, R * R - d * d))) : 0; rows.push([x0 + cut, x1 - cut]); }
      return put({ y: y0, rows }, color, line);
    },
    oval(x, y, w, h, color, line = 5) {
      const x0 = P(x), y0 = P(y), a = Math.max(1, P(x + w) - x0) / 2, b = Math.max(1, P(y + h) - y0) / 2, rows = [];
      for (let j = 0; j < b * 2; j++) { const t = (j + 0.5 - b) / b, k = a * Math.sqrt(Math.max(0, 1 - t * t)); rows.push([Math.round(x0 + a - k), Math.round(x0 + a + k)]); }
      return put({ y: y0, rows }, color, line);
    },
    poly(pts, color, line = 5) {
      const q = pts.map(([x, y]) => [P(x), P(y)]), y0 = Math.min(...q.map((p) => p[1])), y1 = Math.max(...q.map((p) => p[1])), rows = [];
      for (let y = y0; y < y1; y++) {
        let a = Infinity, b = -Infinity;
        q.forEach(([ax, ay], i) => {
          const [bx, by] = q[(i + 1) % q.length], t = (y + 0.5 - ay) / (by - ay);
          if (ay !== by && t >= 0 && t <= 1) { const x = ax + (bx - ax) * t; a = Math.min(a, x); b = Math.max(b, x); }
        });
        rows.push(a < b ? [Math.round(a), Math.round(b)] : [0, 0]);
      }
      return put({ y: y0, rows }, color, line);
    },
    line(pts, color = INK, w = 5) {
      const t = thick(w), o = t >> 1;
      for (let i = 1; i < pts.length; i++) {
        let [x, y] = pts[i - 1].map(P); const [x1, y1] = pts[i].map(P), dx = Math.abs(x1 - x), dy = Math.abs(y1 - y), sx = Math.sign(x1 - x), sy = Math.sign(y1 - y);
        if (!dx || !dy) { rect(Math.min(x, x1) - o, Math.min(y, y1) - o, dx + t, dy + t, color); continue; }
        for (let e = dx - dy; ;) { rect(x - o, y - o, t, t, color); if (x === x1 && y === y1) break; const e2 = 2 * e; if (e2 > -dy) { e -= dy; x += sx; } if (e2 < dx) { e += dx; y += sy; } }
      }
    },
    glow(x, y, r, color = "255,217,138", a = 0.5) { for (const k of [1, 0.74, 0.5]) pen_.oval(x - r * k, y - r * k, 2 * r * k, 2 * r * k, `rgba(${color},${a / 4})`, 0); },

    // --- Textures over the inside of a shape (what box, oval and poly return) ---
    /** Every row of a shape: each(x0, x1, y, j), in pixels. */
    rows(s, each) { s.rows.forEach(([a, b], j) => { if (b > a) each(a, b, s.y + j, j); }); },
    bricks(s, color) {
      const joint = shade(color, 0.88), light = shade(color, 1.07);
      pen_.rows(s, (a, b, y, j) => {
        const course = Math.floor(j / 5), k = j % 5;
        if (k === 4) rect(a, y, b - a, 1, joint);
        else { if (k === 0) rect(a, y, b - a, 1, light); for (let x = a + (course % 2 ? 4 : 9); x < b; x += 10) rect(x, y, 1, 1, joint); }
      });
    },
    planks(s, color) { pen_.rows(s, (a, b, y, j) => { if (j % 5 === 4) rect(a, y, b - a, 1, shade(color, 0.84)); else if (j % 5 === 0) rect(a, y, b - a, 1, shade(color, 1.1)); }); },
    /** Plaster: plain, with small chips where `spots` (0..1 pairs) say. */
    plaster(s, color, spots) {
      const h = s.rows.length, dark = shade(color, 0.88);
      for (let i = 0; i + 1 < spots.length; i += 2) {
        const j = Math.floor(spots[i] * (h - 4)), [a, b] = s.rows[j], x = Math.floor(a + 2 + spots[i + 1] * (b - a - 14)), y = s.y + j;
        rect(x, y, 7, 1, dark); rect(x + 3, y + 1, 7, 1, dark); rect(x + 1, y + 2, 4, 1, dark);
      }
    },
    tiles(s, color) {
      const dark = shade(color, 0.72), light = shade(color, 1.18);
      pen_.rows(s, (a, b, y, j) => {
        const k = j % 5;
        if (k === 4) rect(a, y, b - a, 1, dark);
        else { if (k === 0) rect(a, y, b - a, 1, light); for (let x = a - (a % 7) + (Math.floor(j / 5) % 2 ? 3 : 7); x < b; x += 7) if (x >= a) rect(x, y, 1, 1, dark); }
      });
    },
    /** Shade on the right side and light on the left one, with a dithered edge. */
    volume(s, color, w = 5) {
      const dark = shade(color, 0.76), light = shade(color, 1.16);
      pen_.rows(s, (a, b, y, j) => { if (b - a < w * 3) return; rect(b - w, y, w, 1, dark); if (j % 2) rect(b - w - 1, y, 1, 1, dark); else rect(b - w - 2, y, 1, 1, dark); rect(a, y, 1, 1, light); });
    },
    /** The shadow something throws on the wall below: solid, then dithered. */
    shadow(x, y, w, h, color) {
      const x0 = P(x), y0 = P(y), n = P(x + w) - x0, full = Math.max(1, P(h)), dark = shade(color, 0.7);
      rect(x0, y0, n, full, dark);
      for (let i = 0; i < n; i++) { if (i % 2) rect(x0 + i, y0 + full, 1, 1, dark); if (i % 4 === 0) rect(x0 + i, y0 + full + 1, 1, 1, dark); }
    },
    /** A round crown of leaves: lit from the left, clumps of pixels, dark below. */
    leaves(s, color, spots) {
      const n = s.rows.length, dark = shade(color, 0.72), light = shade(color, 1.28);
      pen_.rows(s, (a, b, y, j) => { const m = Math.round((b - a) * (0.1 + 0.22 * (j / n))); for (let x = b - m; x < b; x++) if (x - (b - m) > 3 || (x + j) % 2) rect(x, y, 1, 1, dark); });
      for (let i = 0; i + 1 < spots.length; i += 2) {
        const j = Math.floor(2 + spots[i] * (n - 5)), [a, b] = s.rows[j], k = spots[i + 1], x = Math.floor(a + 2 + k * (b - a - 8)), tone = k + j / n < 0.95 ? light : dark;
        rect(x, s.y + j, 3, 1, tone); rect(x + 1, s.y + j + 1, 3, 1, tone); if (i % 4) rect(x - 1, s.y + j + 1, 1, 1, tone);
      }
    },
    /** One-bit text, centred; it shrinks to fit maxW. */
    text(str, x, y, size, maxW, color) {
      const cx = W ? W - P(x) : P(x), room = P(maxW), t = new OffscreenCanvas(room + 4, P(size * 1.6)), g = t.getContext("2d", { willReadFrequently: true });
      let px = P(size);
      const font = () => { g.font = `bold ${px}px sans-serif`; return g.measureText(str).width; };
      while (font() > room && px > 7) px--;
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(str, Math.floor(t.width / 2), Math.floor(t.height / 2));
      const a = g.getImageData(0, 0, t.width, t.height).data, x0 = cx - Math.floor(t.width / 2), y0 = P(y) - Math.floor(t.height / 2);
      c.fillStyle = color;
      for (let j = 0; j < t.height; j++) for (let i = 0, s = -1; i <= t.width; i++) { const on = i < t.width && a[(j * t.width + i) * 4 + 3] > 118; if (on && s < 0) s = i; else if (!on && s >= 0) { c.fillRect(x0 + s, y0 + j, i - s, 1); s = -1; } }
    },
  };
  return pen_;
}
