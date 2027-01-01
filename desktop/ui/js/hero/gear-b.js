// SPOILERS. Nam, please close this file: it draws what waits for you on the hero page.
import { INK, CREAM, TAU, rng } from "./ink.js";
import { RED, P, circle, oval, poly, join, move, wedge, hatch, groove, ridge, emboss, boss } from "./brush.js";
import { A, NIB, SLIT, LETTER, WINGS, FLAP, lantern, EYES, eyes } from "./gear-a.js";

export const cubic = ([x0, y0, x1, y1, x2, y2, x3, y3]) => (u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, e = u * u * u, dx = 3 * (v * v * (x1 - x0) + 2 * v * u * (x2 - x1) + u * u * (x3 - x2)), dy = 3 * (v * v * (y1 - y0) + 2 * v * u * (y2 - y1) + u * u * (y3 - y2)), l = Math.hypot(dx, dy) || 1; return [a * x0 + b * x1 + c * x2 + e * x3, a * y0 + b * y1 + c * y2 + e * y3, dy / l, -dx / l, (Math.atan2(dy, dx) * 180) / Math.PI]; };
/** Both edges of a band along a curve, as one shape. */
export function along(way, a, b, n = 30) { const f = cubic(way), p = new Path2D(); for (let i = 0; i <= n; i++) { const [x, y, nx, ny] = f(i / n), q = typeof a === "function" ? a(i / n) : a; p.lineTo(x + nx * q, y + ny * q); } for (let i = n; i >= 0; i--) { const [x, y, nx, ny] = f(i / n), q = typeof b === "function" ? b(i / n) : b; p.lineTo(x + nx * q, y + ny * q); } p.closePath(); return p; }
export const lengthOf = (way) => { const f = cubic(way); let l = 0, [x, y] = f(0); for (let i = 1; i <= 24; i++) { const [X, Y] = f(i / 24); l += Math.hypot(X - x, Y - y); x = X; y = Y; } return l; };

// ---------- The face of a bronze drum ----------
/** Fourteen rays shaped like nibs, and rings around them: dots, a ladder, letters that fly, dots, and the rim. */
export function drumFace(d, cx, cy, r, { kind = "bronze", t = 5, fine = 1, outline = true } = {}) {
  const at = (a, q) => [cx + Math.cos(a) * r * q, cy + Math.sin(a) * r * q], rings = [0.95, 0.87, 0.64, 0.55, 0.44];
  d.metal(circle(cx, cy, r), kind, (g) => {
    g.fillStyle = "rgb(255,96,0)"; g.fill(circle(cx, cy, r * 0.44)); ridge(g, circle(cx, cy, r * 0.975), r * 0.05);
    for (const q of rings) groove(g, circle(cx, cy, r * q), r * 0.014, 20);
    for (const q of [0.885, 0.625, 0.565, 0.425]) ridge(g, circle(cx, cy, r * q), r * 0.02);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU - Math.PI / 2, ray = move(NIB, ...at(a, 0.08), (a * 180) / Math.PI + 90, r * 0.34, r * 0.33); emboss(g, ray, 214, r * 0.008); groove(g, move(SLIT, ...at(a, 0.08), (a * 180) / Math.PI + 90, r * 0.34, r * 0.33), r * 0.012, 30); const b = a + Math.PI / 14; boss(g, ...at(b, 0.37), r * 0.02); }
    boss(g, cx, cy, r * 0.1);
    for (let i = 0; i < 52; i++) { const a = (i / 52) * TAU; boss(g, ...at(a, 0.91), r * 0.02); }
    for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU, l = new Path2D(); l.moveTo(...at(a, 0.565)); l.lineTo(...at(a, 0.625)); groove(g, l, r * 0.012, 60); }
    for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU, turn = (a * 180) / Math.PI + 90, s = r * 0.17, [x, y] = at(a, 0.745); emboss(g, join(move(LETTER, x, y, turn, s), ...WINGS.map((p) => move(p, x, y, turn, s))), 216, r * 0.007); groove(g, move(FLAP, x, y, turn, s), r * 0.01, 60); }
  }, outline ? t : 0);
  // A few ink lines, so that the pattern can be read from far away too.
  for (const q of [0.87, 0.64, 0.55, 0.44]) d.line(circle(cx, cy, r * q), t * 0.36 * fine);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU - Math.PI / 2; d.line(move(NIB, ...at(a, 0.08), (a * 180) / Math.PI + 90, r * 0.34, r * 0.33), t * 0.3 * fine); d.line(move(SLIT, ...at(a, 0.08), (a * 180) / Math.PI + 90, r * 0.34, r * 0.33), t * 0.3 * fine); }
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU, [x, y] = at(a, 0.745), turn = (a * 180) / Math.PI + 90; d.line(join(move(LETTER, x, y, turn, r * 0.17), ...WINGS.map((p) => move(p, x, y, turn, r * 0.17))), t * 0.28 * fine); }
}

