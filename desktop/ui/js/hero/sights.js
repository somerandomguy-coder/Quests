// SPOILERS. Nam, please close this file: it draws pictures that wait for you on the hero page.
//
// What can be behind the hero on the big card, after the first three in portrait.js. Each one says what lies under the gold, the gold itself, and what lies over it.
import { INK, CREAM, TAU, rng, tone, sheet } from "./ink.js";
import { through, share, Desk, P, circle, oval, poly, join, wedge, hatch, groove, ridge, boss, move, high, RED } from "./brush.js";
import { shape, frame, inPicture, goldLines, goldPlate, night, rules, glints, studs, under, over } from "./portrait.js";
import { track, serpent, profile, flame, wire, gold, cloud, pearl } from "./gear-f.js";
import { banks } from "./gear-g.js";
import { sky } from "./gear-j.js";
import { SIGNS } from "./gear-k.js";
import { drawLand } from "../scenes/s100-b.js";

/** Drawn on a desk as large as the card: `paint(d, s, w, h)`. Gives the ink, the plate, and where things sit. */
// A large one is a generator that rests now and then. `ahead` gives its parts one by one, for quiet moments.
// `free`: it may go over the frame. Then `shadow` is its whole shape, to clear what lies there.
const desk = (paint, free = false) => {
  const all = new Map(), name = (w, h) => `${w}|${h}`, put = (k, v) => { if (all.size > 3) all.clear(); all.set(k, v); return v; };
  function* make(w, h) { const s = shape(w, h), d = new Desk(w, h, 1, 0, 0); if (!free) for (const g of d.all) { g.save(); g.clip(poly(s.x, s.top, s.x + s.pw, s.top, s.x + s.pw, s.foot, s.x, s.foot)); } const rest = paint(d, s, w, h); if (rest?.next) yield* rest; if (!free) for (const g of d.all) g.restore(); yield;
    let shadow = null; if (free) { shadow = document.createElement("canvas"); shadow.width = d.I.canvas.width; shadow.height = d.I.canvas.height; const g = shadow.getContext("2d", { willReadFrequently: true }); for (const q of [d.I, d.M]) g.drawImage(q.canvas, 0, 0, shadow.width, shadow.height); } return { s, shadow, ...(yield* d.finish(0)) }; }
  const at = (w, h) => all.get(name(w, h)) ?? put(name(w, h), through(make(w, h)));
  at.ahead = (w, h, pace) => share(() => make(w, h), () => all.has(name(w, h)), (value) => put(name(w, h), value), pace);
  return at;
};
/** Where small things in the air lie before the wind takes them: flakes, ash. `box`: left, top, right and lower edge in widths of the card. */
export function scatter({ n, box: [l, t, r, b], colors, size, seed = 3, fall = null }, w) { const next = rng(seed), W = (r - l) * w, H = (b - t) * w; return Array.from({ length: n }, () => ({ x: next() * W, y: next() * H, s: (0.45 + next() * 0.55) * size * w, a: fall ?? next() * TAU, c: colors[Math.floor(next() * colors.length)], u: 0, v: 0 })); }
const lie = (g, w, specks) => { for (const p of scatter(specks, w)) { g.fillStyle = p.c; g.beginPath(); g.ellipse(p.x + specks.box[0] * w, p.y + specks.box[1] * w, p.s, p.s * (specks.flat ?? 0.5), p.a, 0, TAU); g.fill(); } };
/** A picture from a desk: its metal comes into the frame's plate wherever there is any. `lines`: with the gold focus lines. `specks` are part of the picture, but on the hero page (`live`) they're a layer of their own. */
const sight = (name, at, { under, lines = false, over = null, more = null, specks = null }) => ({
  mixed: true, under, ahead: at.ahead, specks,
  plate: (w, h, level = 1) => sheet(`${name}|${w}|${h}|${level}`, w, h, (g) => { const { s, plate } = at(w, h); frame(g, w, h, level); if (lines) inPicture(g, s, () => goldLines(g, w, s)); g.save(); g.globalCompositeOperation = "lighten"; g.drawImage(plate, 0, 0, w, h); g.restore(); more?.(g, s, w, h); }),
  over(g, w, h, level = 1, live = false) {
    const { s, ink, shadow } = at(w, h), edge = () => { rules(g, w, h, s); glints(g, w, h, level); };
    if (shadow) { edge(); g.save(); g.globalCompositeOperation = "destination-out"; g.drawImage(shadow, 0, 0, w, h); g.restore(); }
    g.drawImage(ink, 0, 0, w, h); over?.(g, s, w, h); if (specks && !live) inPicture(g, s, () => lie(g, w, specks)); if (!shadow) edge();
  },
});

