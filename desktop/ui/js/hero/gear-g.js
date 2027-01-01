// SPOILERS. Nam, please close this file: it draws what waits for you on the hero page.
import { INK, CREAM, TAU, rng } from "./ink.js";
import { RED, P, circle, oval, poly, join, move, wedge, hatch, groove, ridge, emboss, boss } from "./brush.js";
import { cubic, along, greave, LONG } from "./gear-b.js";
import { INSIDE } from "./gear-c.js";
import { gold, wire, flame, cloud, track, serpent, brushTail, leg, visage, whiskers, LOOK } from "./gear-f.js";

const rad = Math.PI / 180;
/** Both halves of something that's the same on the left and on the right. */
const pair = (d, f) => { for (const s of [1, -1]) d.at(0, 0, 0, s, () => f(s), 1); };
const roll = (x, y, r, s = 1, turns = 1.9, end = 0.12) => { const p = new Path2D(); for (let i = 0; i <= 30; i++) { const a = (i / 30) * turns * TAU, k = r * (1 - (i / 30) * (1 - end)); p.lineTo(x + Math.cos(a) * k * s, y + Math.sin(a) * k); } return p; };

// ---------- A helmet with cloud wings ----------
/** Made like the other helmets: 232 wide at x = 0, and the face stays free. */
function heaven(d, { cx, cy, size, turn = 0, t = 5, backside = false }) {
  d.at(cx, cy, turn, size, () => {
    const T = t / size;
    // The plate over each ear: it opens like a wing, and its end rolls up like a cloud.
    const plume = [["M96 84 C124 96 150 92 168 74 C180 62 178 44 166 42 C154 41 150 54 158 58 C148 66 124 62 100 44Z", 22], ["M96 58 C126 74 162 66 184 42 C200 24 196 0 180 0 C166 1 162 16 172 21 C160 36 126 36 98 18Z", 12], ["M92 34 C124 48 170 34 196 0 C216 -26 212 -64 186 -66 C164 -66 158 -42 172 -33 C178 -30 184 -34 184 -40 C180 -18 142 2 94 -12Z", 0]];
    const wings = () => pair(d, () => { d.line(join(plume.map((p) => p[0])), T * 3.4, CREAM); for (const [p] of plume) { gold(d, p, { round: 6, line: T, top: 222 }); } d.line("M100 74 C124 84 146 82 162 70 M102 46 C128 58 156 52 174 34 M100 18 C130 28 166 16 188 -12 C200 -30 200 -50 188 -55", T * 0.5); });
    if (backside) wings();
    // A dome that runs to a point, with a red stone at the top.
    const foot = backside ? 40 : 8, dome = `M-117 ${foot} C-128 -58 -74 -104 -38 -138 C-18 -158 -8 -182 0 -214 C8 -182 18 -158 38 -138 C74 -104 128 -58 117 ${foot} C78 ${foot - 14 + (backside ? 40 : 0)} -78 ${foot - 14 + (backside ? 40 : 0)} -117 ${foot}Z`;
    const stone = "M0 -262 C9 -246 15 -236 15 -226 C15 -216 8 -210 0 -210 C-8 -210 -15 -216 -15 -226 C-15 -236 -9 -246 0 -262Z", cup = "M-19 -218 C-12 -210 12 -210 19 -218 C18 -200 8 -192 6 -180 L-6 -180 C-8 -192 -18 -200 -19 -218Z"; d.line(join(stone, cup, dome), T * 3.4, CREAM);
    d.shape(stone, RED, T); d.ink(wedge(-7, -222, -9, -234, -2, -246, 3, 0.5), CREAM);
    const seams = [18, 52, 86].map((x) => `M${x * 0.12} -200 C${x * 0.35} -150 ${x * 1.1} -110 ${x * 1.16} ${foot} M${-x * 0.12} -200 C${-x * 0.35} -150 ${-x * 1.1} -110 ${-x * 1.16} ${foot}`).join(" ");
    d.metal(dome, "gold", (g) => { ridge(g, dome, 8); groove(g, seams, 4, 52); for (const x of [0, 34, 68]) for (const s of [-1, 1]) ridge(g, `M${s * x * 0.2} -176 C${s * x * 0.5} -140 ${s * x * 1.14} -104 ${s * x * 1.2} ${foot}`, 9); }, T); d.clip(dome, () => d.line(seams, T * 0.5));
    d.clip(dome, () => d.ink(hatch(9, (i) => [126, -64 + i * 9, 100 - (i % 3) * 6, -60 + i * 9], T * 1.1))); d.ink(wedge(-98, -14, -104, -62, -50, -106, T * 1.1, 0.5), CREAM);
    gold(d, cup, { round: 4, line: T * 0.9 });
    const from = backside ? 20 : -14, sag = backside ? 22 : -18, at = (u, q = 0) => { const x = -118 + 236 * u; return [x, from + 4 * sag * u * (1 - u) + q]; }, band = (q) => { const p = new Path2D(); for (let i = 0; i <= 24; i++) p.lineTo(...at(i / 24, q)); return p; };
    // A narrow band of silver clouds around the brow, between two lines of gold.
    const strip = new Path2D(); for (let i = 0; i <= 24; i++) strip.lineTo(...at(i / 24, -14)); for (let i = 24; i >= 0; i--) strip.lineTo(...at(i / 24, 17)); strip.closePath(); d.outline(strip, T).ink(strip);
    for (const i of [0, 6, 1, 5, 2, 4, 3]) { const [x, y] = at((i + 0.5) / 7), q = 11 + (i === 3 ? 3 : 0); cloud(d, x, y + 1, q, T * 0.55, i < 3 ? 1 : -1, "silver"); }
    for (const q of [-15, 18]) { d.line(band(q), 8 + T * 1.6); wire(d, band(q), 8); }
    if (backside) { // A short curtain of three smooth bands for the neck.
      for (let i = 2; i >= 0; i--) { const y = 42 + i * 24, w = 116 + i * 8, p = `M${-w} ${y - 8} C${-w * 0.5} ${y + 20} ${w * 0.5} ${y + 20} ${w} ${y - 8} L${w + 8} ${y + 20} C${w * 0.5} ${y + 50} ${-w * 0.5} ${y + 50} ${-w - 8} ${y + 20}Z`; d.metal(p, i === 1 ? "silver" : "gold", (g) => { ridge(g, p, 7); }, T * 0.9); } return;
    }
    wings();
    pair(d, () => { const cheek = "M84 14 C100 16 112 14 120 6 C124 44 120 90 102 126 C92 120 88 110 90 96 C96 66 94 40 84 14Z"; d.line(cheek, T * 3, CREAM); d.metal(cheek, "gold", (g) => { ridge(g, cheek, 6); ridge(g, "M106 18 C110 54 106 88 99 112", 6); }, T); d.ink(hatch(5, (i) => [121 - i * 1.6, 34 + i * 15, 110 - i * 1.6, 36 + i * 15], T)); });
    const leaf = "M0 -62 C10 -46 18 -36 17 -22 C16 -10 8 -4 0 6 C-8 -4 -16 -10 -17 -22 C-18 -36 -10 -46 0 -62Z"; d.line(leaf, T * 3, CREAM); gold(d, leaf, { round: 5, line: T * 0.9, top: 224 }); d.shape(oval(0, -23, 7, 10), RED, T * 0.7); d.ink(oval(-2, -27, 1.8, 2.8), CREAM);
  });
}