// ---------- A helmet with a broad brim ----------
function kettle(d, { cx, top, bowl, brim, y, drop, dip, turn = 0, t = 5, ray = 46, backside = false }) {
  const draw = () => {
    const low = y - dip * 0.35, dome = `M${cx - bowl} ${low} C${cx - bowl * 1.02} ${low - (low - top) * 0.72} ${cx - bowl * 0.56} ${top} ${cx} ${top} C${cx + bowl * 0.56} ${top} ${cx + bowl * 1.02} ${low - (low - top) * 0.72} ${cx + bowl} ${low} C${cx + bowl * 0.5} ${low + dip * 1.05} ${cx - bowl * 0.5} ${low + dip * 1.05} ${cx - bowl} ${low}Z`;
    const rim = `M${cx - brim} ${y + drop} C${cx - brim * 0.86} ${y - dip * 0.1} ${cx - bowl * 1.16} ${low - dip * 0.12} ${cx - bowl} ${low} C${cx - bowl * 0.5} ${low + dip * 1.05} ${cx + bowl * 0.5} ${low + dip * 1.05} ${cx + bowl} ${low} C${cx + bowl * 1.16} ${low - dip * 0.12} ${cx + brim * 0.86} ${y - dip * 0.1} ${cx + brim} ${y + drop} C${cx + brim * 0.62} ${y + drop + dip * 1.1} ${cx - brim * 0.62} ${y + drop + dip * 1.1} ${cx - brim} ${y + drop}Z`;
    const H = low - top;
    d.metal(dome, "bronze", (g) => {
      ridge(g, `M${cx} ${top - 4} C${cx + bowl * 0.05} ${top + H * 0.4} ${cx + bowl * 0.05} ${top + H * 0.7} ${cx} ${low + dip}`, bowl * 0.1);
      for (const s of [-1, 1]) groove(g, `M${cx + s * bowl * 0.1} ${top} C${cx + s * bowl * 0.62} ${top + H * 0.2} ${cx + s * bowl * 0.62} ${top + H * 0.75} ${cx + s * bowl * 0.56} ${low + dip * 0.6}`, bowl * 0.022, 52);
      ridge(g, `M${cx - bowl} ${low - H * 0.13} C${cx - bowl * 0.5} ${low - H * 0.13 + dip * 1.05} ${cx + bowl * 0.5} ${low - H * 0.13 + dip * 1.05} ${cx + bowl} ${low - H * 0.13}`, bowl * 0.05);
    }, t);
    d.metal(rim, "bronze", (g) => {
      groove(g, `M${cx - brim * 0.96} ${y + drop - dip * 0.14} C${cx - brim * 0.6} ${y + drop + dip * 0.84} ${cx + brim * 0.6} ${y + drop + dip * 0.84} ${cx + brim * 0.96} ${y + drop - dip * 0.14}`, bowl * 0.028, 40);
      const f = cubic([cx - brim * 0.88, y + drop * 0.55, cx - brim * 0.5, y + drop * 0.55 + dip * 0.98, cx + brim * 0.5, y + drop * 0.55 + dip * 0.98, cx + brim * 0.88, y + drop * 0.55]); for (let i = 0; i < 13; i++) { const [X, Y] = f((i + 0.5) / 13); boss(g, X, Y, bowl * 0.036); }
    }, t);
    // Shade, lower right, and one light line on the left.
    d.clip(dome, () => d.ink(hatch(9, (i) => [cx + bowl * 1.02, low - H * 0.62 + i * H * 0.085, cx + bowl * (0.84 - i * 0.045), low - H * 0.55 + i * H * 0.088], t * 1.25)));
    d.clip(rim, () => d.ink(hatch(11, (i) => [cx + brim * (0.98 - i * 0.045), y + drop + dip * (0.02 + i * 0.075), cx + brim * (0.9 - i * 0.045), y + drop - dip * (0.5 - i * 0.05)], t * 1.1)));
    d.ink(wedge(cx - bowl * 0.8, low - H * 0.1, cx - bowl * 0.8, low - H * 0.62, cx - bowl * 0.36, top + H * 0.14, t * 1.5, 0.45), CREAM);
    if (backside) return;
    const by = low + dip * 0.66, order = [0, 6, 1, 5, 2, 4, 3];
    for (const i of order) { const a = (i - 3) * 25, l = ray * (1.28 - Math.abs(i - 3) * 0.06), p = move(NIB, cx, by, a, l * 1.15, l * 1.12); d.metal(p, "bronze", (g) => { g.fillStyle = "rgb(255,190,0)"; g.fill(move(NIB, cx, by, a, l, l)); groove(g, move(SLIT, cx, by, a, l * 1.15, l * 1.12), l * 0.04, 20); }, t * 0.62); d.line(move(SLIT, cx, by, a, l * 1.15, l * 1.12), t * 0.42); }
    const half = `M${cx - ray * 0.52} ${by + ray * 0.1} A${ray * 0.52} ${ray * 0.52} 0 0 1 ${cx + ray * 0.52} ${by + ray * 0.1} C${cx + ray * 0.2} ${by + ray * 0.2} ${cx - ray * 0.2} ${by + ray * 0.2} ${cx - ray * 0.52} ${by + ray * 0.1}Z`;
    d.metal(half, "bronze", (g) => { boss(g, cx, by, ray * 0.5); ridge(g, half, ray * 0.1); }, t * 0.62);
  };
  return turn ? d.at(cx, y, turn, 1, () => d.at(-cx, -y, 0, 1, draw)) : draw();
}

