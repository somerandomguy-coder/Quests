// The one who swims, drawn for the scene of level 55: small, long, and from close by. Ink and gold are two pictures each.
import { INK, CREAM, RED, TAU, path, limb } from "./ink.js";
import { rng } from "./film.js";

const gold = (v) => `rgb(255,${Math.round(v)},120)`;
/** Draws into both pictures at once: what's gold is taken out of the ink. */
export class Two {
  constructor(w, h, k) { [this.i, this.p] = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext("2d", { willReadFrequently: true }); g.scale(k, k); g.lineJoin = g.lineCap = "round"; return g; }); this.p.fillStyle = "#000"; this.p.fillRect(0, 0, w, h); }
  both(f) { for (const g of [this.i, this.p]) { g.save(); } f(this); for (const g of [this.i, this.p]) g.restore(); return this; }
  move(x, y, turn = 0, a = 1, b = a) { for (const g of [this.i, this.p]) { g.translate(x, y); g.rotate(turn); g.scale(a, b); } }
  ink(p, color = INK) { const q = typeof p === "string" ? path(p) : p; this.i.fillStyle = color; this.i.fill(q); this.p.fillStyle = "#000"; this.p.fill(q); return this; }
  line(p, w, color = INK) { const q = typeof p === "string" ? path(p) : p; this.i.strokeStyle = color; this.i.lineWidth = w; this.i.stroke(q); this.p.strokeStyle = "#000"; this.p.lineWidth = w; this.p.stroke(q); return this; }
  /** A raised piece of gold with a dark outline. `round` is how wide its soft edge is. */
  gold(p, { round = 3, top = 205, line = 1.2 } = {}) {
    const q = typeof p === "string" ? path(p) : p; if (line) this.line(q, line * 2); this.i.save(); this.i.globalCompositeOperation = "destination-out"; this.i.fillStyle = "#000"; this.i.fill(q); this.i.restore();
    const g = this.p; g.save(); g.fillStyle = gold(top); g.fill(q); g.clip(q); for (const [w, v] of [[2, top * 0.93], [1.5, top * 0.82], [1, top * 0.66], [0.55, top * 0.48]]) { g.strokeStyle = gold(v); g.lineWidth = round * w; g.stroke(q); } g.restore(); return this;
  }
  /** A thin raised line of gold. */
  wire(p, w = 1, top = 215) { const q = typeof p === "string" ? path(p) : p; this.i.save(); this.i.globalCompositeOperation = "destination-out"; this.i.lineWidth = w; this.i.stroke(q); this.i.restore(); for (const [k, v] of [[1, 130], [0.6, 175], [0.25, top]]) { this.p.strokeStyle = gold(v); this.p.lineWidth = w * k; this.p.stroke(q); } return this; }
  /** A dark line cut into the gold. */
  cut(p, w = 0.8) { const q = typeof p === "string" ? path(p) : p; this.i.strokeStyle = INK; this.i.lineWidth = w; this.i.stroke(q); return this; }
  get done() { return [this.i.canvas, this.p.canvas]; }
}
/** A lock of hair like a flame, from (0, 0) to the right: `l` long, `w` wide at its foot, its point bent up by `b`. */
export const flame = (l, w, b = 0) => `M0,${-w / 2} C${l * 0.28},${-w * 0.72 - b * 0.1} ${l * 0.62},${-w * 0.5 - b * 0.75} ${l},${-b} C${l * 0.7},${-b * 0.32} ${l * 0.52},${w * 0.34} 0,${w / 2}Z`;
/** A horn of bone with one branch: pale, so that it stands out from the gold. */
const horn = (d, way, wide, branch, thin, t) => { const a = limb(way, wide), b = limb(branch, thin); d.line(b, t * 2); d.line(a, t * 2); d.ink(b, CREAM); d.ink(a, CREAM); };
const eye = (d, x, y, r, dot = true) => { d.ink(circle(x, y, r + r * 0.16)); d.ink(circle(x, y, r), CREAM); if (dot) { d.ink(circle(x - r * 0.1, y + r * 0.06, r * 0.5)); d.ink(circle(x - r * 0.28, y - r * 0.14, r * 0.15), CREAM); } };
export const circle = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };

/** Small: a gold carp, 60 by 36, its head to the left. */
export function drawFish(k) {
  const d = new Two(60, 36, k);
  // A pale edge first, then the tail, like a veil in water.
  for (const q of ["M33,17 C40,13 46,5 57,2 C53,8 53,12 57,15 C52,16 52,20 58,24 C52,24 51,29 55,34 C45,32 39,24 33,20Z", "M15,8.6 C18,2.5 25,1 31,2.6 C28,5 28,7 30,10.5Z", "M16,27 C16,32 20,35 25,34.6 C23,32 24,29 27,26Z", "M3.5,18.5 C4,11 12,7 21,7.4 C30,7.8 36,13 38,18.4 C35,25 29,28.6 20,28.6 C11,28.6 4,25 3.5,18.5Z"]) d.line(q, 3.9, CREAM);
  d.gold("M33,17 C40,13 46,5 57,2 C53,8 53,12 57,15 C52,16 52,20 58,24 C52,24 51,29 55,34 C45,32 39,24 33,20Z", { round: 2.4, line: 0.9 }); for (const q of ["M37,17 C43,14 48,9 53,6", "M38,18.5 C44,17.5 49,16 53,15.4", "M38,20 C44,22 48,26 52,30"]) d.cut(q, 0.7);
  d.gold("M15,8.6 C18,2.5 25,1 31,2.6 C28,5 28,7 30,10.5Z", { round: 2, line: 0.9 }); d.gold("M16,27 C16,32 20,35 25,34.6 C23,32 24,29 27,26Z", { round: 2, line: 0.9 }); for (const q of ["M20,8 C22,5.4 24,4.2 27,3.8", "M20,28 C20,31 21,32.6 23,33.4"]) d.cut(q, 0.6);
  const body = "M3.5,18.5 C4,11 12,7 21,7.4 C30,7.8 36,13 38,18.4 C35,25 29,28.6 20,28.6 C11,28.6 4,25 3.5,18.5Z"; d.gold(body, { round: 5, top: 220, line: 1.1 });
  // Scales behind the eyes.
  d.i.save(); d.i.clip(path(body)); for (let r = 0; r < 5; r++) for (let i = 0; i < 5; i++) { const x = 24 + i * 3.6 + (r % 2) * 1.8, y = 10.5 + r * 3.9; d.cut(`M${x - 1.2},${y - 2} C${x + 1.6},${y - 1.4} ${x + 1.6},${y + 1.4} ${x - 1.2},${y + 2}`, 0.6); } d.i.restore();
  d.cut("M23,10 C25.4,15 25.4,22 22.4,27", 0.8); eye(d, 9.2, 15.6, 4.4); eye(d, 18.4, 15.2, 4.7); d.cut("M4.6,22.4 C6.6,23.8 9,23.6 10.4,22.4", 0.8);
  d.line("M5,21 C2,22.5 1.4,25.5 2.4,28", 0.9); d.line("M7.6,24 C6.6,26.6 7.2,29 9,30.6", 0.9); return d.done;
}

/** One piece of the long body, 48 by 40, that repeats: gold mane above, black scales, gold plates below. Its head is to the left. */
export function drawBody(k) {
  const d = new Two(48, 40, k), at = (f) => { for (const o of [-48, 0, 48]) d.both(() => { d.move(o, 0); f(); }); };
  at(() => { for (let i = 0; i < 4; i++) d.both(() => { d.move(i * 12 - 2, 13.5, -0.34); d.gold(flame(17 + (i % 2) * 3, 11, 3.5 + (i % 2) * 1.5), { round: 2.6, line: 1.1 }); d.cut(`M4,0 C8,-.6 11,-1.6 ${13 + (i % 2) * 2},-3.6`, 0.55); }); });
  d.ink("M-2,11.5 H50 V33 H-2Z");
  at(() => { for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const x = i * 8 + (r % 2) * 4, y = 14 + r * 4.3; d.wire(`M${x - 1.6},${y - 2.5} C${x + 3.4},${y - 2.2} ${x + 3.4},${y + 2.2} ${x - 1.6},${y + 2.5}`, 1.05, 225); } });
  at(() => { for (let i = 0; i < 6; i++) { const x = i * 8; d.gold(`M${x + 0.5},28.6 H${x + 7.6} C${x + 8.7},31 ${x + 8.4},34 ${x + 6.6},36.3 H${x - 0.6} C${x + 1},34 ${x + 1.3},31 ${x + 0.5},28.6Z`, { round: 1.9, top: 215, line: 0.8 }); } });
  d.line("M-2,28 H50", 0.5, CREAM); d.line("M-2,37 H50", 1.1); return d.done;
}