// ---------- The moon over a tower ----------
const moon = (w, h) => { const s = shape(w, h); return { ...s, cy: s.top + w * 0.47, r: w * 0.36 }; };
const CRATERS = [[-0.42, -0.34, 0.17], [0.1, -0.62, 0.1], [0.44, -0.3, 0.2], [-0.12, -0.16, 0.09], [-0.66, 0.06, 0.1], [0.72, 0.12, 0.09], [0.3, -0.72, 0.05], [-0.2, -0.78, 0.055], [-0.74, -0.3, 0.06], [0.2, -0.06, 0.05]];
const towerMoon = desk((d, _, w, h) => {
  const s = moon(w, h), { cx, cy, r } = s, u = w / 100, t = w * 0.006;
  d.metal(circle(cx, cy, r), "silver", (g) => { ridge(g, circle(cx, cy, r * 0.97), r * 0.05); for (const [x, y, q] of CRATERS) { const X = cx + x * r, Y = cy + y * r, R = q * r; const c = g.createRadialGradient(X + R * 0.1, Y + R * 0.14, 0, X, Y, R); for (const [k, v] of [[0, 84], [0.66, 96], [0.84, 196], [1, 128]]) c.addColorStop(k, `rgb(255,${v},0)`); g.fillStyle = c; g.fill(circle(X, Y, R)); } }, t);
  for (const [x, y, q] of CRATERS) d.ink(hatch(5, (i) => { const a = -0.5 + i * 0.3; return [cx + x * r + Math.cos(a) * q * r, cy + y * r + Math.sin(a) * q * r, cx + x * r + Math.cos(a) * q * r * 0.72, cy + y * r + Math.sin(a) * q * r * 0.72]; }, t * 0.8));
  // Thin clouds lie across its foot.
  for (const [x, y, l, k] of [[16, 82, 30, 1.1], [60, 77, 30, 0.9], [8, 96, 26, 1.3], [70, 92, 24, 1.2]]) { const c = wedge(x * u, y * u, (x + l / 2) * u, (y - 1.4) * u, (x + l) * u, y * u, k * 2.1 * u, 0.5); d.line(c, t * 1.6).ink(c, CREAM); }
  // The tower on its rock, on the right, with a flag.
  const X = (v) => v * u;
  d.at(w, 0, 0, -1, () => {
    const rock = P(`M0 ${X(200)} L0 ${X(112)} C${X(9)} ${X(106)} ${X(11)} ${X(103)} ${X(15)} ${X(102)} L${X(25)} ${X(102)} C${X(29)} ${X(112)} ${X(36)} ${X(126)} ${X(40)} ${X(146)} L${X(44)} ${X(200)}Z`);
    const tower = poly(...[[12.6, 106], [13.6, 74], [11.8, 72.6], [11.8, 67.4], [14, 67.4], [14, 69.6], [15.8, 69.6], [15.8, 67.4], [18, 67.4], [18, 69.6], [19.8, 69.6], [19.8, 67.4], [22, 67.4], [22, 69.6], [23.8, 69.6], [23.8, 67.4], [26, 67.4], [26, 72.6], [24.2, 74], [25.2, 106]].flat().map(X)), turret = poly(...[[17, 69], [17, 57], [15.8, 57], [20.4, 46], [25, 57], [23.8, 57], [23.8, 69]].flat().map(X));
    // A long bridge that stops in the air. On the other side the rest of it waits.
    const deck = (a, b) => P(`M${X(a)} ${X(88)} L${X(b)} ${X(88)} L${X(b)} ${X(92.2)} L${X(a)} ${X(92.2)}Z`), pier = (x) => P(`M${X(x - 1.6)} ${X(91)} L${X(x - 1.2)} ${X(200)} L${X(x + 1.2)} ${X(200)} L${X(x + 1.6)} ${X(91)} C${X(x + 2.6)} ${X(96)} ${X(x + 5)} ${X(98)} ${X(x + 6.4)} ${X(98)} L${X(x + 6.4)} ${X(91)}Z`);
    const torn = poly(...[[79, 88], [82.6, 88], [81.6, 89.4], [84, 90], [81.4, 91.2], [82, 92.2], [79, 92.2]].flat().map(X)), far = poly(...[[100, 88], [88, 88], [86.8, 89], [88.4, 90], [86.2, 91], [88, 92.2], [100, 92.2]].flat().map(X));
    const bridge = join(deck(24, 80), torn, far, ...[34, 48, 62, 75].map(pier)); d.line(bridge, t * 2.2, CREAM).ink(bridge); d.line(`M${X(26)} ${X(85.4)} L${X(79)} ${X(85.4)} M${X(89)} ${X(85.4)} L${X(99)} ${X(85.4)}`, t * 0.8, CREAM); for (let i = 0; i < 17; i++) if (i !== 15) d.line(`M${X(27 + i * 4)} ${X(85.4)} L${X(27 + i * 4)} ${X(88)}`, t * 0.7, CREAM);
    d.line(join(turret, tower, rock), t * 2.4, CREAM).ink(join(turret, tower, rock));
    d.ink(join(hatch(7, (i) => [X(14), X(77 + i * 4), X(16.4 + (i % 2)), X(78 + i * 4)], t * 0.9), hatch(6, (i) => [X(4 + i * 5.6), X(116 + (i % 3) * 7), X(9 + i * 5.6), X(121 + (i % 3) * 7)], t)), CREAM);
    for (const [x, y] of [[19.4, 79], [19.4, 91], [19.4, 60.6]]) d.metal(P(`M${X(x)} ${X(y + 3.6)} L${X(x)} ${X(y + 1)} C${X(x)} ${X(y - 0.8)} ${X(x + 2.2)} ${X(y - 0.8)} ${X(x + 2.2)} ${X(y + 1)} L${X(x + 2.2)} ${X(y + 3.6)}Z`), "gold", null, 0);
    d.line(`M${X(20.4)} ${X(47)} L${X(20.4)} ${X(33)}`, t * 2.6, CREAM).line(`M${X(20.4)} ${X(47)} L${X(20.4)} ${X(33)}`, t * 1.2); const flag = P(`M${X(20.4)} ${X(33.4)} C${X(25)} ${X(31.4)} ${X(27)} ${X(35.6)} ${X(34)} ${X(33)} L${X(31)} ${X(36.8)} L${X(34)} ${X(41)} C${X(28)} ${X(42.6)} ${X(25)} ${X(38.8)} ${X(20.4)} ${X(41)}Z`); d.line(flag, t * 2.8, CREAM).shape(flag, RED, t * 0.9);
  }, 1);
});
/** A thin line of silver inside the gold frame. */
const silverLine = (g, s, w, h) => { const i = s.e + s.band + w * 0.012, q = w * 0.008; g.strokeStyle = "rgb(255,128,80)"; g.lineWidth = q; g.strokeRect(i + q, i + q, w - 2 * (i + q), h - 2 * (i + q)); g.strokeStyle = "rgb(255,215,80)"; g.lineWidth = q * 0.4; g.strokeRect(i + q, i + q, w - 2 * (i + q), h - 2 * (i + q)); };