// ---------- Armour of the watch ----------
const CHEST = "M206 337 C186 366 166 410 152 462 L137 517 L339 517 L335 486 C331 440 314 390 277 337 C256 343 228 343 206 337Z";
/** A round plate for a shoulder, with three rings. */
function disc(d, x, y, a, b, turn, t, r3 = [0.8, 0.56, 0.32]) {
  const e = (q) => oval(x, y, a * q, b * q, turn); d.line(e(1), t * 3.6, CREAM);
  d.metal(e(1), "bronze", (g) => { ridge(g, e(0.95), a * 0.09); for (const q of r3) ridge(g, e(q), a * 0.1); boss(g, x, y, Math.min(a, b) * 0.2); for (let i = 0; i < 16; i++) { const k = (i / 16) * TAU, c = Math.cos(turn), s = Math.sin(turn), X = Math.cos(k) * a * 0.68, Y = Math.sin(k) * b * 0.68; boss(g, x + X * c - Y * s, y + X * s + Y * c, a * 0.045); } }, t);
  for (const q of r3.slice(0, 2)) d.line(e(q), t * 0.34);
  d.clip(e(0.97), () => d.ink(hatch(8, (i) => [x + a * Math.cos(0.15 + i * 0.15), y + b * Math.sin(0.15 + i * 0.15), x + a * 0.76 * Math.cos(0.05 + i * 0.15), y + b * 0.76 * Math.sin(0.05 + i * 0.15)], t)));
}

// ---------- A hem of letters ----------
function band(d, way, wide, t, size = 1) {
  const f = cubic(way), L = lengthOf(way), shape = along(way, 0, wide);
  d.line(along(way, wide + t * 1.4, wide + t * 1.9), t * 0.6, CREAM);
  d.metal(shape, "bronze", (g) => {
    for (const q of [0.24, 0.76]) groove(g, along(way, wide * q, wide * q), t * 0.5, 30);
    const n = Math.round(L / (wide * 0.24)); for (let i = 0; i < n; i++) for (const q of [0.12, 0.88]) { const [x, y, nx, ny] = f((i + 0.5) / n); boss(g, x + nx * wide * q, y + ny * wide * q, wide * 0.085); }
    g.fillStyle = "rgb(255,84,0)"; g.fill(along(way, wide * 0.26, wide * 0.74));
    each((p, flap) => { emboss(g, p, 220, t * 0.25); groove(g, flap, t * 0.4, 70); });
  }, t * 0.8);
  function each(use) { const m = Math.max(1, Math.round(L / (wide * 1.02 * size))); for (let i = 0; i < m; i++) { const [x, y, nx, ny, turn] = f((i + 0.5) / m), X = x + nx * wide * 0.43, Y = y + ny * wide * 0.43, s = wide * 0.6 * size; use(join(move(LETTER, X, Y, turn, s), ...WINGS.map((w) => move(w, X, Y, turn, s))), move(FLAP, X, Y, turn, s)); } }
  each((p, flap) => { d.line(p, t * 0.32); d.line(flap, t * 0.3); });
}