// ---------- A scarf that flies ----------
/** A long band of silk: red outside, cream inside, with a fine edge of gold. `twist` is a list of [part of the way, degrees]: at 90 you see only its edge, and after that the other side. */
function silk(d, way, { wide, twist, t, from = 0, to = 1 }) {
  const ease = (list, u) => { let i = 0; while (i < list.length - 2 && list[i + 1][0] < u) i++; const [[a, v], [b, w]] = [list[i], list[i + 1]], q = Math.max(0, Math.min(1, (u - a) / (b - a || 1))); return v + (w - v) * q * q * (3 - 2 * q); };
  const n = Math.ceil((way.long * (to - from)) / 7), at = (i) => { const u = from + ((to - from) * i) / n, [x, y, nx, ny] = way.at(u * way.long), c = Math.cos(ease(twist, u) * rad), w = ease(wide, u) * (Math.sign(c) || 1) * Math.max(0.1, Math.abs(c)); return { a: [x + nx * w, y + ny * w], b: [x - nx * w, y - ny * w], m: (q) => [x + nx * w * q, y + ny * w * q], c }; }, all = Array.from({ length: n + 1 }, (_, i) => at(i));
  // One part after the other, and a new one begins wherever the band turns over.
  const parts = []; let part = [all[0]]; for (let i = 1; i <= n; i++) { part.push(all[i]); if (Math.sign(all[i].c) !== Math.sign(all[i - 1].c)) { parts.push(part); part = [all[i]]; } } if (part.length > 1) parts.push(part);
  const shapes = parts.map((p) => { const s = new Path2D(); for (const q of p) s.lineTo(...q.a); for (const q of [...p].reverse()) s.lineTo(...q.b); s.closePath(); return s; }), run = (p, f) => { const s = new Path2D(); for (const q of p) s.lineTo(...f(q)); return s; };
  const whole = join(shapes); d.line(whole, t * 3.6, CREAM);
  parts.forEach((p, k) => {
    const out = p[p.length >> 1].c > 0, s = shapes[k]; d.outline(s, t * 0.9).ink(s, out ? RED : CREAM); const lines = [];
    // Folds: long thin strokes that begin where the band turns.
    for (const [q, r, e] of [[-0.45, 0.04, 0.34], [0.1, 0.02, 0.5], [0.5, 0.06, 0.28], [-0.2, 0.98, 0.6], [0.42, 0.96, 0.72]]) { const a = Math.round(r * (p.length - 1)), b = Math.round(e * (p.length - 1)), m = (a + b) >> 1; if (Math.abs(a - b) > 3) lines.push(wedge(...p[a].m(q), ...p[m].m(q * 1.04), ...p[b].m(q * 0.86), t * (out ? 1.7 : 1.1), 0.2)); } d.clip(s, () => d.ink(join(lines)));
    for (const f of [(q) => q.m(0.84), (q) => q.m(-0.84)]) wire(d, run(p, f), t * 1.05);
  });
}