// ---------- The eye ----------
const sun = (w, h) => { const s = shape(w, h); return { ...s, cx: w * 0.5, cy: s.top + w * 0.375, r: w * 0.33 }; };
const SCALE = "M-1 -.3 C-1.04 .3 -.62 .8 0 1.28 C.62 .8 1.04 .3 1 -.3Z";
/** Scales in rings around the eye, pointing away from it. The inner rings lie on the outer ones. `a` and `b`: half the width and height of the opening. */
function* scales(d, s, w, a, b) {
  const rings = []; for (let o = 0, q = w * 0.05; o < w * 1.25; o += q * 0.86, q *= 1.07) rings.push([o, q]);
  for (const [i, [o, q]] of rings.reverse().entries()) {
    if (i % 4 === 3) yield; const A = a + o, B = b + o, n = Math.round((Math.PI * (A + B)) / (q * 1.74));
    for (let j = 0; j < n; j++) {
      const u = ((j + (i % 2) / 2) / n) * TAU, x = s.cx + Math.cos(u) * A, y = s.cy + Math.sin(u) * B; if (x < s.x - q * 1.5 || x > s.x + s.pw + q * 1.5 || y < s.top - q * 1.5 || y > s.foot + q * 1.5) continue;
      const turn = (Math.atan2(Math.sin(u) / B, Math.cos(u) / A) * 180) / Math.PI - 90, p = new Path2D(); p.addPath(P(SCALE), new DOMMatrix().translate(x, y).rotate(turn).scale(q)); const mid = new Path2D(); mid.addPath(P("M0 -.2 L0 1.04"), new DOMMatrix().translate(x, y).rotate(turn).scale(q));
      const g = d.M; g.save(); g.globalCompositeOperation = "source-atop"; groove(g, p, w * 0.018, 12); g.restore(); d.metal(p, "iron", (m) => { ridge(m, p, q * 0.14); ridge(m, mid, q * 0.3); }, w * 0.0042);
    }
  }
}
/** The opening: pointed at both ends, a little slanted. */
const almond = (s, w, k = 1) => { const a = w * 0.455 * k, up = w * 0.335 * k, low = w * 0.33 * k, { cx, cy } = s; return P(`M${cx - a} ${cy + w * 0.045} C${cx - a * 0.62} ${cy - up * 1.14} ${cx + a * 0.5} ${cy - up * 1.34} ${cx + a} ${cy - w * 0.045} C${cx + a * 0.62} ${cy + low * 1.18} ${cx - a * 0.5} ${cy + low * 1.34} ${cx - a} ${cy + w * 0.045}Z`); };
const pupil = (r) => P(`M0 ${-r * 0.93} C${r * 0.1} ${-r * 0.5} ${r * 0.19} ${-r * 0.24} ${r * 0.19} 0 C${r * 0.19} ${r * 0.24} ${r * 0.1} ${r * 0.5} 0 ${r * 0.93} C${-r * 0.1} ${r * 0.5} ${-r * 0.19} ${r * 0.24} ${-r * 0.19} 0 C${-r * 0.19} ${-r * 0.24} ${-r * 0.1} ${-r * 0.5} 0 ${-r * 0.93}Z`);
const eyeOpen = desk(function* (d, _, w, h) {
  const s = sun(w, h), { cx, cy, r } = s, t = w * 0.006, next = rng(36); yield* scales(d, s, w, w * 0.45, w * 0.33); yield;
  const hole = almond(s, w); d.line(hole, t * 5).ink(hole);
  d.clip(hole, () => {
    d.ink(hole, "#4a0f0c"); d.ink(hatch(26, (i) => { const a = (i / 26) * TAU; return [cx + Math.cos(a) * w * 0.47, cy + Math.sin(a) * w * 0.4, cx + Math.cos(a) * r * 1.02, cy + Math.sin(a) * r * 1.02]; }, t * 2.4));
    d.metal(circle(cx, cy, r), "gold", (g) => {
      for (let i = 0; i < 260; i++) { const a = ((i + next() * 0.7) / 260) * TAU, q = 0.2 + next() * 0.3, e = 0.66 + next() * 0.3, l = new Path2D(); l.moveTo(cx + Math.cos(a) * r * q, cy + Math.sin(a) * r * q); l.lineTo(cx + Math.cos(a + 0.02) * r * e, cy + Math.sin(a + 0.02) * r * e); if (i % 3) groove(g, l, r * 0.011, 50 + next() * 40); else ridge(g, l, r * 0.02); }
      ridge(g, circle(cx, cy, r * 0.965), r * 0.05);
    }, t * 1.3);
    const rays = (n, from, to, wide) => d.ink(join(Array.from({ length: n }, () => { const a = next() * TAU, q = from + next() * 0.06, e = to + next() * 0.16; return wedge(cx + Math.cos(a) * r * q, cy + Math.sin(a) * r * q, cx + Math.cos(a) * r * (q + e) * 0.5, cy + Math.sin(a) * r * (q + e) * 0.5, cx + Math.cos(a + 0.03) * r * e, cy + Math.sin(a + 0.03) * r * e, wide, 0.1); })));
    rays(84, 0.94, 0.56, t * 1.5); rays(40, 0.2, 0.34, t * 1.2);
    // The upper lid throws its shadow on it.
    d.ink(P(`M${cx - w * 0.5} ${cy - w * 0.5} L${cx + w * 0.5} ${cy - w * 0.5} L${cx + w * 0.47} ${cy - w * 0.04} C${cx + w * 0.24} ${cy - w * 0.38} ${cx - w * 0.28} ${cy - w * 0.31} ${cx - w * 0.47} ${cy + w * 0.06}Z`));
  });
  for (const [k, q] of [[1.035, 0.03]]) { const lid = almond(s, w, k); d.line(lid, w * q + t * 2); } d.line(almond(s, w, 1.035), w * 0.008, "#6a5a4a");
});
// Shut, the lower lid comes up to meet the upper one, as with every lizard. So the line between them lies high.
const meet = (s, w) => (X) => s.cy - w * 0.115 * (1 - (X / (w * 0.47)) ** 2) - X * 0.075;
const eyeShut = desk(function* (d, _, w, h) {
  const s = sun(w, h), { cx, cy } = s, t = w * 0.006, q = w * 0.043, Y = meet(s, w); yield* scales(d, s, w, w * 0.45, w * 0.33);
  const hole = almond(s, w, 1.02), end = w * 0.5, line = new Path2D(); for (let X = -end; X <= end; X += w * 0.02) line.lineTo(cx + X, Y(X)); d.line(hole, t * 4).ink(hole);
  for (const up of [true, false]) {
    yield; const side = up ? -1 : 1, half = new Path2D(line); half.lineTo(cx + end, cy + side * w * 0.6); half.lineTo(cx - end, cy + side * w * 0.6); half.closePath();
    d.clip(hole, () => d.clip(half, () => { for (let i = 0; i < 16; i++) for (let j = -7; j <= 7; j++) {
      const X = (j + (i % 2) / 2) * q * 1.7, slope = (Y(X + 1) - Y(X - 1)) / 2, flat = Math.max(0, 1 - i / 13), m = new DOMMatrix().translate(cx + X, Y(X) * flat + (1 - flat) * (cy + side * w * 0.36) + side * q * (0.75 + i * 0.78 * (1 - (1 - flat) * 0.4))).rotate((Math.atan(slope * flat) * 180) / Math.PI + (up ? 0 : 180)).scale(q), p = new Path2D(), mid = new Path2D(); p.addPath(P(SCALE), m); mid.addPath(P("M0 -.2 L0 1.04"), m);
      const g = d.M; g.save(); g.globalCompositeOperation = "source-atop"; groove(g, p, w * 0.016, 12); g.restore(); d.metal(p, "iron", (k) => { ridge(k, p, q * 0.14); ridge(k, mid, q * 0.3); }, w * 0.0042);
    } }));
  }
  // One line of light where they meet.
  d.clip(hole, () => d.line(line, w * 0.036).line(line, w * 0.015, "#a8341a").line(line, w * 0.0075, "#ffb765")); d.line(almond(s, w, 1.035), w * 0.03 + t * 2).line(almond(s, w, 1.035), w * 0.008, "#6a5a4a");
});
const dark = (g, w, h) => { const s = shape(w, h); inPicture(g, s, () => { g.fillStyle = INK; g.fillRect(s.x, s.top, s.pw, s.ph); }); };
const eye = sight("the-eye", eyeOpen, { under: dark });
/** The slit is a layer of its own on the page, so it can turn. Everywhere else it's part of the picture. */
const open = { ...eye, slit: (w, h) => { const { cx: x, cy: y, r } = sun(w, h); return { x, y, r, path: pupil }; }, over(g, w, h, level = 1, live = false) { if (!live) { const { cx, cy, r } = sun(w, h); g.save(); g.translate(cx, cy); g.fillStyle = INK; g.fill(pupil(r)); g.restore(); } eye.over(g, w, h, level); } };
const ash = { n: 46, box: [0.082, 0.175, 0.918, 1.2], colors: ["#efe7d3e0", "#efe7d3c0", "#cfc4b2d0", "#ffa95ee8"], size: 0.0105, seed: 40, flat: 0.45 };

