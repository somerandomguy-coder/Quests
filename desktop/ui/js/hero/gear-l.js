// SPOILERS. Nam, please close this file: it draws what waits for you on the hero page.
import { INK, CREAM, TAU, rng } from "./ink.js";
import { circle, join, move, wedge, ridge } from "./brush.js";
import { drawFeather } from "../scenes/s100-c.js";

/** What each metal becomes in this light. Silver turns to gold, so that edges still show. */
export const DAY = { bronze: "daylight", gold: "daylight", iron: "daylight", star: "daylight", silver: "gold" };
export const isDay = (look) => look.head?.id === "morning-crown";

// ---------- Feathers, drawn once and placed many times ----------
const fresh = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d", { willReadFrequently: true }); };
const sprites = new Map();
/** One feather as height, kind, shape and line: 20 by 90, its root at (10, 4). `line`: how wide the black line around it is. */
function feather(seed, line) {
  const key = `${seed}|${line}`; if (sprites.has(key)) return sprites.get(key);
  const S = 6, W = 20 * S, H = 90 * S, g = fresh(W, H); g.scale(S, S); drawFeather(g, seed); const all = g.getImageData(0, 0, W, H), d = all.data, [height, kind, shape] = [0, 1, 2].map(() => new ImageData(W, H));
  for (let i = 0; i < d.length; i += 4) { height.data[i] = 255; height.data[i + 1] = d[i + 1]; kind.data[i + 2] = d[i + 2]; height.data[i + 3] = shape.data[i + 3] = d[i]; kind.data[i + 3] = d[i] > 110 ? 255 : 0; }
  const [m, k, s] = [height, kind, shape].map((data) => { const c = fresh(W, H); c.putImageData(data, 0, 0); return c.canvas; }), wide = fresh(W, H); for (const q of [1, 0.55]) for (let i = 0; i < 12; i++) wide.drawImage(s, Math.cos((i / 12) * TAU) * line * q * S, Math.sin((i / 12) * TAU) * line * q * S); wide.globalCompositeOperation = "source-in"; wide.fillStyle = INK; wide.fillRect(0, 0, W, H);
  const out = { m, k, s, line: wide.canvas }; sprites.set(key, out); return out;
}
const ROWS = [{ n: 19, long: 1, wide: 1, from: 0.04, to: 1, lie: 0 }, { n: 17, long: 0.7, wide: 1.06, from: 0.02, to: 0.95, lie: 0.05 }, { n: 15, long: 0.44, wide: 1.25, from: 0, to: 0.93, lie: 0.16 }, { n: 15, long: 0.27, wide: 1.5, from: 0, to: 0.95, lie: 0.4 }, { n: 14, long: 0.17, wide: 1.9, from: 0, to: 0.97, lie: 0.72 }];
const along = (P, q) => { const v = q * (P.length - 1), i = Math.min(P.length - 2, Math.floor(v)), f = v - i, p = (k) => P[Math.max(0, Math.min(P.length - 1, k))], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return [0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * f + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f * f + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f ** 3)); };
/** Two wings, open. `arm`: shoulder, elbow, wrist and tip of the right one, as steps from (x, 0). The same rows as in the scene that brings them, so they look the same here. */
export function* dayWings(d, x, { arm, fan: [a0, a1], late = 1.7, long: [l0, l1], line = 0.7, wide = 1 }) {
  const r = rng(6), put = (sprite, how) => { for (const [g, c] of sprite) { g.globalCompositeOperation = how; g.imageSmoothingEnabled = g !== d.K; // nothing between two metals
      g.drawImage(c, -10, -4, 20, 90); g.globalCompositeOperation = "source-over"; } }; d.metalUsed = true;
  for (const [k, row] of ROWS.entries()) for (let i = 0; i < row.n; i++) {
    if (i % 6 === 5) yield; const q = row.from + ((row.to - row.from) * i) / (row.n - 1), [X, Y] = along(arm, q), [x2, y2] = along(arm, Math.min(1, q + 0.03)), [x1, y1] = along(arm, Math.max(0, q - 0.03)), lie = Math.atan2(-(x2 - x1), y2 - y1), s = q * q * (3 - 2 * q); let fan = a0 + (a1 - a0) * q ** late + (r() - 0.5) * 0.05; fan += (lie - fan) * row.lie * (0.55 + 0.45 * q);
    const tall = (row.long * (l0 + (l1 - l0) * s) * (k ? 1 : 1 - 0.1 * (1 - q))) / 84, across = tall * 1.12 * row.wide * wide * (0.94 - 0.16 * r()), one = feather(i % 2 ? 1 : 7, line), c = Math.cos(fan), e = Math.sin(fan);
    for (const m of [-1, 1]) { for (const g of d.all) { g.save(); g.transform(c * across * m, e * across, -e * tall * m, c * tall, x + X * m, Y); } put([[d.I, one.line]], "source-over"); put([[d.I, one.s]], "destination-out"); put([[d.M, one.m], [d.K, one.k]], "source-over"); for (const g of d.all) g.restore(); }
  }
}