// ---------- Hands and shins ----------
export function greave(d, x, lean, kind = "bronze", cap = knee) {
  const p = `M${x - 42} 652 C${x - 30} 634 ${x + 28} 634 ${x + 40} 652 L${x + 35 + lean} 748 L${x + 22 + lean} 812 L${x - 2 + lean} 832 L${x - 26 + lean} 812 L${x - 40 + lean} 748Z`;
  for (const y of [694, 772]) { d.line(`M${x - 46 + lean} ${y} L${x + 42 + lean} ${y}`, 15); }
  d.metal(p, kind, (g) => { ridge(g, `M${x - 1} 660 L${x - 2 + lean} 828`, 9); groove(g, `M${x - 33} 690 L${x - 31 + lean} 748 L${x - 20 + lean} 800 M${x + 31} 690 L${x + 27 + lean} 748 L${x + 17 + lean} 800`, 3, 44); for (const y of [694, 772]) ridge(g, `M${x - 46} ${y} L${x + 46} ${y}`, 7); }, 4);
  d.clip(p, () => d.ink(hatch(12, (i) => [x + 42 + lean, 668 + i * 13, x + 22 - (i % 3) * 3 + lean, 671 + i * 12.6], 5))); d.ink(wedge(x - 30 + lean, 800, x - 36 + lean, 760, x - 31, 690, 4.5), CREAM);
  cap(d, x - 1, 654);
}
function knee(d, x, y) { d.metal(circle(x, y, 25), "bronze", (g) => { ridge(g, circle(x, y, 22), 5); for (let i = 0; i < 10; i++) emboss(g, move(NIB, x, y, i * 36, 19, 21), 196, 1); boss(g, x, y, 9); }, 4); for (let i = 0; i < 10; i++) d.line(move("M0 -.5 L0 -.86", x, y, i * 36, 20), 2); d.line(circle(x, y, 9.5), 2); }
export function glove(d, x, y, turn = 0, size = 1, kind = "bronze") {
  d.at(x, y, turn, size, () => {
    const cuff = "M-31 26 L31 26 L42 62 C16 72 -16 72 -42 62Z"; d.metal(cuff, kind, (g) => { ridge(g, "M-40 59 C-16 69 16 69 40 59", 7); ridge(g, "M-30 31 L30 31", 6); for (let i = -2; i < 3; i++) boss(g, i * 14, 47 + (4 - i * i) * 0.8, 3.4); }, 4);
    const fist = "M-33 -24 C-18 -36 16 -37 31 -23 C38 -8 37 18 29 28 C8 36 -20 34 -33 24 C-39 8 -39 -10 -33 -24Z";
    d.metal(fist, kind, (g) => { for (const [Y, n] of [[-18, 4], [0, 4], [17, 4]]) for (let i = 0; i < n; i++) emboss(g, oval(-23 + i * 15.5, Y, 7.4, 8), 212, 1.4); }, 4);
    for (const Y of [-9, 9]) d.line(`M-36 ${Y} C-12 ${Y - 5} 12 ${Y - 5} 35 ${Y}`, 2.4); for (const X of [-15.5, 0, 15.5]) d.line(`M${X} -32 L${X} 28`, 1.8);
    d.ink(hatch(5, (i) => [36, -14 + i * 9, 24, -12 + i * 9], 4));
  });
}

