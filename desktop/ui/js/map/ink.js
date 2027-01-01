// Pens, noise and the "plate" that every drawing on the map is made on.
// A plate is a list of pen strokes in the order a hand would make them, so the map can draw itself later.

export const hash = (text) => {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
};

/** Random numbers that are always the same for the same seed. */
export function rng(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.in = (from, to) => from + (to - from) * r();
  r.int = (from, to) => Math.floor(r.in(from, to + 1));
  r.pick = (list) => list[Math.floor(r() * list.length)];
  return r;
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];

/** Smooth 2D noise, -1 to 1. */
export function noise2(x, y, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const at = (i, j) => {
    let h = Math.imul(xi + i, 374761393) ^ Math.imul(yi + j, 668265263) ^ Math.imul(seed + 1, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
  };
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(at(0, 0), at(1, 0), u), lerp(at(0, 1), at(1, 1), u), v);
}

const length = (pts) => pts.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);

/** A soft curve through every point. With `only`, just that one piece of it, without its last point. */
export function curve(pts, step = 3, only = null) {
  const out = [];
  for (let i = only ?? 0; i < (only === null ? pts.length - 1 : only + 1); i++) {
    const a = pts[i - 1] ?? pts[i], b = pts[i], c = pts[i + 1], d = pts[i + 2] ?? c;
    const n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  if (only === null) out.push(pts[pts.length - 1]);
  return out;
}

function resample(pts, step) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const n = Math.max(1, Math.round(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / step));
    for (let k = 1; k <= n; k++) out.push(mix(pts[i - 1], pts[i], k / n));
  }
  return out;
}

export class Plate {
  constructor(seed) {
    this.r = rng(seed);
    this.ops = [];
    this.box = [Infinity, Infinity, -Infinity, -Infinity];
  }

  add(op, weight) {
    for (const [x, y] of op.pts) {
      const b = this.box;
      if (x < b[0]) b[0] = x;
      if (y < b[1]) b[1] = y;
      if (x > b[2]) b[2] = x;
      if (y > b[3]) b[3] = y;
    }
    this.ops.push({ ...op, weight });
  }

  /** Clean paper over whatever is behind, with an optional thin wash of colour. */
  paper(pts, wash = 0) {
    this.add({ kind: "paper", pts, wash }, 1);
  }

  /** One pen stroke. `from` and `to` are the pressure at each end, 0 to 1. */
  line(pts, width = 2, { from = 0.55, to = 0.35, wobble = 0.6, soft = false, dark = 1 } = {}) {
    if (pts.length < 2) return;
    const r = this.r, path = soft ? curve(pts) : resample(pts, 3);
    const total = length(path);
    if (total < 0.5) return;
    const f = [r.in(0.03, 0.06), r.in(0.11, 0.17), r.in(0.3, 0.5)], ph = [r() * 7, r() * 7, r() * 7, r() * 7];
    const left = [], right = [];
    let s = 0;
    for (let i = 0; i < path.length; i++) {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], p = path[i];
      if (i) s += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
      const t = s / total;
      const shake = wobble * (0.75 * Math.sin(f[0] * s + ph[0]) + 0.5 * Math.sin(f[1] * s + ph[1]) + 0.18 * Math.sin(f[2] * s + ph[2])) * Math.min(1, total / 30);
      const press = Math.min(1, from + (1 - from) * Math.min(1, t / 0.22), to + (1 - to) * Math.min(1, (1 - t) / 0.3));
      const w = (width / 2) * press * (1 + 0.2 * Math.sin(f[1] * s * 1.7 + ph[3]) + 0.1 * Math.sin(f[2] * s * 2.1 + ph[1]));
      const x = p[0] + nx * shake, y = p[1] + ny * shake;
      left.push([x + nx * w, y + ny * w]);
      right.push([x - nx * w, y - ny * w]);
    }
    this.add({ kind: "ink", pts: left.concat(right.reverse()), dark }, 4 + total);
  }

  dot(x, y, size = 1.6) {
    const pts = Array.from({ length: 7 }, (_, i) => [x + Math.cos((i / 7) * 6.283) * size * this.r.in(0.7, 1.1), y + Math.sin((i / 7) * 6.283) * size * this.r.in(0.7, 1.1)]);
    this.add({ kind: "ink", pts, dark: 1 }, 2);
  }

  /** Solid black shape, such as a window or a gate. */
  solid(pts, dark = 1) {
    this.add({ kind: "ink", pts, dark }, 4);
  }

  /**
   * Paints the plate as data for the shader. Red is ink, green is when the stroke is made, blue is clean paper plus wash.
   * `res` is pixels per map unit. Returns the box that was painted, in map units.
   */
  paint(ctx, x, y, res) {
    const total = this.ops.reduce((sum, op) => sum + op.weight, 0), b = (n) => Math.round(clamp(n) * 255);
    let done = 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(res, res);
    ctx.translate(-this.box[0], -this.box[1]);
    for (const op of this.ops) {
      const when = 0.02 + 0.96 * (done / total);
      done += op.weight;
      ctx.fillStyle = op.kind === "ink" ? `rgb(${b(op.dark)},${b(when)},${b(0.3)})` : `rgb(0,${b(when)},${b(0.3 + 0.7 * op.wash)})`;
      ctx.beginPath();
      op.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  scale(k) {
    if (k === 1) return;
    for (const op of this.ops) op.pts = op.pts.map(([x, y]) => [x * k, y * k]);
    this.box = this.box.map((v) => v * k);
  }

  get size() {
    return [this.box[2] - this.box[0], this.box[3] - this.box[1]];
  }
}
