// The front of your card: the manga cover, printed as one of the cards from 1909. The gold is real gold, so it's a plate for foil.js.
// SPOILERS. Nam, please close this file: it also draws pictures that wait for you on the hero page.
import { dot, raised, rays, flat } from "../plates.js";
import { INK, CREAM, TAU, focusLines, tone, place, sheet } from "./ink.js";
import { Desk, circle, oval, wedge, hatch, groove, boss } from "./brush.js";
import { drumFace } from "./gear-b.js";

/** Where everything sits on a card of this size. */
export function shape(w, h) {
  const e = w * 0.02, band = w * 0.036, x = w * 0.082, top = w * 0.175, foot = h - w * 0.215;
  return { e, band, x, top, foot, pw: w - 2 * x, ph: foot - top, cx: w * 0.5, cy: top + (foot - top) * 0.395, r: w * 0.385, numeral: [e + band, top], title: [foot, h - e - band] };
}
export const kept = (make) => { const all = new Map(); return (w, h) => { const k = `${w}|${h}`; if (!all.has(k)) { if (all.size > 3) all.clear(); all.set(k, make(w, h)); } return all.get(k); }; };
const lines = (w, s) => ({ w, h: s.foot, cx: s.cx, cy: s.cy, r: s.r * 1.12, n: 170, seed: 9, thick: [1, 8], depth: 0.42 });

