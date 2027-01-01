// SPOILERS. Nam, please close this file: it draws what waits for you on the hero page.
//
// Every piece says what it draws in which view and layer: `front` and `back` stand on the sheet, `face` is the big card.
// Coordinates are those of the three old drawings: front 475 x 900, back 470 x 862, face 1000 x 979.
import { INK, CREAM, TAU, rng } from "./ink.js";
import { RED, P, circle, oval, poly, join, move, wedge, hatch, groove, ridge, emboss, boss } from "./brush.js";

export const WARM = "#ffb765";
// ---------- Shapes that come back ----------
/** A ray that is also the nib of a pen: one unit long, pointing up from (0, 0). */
export const NIB = "M0 -1 C.15 -.78 .2 -.5 .12 0 L-.12 0 C-.2 -.5 -.15 -.78 0 -1Z", SLIT = "M0 -.96 L0 -.46";
/** A folded letter with wings, flying to the left. One unit is its width. */
export const LETTER = "M-.5 -.14 L.24 -.2 L.3 .2 L-.44 .26Z", WINGS = ["M-.02 -.2 C.02 -.5 .2 -.72 .52 -.74 C.46 -.62 .48 -.58 .56 -.54 C.44 -.48 .42 -.42 .46 -.36 C.34 -.34 .28 -.26 .24 -.2Z"];
export const FLAP = "M-.5 -.14 L-.1 .08 L.24 -.2";
/** The sun as a small metal badge. */
export function badge(d, x, y, r, kind = "bronze", t = 3.5) {
  const edge = new Path2D(), n = 14; for (let i = 0; i < n * 2; i++) { const a = (i / n) * Math.PI - Math.PI / 2, q = i % 2 ? r * 0.8 : r * 1.12; edge.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } edge.closePath();
  return d.metal(edge, kind, (g) => { boss(g, x, y, r * 0.56); for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU - Math.PI / 2; groove(g, wedge(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, x, y, x + Math.cos(a) * r, y + Math.sin(a) * r, 1), r * 0.06); } }, t);
}
/** A square buckle with its pin. */
const buckle = (d, x, y, s, turn = 0) => d.at(x, y, turn, 1, () => { d.metal(poly(-s, -s, s, -s, s, s, -s, s), "bronze", (g) => { ridge(g, poly(-s * 0.72, -s * 0.72, s * 0.72, -s * 0.72, s * 0.72, s * 0.72, -s * 0.72, s * 0.72), s * 0.5); }, 3); d.ink(poly(-s * 0.42, -s * 0.42, s * 0.42, -s * 0.42, s * 0.42, s * 0.42, -s * 0.42, s * 0.42)); d.line(`M${-s * 0.5} 0L${s * 0.5} 0`, s * 0.28, CREAM); });
/** A strap of light leather on black: cream with a seam on both sides. */
const strap = (d, x1, y1, cx, cy, x2, y2, t) => { const way = new Path2D(); way.moveTo(x1, y1); way.quadraticCurveTo(cx, cy, x2, y2); const g = d.I; g.save(); g.lineCap = "butt"; for (const [w, c] of [[t + 6, INK], [t, CREAM]]) { g.strokeStyle = c; g.lineWidth = w; g.stroke(way); } g.restore(); };