// ---------- A cloak of weather ----------
const AIR = "#a9b8bc";
/** One roll of cloud: cream, drawn in ink, and silver in its deepest turn. `s`: which way it turns. */
export function puff(d, x, y, r, t, s = 1, turn = 0) {
  const c = circle(x, y, r), turnTo = (i) => { const a = (turn + i * 10) * rad, k = r * (0.97 - i * 0.0129); return [x + Math.cos(a) * k * s, y + Math.sin(a) * k]; }, line = (from, to) => { const p = new Path2D(); for (let i = from; i <= to; i++) p.lineTo(...turnTo(i)); return p; }; d.outline(c, t).ink(c, CREAM);
  d.line(line(0, 64), t * 0.9); const core = line(40, 66); d.line(core, t * 2.5); wire(d, core, t * 1.5, "silver"); d.ink(wedge(x + r * 0.9, y + r * 0.1, x + r * 0.76, y + r * 0.66, x + r * 0.08, y + r * 0.9, t * 1.2, 0.4));
}
/** Rolls all along a curve. They lie on each other, and no two are alike. */
export function banks(d, way, n, r, t, seed = 7) {
  const f = cubic(way), next = rng(seed), all = Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, [x, y] = f(u), big = i % 2 ? 0.74 : 1; return [x + (next() - 0.5) * r * 0.3, y + (i % 2 ? r * 0.34 : 0) + (next() - 0.5) * r * 0.2, r * big * (0.82 + next() * 0.4), i < n / 2 ? 1 : -1, next() * 90]; });
  d.line(join(all.map(([x, y, q]) => circle(x, y, q))), t * 3.6, CREAM); for (const odd of [0, 1]) all.forEach(([x, y, q, s, a], i) => { if (i % 2 === odd) puff(d, x, y, q, t, s, a); });
}
const creases = (d, list) => d.ink(join(list.map(([x1, y1, cx, cy, x2, y2, w, f = 0.75]) => wedge(x1, y1, cx, cy, x2, y2, w, f))));

// ---------- Boots that don't touch the ground ----------
/** A high boot with its toe rolled up. `s` is the side the toe points to. */
function highBoot(d, x, s, lean, back = false) {
  const X = (v) => x + s * v, leg = `M${x - 42 + lean * 0.2} 632 C${x - 20} 622 ${x + 20} 622 ${x + 42 + lean * 0.2} 632 L${x + 36 + lean} 812 L${x - 36 + lean} 812Z`; d.line(leg, 11, CREAM);
  d.metal(leg, "gold", (g) => { ridge(g, leg, 6); ridge(g, `M${x} 640 L${x + lean} 808`, 9); for (const y of [672, 716, 760]) groove(g, `M${x - 46} ${y} C${x - 16} ${y + 12} ${x + 16} ${y + 12} ${x + 46} ${y}`, 3.4, 40); }, 4); d.line([672, 716, 760].map((y) => `M${x - 39 + lean * 0.5} ${y} C${x - 14} ${y + 11} ${x + 14} ${y + 11} ${x + 39 + lean * 0.5} ${y}`).join(" "), 1.8); d.clip(leg, () => d.ink(hatch(9, (i) => [x + 44 + lean, 664 + i * 15, x + 26 - (i % 2) * 4 + lean * 0.6, 667 + i * 15], 4.4)));
  const cuff = `M${x - 48} 622 C${x - 20} 608 ${x + 20} 608 ${x + 48} 622 L${x + 46} 646 C${x + 20} 634 ${x - 20} 634 ${x - 46} 646Z`; d.metal(cuff, "silver", (g) => ridge(g, cuff, 6), 3.6); if (!back) { const c = `M${x - 26} 640 C${x - 12} 628 ${x + 12} 628 ${x + 26} 640 C${x + 24} 664 ${x + 10} 676 ${x} 690 C${x - 10} 676 ${x - 24} 664 ${x - 26} 640Z`; gold(d, c, { round: 5, line: 3.4, top: 224 }); cloud(d, x, 652, 9, 1.8); }
  const foot = back ? `M${x + lean - 42} 802 L${x + lean + 42} 802 L${x + lean + 46} 850 C${x + lean + 20} 862 ${x + lean - 20} 862 ${x + lean - 46} 850Z` : `M${X(-30)} 806 C${X(0)} 796 ${X(30)} 804 ${X(50)} 824 C${X(72)} 836 ${X(92)} 830 ${X(100)} 812 C${X(106)} 796 ${X(92)} 784 ${X(82)} 792 C${X(76)} 798 ${X(82)} 808 ${X(89)} 804 C${X(84)} 818 ${X(70)} 816 ${X(64)} 806 C${X(58)} 786 ${X(78)} 768 ${X(100)} 776 C${X(126)} 788 ${X(124)} 826 ${X(104)} 846 C${X(80)} 866 ${X(-10)} 864 ${X(-32)} 856Z`;
  d.line(foot, 11, CREAM); gold(d, foot, { round: 7, line: 4, top: 222 }); if (!back) d.line(`M${X(-26)} 846 C${X(20)} 852 ${X(74)} 852 ${X(98)} 836 M${X(-6)} 806 C${X(4)} 822 ${X(4)} 836 ${X(0)} 848 M${X(22)} 808 C${X(32)} 824 ${X(32)} 838 ${X(28)} 849`, 2);
}
/** The small cloud that carries each of them. */
const step = (d, x, w, seed) => { banks(d, [x - w, 872, x - w * 0.4, 866, x + w * 0.4, 866, x + w, 872], 4, 19, 3.4, seed); };
/** A hand with the same gold: smooth, with one cloud on its back. */
function calmHand(d, x, y, turn = 0, size = 1) { d.at(x, y, turn, size, () => { const cuff = "M-30 24 L34 24 L46 66 C24 76 -22 76 -44 66Z"; d.line(cuff, 9, CREAM); d.metal(cuff, "silver", (g) => ridge(g, cuff, 7), 4); cloud(d, 1, 50, 13, 2.4); d.metal("M-20 -30 C0 -40 24 -38 35 -22 C41 -4 40 16 32 30 L-18 30Z", "gold", (g) => ridge(g, "M30 -28 C36 -8 36 12 28 28", 8), 4); for (const i of [3, 2, 1, 0]) { const Y = -21 + i * 14.5, k = 1 - Math.abs(i - 1.2) * 0.06, p = `M28 ${Y - 8} L${-20 * k} ${Y - 9} C${-36 * k} ${Y - 9} ${-44 * k} ${Y - 4} ${-44 * k} ${Y} C${-44 * k} ${Y + 6} ${-36 * k} ${Y + 9} ${-20 * k} ${Y + 8} L28 ${Y + 7}Z`; d.metal(p, "gold", (g) => { ridge(g, `M26 ${Y} L${-38 * k} ${Y}`, 9); groove(g, `M-8 ${Y - 9} L-8 ${Y + 9}`, 3, 24); }, 3); } d.ink(hatch(5, (i) => [39, -16 + i * 9, 27, -14 + i * 9], 3.6)); }); }