// ---------- A wood in winter ----------
const pale = (w, h) => { const s = shape(w, h); return { ...s, cy: s.top + w * 0.44, r: w * 0.27 }; }, SKY = "#b9c3c6", GROUND = 1.0;
const winter = (g, w, h) => { const s = pale(w, h); inPicture(g, s, () => { g.fillStyle = SKY; g.fillRect(s.x, s.top, s.pw, s.ph); g.fillStyle = "#d9ddd9"; tone(g, { x: s.x, y: s.top + w * 0.3, w: s.pw, h: w * 0.62, step: w / 84 }, (x, y) => Math.max(0, (y - s.top - w * 0.3) / (w * 0.56)) * 0.8, "#66747a"); }); };
// Seven birches: where each stands, how wide it is, and where it meets the snow. Far ones are thin and end higher.
const BIRCHES = [[0.7, 0.014, 0.985], [0.315, 0.016, 0.985], [0.765, 0.021, 1.0], [0.258, 0.024, 1.01], [0.9, 0.032, 1.05], [0.108, 0.033, 1.07], [0.832, 0.05, 1.11]];
function birch(d, [x, r, low], w, i) {
  const next = rng(60 + i), X = x * w, R = r * w, top = w * 0.1, L = low * w, lean = (next() - 0.5) * w * 0.03, at = (y) => X + lean * (1 - (y - top) / (L - top)), near = r > 0.03;
  const p = P(`M${at(top) - R * 0.72} ${top} C${X - R * 0.9} ${(top + L) / 2} ${X - R * 0.9} ${L - R * 2} ${X - R * 1.35} ${L} L${X + R * 1.35} ${L} C${X + R * 0.95} ${L - R * 2} ${X + R * 0.85} ${(top + L) / 2} ${at(top) + R * 0.72} ${top}Z`);
  for (const [y, s, l] of near ? [[0.24, -1, 0.2], [0.34, 1, 0.16], [0.5, -s_(i), 0.13]] : [[0.3, s_(i), 0.09]]) { const Y = y * w + next() * w * 0.04, b = wedge(at(Y), Y + R, at(Y) + s * l * w * 0.5, Y - l * w * 0.14, at(Y) + s * l * w, Y - l * w * 0.62, R * 0.62, 0.02); d.ink(b); d.ink(wedge(at(Y) + s * l * w * 0.5, Y - l * w * 0.16, at(Y) + s * l * w * 0.72, Y - l * w * 0.2, at(Y) + s * l * w * 0.96, Y - l * w * 0.16, R * 0.3, 0.02)); }
  if (near) d.line(p, w * 0.009, SKY); d.ink(p);
  const marks = []; for (let y = top + R; y < L - R; y += R * (0.7 + next() * 1.5)) { const q = next() < 0.5 ? -1 : 1, l = R * (0.5 + next() * 0.9); marks.push(wedge(at(y) + q * R * 0.95, y, at(y) + q * (R * 0.9 - l * 0.5), y + R * 0.12, at(y) + q * (R * 0.9 - l), y + R * 0.05, Math.max(w * 0.0026, R * 0.2), 0.1)); } d.clip(p, () => d.ink(join(marks), CREAM));
}
const s_ = (i) => (i % 2 ? 1 : -1);
/** Very small, between two trees, and it looks at you. */
function hart(d, x, y, k) {
  d.at(x, y, 0, k, () => {
    const body = "M-30 -44 C-34 -54 -26 -62 -12 -62 C4 -60 14 -62 22 -70 C26 -78 26 -88 28 -96 L42 -96 C44 -84 42 -70 38 -60 C36 -50 32 -44 28 -40 L29 -2 L23 -2 L20 -36 L16 -36 L15 -2 L9 -2 L8 -36 C-2 -34 -12 -34 -20 -36 L-20 -20 L-17 -2 L-23 -2 L-27 -20 L-28 -34 L-31 -18 L-30 -2 L-36 -2 L-37 -20Z", head = "M27 -104 C29 -112 41 -112 43 -104 C42 -94 39 -86 35 -84 C31 -86 28 -94 27 -104Z";
    const horns = "M31 -110 C28 -124 16 -126 14 -142 M26 -121 C26 -130 24 -134 25 -140 M19 -128 L10 -130 M39 -110 C42 -124 54 -126 56 -142 M44 -121 C44 -130 46 -134 45 -140 M51 -128 L60 -130", ears = "M28 -106 L16 -110 L26 -101Z M42 -106 L54 -110 L44 -101Z";
    d.line(horns, 6.5).line(body, 7).line(ears, 6).line(head, 6); d.line(horns, 2.6, CREAM).ink(body, CREAM).ink(ears, CREAM).ink(head, CREAM); d.ink(join(circle(31.5, -101, 1.7), circle(38.5, -101, 1.7), oval(35, -88, 2.6, 1.7)));
  });
}
const wood = desk((d, _, w, h) => {
  const s = pale(w, h), { cx, cy, r } = s, t = w * 0.006;
  d.metal(circle(cx, cy, r), "silver", (g) => ridge(g, circle(cx, cy, r * 0.965), r * 0.04), t * 0.8);
  const ground = P(`M0 ${w * GROUND} C${w * 0.2} ${w * (GROUND - 0.035)} ${w * 0.36} ${w * (GROUND + 0.01)} ${w * 0.5} ${w * (GROUND - 0.01)} C${w * 0.7} ${w * (GROUND - 0.04)} ${w * 0.84} ${w * (GROUND + 0.01)} ${w} ${w * (GROUND - 0.015)} L${w} ${h} L0 ${h}Z`);
  BIRCHES.slice(0, 4).forEach((b, i) => birch(d, b, w, i)); d.ink(ground, CREAM); d.line(`M0 ${w * GROUND} C${w * 0.2} ${w * (GROUND - 0.035)} ${w * 0.36} ${w * (GROUND + 0.01)} ${w * 0.5} ${w * (GROUND - 0.01)} C${w * 0.7} ${w * (GROUND - 0.04)} ${w * 0.84} ${w * (GROUND + 0.01)} ${w} ${w * (GROUND - 0.015)}`, t * 0.5);
  d.at(w * 0.181, w * 0.985, 0, -1, () => hart(d, 0, 0, w * 0.00084), 1); BIRCHES.slice(4).forEach((b, i) => birch(d, b, w, i + 4));
  d.ink(join(BIRCHES.slice(4).map(([x, q, low]) => hatch(4, (i) => [(x + q * 1.2) * w + i * w * 0.018, (low - 0.004 + i * 0.006) * w, (x + q * 1.2 + 0.05) * w + i * w * 0.02, (low + 0.004 + i * 0.007) * w], t * 0.8))));
});
const snow = { n: 60, box: [0.082, 0.175, 0.918, 1.45], colors: ["#fdfaf2", "#fdfaf2", "#f3efe4"], size: 0.0115, seed: 28, flat: 0.92 };

// ---------- The pearl ----------
const moonOf = (w, h) => { const s = shape(w, h); return { ...s, cy: w * 0.6, r: w * 0.3 }; };
const lacquer = (g, w, h) => { const s = moonOf(w, h); inPicture(g, s, () => { const c = g.createRadialGradient(s.cx, s.cy, s.r, s.cx, s.cy, w * 1.05); for (const [k, v] of [[0, "#9c2a1e"], [0.4, "#7c1a16"], [1, "#4a0e0d"]]) c.addColorStop(k, v); g.fillStyle = c; g.fillRect(s.x, s.top, s.pw, s.ph); tone(g, { x: s.x, y: s.top, w: s.pw, h: s.ph, step: w / 88 }, (x, y) => Math.max(0, Math.hypot(x - s.cx, y - s.cy) / w - 0.34) * 0.9, "#3a0a0a"); }); };
const pearlAt = desk(function* (d, _, w, h) {
  const s = moonOf(w, h), { cx, cy, r } = s, u = w / 100, t = w * 0.005, lw = w * 0.0052, q = (...xy) => xy.map((v) => v * u), inside = (paint) => d.clip(poly(s.x, s.top, s.x + s.pw, s.top, s.x + s.pw, s.foot, s.x, s.foot), paint);
  // Gold fire all around it, and each flame leans the same way.
  inside(() => { for (const [n, out, l, b, up, o, lean] of [[15, 0.96, 19, 8.4, 8, 0, 30], [15, 0.98, 13, 6.4, 6, 0.5, 34]]) for (let i = 0; i < n; i++) { const a = ((i + o) / n) * TAU, p = new Path2D(), long = l * (1 + 0.16 * Math.sin(i * 2.4)), m = new DOMMatrix().translate(cx + Math.cos(a) * r * out, cy + Math.sin(a) * r * out).rotate((a * 180) / Math.PI + lean).scale(u), c = new Path2D(); p.addPath(P(flame(long, b, up)), m); c.addPath(P(`M${long * 0.16} 0 C${long * 0.4} ${-up * 0.1} ${long * 0.6} ${-up * 0.4} ${long * 0.82} ${-up * 0.68}`), m); gold(d, p, { round: u * 1.3, line: t * 0.9, top: o ? 228 : 205 }); d.line(c, t * 0.5); } }); yield;
  inside(() => pearl(d, cx, cy, r, t * 1.5)); inside(() => { const g = d.I; g.save(); g.clip(circle(cx, cy, r)); tone(g, { x: cx - r, y: cy - r, w: r * 2, h: r * 2, step: w / 100 }, (x, y) => Math.max(0, ((x - cx) * 0.55 + (y - cy) * 0.83) / r - 0.1) * 0.62, "#a98a62"); g.restore(); });
  // Clouds at its foot.
  yield; const puff = (x, y, k, m) => [[x - m * k * 1.05, y + k * 0.34, k * 0.62], [x + m * k * 1.02, y + k * 0.3, k * 0.66], [x, y, k]];
  inside(() => { for (const [x, y, k, m, shine] of [[17, 110, 7.6, 1, 0], [83, 109, 8.2, -1, 0], [34, 116, 7.4, -1, 1], [67, 116, 7.4, 1, 1], [50, 122, 8.6, 1, 0], [11, 125, 9.4, -1, 1], [89, 125, 9.4, 1, 1], [28, 131, 8.4, 1, 0], [72, 131, 8.4, -1, 0], [50, 138, 9, -1, 1], [12, 142, 9, 1, 0], [88, 142, 9, -1, 0]]) {
    d.line(join(puff(x, y, k, m).map(([X, Y, q]) => circle(X * u, Y * u, q * u))), t * 4, "#4a0e0d"); if (shine) { cloud(d, x * u, y * u, k * u, t * 0.8, m); continue; }
    for (const [X, Y, q] of puff(x, y, k, m)) { const roll = new Path2D(); for (let i = 0; i <= 30; i++) { const a = (i / 30) * 2.2 * TAU, e = q * (0.8 - (i / 30) * 0.7); roll.lineTo((X + Math.cos(a) * e * m) * u, (Y + Math.sin(a) * e) * u); } d.shape(circle(X * u, Y * u, q * u), CREAM, t * 0.8); d.line(roll, t * 0.9); }
  } });
  // The other one, much larger, in thin lines: it goes over the frame at two corners, and looks at the pearl.
  yield; const way = track([[71, 31], [79, 20], [89, 13.5], [94.6, 24], [92.4, 46], [88, 70], [74, 96], [46, 104], [20, 92], [9.4, 68], [5.6, 44], [6.4, 20], [15.4, 11.4], [24, 21], [20, 32]].map(([x, y]) => [x * u, y * u]));
  serpent(d, way, { wide: [[0, 3.6 * u], [0.16, 4.5 * u], [0.7, 4.5 * u], [0.9, 2.9 * u], [1, 0.9 * u]], roll: [[0, 78], [1, 78]], t, halo: false, lines: lw }); yield;
  const [ex, ey, , , a] = way.at(way.long); for (const [b, l] of [[-0.5, 7], [0.5, 7], [-0.2, 9], [0.22, 9], [0, 10.5]]) { const p = new Path2D(); p.addPath(P(flame(1, 0.24, b * 0.3)), new DOMMatrix().translate(ex, ey).rotate(((a + b) * 180) / Math.PI).scale(l * u)); d.ink(p); wire(d, p, lw); }
  profile(d, 73.4 * u, 29.4 * u, -38, u * 0.36, lw);
}, true);