// ---------- A wide flat hat of straw ----------
/** A cone seen from a little above. `half` is half its width, `rim` the height of its two ends, `dip` how far the front hangs lower. */
function cone(d, { cx, top, half, rim, dip, turn = 0, rows = 6, n = 26, t = 5, sun = 18, seed = 5, band = [0.3, 0.47], backside = false }) {
  const S = (u, v) => { const a = u * (Math.PI / 2); return [cx + Math.sin(a) * half * v, top + (rim + Math.cos(a) * dip - top) * (0.94 * v + 0.06 * v * v)]; };
  const round = (v, from = -1, to = 1) => { const p = []; for (let i = 0; i <= 40; i++) p.push(S(from + ((to - from) * i) / 40, v)); return p; };
  const draw = () => {
    const body = new Path2D(); body.moveTo(...S(-1, 1)); body.quadraticCurveTo(cx - half * 0.46, top + (rim - top) * 0.42, cx - half * 0.075, top + 3); body.quadraticCurveTo(cx, top - half * 0.035, cx + half * 0.075, top + 3); body.quadraticCurveTo(cx + half * 0.46, top + (rim - top) * 0.42, ...S(1, 1)); for (const q of round(1).reverse()) body.lineTo(...q); body.closePath();
    d.shape(body, CREAM, t);
    d.clip(body, () => {
      const next = rng(seed), strokes = [];
      for (let r = 0; r < rows; r++) { const v0 = 0.1 + (r / rows) * 0.9, many = Math.round(n * (0.35 + v0 * 0.75)); for (let i = 0; i < many; i++) { const u = ((i + (r % 2) * 0.5 + next() * 0.3) / many) * 2 - 1, side = Math.max(0, u + 0.25); if (next() < 0.16 - side * 0.2) continue; const a = S(u, v0 + next() * 0.02), b = S(u * 1.01, v0 + (0.075 + next() * 0.045) * (1 + side * 0.5)); strokes.push(wedge(...a, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ...b, t * (0.42 + side * 0.85), 0.2)); } }
      d.ink(join(strokes));
      for (const v of [0.62, 0.8, 0.955]) { const p = new Path2D(); for (const q of round(v)) p.lineTo(...q); d.line(p, t * (v > 0.9 ? 0.55 : 0.3)); }
      const b = new Path2D(); for (const q of round(band[0])) b.lineTo(...q); for (const q of round(band[1]).reverse()) b.lineTo(...q); b.closePath(); d.ink(b);
      const shine = new Path2D(); for (const q of round(band[0] + 0.035, -0.8, -0.3)) shine.lineTo(...q); d.line(shine, t * 0.5, CREAM);
      // The edge itself: a thin double line that turns under.
      const lip = new Path2D(); for (const q of round(1)) lip.lineTo(...q); d.line(lip, t * 1.1);
    });
    if (!backside) badge(d, ...S(0, (band[0] + band[1]) / 2), sun, "bronze", t * 0.7);
    else { const [x, y] = S(0, band[1]); d.ink(join(wedge(x, y, x - 14, y + 20, x - 26, y + 34, t * 2.2, 0.3), wedge(x, y, x + 10, y + 22, x + 16, y + 40, t * 2.2, 0.3))); d.ink(circle(x, y, t * 1.7)); }
  };
  return turn ? d.at(cx, rim, turn, 1, () => d.at(-cx, -rim, 0, 1, draw)) : draw();
}
/** A lantern of paper with six sides, hanging from (0, 0). About 62 x 96. */
export function lantern(d, kind = "bronze") {
  d.line("M0 0 L0 14", 3.5); d.line(circle(0, 3, 6), 3);
  const g = d.I, paper = P("M-25 27 L25 27 L32 56 L25 86 L-25 86 L-32 56Z"); d.outline(paper, 4);
  const warm = g.createRadialGradient(0, 62, 2, 0, 58, 40); warm.addColorStop(0, "#fff3cf"); warm.addColorStop(0.45, "#ffd58c"); warm.addColorStop(1, "#eda94f"); d.ink(paper, warm);
  d.line("M-10 28 L-13 56 L-10 85 M10 28 L13 56 L10 85", 2.6); d.ink(hatch(5, (i) => [30, 58 + i * 5.5, 19, 60 + i * 5.5], 3));
  d.metal("M-29 28 L-17 13 L17 13 L29 28Z", kind, (m) => { ridge(m, "M-24 23 L24 23", 5); groove(m, "M-8 14 L-12 27 M8 14 L12 27", 2); }, 3.2);
  d.metal("M-28 85 L28 85 L17 97 L-17 97Z", kind, (m) => ridge(m, "M-20 91 L20 91", 5), 3.2);
  d.line("M0 99 L0 104", 3); d.shape("M-4 104 L4 104 L6 122 L-6 122Z", RED, 2.4);
}
/** A drop of ink with two round eyes. It stands on (0, 0) and is about 112 high. */
export function drop(d, look = [0, 0], t = 0) {
  const body = "M-31 -2 C-50 -12 -48 -48 -32 -66 C-20 -80 -12 -88 -4 -106 C2 -120 24 -124 38 -104 C43 -97 42 -88 36 -84 C34 -94 22 -98 18 -88 C15 -78 44 -60 44 -30 C44 -10 32 0 12 0 L-16 0 C-22 0 -27 0 -31 -2Z"; d.line(body, 9, CREAM); d.ink(body);
  d.ink(wedge(-35, -26, -37, -48, -22, -66, 6, 0.5), CREAM);
  eyes(d, look); return d;
}
export const EYES = [[-10, -38, 12.5], [20, -38, 12.5]];
export function eyes(d, [x, y] = [0, 0]) { for (const [ex, ey, r] of EYES) { d.ink(circle(ex, ey, r), CREAM); d.ink(circle(ex + x * r * 0.42, ey + y * r * 0.42, r * 0.5)); } }