// ---------- A ring of fire ----------
/** Thin and gold, around (x, y), with 28 small flames that all bend the same way. */
function fireRing(d, x, y, r, t, size = 1) {
  const band = new Path2D(); band.arc(x, y, r + 5 * size, 0, TAU); band.arc(x, y, r - 5 * size, 0, TAU, true); const all = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * TAU, l = (i % 2 ? 35 : 50) * size, k = l / (34 * size); return [move(flame(l, 17 * size * k ** 0.5, 11 * size * k), x + Math.cos(a) * (r + 3 * size), y + Math.sin(a) * (r + 3 * size), a / rad + 38), move(`M${l * 0.2} 0 C${l * 0.4} ${-size * k} ${l * 0.6} ${-4.4 * size * k} ${l * 0.8} ${-7.4 * size * k}`, x + Math.cos(a) * (r + 3 * size), y + Math.sin(a) * (r + 3 * size), a / rad + 38)]; });
  d.line(join(band, ...all.map((q) => q[0])), t * 3.2, CREAM); d.line(circle(x, y, r), 10 * size + t * 3.2, CREAM); for (const odd of [1, 0]) gold(d, join(all.filter((_, i) => i % 2 === odd).map((q) => q[0])), { round: 2.6 * size, line: t * 0.8, top: 226 }); d.line(join(all.map((q) => q[1])), t * 0.5);
  d.line(circle(x, y, r), 10 * size + t * 2); wire(d, circle(x, y, r), 10 * size);
}

