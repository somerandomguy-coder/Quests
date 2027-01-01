// Pen, brush and punch: how new things are drawn onto the old drawings of the hero, in the drawing's own coordinates.
// Three layers grow together: the ink (with holes where metal shows), the plate for foil.js, and which metal is where.
import { INK, CREAM, TAU } from "./ink.js";
export const RED = "#8c1f1b", METALS = { bronze: 1, silver: 2, gold: 3, iron: 4, star: 5, daylight: 6 };
const dpr = () => Math.min(2, devicePixelRatio || 1), SHARP = 2;

const known = new Map();
/** A path from its letters, kept. Paths that are made while drawing come as Path2D. */
export function P(d) { if (typeof d !== "string") return d; let p = known.get(d); if (!p) known.set(d, (p = new Path2D(d))); return p; }
export const circle = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };
export const oval = (x, y, a, b, turn = 0) => { const p = new Path2D(); p.ellipse(x, y, a, b, turn, 0, TAU); return p; };
export const poly = (...xy) => { const p = new Path2D(); for (let i = 0; i < xy.length; i += 2) p.lineTo(xy[i], xy[i + 1]); p.closePath(); return p; };
export const join = (...all) => { const p = new Path2D(); for (const a of all.flat()) p.addPath(P(a)); return p; };
/** The same path, moved, turned (degrees) and sized. */
export const move = (d, x, y, turn = 0, size = 1, sy = size) => { const p = new Path2D(); p.addPath(P(d), new DOMMatrix().translate(x, y).rotate(turn).scale(size, sy)); return p; };

/** One stroke of the pen along a curve: thin where it starts, thick near `fat` (0 to 1), and thin again. */
export function wedge(x1, y1, cx, cy, x2, y2, t = 3, fat = 0.6) {
  const a = [], b = [], n = 12;
  for (let i = 0; i <= n; i++) {
    const u = i / n, v = 1 - u, x = v * v * x1 + 2 * v * u * cx + u * u * x2, y = v * v * y1 + 2 * v * u * cy + u * u * y2;
    const dx = 2 * v * (cx - x1) + 2 * u * (x2 - cx), dy = 2 * v * (cy - y1) + 2 * u * (y2 - cy), l = Math.hypot(dx, dy) || 1;
    const q = u < fat ? u / fat : (1 - u) / (1 - fat), r = (t / 2) * Math.sin((Math.min(1, q) * Math.PI) / 2); a.push([x - (dy / l) * r, y + (dx / l) * r]); b.push([x + (dy / l) * r, y - (dx / l) * r]);
  }
  const p = new Path2D(); for (const [x, y] of [...a, ...b.reverse()]) p.lineTo(x, y); p.closePath(); return p;
}
/** Short strokes side by side, each one `[x1, y1, x2, y2]` for i from 0 to n - 1: thick at the start, running out at the end. */
export const hatch = (n, at, t = 5) => join(Array.from({ length: n }, (_, i) => { const [x1, y1, x2, y2] = at(i, i / Math.max(1, n - 1)); return wedge(x1, y1, (x1 + x2) / 2, (y1 + y2) / 2, x2, y2, t, 0.12); }));

// ---------- On the plate: green is height, 128 is flat ----------
export const high = (v) => `rgb(255,${Math.round(v)},0)`;
export const groove = (g, d, w = 3, v = 34) => { g.strokeStyle = high(v); g.lineWidth = w; g.lineJoin = g.lineCap = "round"; g.stroke(P(d)); };
export const ridge = (g, d, w = 5) => { g.lineJoin = g.lineCap = "round"; for (const [k, v] of [[1, 70], [0.62, 175], [0.28, 240]]) { g.strokeStyle = high(v); g.lineWidth = w * k; g.stroke(P(d)); } };
/** A shape that stands out of the metal, or lies in it. */
export const emboss = (g, d, v = 205, cut = 2.4) => { if (cut) groove(g, d, cut * 2, 46); g.fillStyle = high(v); g.fill(P(d)); };
/** A round head, like a rivet. */
export const boss = (g, x, y, r) => { const s = g.createRadialGradient(x - r * 0.15, y - r * 0.2, 0, x, y, r); for (const [k, v] of [[0, 250], [0.45, 222], [0.8, 130], [0.9, 52], [1, 60]]) s.addColorStop(k, high(v)); g.fillStyle = s; g.fill(circle(x, y, r)); };
export const ring = (x, y, r) => circle(x, y, r);