/** Three hills and a road, for the picture behind the hero. Lines from 0 to 1 across, and how high. */
export const A = {
  "good-boots": {
    front: {
      legs(d) {
        for (const s of [1, -1]) d.at(s > 0 ? 0 : 465, 0, 0, s, () => { strap(d, 124, 806, 160, 814, 200, 805, 13); strap(d, 92, 852, 120, 832, 158, 838, 13); buckle(d, 150, 811, 11, 2); buckle(d, 118, 840, 11, -16); }, 1);
      },
      hand(d) { d.ink("M402 402 C420 390 448 390 468 400 L467 422 C446 412 420 413 401 424Z"); badge(d, 436, 405, 8, "bronze", 2.4); },
    },
    back: {
      legs(d) { for (const s of [1, -1]) d.at(s > 0 ? 0 : 450, 0, 0, s, () => { strap(d, 120, 768, 152, 775, 188, 768, 13); strap(d, 82, 818, 108, 798, 150, 804, 13); buckle(d, 128, 771, 10, 4); }, 1); },
      hand(d) { d.ink("M8 580 C24 568 52 568 74 578 L74 592 C52 584 28 584 7 594Z"); badge(d, 40, 581, 7.5, "bronze", 2.4); },
    },
  },
  blot: { reach: 46, eyes: { front: [[8, 889, 0, 1.02]], face: [[128, 846, -7, 1.72]] }, front: { near(d) { d.at(8, 889, 0, 1.02, () => drop(d)); } }, face: { near(d) { d.at(128, 846, -7, 1.72, () => drop(d, [0.9, -0.75])); } } },
  "red-scarf": { tint: { color: RED, stripes: { width: { back: 5, face: 9 }, back: "M70 402 L98 402 L114 430 M78 388 L104 387 L124 412", face: "M90 540 L105 624 L36 676 M112 552 L128 634 L62 690 M134 748 L178 796 L152 846 M156 746 L200 791 L178 842" } } },
  "courier-hat": {
    front: { head(d) { d.line("M128 186 C132 214 140 226 150 244 M338 184 C336 214 328 226 320 240", 4.5); cone(d, { cx: 232, top: 32, half: 240, rim: 146, dip: 30, turn: -1.5 }); } },
    back: { head(d) { d.line("M112 120 C104 170 104 210 112 236 M338 120 C346 170 346 210 336 236", 6); cone(d, { cx: 225, top: -18, half: 240, rim: 108, dip: 34, turn: 1, backside: true, seed: 8 }); } },
    face: { head(d) { cone(d, { cx: 515, top: -52, half: 560, rim: 258, dip: 96, turn: -4, rows: 7, n: 34, t: 11, sun: 46 }); } },
  },
  "lantern-pen": { front: { pen(d, look, live) { hook(d, "bronze"); if (!live) d.at(503, 205, 0, 1, () => lantern(d)); } }, loose: { front: { slot: "pen", sort: "swing", x: 503, y: 205, box: [-44, -14, 44, 134], draw: (d) => lantern(d) } } },
  "letter-bag": {
    front: { strap(d) { const way = "M150 322 C200 380 270 450 345 528"; d.line(way, 27); d.line(way, 21, CREAM); d.line(way, 17); d.ink(hatch(9, (i) => [160 + i * 19, 338 + i * 21, 163 + i * 19, 341 + i * 21], 3), CREAM); } },
    back: { back(d) { d.at(0, 44, 0, 1, () => bag(d)); } },
    face: { behind(d) { maps(d); } },
  },
  "lantern-light": {
    front: { light(d) { d.glow((g) => { const s = g.createRadialGradient(503, 265, 10, 503, 265, 330); s.addColorStop(0, "#ffb7655e"); s.addColorStop(0.35, "#ffb7652e"); s.addColorStop(1, "#ffb76500"); g.fillStyle = s; g.fillRect(150, -80, 700, 700); g.save(); g.translate(120, 889); g.scale(1, 0.085); const f = g.createRadialGradient(0, 0, 10, 0, 0, 210); f.addColorStop(0, "#1d19163d"); f.addColorStop(0.55, "#1d191626"); f.addColorStop(1, "#1d191600"); g.fillStyle = f; g.fillRect(-210, -210, 420, 420); g.restore(); }); } },
    face: { light(d) { d.ink(join(wedge(838, 372, 846, 430, 838, 498, 13, 0.5), wedge(846, 545, 866, 620, 842, 690, 12, 0.5), wedge(872, 745, 912, 800, 938, 905, 12, 0.5)), WARM); } },
  },
};
function hook(d, kind) {
  d.line("M446 196 C470 176 500 176 503 200", 11); d.line("M446 196 C470 176 500 176 503 200", 5, CREAM);
  d.metal("M414 188 L450 188 L450 206 L414 206Z", kind, (g) => ridge(g, "M416 197 L450 197", 8), 3.2);
}
/** The bag for letters, seen from behind. */
function bag(d) {
  for (const [x, y, l, turn, tie] of [[170, 334, 78, -30, 0], [212, 324, 84, -4, 1], [262, 336, 86, 27, 0]]) roll(d, x, y, l, turn, 13, tie, 3.4);
  d.line("M142 330 C122 290 116 262 112 236 M292 330 C322 290 332 262 336 238", 22, CREAM); d.line("M142 330 C122 290 116 262 112 236 M292 330 C322 290 332 262 336 238", 15);
  const body = "M138 322 C190 314 242 314 296 322 L304 486 C250 498 184 498 130 486Z"; d.line(body, 17); d.line(body, 9, CREAM); d.ink(body);
  const flap = "M134 322 C190 312 242 312 300 322 L302 392 C270 428 240 440 217 442 C194 440 164 428 132 392Z"; d.line(flap, 8, CREAM); d.ink(flap);
  d.line("M146 334 L144 386 C172 416 196 426 217 428 C238 426 262 416 290 386 L288 334", 2.4, CREAM); d.ink(join(wedge(146, 420, 148, 450, 146, 474, 5), wedge(286, 418, 290, 446, 288, 472, 5)), CREAM);
  seal(d, 217, 428, 21);
}
const seal = (d, x, y, r) => d.metal(circle(x, y, r), "bronze", (g) => { ridge(g, circle(x, y, r * 0.8), r * 0.22); emboss(g, move(LETTER, x + r * 0.08, y, 0, r * 1.05), 220, 1); groove(g, move(FLAP, x + r * 0.08, y, 0, r * 1.05), r * 0.1, 60); }, 3.4);
/** A rolled map, standing on (x, y), `l` long. */
function roll(d, x, y, l, turn, r, tie, t) {
  d.at(x, y, turn, 1, () => {
    d.shape(`M${-r} 0 L${-r} ${-l} A${r} ${r * 0.42} 0 0 1 ${r} ${-l} L${r} 0Z`, CREAM, t); d.shape(oval(0, -l, r, r * 0.42), CREAM, t * 0.7); d.line(`M${r * 0.5} ${-l} A${r * 0.5} ${r * 0.2} 0 1 0 ${-r * 0.2} ${-l + r * 0.2}`, t * 0.6);
    d.ink(hatch(Math.round(l / (r * 0.62)), (i) => [r, -l + r * 0.8 + i * r * 0.62, r * (0.2 + 0.3 * (i % 2)), -l + r * 0.9 + i * r * 0.62], r * 0.24)); d.line(`M${-r * 0.5} ${-l + r} L${-r * 0.5} 0`, t * 0.5);
    if (tie) d.shape(`M${-r - 1} ${-l * 0.62} L${r + 1} ${-l * 0.62} L${r + 1} ${-l * 0.62 + r * 0.8} L${-r - 1} ${-l * 0.62 + r * 0.8}Z`, RED, t * 0.7);
  });
}
function maps(d) {
  for (const [x, y, l, turn, tie] of [[936, 860, 350, 8, 0], [868, 840, 372, -3, 0], [900, 862, 440, 3, 1]]) roll(d, x, y, l, turn, 36, tie, 9);
  d.shape("M806 748 C860 722 930 724 980 750 L994 985 L796 985Z", INK, 0); d.line("M814 756 C866 732 926 734 972 758", 6, CREAM);
}