// ---------- A wall of water ----------
const river = (g, w, h) => { const s = shape(w, h); inPicture(g, s, () => { const c = g.createLinearGradient(0, s.top, 0, s.foot); for (const [k, v] of [[0, "#a9bcc4"], [0.1, "#7f98a3"], [0.2, "#2c4653"], [0.55, "#1c2f39"], [1, "#14222a"]]) c.addColorStop(k, v); g.fillStyle = c; g.fillRect(s.x, s.top, s.pw, s.ph); tone(g, { x: s.x, y: s.top, w: s.pw, h: w * 0.24, step: w / 90 }, (x, y) => Math.max(0, 0.6 - (y - s.top) / (w * 0.3)) * 0.5, "#4d6672"); }); };
const fallsAt = desk(function* (d, s, w, h) {
  const u = w / 100, t = w * 0.005, foot = s.foot / u, next = rng(51), A = (p) => { const q = new Path2D(); q.addPath(P(p), new DOMMatrix().scale(u)); return q; }, soft = (v) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
  // Every thread falls straight, until it comes to the rock in the middle: there it goes to the side.
const R = 21, X = (x, y) => { const q = x - 50, k = soft((y - 45) / 22) * (1 - soft((y - 92) / 46)); return 50 + Math.sign(q || 1) * (Math.abs(q) + k * R * Math.max(0, 1 - Math.abs(q) / 43)); };
  d.shape(A("M50 51 C63 52 71 66 71 80 C71 100 61 120 50 136 C39 120 29 100 29 80 C29 66 37 52 50 51Z"), INK, t); d.ink(join(...[[wedge(36 * u, 74 * u, 37 * u, 62 * u, 46 * u, 56 * u, u * 1.4, 0.5), wedge(34 * u, 88 * u, 36 * u, 102 * u, 42 * u, 112 * u, u, 0.5), wedge(60 * u, 62 * u, 65 * u, 74 * u, 62 * u, 90 * u, u * 1.1, 0.5), wedge(50 * u, 70 * u, 46 * u, 84 * u, 52 * u, 100 * u, u * 0.8, 0.5)]]), CREAM);
  const thread = (x, a, b, wide) => { const p = new Path2D(), n = 26, both = []; for (let i = 0; i <= n; i++) { const y = a + ((b - a) * i) / n, e = wide * Math.min(1, i / 3, (n - i) / 3 + 0.08); both.push([X(x, y), y, e]); } for (const [q, y, e] of both) p.lineTo((q - e / 2) * u, y * u); for (const [q, y, e] of both.reverse()) p.lineTo((q + e / 2) * u, y * u); p.closePath(); return p; };
  const water = [[], [], []], ink = [], light = []; for (let i = 0; i < 92; i++) {
    const x = 7 + (i / 91) * 86 + (next() - 0.5) * 0.5, a = 38 + next() * 4 + (i % 5) * 1.3; if (i % 3 === 0) { const cut = 60 + next() * 40; water[(i / 3) % 3].push(thread(x, a, cut, 1.5 + next() * 0.9), thread(x + 0.2, cut + 3 + next() * 6, foot + 2, 1.3 + next() * 0.8)); } else if (i % 3 === 1) ink.push(thread(x, a + next() * 9, foot + 2, 0.55 + next() * 0.5)); else light.push(thread(x, a + next() * 20, 74 + next() * 60, 0.34 + next() * 0.3));
  }
  d.ink(join(ink)); yield; for (const some of water) { const p = join(some); d.metal(p, "silver", (g) => ridge(g, p, u * 0.9), t * 0.42); yield; } d.ink(join(light), CREAM); yield;
  // The rocks it jumps from.
  const rock = (p, lines) => { d.line(A(p), t * 3, CREAM); d.shape(A(p), INK, t); d.ink(join(lines.map(([a, b, c, e, f, g, q]) => wedge(a * u, b * u, c * u, e * u, f * u, g * u, q * u, 0.5))), CREAM); };
  rock("M6 30 C10 27 16 29 19 32 C24 31 28 35 27 40 C25 44 22 43 21 48 C17 53 12 50 6 56Z", [[10, 32, 14, 34, 15, 40, 0.7], [20, 35, 23, 37, 22, 41, 0.6], [9, 41, 12, 43, 12, 49, 0.6]]); rock("M94 28 C90 26 84 28 82 32 C76 31 73 35 74 39 C76 43 80 42 80 47 C85 53 90 49 94 55Z", [[88, 31, 85, 34, 86, 40, 0.7], [79, 35, 77, 37, 78, 40, 0.6], [91, 40, 88, 43, 89, 48, 0.6]]); yield;
  // The gate: two red pillars, and a roof of gold that turns up at both ends.
  const G = (p) => { const q = new Path2D(); q.addPath(P(p), new DOMMatrix().translate(0, 4.4 * u).scale(u)); return q; };
  for (const x of [38.5, 61.5]) { const p = G(`M${x - 2} 22 L${x + 2} 22 L${x + 2.5} 42 L${x - 2.5} 42Z`); d.line(p, t * 3, CREAM); d.shape(p, RED, t); d.ink(wedge((x + 1.4) * u, 28 * u, (x + 1.5) * u, 35 * u, (x + 1.9) * u, 43 * u, u * 0.7, 0.6)); d.metal(G(`M${x - 3} 39 L${x + 3} 39 L${x + 3.4} 42.5 L${x - 3.4} 42.5Z`), "gold", (g) => ridge(g, G(`M${x - 3} 40.6 L${x + 3} 40.6`), u * 1.3), t * 0.7); }
  const beam = G("M33 26.6 L67 26.6 L67 29 L33 29Z"); d.line(beam, t * 3, CREAM); d.shape(beam, RED, t); const plate = G("M45.4 24.6 L54.6 24.6 L54 32 L46 32Z"); d.metal(plate, "gold", (g) => { ridge(g, plate, u * 0.8); groove(g, G("M50 26 L50 31 M48 27.4 L50 26 L52 27.4"), u * 0.5, 40); }, t * 0.8);
  const roof = "M30 20.4 C36 20.6 40 19 43 15.8 L57 15.8 C60 19 64 20.6 70 20.4 C72 20 73 18.6 73.4 17.2 C74.4 20.6 73 24 69.6 24.6 L30.4 24.6 C27 24 25.6 20.6 26.6 17.2 C27 18.6 28 20 30 20.4Z", ribs = Array.from({ length: 13 }, (_, i) => { const q = (i - 6) / 6; return `M${50 + q * 6.6} 16.4 C${50 + q * 9} 19.4 ${50 + q * 14} 21 ${50 + q * 18.6} 24`; }).join(" "); d.line(G(roof), t * 3, CREAM); d.metal(G(roof), "gold", (g) => { ridge(g, G(roof), u * 0.8); g.save(); g.clip(G(roof)); groove(g, G(ribs), u * 0.5, 60); g.restore(); }, t); d.clip(G(roof), () => d.line(G(ribs), t * 0.5)); d.line(G("M42 15.6 L58 15.6"), u * 2); wire(d, G("M42 15.6 L58 15.6"), u * 1.1); yield;
  // Spray hides the gate's feet and the edge of the falls.
  const row = (y, n, r, seed) => { const q = rng(seed), all = Array.from({ length: n }, (_, i) => [4 + ((i + 0.5) / n) * 92 + (q() - 0.5) * 3, y + (q() - 0.5) * 3, r * (0.7 + q() * 0.6)]); d.line(join(all.map(([a, b, c]) => circle(a * u, b * u, c * u))), t * 2); d.ink(join(all.map(([a, b, c]) => circle(a * u, b * u, c * u))), CREAM); d.line(join(all.map(([a, b, c], i) => { const p = new Path2D(); p.arc(a * u, b * u, c * u * 0.62, i, i + 2.2); return p; })), t * 0.6, "#8fa6b0"); };
  row(44.4, 17, 3, 4); row(47, 13, 2.5, 9); d.ink(join(Array.from({ length: 46 }, () => { const x = 6 + next() * 88, y = 30 + next() * 24; return circle(x * u, y * u, (0.25 + next() * 0.5) * u); })), CREAM); yield;
  // Long thin rain, a little aslant.
  d.ink(join(Array.from({ length: 60 }, () => { const x = 8 + next() * 88, y = 16 + next() * (foot - 24), l = 5 + next() * 9; return wedge(x * u, y * u, (x - l * 0.08) * u, (y + l / 2) * u, (x - l * 0.16) * u, (y + l) * u, u * 0.3, 0.5); })), "#f3eee0");
});
const splash = { n: 70, box: [0.082, 0.175, 0.918, 1.44], colors: ["#fdfaf2", "#dfe8ea", "#fdfaf2"], size: 0.026, seed: 51, flat: 0.1, fall: Math.PI / 2 };