/** Runs all steps at once. */
export const through = (steps) => { for (;;) { const s = steps.next(); if (s.done) return s.value; } };
/** How much at a time: milliseconds, and the most parts there can be. In quiet moments, while a page builds up, and for a scene. */
export const PACE = { quiet: [12, 140], page: [45, 32], scene: [40, 12] };
/** A list of functions that do all steps, a few at a time. The last one does whatever is left. Each says `true` if nothing is left. `has`: somebody else has finished it. */
export function share(make, has, put, pace = PACE.scene) {
  if (has()) return []; const [ms, n] = pace, steps = make(); let over = false;
  return Array.from({ length: n }, (_, i) => () => { if (over || has()) return true; const t = performance.now(); let s; do s = steps.next(); while (!s.done && (i === n - 1 || performance.now() - t < ms)); if ((over = s.done)) put(s.value); return over; });
}
// All of it is drawn without the graphics card. New sorts of shading, clips and gradients make the card wait up to half a second the first time.
export class Desk {
  /** `w` by `h` in CSS pixels. The drawing's own point (0, 0) lies at x, y, and one of its units is k pixels. */
  constructor(w, h, k, x, y) {
    this.w = w; this.h = h; this.k = k; this.metalUsed = false; this.glows = []; this.bares = []; this.tint = null;
    const layer = (sharp) => { const c = document.createElement("canvas"); c.width = Math.ceil(w * sharp); c.height = Math.ceil(h * sharp); const g = c.getContext("2d", { willReadFrequently: true }); g.scale(sharp, sharp); g.translate(x, y); g.scale(k, k); g.imageSmoothingQuality = "high"; return g; };
    this.I = layer(dpr()); this.M = layer(SHARP); this.K = layer(SHARP); this.all = [this.I, this.M, this.K];
  }
  /** Everything drawn in `paint` is moved, turned and sized. */
  at(x, y, turn, size, paint, sy = size) { this.push(x, y, turn, size, sy); paint(); return this.pop(); }
  /** The same for a drawing that rests in between. */
  push(x, y, turn, size, sy = size) { for (const g of this.all) { g.save(); g.translate(x, y); g.rotate((turn * Math.PI) / 180); g.scale(size, sy); } return this; }
  pop() { for (const g of this.all) g.restore(); return this; }
  clip(d, paint, rule = "nonzero") { for (const g of this.all) { g.save(); g.clip(P(d), rule); } paint(); for (const g of this.all) g.restore(); return this; }
  erase(d) { for (const g of this.all) { g.save(); g.globalCompositeOperation = "destination-out"; g.fill(P(d)); g.restore(); } return this; }
  ink(d, color = INK) { this.I.fillStyle = color; this.I.fill(P(d)); return this; }
  /** Only where there's something already. */
  over(d, color = INK) { const g = this.I; g.save(); g.globalCompositeOperation = "source-atop"; g.fillStyle = color; g.fill(P(d)); g.restore(); return this; }
  line(d, t = 3, color = INK) { const g = this.I; g.strokeStyle = color; g.lineWidth = t; g.lineJoin = g.lineCap = "round"; g.stroke(P(d)); return this; }
  /** A soft spot of light on whatever is there. */
  soft(x, y, r, color, much) { const g = this.I, a = g.createRadialGradient(x, y, 0, x, y, r), two = (v) => Math.round(v * 255).toString(16).padStart(2, "0"); for (const [k, v] of [[0, 1], [0.35, 0.62], [0.7, 0.18], [1, 0]]) a.addColorStop(k, color + two(v * much)); g.fillStyle = a; g.fill(circle(x, y, r)); return this; }
  /** The black line around a shape: heavier at the lower right, as in the old drawings. */
  outline(d, t = 5) { const g = this.I; this.line(d, t * 2); g.save(); g.translate(t * 0.3, t * 0.45); this.line(d, t * 2); g.restore(); return this; }
  shape(d, color = CREAM, t = 5) { if (t) this.outline(d, t); return this.ink(d, color); }
  /** A piece of metal. `press(g)` works its surface: heights on the plate, in the same coordinates, and only inside the shape. */
  metal(d, kind, press = null, t = 5) {
    this.metalUsed = true; d = P(d); if (this.tint) kind = this.tint[kind] ?? kind; if (t) this.outline(d, t);
    const { I, M, K } = this; I.save(); I.globalCompositeOperation = "destination-out"; I.fillStyle = "#000"; I.fill(d); I.restore();
    M.fillStyle = high(128); M.fill(d); K.fillStyle = `rgb(0,0,${40 * METALS[kind]})`; K.fill(d);
    if (press) { M.save(); M.clip(d); press(M); M.restore(); }
    return this;
  }
  /** An old drawing, or the part of it inside `d`. */
  old(picture, d = null) { const g = this.I; if (!picture) return this; g.save(); if (d) g.clip(P(d)); g.drawImage(picture, 0, 0); g.restore(); return this; }
  /** Light and soft shadow behind everything, without an edge. */
  glow(paint) { this.glows.push([this.I.getTransform(), paint]); return this; }