// ---------- All of the hair, and the morning around it ----------
const NIB = "M-4.5 0 L-5 9 C-12 15 -12 27 -8 40 L0 62 L8 40 C12 27 12 15 5 9 L4.5 0Z";
/** 24 pen nibs of light, long and short by turns. They hold on to nothing. */
function rays(d, { cx, cy, size, turn = 0, t, from = 152, long = 1.34, short = 0.84, wide = 1 }) {
  d.at(cx, cy, turn, size, () => {
    const T = t / size; d.glow((g) => { const a = g.createRadialGradient(0, -8, 90, 0, -8, from + 130); a.addColorStop(0, "#ffe9a8b0"); a.addColorStop(0.5, "#ffe9a84a"); a.addColorStop(1, "#ffe9a800"); g.fillStyle = a; g.fillRect(-400, -400, 800, 800); });
    for (let i = 0; i < 24; i++) {
      const a = -126 + (i * 252) / 23, q = (a * Math.PI) / 180, big = i % 2 ? long : short, p = move(NIB, Math.sin(q) * from, -8 - Math.cos(q) * from, a + 180, wide, big); d.line(p, T * 3.2, CREAM); d.metal(p, "daylight", (g) => ridge(g, p, 7), T);
      const [x, y] = [Math.sin(q), -Math.cos(q)], at = (k) => `${x * (from + k * big)} ${-8 + y * (from + k * big)}`; d.line(`M${at(27)} L${at(56)}`, T * 0.55); d.ink(circle(x * (from + 25 * big), -8 + y * (from + 25 * big), 2.1));
      if ((i - 2) % 3 === 0 && i < 21) { const o = from - 9, s = circle(x * o, -8 + y * o, 3.8); d.line(s, T * 1.3).ink(s, "#fffef8"); }
    }
  });
}
const HAIR = "M-91 90 C-88 100 -86 110 -84 118 C-104 122 -128 124 -150 112 C-136 110 -126 102 -121 92 C-134 94 -152 88 -160 74 C-146 76 -134 68 -129 54 C-140 52 -150 44 -153 32 C-142 36 -133 30 -130 18 C-134 -18 -126 -54 -104 -82 C-114 -86 -128 -84 -138 -76 C-132 -98 -112 -110 -88 -106 C-72 -120 -48 -128 -24 -126 C-30 -138 -26 -150 -12 -158 C-14 -144 -6 -134 8 -128 C16 -138 30 -142 42 -136 C34 -134 30 -130 32 -124 C60 -120 84 -106 100 -86 C114 -90 128 -84 136 -72 C126 -74 118 -70 114 -64 C130 -36 136 -4 132 24 C138 34 148 38 158 34 C154 48 144 56 133 56 C138 70 150 76 162 74 C154 88 138 94 124 92 C130 104 142 110 156 108 C138 122 110 124 88 114 C91 106 93 98 95 88";
/** Its own lines: where the light lies on it, from the crown outwards. */
const shine = (t) => join(wedge(-30, -112, -84, -84, -104, -26, t * 1.5, 0.45), wedge(-16, -114, -62, -84, -78, -38, t * 1.1, 0.45), wedge(10, -116, 52, -98, 84, -50, t * 1.5, 0.45), wedge(26, -112, 74, -84, 102, -24, t * 1.1, 0.45), wedge(-2, -118, -18, -94, -24, -62, t * 0.9, 0.45), wedge(-120, 24, -124, 60, -112, 96, t * 1.1, 0.45), wedge(120, 26, 124, 60, 112, 94, t * 1.1, 0.45), wedge(-142, 84, -128, 84, -116, 72, t * 0.8, 0.4), wedge(142, 84, 130, 84, 118, 72, t * 0.8, 0.4));
function hair(d, { cx, cy, size, turn = 0, t, face = null, backside = false }) {
  d.at(cx, cy, turn, size, () => {
    const T = t / size, p = `${HAIR} ${backside ? "C60 138 -50 140 -84 118Z" : face}`; d.line(HAIR, T * 3.2, CREAM); d.ink(p); d.ink(shine(T * 1.5), CREAM);
    if (backside) d.ink(join(wedge(-60, -40, -76, 40, -62, 112, T * 1.3, 0.5), wedge(-26, -50, -36, 40, -24, 122, T * 1.5, 0.5), wedge(14, -50, 20, 40, 14, 124, T * 1.3, 0.5), wedge(54, -44, 70, 40, 56, 114, T * 1.5, 0.5)), CREAM);
  });
}
/** Where the hair leaves the face free: down one side, over the forehead, and up the other. */
const LOW = "C100 70 103 52 101 40 C100 30 98 24 92 23 C40 20 -40 21 -84 27 C-90 29 -92 34 -92 44 C-94 66 -94 80 -91 90Z", FACE = "C106 66 112 46 108 26 C104 -8 98 -20 88 -22 C40 -30 -48 -28 -92 -14 C-104 0 -110 30 -108 52 C-106 68 -100 82 -91 90Z";

export const L = {
  "morning-crown": {
    above: 222, room: 60, frame: ["front", -24, -100, 488, 300],
    front: { light(d) { rays(d, { cx: 232, cy: 150, size: 1, t: 3.6 }); }, head(d) { hair(d, { cx: 232, cy: 150, size: 1, t: 4.4, face: LOW }); } },
    back: { head(d) { rays(d, { cx: 225, cy: 128, size: 1.02, t: 3.6 }); hair(d, { cx: 225, cy: 128, size: 1.02, t: 4.4, backside: true }); } },
    face: { by(d) { rays(d, { cx: 520, cy: 276, size: 2.72, turn: -3, t: 7.6, from: 153, long: 1.02, short: 0.68, wide: 0.98 }); }, head(d) { hair(d, { cx: 520, cy: 276, size: 2.72, turn: -3, t: 10, face: FACE }); } },
  },
};
/** The wings of this stage: on the sheet, and on the card. */
export const HIGH = { arm: [[54, 380], [160, 150], [262, -110], [306, -170]], fan: [0.12, -0.2], long: [420, 440], line: 0.9, wide: 1.25 };
export const BIG = { arm: [[110, 260], [270, -220], [392, -590], [462, -552]], fan: [0.1, -0.16], long: [640, 690], line: 0.75, wide: 1 };