// ---------- A gate above the clouds ----------
const space = (g, w, h) => { const s = shape(w, h); inPicture(g, s, () => { const c = g.createLinearGradient(0, s.top, 0, s.foot); for (const [k, v] of [[0, "#3a3430"], [0.3, INK], [1, INK]]) c.addColorStop(k, v); g.fillStyle = c; g.fillRect(s.x, s.top, s.pw, s.ph); }); };
const gateAt = desk(function* (d, s, w, h) {
  const u = w / 100, t = w * 0.005, inside = (paint) => d.clip(poly(s.x, s.top, s.x + s.pw, s.top, s.x + s.pw, s.foot, s.x, s.foot), paint), A = (p) => { const q = new Path2D(); q.addPath(P(p), new DOMMatrix().scale(u)); return q; }, foot = s.foot / u;
  // Light behind the roofs, and the stairs that lead up to them.
  inside(() => { d.line(join(Array.from({ length: 46 }, (_, i) => { const a = Math.PI + ((i + 0.5) / 46) * Math.PI, r = i % 2 ? 50 : 42; return A(`M${50 + Math.cos(a) * 30} ${62 + Math.sin(a) * 30} L${50 + Math.cos(a) * r} ${62 + Math.sin(a) * r}`); })), t * 0.5, "#8d6a2a"); });
  const steps = Array.from({ length: 13 }, (_, i) => { const y = 82 + i * 2.5 + i * i * 0.12, b = 15 + i * 2.1; return A(`M${50 - b} ${y} L${50 + b} ${y} L${51 + b} ${y + 2.2} L${49 - b} ${y + 2.2}Z`); }); inside(() => steps.forEach((p, i) => gold(d, p, { round: u * 0.7, line: t * 0.6, top: 190 + i * 3 }))); yield;
  // Three roofs, one over the other, with corners that turn up.
  const roof = (y, b, tall, lift) => {
    for (const x of [-0.78, -0.5, -0.24, 0.24, 0.5, 0.78]) { const p = A(`M${50 + x * b - 1.3} ${y} L${50 + x * b + 1.3} ${y} L${50 + x * b + 1.3} ${y + tall * 1.3} L${50 + x * b - 1.3} ${y + tall * 1.3}Z`); gold(d, p, { round: u * 0.9, line: t * 0.7, top: 190 }); }
    const e = b + 6, shape2 = A(`M${50 - b * 0.58} ${y - tall} L${50 + b * 0.58} ${y - tall} C${50 + b * 0.72} ${y - tall * 0.3} ${50 + b * 0.92} ${y - 1} ${50 + e} ${y - lift} C${50 + e + 0.6} ${y + 1.4} ${50 + b * 0.9} ${y + 3} ${50 + b * 0.8} ${y + 2.4} L${50 - b * 0.8} ${y + 2.4} C${50 - b * 0.9} ${y + 3} ${50 - e - 0.6} ${y + 1.4} ${50 - e} ${y - lift} C${50 - b * 0.92} ${y - 1} ${50 - b * 0.72} ${y - tall * 0.3} ${50 - b * 0.58} ${y - tall}Z`);
    const tiles = Array.from({ length: 23 }, (_, i) => { const x = (i - 11) / 11; return `M${50 + x * b * 0.56} ${y - tall + 0.6} C${50 + x * b * 0.66} ${y - tall * 0.4} ${50 + x * b * 0.78} ${y - 1} ${50 + x * b * 0.86} ${y + 0.6}`; }).join(" ");
    d.metal(shape2, "gold", (g) => { ridge(g, shape2, u * 0.8); g.save(); g.clip(shape2); groove(g, A(tiles), u * 0.5, 60); g.restore(); }, t); d.clip(shape2, () => d.line(A(tiles), t * 0.5));
    const edge = A(`M${50 - b * 0.58 - 1} ${y - tall} L${50 + b * 0.58 + 1} ${y - tall}`); d.line(edge, u * 1.9); wire(d, edge, u * 1.1); for (const m of [-1, 1]) cloud(d, (50 + m * (e - 0.2)) * u, (y - lift - 0.6) * u, u * 1.5, t * 0.6, m);
  };
  inside(() => roof(78, 30, 9, 4.6)); yield; inside(() => roof(58, 34, 10, 6)); yield; inside(() => { roof(37, 27, 9, 5.4); });
  yield; const row = (a, n, r, seed) => banks(d, a.map((v) => v * u), n, r * u, t * 0.86, seed);
  // Clouds above and below. At two corners they come out over the frame.
  inside(() => { row([4, 19, 30, 23, 70, 15, 96, 21], 11, 5.4, 3); d.ink(A(`M0 ${foot - 22} C30 ${foot - 30} 70 ${foot - 30} 100 ${foot - 22} L100 ${foot + 2} L0 ${foot + 2}Z`), CREAM); row([2, foot - 30, 30, foot - 40, 70, foot - 40, 98, foot - 30], 11, 6, 8); }); yield; inside(() => row([2, foot - 19, 30, foot - 26, 70, foot - 26, 98, foot - 19], 10, 7, 21)); yield; inside(() => row([2, foot - 6, 30, foot - 11, 70, foot - 11, 98, foot - 6], 9, 8, 5));
  yield; row([72, 10.5, 82, 15, 91, 18, 94, 30], 5, 5, 31); yield; row([5.4, foot - 20, 4.6, foot - 10, 5, foot + 1, 11, foot + 6], 5, 4.8, 12);
}, true);