// ---------- Armour that looks like mountains ----------
/** A star with three points. Each one holds its neighbours, and together they cover everything. */
function mountains(d, shape, [l, t, r, b], s, T, kind = "gold") {
  const arm = "M-.36 -.14 C-.3 .2 -.34 .5 -.5 .86 L0 1.06 L.5 .86 C.34 .5 .3 .2 .36 -.14Z", one = join(...[0, 120, 240].map((a) => move(arm, 0, 0, a, s * 0.94))), bone = join(...[0, 120, 240].map((a) => move("M0 0 L0 .84", 0, 0, a, s))), all = new Path2D(), bones = new Path2D(), W = s * Math.sqrt(3);
  for (let j = 0, y = t; y < b + s; y += s * 1.5, j++) for (let x = l + (j % 2 ? W / 2 : 0); x < r + W; x += W) { const m = new DOMMatrix().translate(x, y); all.addPath(one, m); bones.addPath(bone, m); }
  d.clip(shape, () => { d.ink(shape); d.metal(all, kind, (g) => { ridge(g, bones, s * 0.44); }, T); });
}
/** A lion that smiles, 100 wide, its middle at (0, 0). */
function lion(d, x, y, turn, size, t, s = 1) {
  d.at(x, y, turn, size * s, () => {
    const T = t / size, curls = Array.from({ length: 11 }, (_, i) => { const a = (-202 + i * 22.5) * rad; return [Math.cos(a) * 43, 2 + Math.sin(a) * 41, 13 + (i % 2) * 2.4]; }); const plate = "M-46 20 C-50 60 -44 92 -34 108 C-20 118 20 118 34 108 C44 92 50 60 46 20Z";
    d.line(join(plate, ...curls.map(([X, Y, q]) => circle(X, Y, q))), T * 3.4, CREAM); d.outline(plate, T); mountains(d, plate, [-54, 30, 54, 118], 13, T * 0.5); d.line(plate, T);
    for (const [X, Y, q] of curls) { const c = circle(X, Y, q), v = roll(X, Y, q * 0.8, X < 0 ? 1 : -1, 1.6); d.metal(c, "gold", (g) => { ridge(g, c, q * 0.4); ridge(g, v, q * 0.26); }, T * 0.9); d.line(v, T * 0.45); }
    const face = "M-36 -12 C-38 -32 -18 -40 0 -38 C18 -40 38 -32 36 -12 C42 2 44 18 34 30 C22 44 -22 44 -34 30 C-44 18 -42 2 -36 -12Z"; gold(d, face, { round: 8, line: T, top: 220 });
    for (const m of [-1, 1]) { d.ink(circle(m * 17, -9, 9.6)).ink(circle(m * 17, -9, 7.8), CREAM).ink(circle(m * 15.6, -7.6, 4)); gold(d, `M${m * 5} -24 C${m * 10} -35 ${m * 25} -36 ${m * 32} -22 C${m * 26} -27 ${m * 14} -28 ${m * 5} -24Z`, { round: 2.4, line: T * 0.7, top: 226 }); d.ink(circle(m * 30, 9, 1.5)).ink(circle(m * 25, 13, 1.5)); }
    gold(d, "M-9 -4 C-4 -8 4 -8 9 -4 C14 4 10 10 0 11 C-10 10 -14 4 -9 -4Z", { round: 3.4, line: T * 0.7, top: 228 }); d.ink(join(circle(-4.6, 5, 1.8), circle(4.6, 5, 1.8)));
    d.shape("M-25 14 C-16 22 -6 20 0 16 C6 20 16 22 25 14 C25 30 14 37 0 37 C-14 37 -25 30 -25 14Z", RED, T * 0.7); d.ink("M-20 18.5 C-12 22 -6 21 0 17.6 C6 21 12 22 20 18.5 L18 25 C10 28 -10 28 -18 25Z", CREAM); d.line("M-10 21 L-10 26 M0 18 L0 27 M10 21 L10 26", T * 0.4);
  }, size);
}
const PLATE = "M196 336 C168 362 146 410 140 468 L138 520 L338 520 L336 468 C330 410 308 362 284 336 C256 346 224 346 196 336Z";
const waves = (d, x, y, w, rows, r, t) => { const p = new Path2D(); for (let j = 0; j < rows; j++) for (let i = -1; i <= w / r; i++) { const X = x + i * r + (j % 2 ? r / 2 : 0), Y = y + j * r * 0.52; for (const k of [0.5, 0.33, 0.16]) { p.moveTo(X - r * k, Y); p.arc(X, Y, r * k, Math.PI, 0); } } d.line(p, t); };

// Two bands, each beside the body, behind it, and up again on the other side.
const LEFT = track([[176, 300], [110, 290], [40, 214], [-20, 110], [-92, 74], [-146, 136], [-132, 240], [-60, 330], [60, 420], [240, 500], [420, 580], [548, 676], [622, 776], [604, 862], [540, 862], [524, 806], [566, 776]]), RIGHT = track([[296, 300], [366, 290], [452, 214], [510, 110], [574, 62], [634, 118], [622, 236], [540, 340], [420, 430], [240, 520], [60, 600], [-62, 690], [-138, 778], [-124, 864], [-60, 872], [-36, 820], [-74, 786]]);
const BAND = { wide: [[0, 13], [0.1, 21], [0.7, 22], [0.9, 13], [1, 2]], twist: [[0, 20], [0.16, 30], [0.27, 150], [0.4, 160], [0.52, 20], [0.66, 24], [0.8, 158], [0.92, 30], [1, 20]], t: 3 };
/** In front of the body: only the first part of each band, from under the scarf (the inner shape is left out). */
const NECK = P("M-200 -60 L700 -60 L700 300 L420 320 L60 320 L-200 300Z M136 246 C160 254 200 264 240 263 C275 262 303 251 325 240 L350 262 L346 296 C320 330 270 337 232 337 C180 337 127 326 114 296 L114 268Z");
// On the card: up beside the helmet on both sides, and in again.
const HIGH_L = track([[330, 660], [190, 590], [40, 460], [-22, 280], [-26, 90], [-8, -90], [44, -180], [106, -156], [110, -76], [60, -44]]), HIGH_R = track([[720, 650], [850, 580], [980, 440], [1030, 260], [1034, 80], [1016, -90], [964, -180], [902, -156], [898, -76], [948, -44]]), HIGH = { wide: [[0, 40], [0.2, 54], [0.7, 50], [0.9, 28], [1, 5]], twist: [[0, 15], [0.5, 24], [0.64, 154], [0.82, 156], [0.94, 30], [1, 20]], t: 7 };

