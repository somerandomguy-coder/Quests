// SPOILERS. Nam, please close this file: it draws pictures that wait for you on the hero page.
//
// What can be behind the hero on the big card, after the first three in portrait.js. Each one says what lies under the gold, the gold itself, and what lies over it.
import { INK, CREAM, TAU, rng, tone, sheet } from "./ink.js";
import { through, Desk, P, circle, oval, poly, join, wedge, hatch, groove, ridge, boss, RED } from "./brush.js";
import { shape, frame, inPicture, goldLines, night, rules, glints } from "./portrait.js";

/** Drawn on a desk as large as the card: `paint(d, s, w, h)`. Gives the ink, the plate, and where things sit. */
// A large one is a generator that rests now and then. `ahead` gives its parts one by one, for quiet moments.
const desk = (paint) => {
  const all = new Map(), name = (w, h) => `${w}|${h}`, put = (k, v) => { if (all.size > 3) all.clear(); all.set(k, v); return v; };
  function* make(w, h) { const s = shape(w, h), d = new Desk(w, h, 1, 0, 0); for (const g of d.all) { g.save(); g.clip(poly(s.x, s.top, s.x + s.pw, s.top, s.x + s.pw, s.foot, s.x, s.foot)); } const rest = paint(d, s, w, h); if (rest?.next) yield* rest; for (const g of d.all) g.restore(); yield; return { s, ...(yield* d.finish(0)) }; }
  const at = (w, h) => all.get(name(w, h)) ?? put(name(w, h), through(make(w, h)));
  at.ahead = (w, h) => { if (all.has(name(w, h))) return []; const steps = make(w, h); let over = false; return Array.from({ length: 12 }, () => () => { if (over || all.has(name(w, h))) return true; const s = steps.next(); if ((over = s.done)) put(name(w, h), s.value); return over; }); };
  return at;
};
/** Where small things in the air lie before the wind takes them: flakes, ash. `box`: left, top, right and lower edge in widths of the card. */
export function scatter({ n, box: [l, t, r, b], colors, size, seed = 3 }, w) { const next = rng(seed), W = (r - l) * w, H = (b - t) * w; return Array.from({ length: n }, () => ({ x: next() * W, y: next() * H, s: (0.45 + next() * 0.55) * size * w, a: next() * TAU, c: colors[Math.floor(next() * colors.length)], u: 0, v: 0 })); }
const lie = (g, w, specks) => { for (const p of scatter(specks, w)) { g.fillStyle = p.c; g.beginPath(); g.ellipse(p.x + specks.box[0] * w, p.y + specks.box[1] * w, p.s, p.s * (specks.flat ?? 0.5), p.a, 0, TAU); g.fill(); } };
/** A picture from a desk: its metal comes into the frame's plate wherever there is any. `lines`: with the gold focus lines. `specks` are part of the picture, but on the hero page (`live`) they're a layer of their own. */
const sight = (name, at, { under, lines = false, over = null, more = null, specks = null }) => ({
  mixed: true, under, ahead: at.ahead, specks,
  plate: (w, h, level = 1) => sheet(`${name}|${w}|${h}|${level}`, w, h, (g) => { const { s, plate } = at(w, h); frame(g, w, h, level); if (lines) inPicture(g, s, () => goldLines(g, w, s)); g.save(); g.globalCompositeOperation = "lighten"; g.drawImage(plate, 0, 0, w, h); g.restore(); more?.(g, s, w, h); }),
  over(g, w, h, level = 1, live = false) { const { s, ink } = at(w, h); g.drawImage(ink, 0, 0, w, h); over?.(g, s, w, h); if (specks && !live) inPicture(g, s, () => lie(g, w, specks)); rules(g, w, h, s); glints(g, w, h, level); },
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

export const SIGHTS = {
  "the-eye": open, "the-eye-later": sight("the-eye-later", eyeShut, { under: dark, specks: ash }),
  "silent-wood": sight("silent-wood", wood, { under: winter, specks: snow }),
  "tower-moon": sight("tower-moon", towerMoon, { under: (g, w, h) => night(g, w, moon(w, h)), lines: true, more: silverLine }),
};