  /** Lays another desk of the same size on this one, with a cream edge around what's on it. */
  *lay(other, edge = 6) {
    const clear = (c) => { const m = document.createElement("canvas"); m.width = c.width; m.height = c.height; return m.getContext("2d", { willReadFrequently: true }); }, { width: W, height: H } = this.I.canvas, whole = clear(this.I.canvas), wide = clear(this.I.canvas), r = edge * this.k * dpr();
    for (const g of [other.I, other.M]) whole.drawImage(g.canvas, 0, 0, W, H); for (const q of [1, 0.5]) for (let i = 0; i < 12; i++) wide.drawImage(whole.canvas, Math.cos((i / 12) * TAU) * r * q, Math.sin((i / 12) * TAU) * r * q); yield;
    const put = (g, how, c) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = how; g.drawImage(c, 0, 0, g.canvas.width, g.canvas.height); g.restore(); };
    for (const g of this.all) put(g, "destination-out", wide.canvas); wide.globalCompositeOperation = "source-in"; wide.fillStyle = CREAM; wide.fillRect(0, 0, W, H); put(this.I, "source-over", wide.canvas); yield;
    for (const g of this.all) put(g, "destination-out", whole.canvas); [other.I, other.M, other.K].forEach((g, i) => put(this.all[i], "source-over", g.canvas)); this.metalUsed ||= other.metalUsed; this.bares.push(...other.bares); this.glows.push(...other.glows);
  }
  /** No cream paper under this part. For thin lines of metal on ink, which would look grey otherwise when they're small. */
  bare(d) { this.bares.push([this.I.getTransform(), P(d)]); return this; }

  /** Puts the cream edge around all of it, and gives back the ink, and the plate if there's metal. */
  done(edge = 6) { return through(this.finish(edge)); }
  /** The same in steps of about 20 ms, for when the page has to stay smooth. `front`: another desk that will lie on this one. The paper and the light under it belong to this one, so that both together look like one drawing. */
  *finish(edge = 6, front = null) {
    const s = dpr(), { width: W, height: H } = this.I.canvas, fresh = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c.getContext("2d", { willReadFrequently: true }); };
    const whole = fresh(), shown = fresh(), out = fresh(), ink = this.I.canvas, plate = this.M.canvas, r = edge * this.k * s;
    shown.imageSmoothingQuality = whole.imageSmoothingQuality = "high";
    if (this.metalUsed) { shown.drawImage(plate, 0, 0, W, H); shown.globalCompositeOperation = "destination-out"; shown.drawImage(ink, 0, 0); }
    whole.drawImage(ink, 0, 0); if (this.metalUsed) whole.drawImage(plate, 0, 0, W, H); if (front) { whole.drawImage(front.I.canvas, 0, 0); if (front.metalUsed) whole.drawImage(front.M.canvas, 0, 0, W, H); this.bares.push(...front.bares.splice(0)); this.glows.push(...front.glows.splice(0)); } yield;
    if (edge) { for (const [n, q] of [[16, 1], [8, 0.5]]) { for (let i = 0; i < n; i++) out.drawImage(whole.canvas, Math.cos((i / n) * TAU) * r * q, Math.sin((i / n) * TAU) * r * q); yield; } out.globalCompositeOperation = "source-in"; out.fillStyle = CREAM; out.fillRect(0, 0, W, H); out.globalCompositeOperation = "destination-out"; for (const [m, p] of this.bares) { out.setTransform(m); out.fill(p); } out.resetTransform(); out.globalCompositeOperation = "destination-over"; }
    if (this.glows.length) { // light ends softly where the canvas ends
      const g = fresh(); for (const [m, paint] of this.glows) { g.save(); g.setTransform(m); paint(g); g.restore(); }
      g.globalCompositeOperation = "destination-in"; for (const [x, y] of [[W, 0], [0, H]]) { const f = g.createLinearGradient(0, 0, x, y); for (const [k, a] of [[0, "0"], [0.03, "3"], [0.14, "f"], [0.86, "f"], [0.97, "3"], [1, "0"]]) f.addColorStop(k, `#000${a}`); g.fillStyle = f; if (x) g.fillRect(0, 0, W, H); }
      out.drawImage(g.canvas, 0, 0); yield;
    }
    if (this.metalUsed) { out.globalCompositeOperation = "destination-out"; out.drawImage(shown.canvas, 0, 0); }
    out.globalCompositeOperation = "source-over"; out.drawImage(ink, 0, 0);
    if (this.metalUsed) yield; else return { ink: out.canvas, plate: null, w: this.w, h: this.h };
    const g = this.M; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "destination-over"; g.fillStyle = "#000"; g.fillRect(0, 0, plate.width, plate.height); g.globalCompositeOperation = "lighter"; g.drawImage(this.K.canvas, 0, 0);
    return { ink: out.canvas, plate, w: this.w, h: this.h };
  }
}