// ---------- The wheel ----------
const SPARK = "M0 -1 C.1 -.3 .3 -.1 1 0 C.3 .1 .1 .3 0 1 C-.1 .3 -.3 .1 -1 0 C-.3 -.1 -.1 -.3 0 -1Z";
const wheel = (w, h) => { const s = shape(w, h); return { ...s, cy: s.top + w * 0.44, r: w * 0.405 }; };
/** The four rings: outer and inner edge as parts of the largest one, how far they turn with the pointer (degrees), and how they stand at rest. */
const RINGS = [[1, 0.825, 7, 0], [0.785, 0.69, -12, 4], [0.6, 0.52, 19, -7], [0.37, 0.3, -30, 11]];
const astrolabe = desk(function* (d, s0, w, h) {
  const s = wheel(w, h), { cx, cy, r } = s, t = w * 0.005, inside = (paint) => d.clip(poly(s.x, s.top, s.x + s.pw, s.top, s.x + s.pw, s.foot, s.x, s.foot), paint), next = rng(95), ringOf = (a, b) => { const p = circle(cx, cy, r * a); p.moveTo(cx + r * b, cy); p.arc(cx, cy, r * b, 0, TAU, true); return p; };
  inside(() => { d.metal(poly(s.x, s.top, s.x + s.pw, s.top, s.x + s.pw, s.foot, s.x, s.foot), "star", (g) => { for (const k of [1.08, 1.34, 1.62]) { g.setLineDash([w * 0.004, w * 0.016]); ridge(g, circle(cx, cy, r * k), w * 0.005); g.setLineDash([]); } }, 0); });
  // Far stars in the corners, some of them joined.
  const far = Array.from({ length: 46 }, () => [s.x + next() * s.pw, s.top + next() * s.ph, (0.35 + next() * 0.65) * w * 0.007]).filter(([x, y]) => Math.hypot(x - cx, y - cy) > r * 1.06); inside(() => d.ink(join(far.map(([x, y, q]) => move(SPARK, x, y, 0, q))), "#fff3d2")); yield;
  const low = [[0.13, 1.1], [0.24, 1.16], [0.33, 1.08], [0.47, 1.17], [0.6, 1.1], [0.71, 1.18], [0.86, 1.09]].map(([x, y]) => [x * w, s.top + y * w]).filter(([, y]) => y < s.foot - w * 0.03); inside(() => { d.line(`M${low.map((p) => p.join(" ")).join(" L")}`, t * 0.5, "#8e9bd0"); d.ink(join(low.map(([x, y], i) => move(SPARK, x, y, 0, w * (i % 2 ? 0.011 : 0.018)))), "#fff3d2"); });
  // A lattice between the rings: a circle that isn't in the middle, and thin hooks that end in stars.
  const off = circle(cx, cy - r * 0.2, r * 0.44); d.line(off, r * 0.05); wire(d, off, r * 0.032); yield;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.35, [x1, y1, x2, y2] = [0.5, 0.67].flatMap((q, k) => [cx + Math.cos(a + k * 0.42) * r * q, cy + Math.sin(a + k * 0.42) * r * q]), hook = P(`M${x1} ${y1} Q${cx + Math.cos(a + 0.02) * r * 0.66} ${cy + Math.sin(a + 0.02) * r * 0.66} ${x2} ${y2}`); d.line(hook, r * 0.036); wire(d, hook, r * 0.02); const tip = move(SPARK, x2, y2, 0, r * 0.06); d.metal(tip, "gold", (g) => ridge(g, tip, r * 0.016), t * 0.7); } yield;
  for (const [a, b] of RINGS) { const p = ringOf(a, b); d.metal(p, "gold", (g) => { g.fillStyle = high(176); g.fill(p, "evenodd"); for (const q of [a - 0.012, b + 0.012]) ridge(g, circle(cx, cy, r * q), r * 0.024); }, t); d.line(join(circle(cx, cy, r * (a - 0.026)), circle(cx, cy, r * (b + 0.026))), t * 0.34); yield; }
  // The sun in the middle, and the hand that points up.
  const core = circle(cx, cy, r * 0.13), hand = P(`M${cx - r * 0.022} ${cy} L${cx - r * 0.012} ${cy - r * 0.94} L${cx} ${cy - r * 1.04} L${cx + r * 0.012} ${cy - r * 0.94} L${cx + r * 0.022} ${cy} L${cx + r * 0.014} ${cy + r * 0.6} L${cx} ${cy + r * 0.68} L${cx - r * 0.014} ${cy + r * 0.6}Z`); d.metal(hand, "gold", (g) => ridge(g, hand, r * 0.03), t * 0.8);
  const rays = join(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU, o = r * (i % 2 ? 0.2 : 0.25), q = r * 0.032; return poly(cx + Math.cos(a) * o, cy + Math.sin(a) * o, cx + Math.cos(a + 1.5) * q + Math.cos(a) * r * 0.1, cy + Math.sin(a + 1.5) * q + Math.sin(a) * r * 0.1, cx + Math.cos(a - 1.5) * q + Math.cos(a) * r * 0.1, cy + Math.sin(a - 1.5) * q + Math.sin(a) * r * 0.1); })); d.metal(rays, "gold", (g) => ridge(g, rays, r * 0.02), t * 0.7); d.metal(core, "gold", (g) => boss(g, cx, cy, r * 0.125), t); yield;
  // Small stars, cut through the frame between the studs.
  const all = studs(w, h); all.forEach(([x, y], i) => { if (i % 2) return; const [X, Y] = all[(i + 1) % all.length], p = move(SPARK, (x + X) / 2, (y + Y) / 2, 0, w * 0.0125); d.metal(p, "star", null, w * 0.0022); });
}, true);
/** What's cut into the rings, one by one: fine marks, and on the outer one a sign for each stage. Two places there are still empty. */
const marks = (i, r) => (g) => {
  const [a, b] = RINGS[i], line = (q, from, to, t) => { g.lineWidth = t; g.beginPath(); g.moveTo(Math.cos(q) * r * from, Math.sin(q) * r * from); g.lineTo(Math.cos(q) * r * to, Math.sin(q) * r * to); g.stroke(); }; g.strokeStyle = g.fillStyle = "#1c120a"; g.lineCap = "butt"; g.lineJoin = "round";
  if (i === 0) {
    for (let k = 0; k < 12; k++) { const q = ((k * 30 - 60) * Math.PI) / 180; line(q, a - 0.03, b + 0.03, r * 0.011); for (let j = 1; j < 10; j++) line(q + (j * Math.PI) / 60, b + 0.03, b + (j === 5 ? 0.056 : 0.045), r * 0.005); }
    for (let k = 0; k < 12; k++) { const q = ((k * 30 - 45) * Math.PI) / 180, m = (a + b) / 2 + 0.008, sign = SIGNS[k]; g.save(); g.translate(Math.cos(q) * r * m, Math.sin(q) * r * m); g.rotate(q + Math.PI / 2); g.scale(r * 0.064, r * 0.064); if (!sign) { g.setLineDash([0.28, 0.24]); g.lineWidth = 0.12; g.stroke(circle(0, 0, 0.82)); } else if (sign.line) { g.lineCap = "round"; g.lineWidth = 0.3; g.stroke(P(sign.line)); } else g.fill(P(sign)); g.restore(); }
  } else { const n = [0, 72, 48, 24][i]; for (let k = 0; k < n; k++) { const q = (k / n) * TAU, long = k % 6 === 0; line(q, a - 0.026, long ? b + 0.026 : a - (a - b) * 0.55, r * (long ? 0.012 : 0.006)); if (long) { const m = q + Math.PI / n * 6; g.beginPath(); g.arc(Math.cos(m) * r * (b + (a - b) * 0.3), Math.sin(m) * r * (b + (a - b) * 0.3), r * 0.009, 0, TAU); g.fill(); } } }
};
/** The rings as layers that turn: on the hero page they follow the pointer. */
const turning = (w, h) => { const { cx, cy, r } = wheel(w, h); return { x: cx, y: cy, rings: RINGS.map(([a, , far, rest], i) => ({ r: r * a, far, rest, paint: marks(i, r) })) }; };
const wheelSight = sight("star-wheel", astrolabe, { under: (g, w, h) => { const s = shape(w, h); inPicture(g, s, () => { g.fillStyle = "#0b0e1c"; g.fillRect(s.x, s.top, s.pw, s.ph); }); } });
const starWheel = { ...wheelSight, turning, over(g, w, h, level = 1, live = false) { wheelSight.over(g, w, h, level); if (!live) { const { x, y, rings } = turning(w, h); for (const q of rings) { g.save(); g.translate(x, y); g.rotate((q.rest * Math.PI) / 180); q.paint(g); g.restore(); } } } };