const flatRing = (g, { e, band: b }, w, h) => { const ring = new Path2D(); ring.rect(e, e, w - 2 * e, h - 2 * e); ring.rect(e + b, e + b, w - 2 * (e + b), h - 2 * (e + b)); g.fillStyle = flat; g.fill(ring, "evenodd"); };
/** The hundred studs in the frame, one for every level: 19 along the top with both corners, 31 down each side, 19 along the bottom. They start in the middle of the top and go round like a clock. */
export function studs(w, h) {
  const { e, band: b } = shape(w, h), m = e + b / 2, W = w - 2 * m, H = h - 2 * m, out = [];
  for (let i = 9; i <= 18; i++) out.push([m + (W * i) / 18, m]); for (let i = 1; i <= 31; i++) out.push([m + W, m + (H * i) / 32]);
  for (let i = 18; i >= 0; i--) out.push([m + (W * i) / 18, m + H]); for (let i = 31; i >= 1; i--) out.push([m, m + (H * i) / 32]); for (let i = 0; i < 9; i++) out.push([m + (W * i) / 18, m]);
  return out;
}
/** A stud that's won stands out, the others are only pressed in. */
function stud(g, x, y, r, won) {
  const s = g.createRadialGradient(x - (won ? r * 0.12 : 0), y - (won ? r * 0.16 : 0), 0, x, y, r);
  for (const [k, v] of won ? [[0, 250], [0.4, 232], [0.74, 138], [0.8, 20], [0.92, 30], [1, 128]] : [[0, 92], [0.5, 84], [0.66, 104], [0.8, 158], [1, 128]]) s.addColorStop(k, `rgb(255,${v},0)`);
  g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
/** On top of the gold: a dark ring around every stud that's won, and a glint on it. */
export function glints(g, w, h, level, from = 0) {
  const all = studs(w, h).slice(from, level), r = w * 0.0125, ring = new Path2D(), glint = new Path2D(); for (const [x, y] of all) { ring.moveTo(x + r, y); ring.arc(x, y, r, 0, TAU); const X = x - r * 0.3, Y = y - r * 0.36, q = r * 0.34; glint.moveTo(X + q, Y); glint.arc(X, Y, q, 0, TAU); }
  g.strokeStyle = "#2a1a08"; g.lineWidth = Math.max(1, w * 0.0036); g.stroke(ring); g.fillStyle = "#fff6d8"; g.fill(glint);
}
export const frame = (g, w, h, level) => { flatRing(g, shape(w, h), w, h); studs(w, h).forEach(([x, y], i) => stud(g, x, y, w * (i < level ? 0.0162 : 0.0125), i < level)); };
export const inPicture = (g, s, paint) => { g.save(); g.beginPath(); g.rect(s.x, s.top, s.pw, s.ph); g.clip(); paint(); g.restore(); };

export const goldPlate = (w, h, level = 1) => sheet(`portrait|${w}|${h}|${level}`, w, h, (g) => { const s = shape(w, h); frame(g, w, h, level); inPicture(g, s, () => { goldLines(g, w, s); sun(g, s, w); }); });
/** Every third focus line is gold. */
export const goldLines = (g, w, s) => focusLines(lines(w, s), (p, i) => { if (i % 3 === 0) { g.fillStyle = flat; g.fill(p); } });
/** The sun: rays and a ring of punched dots. */
function sun(g, s, w) {
  g.fillStyle = rays(g, s.cx, s.cy, 96, 44); g.beginPath(); g.arc(s.cx, s.cy, s.r, 0, TAU); g.fill();
  for (let i = 0; i < 72; i++) dot(g, s.cx + Math.cos((i / 72) * TAU) * s.r * 0.95, s.cy + Math.sin((i / 72) * TAU) * s.r * 0.95, w * 0.0105);
  const c = new Path2D(); c.arc(s.cx, s.cy, s.r * 0.9, 0, TAU); raised(g, c, 1.6);
}

export const night = (g, w, s) => inPicture(g, s, () => { g.fillStyle = INK; g.fillRect(s.x, s.top, s.pw, s.ph); g.fillStyle = CREAM; focusLines(lines(w, s), (p, i) => { if (i % 3) g.fill(p); }); });
/** The black rules around the picture. */
export const rules = (g, w, h, s) => { g.strokeStyle = INK; g.lineWidth = Math.max(1.6, w * 0.0058); g.strokeRect(s.x, s.top, s.pw, s.ph); g.lineWidth = Math.max(1, w * 0.003); const i = s.e + s.band + w * 0.012; g.strokeRect(i, i, w - 2 * i, h - 2 * i); };
/** Dots on the sun. */
const shade = (g, w, s) => { g.save(); g.beginPath(); g.arc(s.cx, s.cy, s.r * 0.885, 0, TAU); g.clip(); tone(g, { x: s.cx - s.r, y: s.cy - s.r, w: s.r * 2, h: s.r * 2, step: w / 96 }, (x, y) => Math.max(0, (s.cy - y) / s.r + 0.2) * 0.42); g.restore(); };
/** Under the gold: the black night and the cream focus lines. */
export function under(g, w, h) { night(g, w, shape(w, h)); }
/** Over the gold: dots on the sun and the black rules around the picture. */
export function over(g, w, h, level = 1) { const s = shape(w, h); shade(g, w, s); rules(g, w, h, s); glints(g, w, h, level); }
/** The hero stands in the picture, and the scarf and the sketch board come out of it. On its own layer, so it can float above the card. */
export function figure(g, w, h) {
  const s = shape(w, h), size = w * 0.96;
  g.save(); g.beginPath(); g.rect(0, 0, w, s.foot); g.clip(); place(g, "face", { x: s.cx - size / 2, y: s.foot - size * 0.9, w: size, h: size }); g.restore();
  g.fillStyle = INK; g.fillRect(s.x, s.foot - 1, s.pw, Math.max(2, w * 0.0058));
}

// ---------- An evening on the road ----------
// Everything in widths of the card. Three lines of hills, from far to near, as points: across, and how far down.
const low = (w, h) => { const s = shape(w, h); return { ...s, cy: s.top + w * 0.58, r: w * 0.375 }; };
const HILLS = [[[0, 0.55], [0.1, 0.575], [0.19, 0.67], [0.3, 0.71], [0.42, 0.83], [0.56, 0.86], [0.68, 0.79], [0.79, 0.715], [0.9, 0.61], [1, 0.58]], [[0, 0.78], [0.12, 0.77], [0.25, 0.86], [0.36, 0.9], [0.5, 1.03], [0.66, 1.01], [0.77, 0.9], [0.88, 0.81], [1, 0.79]], [[0, 1.12], [0.1, 1.1], [0.25, 1.15], [0.45, 1.25], [0.65, 1.2], [0.8, 1.1], [1, 1.07]]];
const hill = (points, w, h, close = true) => { const p = new Path2D(), q = points.map(([x, y]) => [x * w, y * w]); p.moveTo(...q[0]); for (let i = 1; i < q.length - 1; i++) p.quadraticCurveTo(...q[i], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); p.lineTo(...q.at(-1)); if (close) { p.lineTo(w, h); p.lineTo(0, h); p.closePath(); } return p; };
// Eleven lit windows, in four small houses: where a house stands, how large it is, and where its windows are.
const HOUSES = [[0.118, 0.655, 0.03, [[0, 0.1], [0.5, 0.1]]], [0.862, 0.7, 0.03, [[0.25, 0.1]]], [0.125, 1.035, 0.046, [[0, 0.1], [0.5, 0.1]]], [0.868, 1.0, 0.04, [[0, 0.1], [0.5, 0.1]]], [0.135, 1.225, 0.056, [[-0.2, 0.1], [0.4, 0.1]]], [0.7, 1.27, 0.05, [[-0.2, 0.1], [0.4, 0.1]]]];
const house = ([x, y, a], w) => { const p = new Path2D(), X = x * w, Y = y * w, A = a * w; for (const [i, j] of [[-0.62, 0.5], [-0.62, -0.28], [-0.84, -0.28], [-0.36, -0.86], [0.8, -0.86], [1.22, -0.28], [1, -0.28], [1, 0.5]]) p.lineTo(X + i * A, Y + j * A); p.closePath(); return p; };
const windows = (w) => HOUSES.flatMap(([x, y, a, all]) => all.map(([i, j]) => [(x + (i - 0.14) * a) * w, (y + (j - 0.2) * a) * w, a * 0.28 * w, a * 0.38 * w]));
// The road, as a long band that gets narrower towards the sun.
const ROAD = [[[0.66, 1.47, 0.075], [0.9, 1.37, 0.05], [0.88, 1.25, 0.034], [0.75, 1.08, 0.022]], [[0.76, 1.18, 0.024], [0.7, 1.02, 0.018], [0.93, 0.95, 0.014], [0.845, 0.8, 0.0105]], [[0.85, 0.9, 0.0105], [0.82, 0.78, 0.0085], [0.91, 0.73, 0.0065], [0.81, 0.66, 0.0045]]];
const road = (i, w) => { const a = [], b = [], [p0, p1, p2, p3] = ROAD[i]; for (let n = 0; n <= 20; n++) { const u = n / 20, v = 1 - u, at = (k) => v ** 3 * p0[k] + 3 * v * v * u * p1[k] + 3 * v * u * u * p2[k] + u ** 3 * p3[k]; a.push([(at(0) - at(2)) * w, at(1) * w]); b.push([(at(0) + at(2)) * w, at(1) * w]); } const p = new Path2D(); for (const q of [...a, ...b.reverse()]) p.lineTo(...q); p.closePath(); return p; };
const evening = {
  under: (g, w, h) => night(g, w, low(w, h)),
  plate: (w, h, level = 1) => sheet(`evening|${w}|${h}|${level}`, w, h, (g) => {
    const s = low(w, h); frame(g, w, h, level);
    inPicture(g, s, () => { goldLines(g, w, s); sun(g, s, w); g.fillStyle = "#000"; g.fill(hill(HILLS[0], w, h)); g.fillStyle = flat; for (const r of windows(w)) g.fillRect(...r); });
  }),
  over(g, w, h, level = 1) {
    const s = low(w, h); inPicture(g, s, () => {
      g.save(); const sky = new Path2D(); sky.rect(0, 0, w, h); sky.addPath(hill(HILLS[0], w, h)); g.clip(sky, "evenodd"); shade(g, w, s); g.restore();
      const walls = new Path2D(); walls.rect(0, 0, w, h); for (const q of windows(w)) walls.rect(...q); g.clip(walls, "evenodd"); // windows stay holes, so the gold behind them shows
      HILLS.forEach((points, i) => {
        g.fillStyle = INK; g.fill(hill(points, w, h));
        g.fillStyle = CREAM; g.save(); g.clip(hill(points, w, h)); g.fill(road(2 - i, w)); g.restore(); g.strokeStyle = CREAM; g.lineWidth = w * (0.0042 + i * 0.0012); g.lineCap = "round"; g.stroke(hill(points, w, h, false));
        // Grass and furrows: a few strokes that follow the slope.
        g.fill(hatch(9, (n) => { const x = (0.1 + n * 0.098 + i * 0.03) * w, q = points.findIndex(([X]) => X * w >= x), A = points[Math.max(0, q - 1)], B = points[Math.max(1, q)], f = (x / w - A[0]) / (B[0] - A[0] || 1), y = (A[1] + (B[1] - A[1]) * f + 0.045 + (n % 3) * 0.017) * w; return [x, y, x + w * (0.03 + (n % 2) * 0.016), y + (B[1] - A[1]) * w * 0.25]; }, w * 0.006));
      });
      for (const H of HOUSES) { const p = house(H, w); g.strokeStyle = CREAM; g.lineWidth = w * 0.007; g.lineJoin = "round"; g.stroke(p); g.fillStyle = INK; g.fill(p); }
    });
    rules(g, w, h, s); glints(g, w, h, level);
  },
};

// ---------- The bronze drum as the sun ----------
const drumDesk = kept((w, h) => {
  const s = shape(w, h), d = new Desk(w, h, 1, 0, 0); drumFace(d, s.cx, s.cy, s.r, { t: w * 0.006, fine: 1.1 });
  return { s, d, parts: d.done(0) };
});
const corners = (w, h) => { const all = studs(w, h); return [9, 41, 59, 91].map((i) => [i, ...all[i]]); };
const medal = (w, h, level) => { const d = new Desk(w, h, 1, 0, 0), r = w * 0.034; for (const [i, x, y] of corners(w, h)) d.metal(circle(x, y, r), "bronze", (g) => { for (let n = 0; n < 12; n++) { const a = (n / 12) * TAU; groove(g, wedge(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9, 1), r * 0.1); } if (i < level) boss(g, x, y, r * 0.46); else { groove(g, circle(x, y, r * 0.3), r * 0.12, 60); } }, w * 0.0045); return d.done(0); };
const drum = {
  mixed: true, under,
  plate: (w, h, level = 1) => sheet(`drum|${w}|${h}|${level}`, w, h, (g) => {
    const { s, parts } = drumDesk(w, h); frame(g, w, h, level); inPicture(g, s, () => goldLines(g, w, s));
    g.save(); g.clip(circle(s.cx, s.cy, s.r)); g.drawImage(parts.plate, 0, 0, w, h); g.restore();
    g.save(); const c = new Path2D(); for (const [, x, y] of corners(w, h)) c.addPath(circle(x, y, w * 0.034)); g.clip(c); g.drawImage(medal(w, h, level).plate, 0, 0, w, h); g.restore();
  }),
  over(g, w, h, level = 1) { const { s, parts } = drumDesk(w, h); g.drawImage(parts.ink, 0, 0, w, h); g.strokeStyle = INK; g.lineWidth = w * 0.0045; for (const [, x, y] of corners(w, h)) g.stroke(circle(x, y, w * 0.034)); rules(g, w, h, s); glints(g, w, h, level); },
};
/** Every picture that can be behind the hero: what lies under the gold, the gold itself, and what lies over it. `mixed`: it's more than one metal. */
export const CARDS = { sun: { under, plate: goldPlate, over }, "evening-road": evening, "the-drum": drum };