// ---------- A fish made of ink ----------
/** Round, with a tail like a veil. Its middle is (0, 0), and it looks to the right. About 130 long. */
const FISH = ["M-26 -14 C-52 -40 -84 -58 -104 -50 C-92 -38 -94 -28 -108 -18 C-94 -14 -92 -4 -106 8 C-90 10 -84 20 -92 36 C-66 34 -42 20 -24 14Z", "M-36 2 C-36 -28 -10 -42 14 -38 C38 -34 50 -14 48 6 C46 28 24 40 0 38 C-22 36 -36 22 -36 2Z", "M-10 -36 C-8 -54 8 -64 26 -62 C20 -54 20 -46 22 -36Z M-6 34 C-12 48 -6 58 6 64 C6 54 12 46 22 36Z"];
export function fish(d, look = [0, 0]) {
  for (const p of FISH) d.line(p, 9, CREAM);
  d.ink("M-26 -14 C-52 -40 -84 -58 -104 -50 C-92 -38 -94 -28 -108 -18 C-94 -14 -92 -4 -106 8 C-90 10 -84 20 -92 36 C-66 34 -42 20 -24 14Z");
  d.ink(join(wedge(-34, -12, -60, -30, -88, -42, 4.5, 0.3), wedge(-38, -3, -66, -10, -92, -14, 4, 0.3), wedge(-36, 6, -60, 8, -82, 24, 4.5, 0.3)), CREAM);
  d.ink("M-36 2 C-36 -28 -10 -42 14 -38 C38 -34 50 -14 48 6 C46 28 24 40 0 38 C-22 36 -36 22 -36 2Z");
  d.ink("M-10 -36 C-8 -54 8 -64 26 -62 C20 -54 20 -46 22 -36Z M-6 34 C-12 48 -6 58 6 64 C6 54 12 46 22 36Z"); d.ink(join(wedge(0, -40, 4, -50, 15, -57, 3), wedge(0, 40, 0, 50, 4, 57, 3)), CREAM);
  d.ink(wedge(-22, 12, -26, -12, -6, -27, 5, 0.5), CREAM); d.at(14, 32, 0, 0.92, () => eyes(d, look));
}
/** The line of ink it swims along. */
const loop = (d, x, y, a, b, turn, t) => { const p = []; for (let i = 0; i < 44; i++) { const u = i / 44, v = (i + 1.05) / 44, f = (k) => { const q = k * TAU * 0.86 + 0.5; return [x + Math.cos(q) * a * Math.cos(turn) - Math.sin(q) * b * Math.sin(turn), y + Math.cos(q) * a * Math.sin(turn) + Math.sin(q) * b * Math.cos(turn)]; }; const l = new Path2D(); l.moveTo(...f(u)); l.lineTo(...f(v)); d.line(l, t * (0.15 + 0.85 * Math.sin(u * Math.PI) ** 0.8)); } return p; };