/** The end of the tail: flames, 54 by 64. It begins at (4, 32). */
export function drawTail(k) {
  const d = new Two(54, 64, k); for (const g of [d.i, d.p]) g.translate(0, 10); for (const [a, l, w, b] of [[-0.62, 34, 9, 7], [0.6, 34, 9, -7], [-0.28, 42, 10, 5], [0.3, 42, 10, -5], [0, 48, 12, 2]]) d.both(() => { d.move(5, 22, a); d.gold(flame(l, w, b), { round: 2.6, line: 1.1 }); d.cut(`M6,0 C${l * 0.4},${-b * 0.1} ${l * 0.6},${-b * 0.4} ${l * 0.8},${-b * 0.66}`, 0.6); });
  d.ink("M0,14.5 C8,15.5 13,19 15,22 C13,25 8,28.5 0,29.5Z"); return d.done;
}
/** A short leg, 40 by 50. It's fixed at (13, 9) and holds on to something below. */
export function drawLeg(k) {
  const d = new Two(40, 50, k); d.both(() => { d.move(24, 17, -0.5); d.gold(flame(15, 8, 3), { round: 2, line: 1 }); });
  d.line("M13,9 C22,12 25,19 21,26 C19,29 17,31 17,33", 9.6); d.line("M13,9 C22,12 25,19 21,26 C19,29 17,31 17,33", 8.2); for (const q of ["M15,13 C19,14.5 21,18 20,22", "M18.5,11.5 C23,14 25,18.5 23.6,23", "M17,25 C19,26 20.5,26.6 22,26"]) d.wire(q, 0.9);
  for (const [x, y, a] of [[14, 33, 2.5], [16.6, 35, 1.95], [20, 35, 1.35], [22.4, 32.4, 0.75]]) d.both(() => { d.move(x, y, a); d.ink("M-3,-2.6 C1,-3 4,-2 5.4,0 C4,2.4 0,3 -3,2.6Z"); d.gold("M3.6,-2.1 C7,-2 10,0 10.8,3.4 C8,2.3 5.6,2.2 3.4,2.2Z", { round: 1.1, line: 0.7 }); });
  return d.done;
}
/** Its head from the side, 88 by 82, looking to the left. The neck joins at (74, 42) and is 16 high there. */
export function drawSide(k) {
  const d = new Two(88, 82, k), lock = (x, y, a, l, w, b) => d.both(() => { d.move(x, y, a); d.gold(flame(l, w, b), { round: 2.4, line: 1.1 }); d.cut(`M4,0 C${l * 0.4},${-b * 0.1} ${l * 0.6},${-b * 0.4} ${l * 0.8},${-b * 0.66}`, 0.6); });
  lock(60, 29, -0.62, 27, 9, 5); lock(63, 34, -0.3, 25, 9, 5); lock(60, 54, 0.62, 25, 9, -5); lock(63, 49, 0.28, 25, 9, -4); lock(38, 57, 1.35, 13, 6, -3); lock(46, 57, 1.1, 16, 7, -4); lock(54, 56, 0.85, 20, 8, -5);
  // Two small horns with a branch each.
  for (const [x, y, t, z] of [[60, 23, 0.16, 0.86], [53, 20, 0, 1]]) d.both(() => { d.move(x, y, t, z); horn(d, [[0, 4], [3, -5], [10, -12], [21, -15.4]], [3.2, 2.8, 2, 0.5], [[5, -7], [6, -13], [11, -18]], [2, 1.5, 0.4], 1.1); });
  d.ink("M82,33 C72,27 62,21 51,20 C43,19.4 39,23 34,26.5 C27,29 18,27.6 10.6,29.6 C4.6,31.4 3.4,37.6 7.4,40.6 C14,44 26,43 35,45 C42,47 44,52 54,53 C64,53.6 74,52 82,50Z"); d.ink("M50,48 C42,50.4 30,49 21,46.4 C15,45 11,46 10.4,48.6 C13,54 25,57.6 37,58.2 C50,58.6 60,56 68,49Z");
  d.ink("M12,43.4 C22,45.6 34,46 44,50 C33,50.6 21,48.6 12,46.2Z", RED); for (const x of [14.5, 19.6]) d.ink(`M${x},42.4 l2.8,.6 l-1.7,4.6Z`, CREAM);
  d.wire("M11,42 C22,44.4 33,44 41,47.6 C45,50 49,51.4 54,51", 1.3); d.wire("M12.4,50.6 C19,54 29,55.6 38,55.8", 1); d.wire("M30,30.4 C25,32.6 20,32.2 15,32", 1); d.wire("M32,33.8 C26,36 21,35.8 17,35.6", 0.9);
  d.gold("M12.4,29.6 C8.6,26.4 4,29 4.6,33 C6.4,31.6 9,32 9.8,34.4 C12.4,34.4 14.4,32 12.4,29.6Z", { round: 1.4, line: 0.8 }); d.ink(circle(8.9, 31.6, 0.9));
  for (const [x, y] of [[58, 34], [64, 36], [70, 38.5], [61, 41], [67, 43.5], [56, 46], [73, 45]]) d.wire(`M${x - 1.6},${y - 2.5} C${x + 3.4},${y - 2.2} ${x + 3.4},${y + 2.2} ${x - 1.6},${y + 2.5}`, 1, 225);
  eye(d, 43.4, 31.4, 5.7, false); d.gold("M33.6,27 C36.6,21.6 43,20 49,22.6 C55,25 60,22 64,14 C65,24 59,30 51,28.4 C45,27 39.6,24.6 33.6,27Z", { round: 2, line: 0.9 }); return d.done;
}
/** The dot of an eye, 20 by 20. */
export function drawDot(g) { g.translate(10, 10); g.fillStyle = INK; g.fill(circle(0, 0, 9)); g.fillStyle = CREAM; g.fill(circle(-3.4, -3.9, 2.5)); }
export const SIDE_EYE = [43.4 - 74, 31.4 - 42, 5.7];