// ---------- No black left ----------
const EARTH = "#5b3410", warm = (g, w, h) => { const s = shape(w, h); inPicture(g, s, () => { g.fillStyle = "#d99f3c"; g.fillRect(s.x, s.top, s.pw, s.ph); }); };
const sunriseAt = desk(function* (d, s, w, h) {
  const { cx, cy, r } = s, t = w * 0.0042, far = Math.hypot(w, h), N = 64, box = poly(s.x, s.top, s.x + s.pw, s.top, s.x + s.pw, s.foot, s.x, s.foot);
  const ray = (i, k = 1, from = 1.07) => { const a = ((i + 0.5) / N) * TAU, q = (Math.PI / N) * 0.92 * k; return poly(cx + Math.cos(a - q * 0.55) * r * from, cy + Math.sin(a - q * 0.55) * r * from, cx + Math.cos(a - q) * far, cy + Math.sin(a - q) * far, cx + Math.cos(a + q) * far, cy + Math.sin(a + q) * far, cx + Math.cos(a + q * 0.55) * r * from, cy + Math.sin(a + q * 0.55) * r * from); };
  const odd = Array.from({ length: N / 2 }, (_, i) => ray(i * 2));
  d.clip(box, () => d.metal(box, "gold", (g) => { g.fillStyle = high(150); g.fill(box); for (let i = 0; i < N; i += 2) { const a = ((i + 1.5) / N) * TAU, l = new Path2D(); l.moveTo(cx + Math.cos(a) * r * 1.1, cy + Math.sin(a) * r * 1.1); l.lineTo(cx + Math.cos(a) * far, cy + Math.sin(a) * far); ridge(g, l, w * 0.012); } }, 0)); yield;
  const beam = (p) => d.metal(p, "daylight", (g) => { g.fillStyle = high(188); g.fill(p); ridge(g, p, w * 0.007); }, 0); d.clip(box, () => { for (const p of odd) beam(p); d.line(join(odd), t * 0.55, "#a8701f"); }); yield;
  // Those at the sides go on over the frame, and so do the ones above, except where the number stands.
  const out = new Path2D(); out.roundRect(w * 0.004, w * 0.004, w * 0.992, s.foot, w * 0.03); out.addPath(box); for (const g of d.all) { g.save(); g.clip(out, "evenodd"); }
  for (let i = 0; i < N; i += 2) { const a = ((i + 0.5) / N) * TAU, up = -Math.sin(a), x = Math.abs(Math.cos(a) / (up || 1)) * (cy - w * 0.1); if (up < -0.7 || (up > 0.2 && x < w * 0.27)) continue; const p = ray(i); d.metal(p, "daylight", (g) => { g.fillStyle = high(188); g.fill(p); ridge(g, p, w * 0.007); }, t * 0.6); } for (const g of d.all) g.restore(); d.line(box, t * 0.8, "#6d430f"); yield;
  // The sun: the one from the very first card, now in full light.
  const disc = circle(cx, cy, r); d.line(disc, w * 0.02, "#8a5716"); d.metal(disc, "daylight", (g) => { for (let i = 0; i < 96; i++) { const a = (i / 96) * TAU, l = new Path2D(); l.moveTo(cx + Math.cos(a) * r * 0.16, cy + Math.sin(a) * r * 0.16); l.lineTo(cx + Math.cos(a) * r * (i % 2 ? 0.8 : 0.86), cy + Math.sin(a) * r * (i % 2 ? 0.8 : 0.86)); ridge(g, l, r * (i % 2 ? 0.016 : 0.028)); } for (const q of [0.985, 0.9]) ridge(g, circle(cx, cy, r * q), r * 0.03); for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU; boss(g, cx + Math.cos(a) * r * 0.943, cy + Math.sin(a) * r * 0.943, r * 0.02); } }, t * 0.5); d.line(join(circle(cx, cy, r * 0.985), circle(cx, cy, r * 0.9)), t * 0.4, "#b98332"); yield;
  // At its foot lies the land, with everything on the way here.
  const k = (w / 100) * 0.405, land = drawLand(Math.max(2.4, Math.min(5, k * 2.4))); let step; while (!(step = land.next()).done) yield; const [ink, plate] = step.value, L = 180 * k, T = 46 * k, y = s.foot - w * 0.21, lay = (g, c, how) => { g.save(); g.globalCompositeOperation = how; g.drawImage(c, cx - L, y - T, 360 * k, 100 * k); g.restore(); }, same = (paint) => { const c = document.createElement("canvas"); c.width = ink.width; c.height = ink.height; const g = c.getContext("2d", { willReadFrequently: true }); paint(g, c); return c; };
  const earth = same((g, c) => { g.drawImage(ink, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = EARTH; g.fillRect(0, 0, c.width, c.height); }); yield;
  const light = same((g, c) => { g.drawImage(plate, 0, 0); const all = g.getImageData(0, 0, c.width, c.height), q = all.data; for (let i = 0; i < q.length; i += 4) { q[i + 3] = q[i]; q[i] = 255; q[i + 2] = 0; } g.putImageData(all, 0, 0); }), kind = same((g, c) => { g.drawImage(light, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "rgb(0,0,240)"; g.fillRect(0, 0, c.width, c.height); const all = g.getImageData(0, 0, c.width, c.height), q = all.data; for (let i = 0; i < q.length; i += 4) { q[i] = q[i + 1] = 0; q[i + 2] = 240; q[i + 3] = q[i + 3] > 40 ? 255 : 0; } g.putImageData(all, 0, 0); }); yield;
  d.clip(box, () => { lay(d.I, light, "destination-out"); lay(d.I, earth, "source-over"); lay(d.M, light, "source-over"); d.K.imageSmoothingEnabled = false; lay(d.K, kind, "source-over"); d.K.imageSmoothingEnabled = true; });
}, true);
/** All hundred studs are bright, whatever the number says. */
const dawnSight = sight("sunrise", sunriseAt, { under: warm }), sunrise = { ...dawnSight, plate: (w, h) => dawnSight.plate(w, h, 100), over: (g, w, h, level, live) => dawnSight.over(g, w, h, 100, live) };

// ---------- The first card again ----------
/** One small star for every finished quest, in the black around the sun: bronze, silver or gold, as the quest was. */
const dust = (g, w, h) => { const s = shape(w, h); under(g, w, h); inPicture(g, s, () => {
  const next = rng(101), kinds = [["#d59a6a", sky.easy], ["#d5dee6", sky.medium], ["#f3d17c", sky.hard]], all = kinds.reduce((n, k) => n + k[1], 0), few = Math.min(1, 2000 / (all || 1)), size = w * (all < 120 ? 0.0034 : all < 600 ? 0.0028 : 0.0021);
  for (const [color, n] of kinds) { const p = new Path2D(); for (let i = Math.round(n * few), tries = 9000; i > 0 && tries > 0; tries--) { const x = s.x + next() * s.pw, y = s.top + next() * s.ph, r = size * (0.55 + next() * 0.9); if (Math.hypot(x - s.cx, y - s.cy) < s.r * 1.03) continue; i--; if (r > size * 1.25) { for (const q of [0, 1, 2, 3]) { const a = (q / 4) * TAU; p.moveTo(x + Math.cos(a) * r * 2, y + Math.sin(a) * r * 2); p.lineTo(x + Math.cos(a + 0.785) * r * 0.5, y + Math.sin(a + 0.785) * r * 0.5); p.lineTo(x + Math.cos(a - 0.785) * r * 0.5, y + Math.sin(a - 0.785) * r * 0.5); p.closePath(); } } p.moveTo(x + r * 0.7, y); p.arc(x, y, r * 0.7, 0, TAU); } g.fillStyle = color; g.fill(p); }
}); };

export const SIGHTS = {
  "first-card": { under: dust, plate: goldPlate, over },
  "the-falls": sight("the-falls", fallsAt, { under: river, specks: splash }),
  "sunrise": sunrise,
  "star-wheel": starWheel,
  "cloud-gate": sight("cloud-gate", gateAt, { under: space }),
  "the-pearl": sight("the-pearl", pearlAt, { under: lacquer }),
  "the-eye": open, "the-eye-later": sight("the-eye-later", eyeShut, { under: dark, specks: ash }),
  "silent-wood": sight("silent-wood", wood, { under: winter, specks: snow }),
  "tower-moon": sight("tower-moon", towerMoon, { under: (g, w, h) => night(g, w, moon(w, h)), lines: true, more: silverLine }),
};
