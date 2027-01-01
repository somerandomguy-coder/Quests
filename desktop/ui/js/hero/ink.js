// The manga tools that came along: black ink, cream paper, dots and focus lines. And the drawings themselves.
export const INK = "#1d1916", CREAM = "#f6eedb", RED = "#8c1f1b", TAU = Math.PI * 2;
const dpr = () => Math.min(2, devicePixelRatio || 1);

/** Same seed, same drawing. */
export function rng(seed) { let a = seed * 7919 + 11; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** A canvas that counts in CSS pixels. */
export function fit(canvas, w, h) {
  const k = dpr(); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
  const g = canvas.getContext("2d", { willReadFrequently: true }); g.scale(k, k); g.imageSmoothingQuality = "high"; return g; // without the graphics card, which would stop for every new sort of line the first time
}

/** Wedges that run at a point, in bundles, as a hand draws them. Calls `line(path, i)` for each. */
export function focusLines({ w, h, cx, cy, r, n = 150, seed = 1, thick = [1, 7], depth = 0.5 }, line) {
  const next = rng(seed), far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) + 20; let i = 0;
  for (let a = 0; a < TAU; a += (TAU / n) * next() * 2.4) for (let b = 2 + Math.floor(next() * 6); b > 0; b--) {
    a += (TAU / n) * (0.35 + next() * 0.9);
    const near = r * (1 + next() * depth), t = (thick[0] + (thick[1] - thick[0]) * next() ** 2.2) * 0.62, c = Math.cos(a), s = Math.sin(a), p = new Path2D();
    p.moveTo(cx + c * near, cy + s * near); p.lineTo(cx + c * far - s * t, cy + s * far + c * t); p.lineTo(cx + c * far + s * t, cy + s * far - c * t); p.closePath(); line(p, i++);
  }
}

/** Screentone. `density(x, y)` answers how much of the paper is black at every dot, 0 to 0.7. */
export function tone(g, { x, y, w, h, step = 4 }, density, color = INK) {
  g.fillStyle = color; g.beginPath();
  for (let j = 0, Y = y; Y <= y + h; Y += step, j++) for (let X = x + (j & 1) * step; X <= x + w; X += step * 2) { const d = density(X, Y); if (d < 0.012) continue; const r = Math.min(step * 1.05, step * 2 * Math.sqrt(d / 2 / Math.PI)); g.moveTo(X + r, Y); g.arc(X, Y, r, 0, TAU); }
  g.fill();
}

const pictures = new Map(), NAMES = ["face", "front", "back", "face-cut", "front-cut", "back-cut", "snag", "drawerback", "keep", "snag-line", "drawerback-line", "keep-line"];
let all = null;
/** Every drawing of this page. They're on this PC, so it's done once and quickly. */
export const load = () => (all ??= Promise.all(NAMES.map(async (name) => { const i = new Image(); i.src = new URL(`../../art/hero/${name}.webp`, import.meta.url).href; await i.decode(); pictures.set(name, i); })));
export const loaded = () => pictures.size === NAMES.length;

export const picture = (name) => pictures.get(name);
/** Puts a drawing in a box, standing on its floor. */
export function place(g, name, { x, y, w, h, align = 0.5 }) {
  const p = pictures.get(name); if (!p) return;
  const k = Math.min(w / p.width, h / p.height), pw = p.width * k, ph = p.height * k;
  g.drawImage(p, x + (w - pw) * align, y + h - ph, pw, ph);
}

const kept = new Map();
/** A plate for the gold, as in plates.js, but drawn without the graphics card: the first ray pattern on it makes some PCs wait a third of a second. */
export function sheet(key, w, h, paint) {
  if (kept.has(key)) return kept.get(key);
  const c = document.createElement("canvas"); c.width = Math.round(w * 2); c.height = Math.round(h * 2);
  const g = c.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.scale(2, 2);
  paint(g, w, h); kept.set(key, c);
  if (kept.size > 12) kept.delete(kept.keys().next().value);
  return c;
}