/** And from close by, 180 by 170. The middle is between the eyes, at (90, 84). */
export const EYES = [[-21, 0, 13.6], [21, 0, 13.6]];
export function* drawFront(k) {
  const d = new Two(180, 170, k), r = rng(8); for (const g of [d.i, d.p]) g.translate(90, 84);
  const pair = (f) => { for (const m of [-1, 1]) d.both(() => { for (const g of [d.i, d.p]) g.scale(m, 1); f(m); }); }, lock = (x, y, a, l, w, b, round = 3.6) => d.both(() => { d.move(x, y, a); d.gold(flame(l, w, b), { round, line: 1.5 }); d.cut(`M6,0 C${l * 0.35},${-b * 0.08} ${l * 0.6},${-b * 0.4} ${l * 0.84},${-b * 0.7}`, 0.8); d.cut(`M5,${w * 0.2} C${l * 0.3},${w * 0.14 - b * 0.06} ${l * 0.45},${w * 0.1 - b * 0.2} ${l * 0.6},${-b * 0.34}`, 0.6); });
  // The mane, in two rows, behind everything.
  pair(() => { for (let i = 0; i < 9; i++) { const a = -1.32 + i * 0.315; lock(Math.cos(a) * 26, -2 + Math.sin(a) * 30, a, 56 - Math.abs(i - 4) * 2.2 + (i % 2) * 6, 21, (i < 4 ? 11 : -11) * (0.7 + r() * 0.5), 4.4); } }); yield;
  pair(() => { for (let i = 0; i < 8; i++) { const a = -1.05 + i * 0.3; lock(Math.cos(a) * 25, 2 + Math.sin(a) * 30, a, 38 + (i % 2) * 6, 17, (i < 3 ? 8 : -8) * (0.7 + r() * 0.5)); } }); for (const [x, a, l] of [[0, 1.57, 34]]) lock(x, 48, a, l, 15, 0); pair(() => { lock(8, 47, 1.32, 30, 13, -5); lock(17, 44, 1.02, 27, 12, -6); }); yield;
  // Horns with one branch, and ears.
  pair(() => { horn(d, [[12, -26], [17, -44], [28, -58], [46, -69]], [6, 5, 3.8, 0.8], [[19, -47], [18, -61], [24, -76]], [3.5, 2.7, 0.7], 1.6); for (const q of ["M8.6,-36 C12,-38.6 18,-38.4 21,-36.6", "M12,-43 C15,-45.4 20,-45.4 23,-43", "M17,-50 C20,-52.6 25,-52 28,-49.6"]) d.line(q, 0.9); });
  pair(() => { d.ink("M33,-22 C42,-34 54,-38 62,-36 C60,-25 50,-14 37,-11Z"); d.gold("M38,-20 C44,-28 51,-32 57,-32.6 C54,-25 47,-18 39.6,-15.6Z", { round: 2, line: 0.6 }); });
  // The face: a broad forehead, a narrow bridge, and a wide soft nose.
  const face = "M0,-36 C18,-38 34,-30 38,-16 C41,-4 37,8 30,16 C32,24 32,34 25,41 C18,48 8,50 0,50 C-8,50 -18,48 -25,41 C-32,34 -32,24 -30,16 C-37,8 -41,-4 -38,-16 C-34,-30 -18,-38 0,-36Z"; d.line(face, 2.4, CREAM); d.ink(face);
  for (let row = 0; row < 3; row++) for (let i = -3; i <= 3; i++) { const x = i * 8 + (row % 2) * 4, y = -31 + row * 5.4 + x * x * 0.006; if (Math.abs(x) < 24 - row * 5) d.wire(`M${x - 4},${y - 1} C${x - 3.4},${y + 4.4} ${x + 3.4},${y + 4.4} ${x + 4},${y - 1}`, 1, 225); } yield;
  for (const [x, y, q] of EYES) { d.ink(circle(x, y, q), CREAM); } // the dots come later
  pair(() => { d.gold("M5,-9 C8,-17 16,-21 25,-19 C34,-17 41,-21 47,-33 C51,-18 44,-7 33,-9 C25,-11 15,-13.6 5,-9Z", { round: 3, line: 1.1 }); d.wire("M35.6,8 C33,14 28.6,17 23,18", 1.2); d.wire("M31,-4 m5.4,-2 C38,1 37,5 35.6,8", 1); });
  // The bridge of the nose, and the nose.
  for (const [y, w] of [[-2, 4], [5, 4.8], [12, 6]]) d.gold(`M${-w},${y} C${-w * 0.5},${y - 3} ${w * 0.5},${y - 3} ${w},${y} C${w * 0.6},${y + 4.2} ${-w * 0.6},${y + 4.2} ${-w},${y}Z`, { round: 1.8, line: 0.6 });
  d.gold("M0,18 C7,15.6 14,18 20,23 C25,27 23,33 17,33 C12,33 11,29.6 7.4,29 C4,28.4 2,30.6 0,30.6 C-2,30.6 -4,28.4 -7.4,29 C-11,29.6 -12,33 -17,33 C-23,33 -25,27 -20,23 C-14,18 -7,15.6 0,18Z", { round: 3.4, line: 0.8 }); pair(() => d.ink("M10.6,25.6 C13,22.6 18,23.6 19,27 C17,29.6 12.6,29.6 10.6,25.6Z"));
  // A quiet smile, and two small teeth.
  d.wire("M-27,31 C-24,38 -14,41.6 0,39.6 C14,41.6 24,38 27,31", 1.7); pair(() => { d.ink("M13,40.2 L18.6,38.6 L16.8,45Z", CREAM); d.wire("M27,31 C29.6,30 30.4,27.6 29.6,25.4", 1.4); d.wire("M7,45.4 C11,46 15,45 18.6,43", 0.9); }); return d.done;
}
/** Its eyelids, for one eye, 32 by 32. */
export function drawLid(k) { const d = new Two(32, 32, k); d.gold(circle(16, 16, 13.8), { round: 5, top: 226, line: 0.7 }); d.both(() => { for (const g of [d.i, d.p]) { g.beginPath(); g.arc(16, 16, 13.4, 0, TAU); g.clip(); } for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) { const x = i * 8 + (r % 2) * 4, y = 2 + r * 5.6; d.cut(`M${x - 4},${y} C${x - 3.4},${y + 5} ${x + 3.4},${y + 5} ${x + 4},${y}`, 0.8); } d.cut("M1,23.6 C9,30.4 23,30.4 31,23.6", 2); }); return d.done; }
/** A drop of ink at the end of a whisker, 12 by 16. */
export function drawDrop(g) { g.fillStyle = CREAM; g.strokeStyle = CREAM; const p = path("M6,1.4 C7.4,5 10.4,7.6 10.4,10.6 C10.4,13.2 8.4,15 6,15 C3.6,15 1.6,13.2 1.6,10.6 C1.6,7.6 4.6,5 6,1.4Z"); g.lineWidth = 1; g.stroke(p); g.fillStyle = INK; g.fill(p); g.fillStyle = CREAM; g.fill(circle(4.3, 9.6, 0.9)); }