// Around both figures on the sheet: before one, behind the other. The right one stands `gap` further away.
const AROUND = track([[-52, 40], [-118, 150], [-150, 300], [-142, 470], [-70, 610], [70, 676], [250, 690], [420, 672], [560, 628], [700, 590], [860, 580], [1010, 570], [1120, 510], [1172, 400], [1164, 270], [1106, 190], [1050, 120], [1078, 40], [1150, 30]]), LONG_ONE = { wide: [[0, 36], [0.06, 42], [0.7, 42], [0.88, 24], [1, 7]], roll: [[0, 74], [0.34, 74], [1, 74]], t: 3.6 };
const ALONE = track([[-52, 40], [-118, 150], [-150, 300], [-142, 470], [-70, 610], [70, 676], [250, 690], [420, 672], [550, 600], [600, 480], [566, 380], [470, 340], [372, 372], [330, 440]]), ONE = { ...LONG_ONE, wide: [[0, 36], [0.06, 42], [0.62, 42], [0.86, 22], [1, 7]] }, alone = (d) => { serpent(d, ALONE, ONE); const [x, y, , , a] = ALONE.at(ALONE.long * 0.995); brushTail(d, x, y, a / rad, 1.2, 3.2); };
const greatHead = (d) => { whiskers(d, [[-80, 66, -140, 100, -170, 150, -176, 214], [-34, 70, 30, 100, 20, 160, 52, 210]], 2.6, 2.8); visage(d, -56, 30, -8, 1.72, 3.4); }, SHIN = "M-240 -200 L1400 -200 L1400 1000 L-240 1000Z";
// On the card: down the left side from the head over the frame, and up the right side to the end of the tail.
const SIDE_L = track([[150, -350], [84, -250], [64, -90], [80, 90], [86, 280], [76, 470], [70, 660], [90, 820], [150, 940]]), SIDE_R = track([[860, 940], [920, 800], [932, 620], [920, 430], [914, 240], [944, 60], [950, -130], [890, -250], [822, -310], [832, -400], [908, -420]]);