// ---------- A plume ----------
/** A long feather along a curve: a black shaft, soft edges, and a few splits. */
export function feather(d, way, wide, color = CREAM, t = 4, seed = 1) {
  const f = cubic(way), next = rng(seed), w = (u) => wide * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88) ** 0.9) ** 0.62 * (0.35 + 0.65 * Math.min(1, u * 2.2)), n = 40, a = [], b = [];
  const splits = [0.3 + next() * 0.15, 0.55 + next() * 0.1, 0.75 + next() * 0.1];
  for (const [side, list] of [[1, a], [-1, b]]) for (let i = 0; i <= n; i++) { const u = i / n, [x, y, nx, ny] = f(u), cut = splits.some((s) => Math.abs(u - s - side * 0.03) < 0.014) ? 0.45 : 1; list.push([x + nx * w(u) * cut * side, y + ny * w(u) * cut * side]); }
  const p = new Path2D(); for (const q of [...a, ...b.reverse()]) p.lineTo(...q); p.closePath(); d.shape(p, color, t);
  d.clip(p, () => { const barbs = []; for (let i = 3; i < n; i++) for (const s of [1, -1]) { if (next() < 0.25) continue; const u = i / n, [x, y, nx, ny] = f(u), [X, Y] = f(Math.min(1, u + 0.07)), q = w(u) * (s < 0 ? 0.95 : 0.6); barbs.push(wedge(X + nx * q * s * 1.05, Y + ny * q * s * 1.05, (x + X) / 2 + nx * q * s * 0.7, (y + Y) / 2 + ny * q * s * 0.7, x + nx * q * s * 0.3, y + ny * q * s * 0.3, t * (s < 0 ? 1 : 0.55), 0.15)); } d.ink(join(barbs)); });
  d.line(along(way, 0.3, -0.3), t * 0.8);
}
const PLUME = { // nine feathers, from the back to the front: [end x, end y, how far it bends, width]
  spread: [[-196, 10, -60, 25], [-182, -52, -44, 26], [-160, -110, -30, 27], [64, -96, 60, 23], [-122, -160, -14, 28], [30, -142, 44, 25], [-78, -192, 2, 28], [-10, -182, 24, 27], [-42, -208, 12, 28]],
};
/** `less`: how large the two feathers that fall to the other side are. */
function plume(d, x, y, size, mirror = 1, t = 4, less = 1) {
  PLUME.spread.forEach(([ex, ey, bend, wide], i) => d.at(x, y, 0, size * (i === 3 || i === 5 ? less : 1), () => feather(d, [0, 0, (mirror * bend) / 2 + mirror * 14, -96, mirror * (ex * 0.55 + 10), Math.min(ey - 66, -150), mirror * ex, ey], wide, i === 0 || i === 3 ? RED : CREAM, t / size, 3 + i), size));
}
/** The knight's helmet. Coordinates as if the head were 232 wide at x = 0; the face stays free. */
function beaked(d, { cx, cy, size, turn = 0, t = 5, backside = false }) {
  d.at(cx, cy, turn, size, () => {
    const T = t / size;
    if (backside) {
      const dome = "M-122 60 C-130 -40 -84 -122 0 -122 C84 -122 130 -40 122 60 L128 112 C80 136 -80 136 -128 112Z";
      d.metal(dome, "silver", (g) => { ridge(g, "M0 -124 L0 126", 15); groove(g, "M-60 -98 C-92 -40 -90 40 -84 124 M60 -98 C92 -40 90 40 84 124", 3, 50); ridge(g, "M-130 74 C-80 98 80 98 130 74", 8); for (let i = 0; i < 9; i++) boss(g, -96 + i * 24, 108 - Math.abs(i - 4) * 2.4, 4.4); }, T);
      d.clip(dome, () => d.ink(hatch(13, (i) => [132, -40 + i * 13, 96 - (i % 3) * 6, -36 + i * 13], 6))); d.ink(wedge(-98, 60, -104, -40, -52, -98, 7), CREAM); d.line("M-127 76 C-80 100 80 100 127 76", 2.4);
      return d.metal("M-9 -130 C-9 -140 9 -140 9 -130 L11 60 C11 74 -11 74 -11 60Z", "silver", (g) => ridge(g, "M0 -134 L0 64", 9), T * 0.7);
    }
    const shell = "M-118 104 C-132 20 -126 -120 0 -122 C126 -120 132 20 118 104 L84 110 C92 70 90 34 78 20 C40 4 -40 4 -78 20 C-90 34 -92 70 -84 110Z";
    d.metal(shell, "silver", (g) => { groove(g, "M-70 -92 C-100 -50 -102 10 -100 104 M70 -92 C100 -50 102 10 100 104", 3, 50); ridge(g, "M-86 108 C-94 70 -92 34 -79 18 C-40 2 40 2 79 18 C92 34 94 70 86 108", 7); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) boss(g, s * (106 - i * 0.5), 88 - i * 20, 3.6); }, T);
    d.clip(shell, () => d.ink(hatch(12, (i) => [130, -52 + i * 13, 100 - (i % 3) * 5, -48 + i * 13], 6)));
    d.ink(wedge(-106, 70, -116, -10, -84, -70, 6), CREAM);
    d.metal("M-8 -134 C-8 -144 8 -144 8 -134 L10 -60 L-10 -60Z", "silver", (g) => ridge(g, "M0 -140 L0 -60", 9), T * 0.7);
    // The visor, pushed up: a beak that points at the sky, with slits and small holes for air.
    const beak = "M-126 14 C-112 -30 -50 -62 0 -104 C50 -62 112 -30 126 14 C80 34 40 24 0 30 C-40 24 -80 34 -126 14Z";
    d.metal(beak, "silver", (g) => { ridge(g, "M0 -104 L0 30", 8); groove(g, "M-104 10 C-90 -18 -46 -42 -12 -66 M104 10 C90 -18 46 -42 12 -66", 3, 56); ridge(g, "M-124 10 C-80 28 -40 18 0 24 C40 18 80 28 124 10", 6); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) boss(g, s * (22 + i * 15), 4 - j * 13 - i * 1, 3); }, T);
    d.ink("M-92 -2 C-72 -20 -46 -32 -20 -42 L-22 -34 C-44 -24 -66 -12 -84 3Z M92 -2 C72 -20 46 -32 20 -42 L22 -34 C44 -24 66 -12 84 3Z");
    d.line("M0 -98 L0 26", 2.2);
    for (const s of [-1, 1]) d.metal(circle(s * 116, 18, 13), "silver", (g) => { boss(g, s * 116, 18, 12); }, T * 0.7);
  });
}