export const G = {
  "great-dragon": {
    reach: 204, wraps: true, room: 126, beyond: 130, frame: ["front", -200, -130, 660, 740],
    pupils: LOOK, lid: "#c8933a", eyes: { front: [[-56, 30, -8, 1.72]], face: [[140, -330, 12, 2.2]] },
    /** Both figures at once: first all of it, then what lies in front. */
    around: {
      under(d) { serpent(d, AROUND, LONG_ONE); const [x, y, , , a] = AROUND.at(AROUND.long * 0.995); brushTail(d, x, y, a / rad, 1.3, 3.2); leg(d, 1128, 500, -70, 2.6, 3, 1); },
      over(d) { leg(d, 60, 690, 20, 2.7, 3, -1); d.clip("M-240 -200 L560 -200 L560 1000 L-240 1000Z", () => serpent(d, AROUND, LONG_ONE)); leg(d, 372, 700, -10, 2.7, 3); greatHead(d); },
    },
    front: {
      behind: alone,
      near(d) { leg(d, 60, 690, 20, 2.7, 3, -1); d.clip("M-240 -200 L60 -200 L60 560 L540 560 L540 1000 L-240 1000Z", () => serpent(d, ALONE, ONE)); leg(d, 372, 700, -10, 2.7, 3); greatHead(d); },
    },
    face: {
      behind(d) {
        serpent(d, SIDE_R, { wide: [[0, 78], [0.5, 72], [0.8, 48], [1, 13]], roll: [[0, -74], [1, -74]], t: 7.4, seed: 5 }); const [x, y, , , a] = SIDE_R.at(SIDE_R.long * 0.995); brushTail(d, x, y, a / rad, 2.7, 6.4); 
        serpent(d, SIDE_L, { wide: [[0, 64], [0.14, 80], [1, 84]], roll: [[0, -74], [1, -74]], t: 7.4 });
      },
      by(d) { whiskers(d, [[96, -280, 30, -230, -20, -190, -40, -110], [170, -276, 250, -250, 250, -170, 300, -130]], 4, 5); visage(d, 140, -330, 12, 2.2, 6, [0.5, 0.8]); },
    },
  },
  "cloud-steps": {
    bare: true, lift: 56, frame: ["front", 20, 596, 450, 900],
    front: { legs(d) { step(d, 150, 62, 3); step(d, 320, 62, 11); highBoot(d, 170, -1, -6); highBoot(d, 296, 1, 6); }, hand(d) { calmHand(d, 436, 406, 2, 0.94); } },
    back: { legs(d) { step(d, 152, 52, 5); step(d, 300, 52, 8); d.at(0, -22, 0, 1, () => { highBoot(d, 164, -1, -6, true); highBoot(d, 288, 1, 6, true); }); }, hand(d, look) { if (!LONG.has(look.cloak?.id)) calmHand(d, 41, 584, 186, 0.9); } },
  },
  "flame-ring": {
    bare: true, above: 156, frame: ["front", -86, -148, 550, 488],
    front: { light(d) { fireRing(d, 232, 170, 267, 3.4); } },
    back: { scarf(d) { fireRing(d, 226, 140, 262, 3.4); } },
    face: { light(d) { fireRing(d, 500, 40, 408, 7, 1.6); } },
  },
  "cloud-mantle": {
    bare: true, room: 74, aside: 62, beyond: 20, frame: ["back", -66, 230, 524, 880],
    front: {
      behind(d) {
        d.shape(INSIDE, AIR, 5); d.clip(INSIDE, () => { creases(d, [[150, 560, 116, 700, 104, 876, 9, 0.8], [240, 600, 230, 740, 234, 876, 10, 0.8], [324, 560, 346, 720, 352, 880, 9, 0.8]]); d.line(join(...[[96, 690, 15], [180, 790, 18], [292, 720, 16], [390, 800, 18], [200, 640, 12]].map(([x, y, r]) => roll(x, y, r, x > 236 ? -1 : 1))), 3, CREAM); });
        const edge = "M348 322 C410 470 468 690 494 860 C482 865 468 869 452 872 C440 720 404 520 344 400Z"; d.shape(edge, CREAM, 5); d.clip(edge, () => creases(d, [[380, 440, 436, 640, 462, 856, 8], [404, 520, 456, 690, 482, 850, 5]])); banks(d, [384, 862, 420, 872, 470, 868, 506, 846], 4, 27, 3.6, 3);
      },
      cloak(d) {
        const p = "M118 316 C72 372 16 560 -30 862 C-2 871 30 876 62 878 C78 740 104 560 156 404 L158 326Z"; d.erase("M-10 560 L116 560 L116 676 L-10 676Z"); d.clip(INSIDE, () => d.ink("M0 556 L118 556 L118 680 L0 680Z", AIR)); d.line(p, 16, CREAM); d.shape(p, CREAM, 5);
        creases(d, [[92, 420, 34, 620, 4, 840, 9], [118, 440, 66, 620, 36, 850, 7], [70, 470, 18, 660, -10, 830, 5]]);
        const turned = "M158 330 C160 400 150 440 142 480 C112 590 92 730 84 876 L60 878 C76 740 102 560 148 420Z"; d.shape(turned, AIR, 4); banks(d, [-42, 846, -10, 866, 50, 874, 92, 866], 5, 30, 3.8, 5);
      },
      strap(d) { banks(d, [122, 336, 160, 352, 190, 366, 222, 372], 3, 25, 4, 2); banks(d, [352, 330, 314, 348, 284, 362, 254, 370], 3, 24, 4, 9); d.metal(circle(238, 376, 15), "gold", (g) => { ridge(g, circle(238, 376, 11.5), 5); boss(g, 238, 376, 6); }, 3.6); },
    },
    back: {
      cloak(d) {
        const p = "M104 290 C66 420 8 640 -16 806 C40 828 122 836 226 834 C332 836 414 828 470 806 C444 640 402 420 360 290Z"; d.erase("M-60 300 L530 300 L530 832 L-60 832Z"); d.shape(p, CREAM, 5);
        creases(d, [[126, 380, 60, 600, 22, 800, 11], [150, 470, 110, 640, 92, 806, 9], [198, 560, 180, 690, 172, 806, 7], [352, 380, 414, 600, 440, 800, 12], [326, 470, 360, 650, 376, 806, 9], [272, 560, 286, 690, 292, 806, 7], [226, 620, 224, 720, 228, 806, 6]]);
        // Two long thin clouds drift across it.
        for (const [x, y, k, s] of [[150, 560, 1, 1], [300, 470, 0.86, -1], [318, 690, 1, -1], [96, 720, 0.8, 1]]) { d.line(roll(x, y, 19 * k, s, 1.7), 3.4); d.line(`M${x + s * 19 * k} ${y} C${x + s * 26 * k} ${y + 16 * k} ${x + s * 60 * k} ${y + 18 * k} ${x + s * 86 * k} ${y + 12 * k} M${x - s * 6} ${y + 20 * k} C${x - s * 30 * k} ${y + 26 * k} ${x - s * 46 * k} ${y + 22 * k} ${x - s * 58 * k} ${y + 16 * k}`, 3.4); d.metal(circle(x, y, 3.6 * k), "silver", null, 1.4); }
        banks(d, [-26, 780, 90, 824, 360, 824, 480, 780], 9, 30, 4.2, 21); banks(d, [-30, 808, 90, 854, 360, 854, 484, 808], 12, 38, 4.2, 14);
      },
      strap(d) { banks(d, [92, 296, 150, 336, 310, 336, 374, 292], 7, 31, 4.4, 8); },
    },
    face: {
      cloak(d) { for (const [p, l] of [["M244 772 C196 800 140 830 92 892 L300 892 C312 850 330 816 372 796Z", [[240, 800, 190, 840, 160, 892, 14]]], ["M800 752 C850 780 900 820 934 892 L760 892 C752 850 740 810 706 790Z", [[820, 790, 860, 830, 884, 892, 14]]]]) { d.shape(p, CREAM, 10); creases(d, l); } },
      strap(d) { banks(d, [120, 850, 220, 812, 330, 838, 430, 884], 4, 74, 8.4, 2); banks(d, [944, 840, 850, 800, 740, 828, 640, 880], 4, 76, 8.4, 9); },
    },
  },
  "flying-scarf": {
    tint: { color: RED }, bare: true, frame: ["front", -170, 40, 660, 890],
    back: { scarf(d) { for (const s of [1, -1]) d.at(226, 292, 0, 0.78 * s, () => d.at(-236, -306, 0, 1, () => silk(d, LEFT, BAND)), 0.84); d.shape("M196 270 C206 254 246 254 256 270 C262 290 250 304 226 306 C202 304 190 290 196 270Z", RED, 4).line("M210 264 C206 278 208 290 214 300 M242 264 C246 278 244 290 238 300", 2); } },
    face: { behind(d) { silk(d, HIGH_L, HIGH); silk(d, HIGH_R, HIGH); } },
    front: { behind(d) { silk(d, RIGHT, BAND); silk(d, LEFT, BAND); }, scarf(d) { d.clip(NECK, () => { silk(d, RIGHT, { ...BAND, to: 0.3 }); silk(d, LEFT, { ...BAND, to: 0.3 }); }, "evenodd"); } },
  },
  "heaven-helmet": {
    above: 126, frame: ["front", 8, -124, 456, 296],
    front: { head(d) { heaven(d, { cx: 232, cy: 150, size: 1, t: 4.6 }); } },
    back: { head(d) { heaven(d, { cx: 225, cy: 114, size: 1.02, t: 4.6, backside: true }); } },
    face: { head(d) { heaven(d, { cx: 520, cy: 280, size: 2.74, turn: -3, t: 10 }); } },
  },
  "mountain-armour": {
    frame: ["front", 20, 300, 444, 724],
    front: {
      body(d) {
        const skirt = "M134 516 L342 516 L372 654 C330 668 282 672 238 672 C194 672 146 668 104 654Z"; d.line(skirt, 12, CREAM); d.outline(skirt, 4); mountains(d, skirt, [96, 520, 380, 676], 12.4, 2); d.line(skirt, 4); d.clip(skirt, () => d.ink(hatch(8, (i) => [372, 560 + i * 13, 340 - (i % 2) * 6, 562 + i * 13], 4.6)));
        gold(d, "M102 648 C146 662 194 666 238 666 C282 666 330 662 374 648 L376 664 C330 678 282 682 238 682 C194 682 146 678 100 664Z", { round: 4, line: 3.6 });
        // A long panel in front with stripes like waves.
        const panel = "M206 536 L270 536 L276 706 L238 722 L200 706Z"; d.line(panel, 11, CREAM); d.shape(panel, RED, 4); d.clip(panel, () => { for (const [y, n] of [[600, 5], [662, 7]]) { d.ink(poly(190, y - 16, 290, y - 16, 290, y + 26, 190, y + 26), CREAM); waves(d, 190, y - 2, 100, 5, 20, 2.2); } }); wire(d, "M211 536 L205 702 L238 716 L271 702 L265 536", 5);
        d.outline(PLATE, 4); mountains(d, PLATE, [136, 342, 346, 530], 12.4, 2); d.line(PLATE, 4); d.clip(PLATE, () => d.ink(hatch(9, (i) => [342, 392 + i * 13, 318 - (i % 3) * 6, 396 + i * 13], 5)));
        for (const x of [190, 286]) { const c = circle(x, 420, 33); d.line(c, 10, CREAM); d.metal(c, "gold", (g) => { ridge(g, circle(x, 420, 29), 7); ridge(g, circle(x, 420, 21), 3); g.fillStyle = "rgb(255,150,0)"; g.fill(circle(x, 420, 18)); }, 3.6); d.line(circle(x, 420, 20.5), 1.6); d.ink(wedge(x - 12, 428, x - 14, 412, x - 2, 406, 4, 0.5), CREAM); }
        const belt = "M130 506 C180 520 292 520 346 506 L348 536 C292 550 182 550 128 536Z"; d.metal(belt, "gold", (g) => { ridge(g, "M130 512 C180 526 292 526 346 512", 6); ridge(g, "M128 531 C180 545 292 545 348 531", 6); for (let i = 0; i < 8; i++) boss(g, 148 + i * 26, 529 + 4 - Math.abs(i - 3.5) ** 1.6 * 0.5, 4.4); }, 4);
        // A red cord, knotted in the middle.
        const cord = "M176 340 C196 380 218 408 238 432 C258 408 280 380 300 340 M238 432 C214 452 176 470 142 480 M238 432 C262 452 300 470 334 480 M234 440 C226 466 224 490 230 512 M242 440 C250 466 252 490 246 512"; d.line(cord, 10).line(cord, 5.6, RED); for (const s of [-1, 1]) d.shape(`M238 434 C${238 + s * 10} 414 ${238 + s * 30} 416 ${238 + s * 28} 430 C${238 + s * 26} 444 ${238 + s * 10} 446 238 434Z`, RED, 2.6); d.shape(circle(238, 434, 8), RED, 2.6);
        for (const [x, a] of [[230, 4], [246, -4]]) d.at(x, 512, a, 1, () => { d.shape("M-5 0 L5 0 L9 34 L3 30 L0 36 L-3 30 L-9 34Z", RED, 2.6); d.line("M0 8 L0 28", 1.4); });
      },
      shoulders(d) { lion(d, 104, 372, 8, 0.94, 4.4); lion(d, 362, 368, -8, 0.88, 4.4, -1); },
    },
    back: { shoulders(d, look) { const s = LONG.has(look.cloak?.id) ? 0.72 : 0.82; lion(d, 70, 348, 14, s, 4, 1); lion(d, 400, 346, -14, s, 4, -1); } },
    face: {
      body(d) { const p = "M352 782 C450 812 620 812 726 776 L806 892 L274 892Z"; d.outline(p, 8); mountains(d, p, [270, 786, 810, 892], 31, 4.6); d.line(p, 8); d.line("M470 800 L540 892 L612 800", 24).line("M470 800 L540 892 L612 800", 14, RED); },
      shoulders(d) { lion(d, 172, 812, 6, 2.2, 9); lion(d, 862, 804, -6, 2.2, 9, -1); },
    },
  },
};