/** Cloaks that reach the ground. From behind they hide the hands. */
export const LONG = new Set(["long-mantle", "winter-mantle", "scale-cloak", "cloud-mantle", "night-mantle", "every-sky"]);
export const B = {
  "sunrise-helmet": {
    front: { head(d) { kettle(d, { cx: 232, top: 26, bowl: 120, brim: 176, y: 138, drop: 16, dip: 28, t: 5, ray: 46 }); } },
    back: { head(d) { kettle(d, { cx: 225, top: -18, bowl: 126, brim: 180, y: 112, drop: 16, dip: 34, t: 5, backside: true }); } },
    face: { head(d) { kettle(d, { cx: 520, top: -46, bowl: 334, brim: 498, y: 268, drop: 44, dip: 74, turn: -4, t: 11, ray: 128 }); } },
  },
  "watch-bronze": {
    front: {
      body(d) {
        d.metal(CHEST, "bronze", (g) => { ridge(g, "M239 338 L239 520", 9); groove(g, "M214 348 C196 376 178 418 166 464 L154 508 L228 508 L228 350Z M268 348 C300 388 318 440 322 486 L324 508 L250 508 L250 350Z", 3, 46); for (const [x, y] of [[205, 372], [188, 410], [174, 452], [163, 492], [283, 372], [301, 410], [311, 452], [314, 492]]) boss(g, x, y, 4.5); }, 3);
        d.clip(CHEST, () => { d.ink(hatch(12, (i) => [340, 372 + i * 12.6, 312 - (i % 3) * 7, 376 + i * 12.4], 6)); d.ink(wedge(182, 496, 190, 430, 212, 376, 5), CREAM); }); d.line("M239 342 L239 514", 2.4);
        d.metal(circle(234, 535, 26), "bronze", (g) => { ridge(g, circle(234, 535, 22), 6); boss(g, 234, 535, 12); }, 4); d.line(circle(234, 535, 15), 2);
      },
      shoulders(d) { disc(d, 108, 384, 50, 60, 0.28, 5); disc(d, 356, 376, 44, 56, -0.3, 5); },
    },
    back: { shoulders(d) { disc(d, 74, 348, 25, 54, 0.34, 5); disc(d, 398, 346, 25, 54, -0.34, 5); } },
    face: {
      body(d) { const p = "M392 786 C470 806 600 806 690 780 L760 890 L322 890Z"; d.metal(p, "bronze", (g) => { ridge(g, "M540 790 L540 890", 20); groove(g, "M410 810 C470 824 510 826 522 824 L522 890 M686 802 C640 818 580 826 558 824 L558 890", 6, 46); for (const [x, y] of [[420, 838], [400, 868], [680, 832], [704, 864]]) boss(g, x, y, 10); }, 7); d.line("M540 800 L540 890", 5); d.ink(hatch(6, (i) => [758 - 0, 800 + i * 15, 690 - (i % 2) * 14, 806 + i * 15], 11)); },
      shoulders(d) { disc(d, 200, 902, 150, 150, 0, 9); disc(d, 826, 892, 152, 152, 0, 9); },
    },
  },
  "ring-cloak": {
    front: { cloak(d) { d.erase(poly(0, 652, 112, 652, 112, 680, 0, 680)).ink("M20 590 L122 590 L106 656 C76 666 36 666 6 657Z"); band(d, [6, 657, 38, 666, 76, 666, 107, 655], 46, 4.5); band(d, [337, 506, 352, 500, 378, 486, 396, 470], 30, 4); } },
    back: {
      cloak(d) {
        const way = [3, 540, 130, 640, 330, 655, 467, 622]; d.erase("M380 596 L470 590 L470 660 L380 660Z");
        d.over("M100 300 L376 300 L480 640 L120 640 L98 470Z").ink("M3 540 C130 640 330 655 467 622 L440 470 L130 470 L58 556Z");
        d.ink(join(wedge(388, 340, 416, 450, 412, 588, 8, 0.45), wedge(404, 372, 438, 470, 444, 600, 6, 0.5), wedge(126, 440, 110, 490, 104, 556, 6, 0.5)), CREAM); band(d, way, 46, 4.5); },
    },
    face: { cloak(d) { for (const [way, w] of [[[372, 794, 352, 824, 330, 856, 306, 890], 44], [[838, 890, 820, 850, 806, 812, 782, 764], 44]]) { d.line(along(way, -5, -9), 5, CREAM); band(d, way, w, 8, 1.1); } } },
  },
  "leaf-nib": { above: 30, loose: A["lantern-pen"].loose, front: { pen(d, look, live) {
    A["lantern-pen"].front.pen(d, look, live);
    const nib = "M435 -20 C466 24 494 70 486 112 C480 138 464 152 454 160 L416 160 C406 152 390 138 384 112 C376 70 404 24 435 -20Z";
    d.metal(nib, "bronze", (g) => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) groove(g, `M${435 + s * (8 + i * 2)} ${150 - i * 3} C${435 + s * (14 + i * 8)} ${112 - i * 6} ${435 + s * (16 + i * 7)} ${70 + i * 2} ${435 + s * (5 + i * 1.5)} ${20 + i * 12}`, 2.4, 40); ridge(g, nib, 6); }, 5);
    for (const s of [-1, 1]) for (const i of [1, 3]) d.line(`M${435 + s * (8 + i * 2)} ${150 - i * 3} C${435 + s * (14 + i * 8)} ${112 - i * 6} ${435 + s * (16 + i * 7)} ${70 + i * 2} ${435 + s * (5 + i * 1.5)} ${20 + i * 12}`, 1.6);
    d.line("M435 -14 L435 96", 3.4); d.ink(circle(435, 102, 8.5)); d.clip(nib, () => d.ink(hatch(8, (i) => [490, 74 + i * 9, 470 - i * 2, 76 + i * 9], 5)));
    d.metal("M411 842 L448 842 L443 892 L416 892Z", "bronze", (g) => { ridge(g, "M410 849 L449 849", 8); ridge(g, "M429 858 L429 890", 6); }, 4);
  } } },
  "bronze-greaves": {
    front: { legs(d) { greave(d, 174, -11); greave(d, 292, 11); }, hand(d) { glove(d, 434, 408, 4, 0.98); } },
    back: {
      legs(d) { for (const [x, l] of [[164, -12], [288, 12]]) { for (const y of [662, 742]) { d.line(`M${x - 40 + l * 0.6} ${y} L${x + 40 + l * 0.6} ${y}`, 15); d.line(`M${x - 40 + l * 0.6} ${y} L${x + 40 + l * 0.6} ${y}`, 2, CREAM); } for (const s of [-1, 1]) { const q = `M${x + s * 46} 628 C${x + s * 30} 640 ${x + s * 30} 740 ${x + l + s * 26} 790 L${x + l + s * 40} 780 C${x + s * 50} 730 ${x + s * 52} 680 ${x + s * 46} 628Z`; d.metal(q, "bronze", (g) => ridge(g, q, 6), 3.6); } } },
      hand(d, look) { if (!LONG.has(look.cloak?.id)) glove(d, 41, 584, 186, 0.96); },
    },
  },
  "drum-shield": {
    front: { behind(d) { drumFace(d, 236, 342, 212, { t: 6 }); } },
    back: { back(d) { drumFace(d, 226, 404, 170, { t: 6 }); d.ink(hatch(12, (i) => { const a = 0.05 + i * 0.1; return [226 + Math.cos(a) * 168, 404 + Math.sin(a) * 168, 226 + Math.cos(a - 0.05) * 146, 404 + Math.sin(a - 0.05) * 146]; }, 7)); } },
    face: { behind(d) { drumFace(d, 512, 838, 466, { t: 11, fine: 0.9 }); } },
  },
  "blot-fish": {
    reach: 98, eyes: { front: [[-14, 712, -10, 0.72], [14, 32, 0, 0.92]], face: [[118, 742, -12, 1.55], [14, 32, 0, 0.92]] },
    loose: { front: { slot: "companion", sort: "swim", x: -14, y: 712, box: [-92, -60, 50, 60], turn: -10, size: 0.72, draw: (d) => fish(d) } },
    front: { near(d, look, live) { loop(d, -6, 742, 70, 26, -0.2, 7); if (!live) d.at(-14, 712, -10, 0.72, () => fish(d)); } },
    face: { near(d) { loop(d, 130, 800, 150, 50, -0.24, 15); d.at(118, 742, -12, 1.55, () => fish(d, [0.9, -0.5])); } },
  },
  "plumed-helmet": {
    above: 205,
    front: { head(d) { plume(d, 234, 22, 0.98); beaked(d, { cx: 232, cy: 150, size: 1, t: 5 }); } },
    back: { head(d) { beaked(d, { cx: 225, cy: 120, size: 1.02, t: 5, backside: true }); plume(d, 225, -10, 0.98, -1); } },
    face: { head(d) { d.at(506, -80, -34, 1, () => plume(d, 0, 0, 2.75, 1, 9, 0.6)); beaked(d, { cx: 520, cy: 288, size: 2.78, turn: -3, t: 11 }); } },
  },
};
