// The tools that press patterns into gold: lines, dots, rings and rays. Each plate is drawn once and kept.
// Red = how much gold is here. Green = height: 128 is flat, darker is pressed in, lighter stands up.
import { frame } from "./signs.js";
const kept = new Map(), SHARP = 2;
const flat = "rgb(255,128,0)", TAU = Math.PI * 2;

/** Drawn without the graphics card: the first ray pattern on it makes it wait for a third of a second. */
function sheet(key, w, h, paint) {
  if (kept.has(key)) { const c = kept.get(key); kept.delete(key); kept.set(key, c); return c; }
  const c = document.createElement("canvas"); c.width = Math.round(w * SHARP); c.height = Math.round(h * SHARP);
  const g = c.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.scale(SHARP, SHARP);
  paint(g, w, h); kept.set(key, c);
  if (kept.size > 90) kept.delete(kept.keys().next().value);
  return c;
}

/** A dot from a round punch: a dip with a raised ring. */
export function dot(g, x, y, r) {
  const s = g.createRadialGradient(x, y, 0, x, y, r);
  s.addColorStop(0, "rgb(255,30,0)"); s.addColorStop(0.42, "rgb(255,44,0)"); s.addColorStop(0.72, "rgb(255,205,0)"); s.addColorStop(1, "rgb(255,128,0)");
  g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}
/** A tooled line. On gold it's a groove, on paper it's a raised line of foil. */
const groove = (g, d, w = 1.6) => { g.strokeStyle = "rgb(255,40,0)"; g.lineWidth = w; g.stroke(d); };
export const raised = (g, d, w = 1.6) => { g.lineJoin = "round"; for (const [k, v] of [[1, 90], [0.55, 175], [0.22, 235]]) { g.strokeStyle = `rgb(255,${v},0)`; g.lineWidth = w * k; g.stroke(d); } };
const box = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };

function dots(g, x, y, w, h, gap, r) {
  const nx = Math.max(2, Math.round(w / gap)), ny = Math.max(2, Math.round(h / gap));
  for (let i = 0; i <= nx; i++) for (const Y of [y, y + h]) dot(g, x + (w * i) / nx, Y, r);
  for (let i = 1; i < ny; i++) for (const X of [x, x + w]) dot(g, X, y + (h * i) / ny, r);
}

/** Rays cut from a middle point, like the back of a watch. Each one leans its own way, so light turns around them. */
function rays(g, cx, cy, n, deep) {
  const s = g.createConicGradient(0, cx, cy);
  for (let i = 0; i < n; i++) { s.addColorStop(i / n, `rgb(255,${128 - deep},0)`); s.addColorStop((i + 0.5) / n, `rgb(255,${128 + deep},0)`); }
  s.addColorStop(1, `rgb(255,${128 - deep},0)`);
  return s;
}

/** Lozenges of double lines with a flower at each crossing, as on the cards from Milan. */
function lozenges(g, x, y, w, h, cell) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  const nx = Math.max(2, Math.round(w / cell)), cw = w / nx, ch = cw * 1.25, p = new Path2D(), ny = Math.ceil(h / ch) + 1;
  for (let i = -ny; i <= nx + ny; i++) for (const o of [-0.09, 0.09]) { p.moveTo(x + (i + o) * cw, y); p.lineTo(x + (i + o + ny) * cw, y + ny * ch); p.moveTo(x + (i + o) * cw, y); p.lineTo(x + (i + o - ny) * cw, y + ny * ch); }
  groove(g, p, Math.max(0.8, cell * 0.035));
  for (let j = 0; j <= ny * 2; j++) for (let i = 0; i <= nx; i++) { const X = x + (i + (j % 2) / 2) * cw, Y = y + (j * ch) / 2; dot(g, X, Y, cell * 0.075); const r = cell * 0.17; if (cell > 20) for (let k = 0; k < 6; k++) dot(g, X + Math.cos((k / 6) * TAU) * r, Y + Math.sin((k / 6) * TAU) * r, cell * 0.055); }
  if (cell > 20) for (let j = 0; j < ny * 2; j++) for (let i = 0; i <= nx; i++) dot(g, x + (i + ((j + 1) % 2) / 2) * cw, y + (j * ch) / 2, cell * 0.09);
  g.restore();
}

/** The metal around the paper: a round bead, with a dark groove where it meets the paper, so silver shows on cream too. */
function edge(g, w, h, wide, small) {
  const line = (x, width, v) => { g.strokeStyle = `rgb(255,${v},0)`; g.lineWidth = width; g.stroke(box(x, x, w - 2 * x, h - 2 * x)); }, cut = small ? 1 : 1.5;
  for (const [part, v] of [[1, 70], [0.72, 150], [0.4, 215]]) line(wide / 2, wide * part, v);
  line(wide + cut / 2, cut, 22);
}
/** How much of a card is metal. Each tier keeps what the one below it has, and adds something.
 * D: a thin rim. C: and a printed frame (card.js draws that). B: a broad edge. A: and metal lines and rays. S: metal all over. `art` is where the sign sits. */
export function rarity(tier, size, w, h, art, inset) {
  const a = Object.values(art).map(Math.round), cx = a[0] + a[2] / 2, cy = a[1] + a[3] / 2, small = w < 220, open = a[3] >= 20, broad = small ? 5.4 : 9.5;
  return sheet(`${tier}${size}|${w}|${h}|${a}|${inset}`, w, h, (g) => {
    const lines = frame(size, inset, inset, w - 2 * inset, h - 2 * inset).map((d) => new Path2D(d));
    if (tier === "S") {
      g.fillStyle = flat; g.fillRect(0, 0, w, h);
      const R = Math.min(a[2], a[3]) * 0.5;
      lozenges(g, inset, inset, w - 2 * inset, h - 2 * inset, small ? 17 : 30);
      if (open) { g.save(); g.beginPath(); g.rect(...a); g.clip();
      g.fillStyle = rays(g, cx, cy, small ? 40 : 84, small ? 46 : 62); g.fillRect(...a);
      const spokes = small ? 20 : 28, far = Math.hypot(a[2], a[3]) / 2;
      for (let i = 0; i < spokes; i++) { const t = ((i + 0.5) / spokes) * TAU; for (let r = R * (small ? 1.1 : 1.06); r < far; r += small ? 6 : 8.5) dot(g, cx + Math.cos(t) * r, cy + Math.sin(t) * r, small ? 1.6 : 2.1); }
      if (!small) { const ring = new Path2D(); ring.arc(cx, cy, R * 0.985, 0, TAU); g.strokeStyle = flat; g.lineWidth = 9; g.stroke(ring); for (let i = 0, n = Math.round(R * 0.66); i < n; i++) dot(g, cx + Math.cos((i / n) * TAU) * R * 0.985, cy + Math.sin((i / n) * TAU) * R * 0.985, 2.9); }
      g.restore(); }
      const b = inset * 0.5; g.strokeStyle = flat; g.lineWidth = inset * 2 - 1; g.stroke(box(0, 0, w, h));
      dots(g, b, b, w - 2 * b, h - 2 * b, small ? 5.2 : 7.4, small ? 1.7 : 2.7);
      for (const d of lines) { g.strokeStyle = flat; g.lineWidth = small ? 3.4 : 6; g.stroke(d); groove(g, d, small ? 1.3 : 2); }
      if (open) groove(g, box(...a), small ? 1 : 1.6);
    } else if (tier === "A") {
      edge(g, w, h, broad, small);
      // Bronze and silver lines get a darker outline than gold: on cream paper they'd be lost without it.
      const raised = (g, d, w) => { g.lineJoin = "round"; for (const [k, v] of size === 3 ? [[1, 90], [0.55, 175], [0.22, 235]] : [[1.35, 20], [0.8, 165], [0.35, 235]]) { g.strokeStyle = `rgb(255,${v},0)`; g.lineWidth = w * k; g.stroke(d); } };
      const R = Math.min(a[2], a[3]) * 0.5, n = open ? (small ? 28 : 48) : 0; g.save(); g.beginPath(); g.rect(...a); g.clip();
      for (let i = 0; i < n; i++) { const t = (i / n) * TAU, p = new Path2D(), from = R * (small ? 0.9 : 1.02), to = i % 2 ? R * 1.32 : a[2] + a[3]; p.moveTo(cx + Math.cos(t) * from, cy + Math.sin(t) * from); p.lineTo(cx + Math.cos(t) * to, cy + Math.sin(t) * to); raised(g, p, small ? 1.3 : 2); if (i % 2) dot(g, cx + Math.cos(t) * (to + 5), cy + Math.sin(t) * (to + 5), small ? 1.7 : 2.8); }
      if (!small) { const ring = new Path2D(); ring.arc(cx, cy, R * 1.0, 0, TAU); raised(g, ring, 2.4); }
      g.restore();
      for (const d of lines) raised(g, d, small ? 2 : 3);
      if (open) raised(g, box(...a), small ? 1.4 : 2);
    } else {
      edge(g, w, h, tier === "B" ? broad : small ? 2.2 : 3.4, small);
    }
  });
}

/** The back of every card: rosettes drawn by a turning wheel, as on old banknotes and playing cards. */
export function back(w, h) {
  return sheet(`back|${w}|${h}`, w, h, (g) => {
    const small = w < 100, k = w / 150, line = (d, s) => raised(g, d, Math.max(small ? 0.8 : 1, s * k));
    line(box(6 * k, 6 * k, w - 12 * k, h - 12 * k), 2.2); line(box(10 * k, 10 * k, w - 20 * k, h - 20 * k), 1);
    g.save(); g.beginPath(); g.rect(11 * k, 11 * k, w - 22 * k, h - 22 * k); g.clip();
    const rose = (cx, cy, R, n, wob) => { const p = new Path2D(); for (let i = 0; i <= 900; i++) { const t = (i / 900) * TAU * n[1], r = R * (1 - wob + wob * Math.cos((t * n[0]) / n[1])), X = cx + Math.cos(t) * r, Y = cy + Math.sin(t) * r; i ? p.lineTo(X, Y) : p.moveTo(X, Y); } line(p, 1); };
    const R = w * 0.36;
    if (!small) for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [0, h / 2], [w, h / 2]]) rose(x, y, R * 0.72, [31, 3], 0.2);
    for (const y of [h * 0.27, h * 0.73]) { rose(w / 2, y, R * (small ? 0.9 : 0.86), small ? [13, 2] : [37, 4], small ? 0.3 : 0.24); if (!small) rose(w / 2, y, R * 0.42, [17, 2], 0.26); dot(g, w / 2, y, 3.4 * k); }
    dot(g, w / 2, h / 2, 4 * k); for (let i = 0; i < 8; i++) dot(g, w / 2 + Math.cos((i / 8) * TAU) * 9 * k, h / 2 + Math.sin((i / 8) * TAU) * 9 * k, 2 * k);
    g.restore();
  });
}
/** The crest of a tier. Like on the cards, a higher tier has more metal: D is one ring, C two with four gems, B a broad notched edge, A a star of lines, S a sun.
 *  Where red is low, the metal only shimmers through the enamel, which is a colour behind the canvas. */
export function crest(t, z) {
  return sheet(`crest|${t}|${z}`, z, z, (g) => {
    const c = z / 2, R = c - 1, at = (a, r) => [c + Math.cos(a) * r, c + Math.sin(a) * r], ring = (r) => { const p = new Path2D(); p.arc(c, c, r, 0, TAU); return p; };
    const star = (n, out, mid, turn = -TAU / 4) => { const p = new Path2D(); for (let i = 0; i < n * 2; i++) p.lineTo(...at(turn + (i / (n * 2)) * TAU, i % 2 ? mid : out)); p.closePath(); return p; };
    const line = (a, from, to) => { const p = new Path2D(); p.moveTo(...at(a, from)); p.lineTo(...at(a, to)); return p; };
    const fill = (p, by = flat) => { g.fillStyle = by; g.fill(p); }, glass = (r, n, deep, red) => { const s = g.createConicGradient(0, c, c); for (let i = 0; i <= n * 2; i++) s.addColorStop(i / (n * 2), `rgb(${red},${i % 2 ? 128 + deep : 128 - deep},0)`); fill(ring(r), s); };
    g.lineJoin = "round"; let inner = 0.8;
    if (t === "S") {
      fill(star(16, R, R * 0.74, -TAU / 4 + TAU / 32), rays(g, c, c, 16, 60)); fill(star(8, R, R * 0.66), rays(g, c, c, 8, 90)); inner = 0.6;
      for (let i = 0; i < 8; i++) raised(g, line((i / 8) * TAU - TAU / 4, R * 0.62, R * 0.97), R * 0.035);
      fill(ring(R * 0.73)); raised(g, ring(R * 0.73), R * 0.045); for (let i = 0; i < 32; i++) dot(g, ...at((i / 32) * TAU, R * 0.665), R * 0.032);
    } else if (t === "A") {
      const p = star(8, R * 0.99, R * 0.76); fill(p, "rgb(70,128,0)"); raised(g, p, R * 0.055); inner = 0.64;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU - TAU / 4; raised(g, line(a, R * 0.7, R * (i % 2 ? 0.74 : 0.88)), R * 0.035); } fill(ring(R * 0.71)); raised(g, ring(R * 0.7), R * 0.05);
    } else if (t === "B") {
      fill(ring(R * 0.9)); raised(g, ring(R * 0.88), R * 0.05); inner = 0.7;
      for (let i = 0; i < 36; i++) groove(g, line((i / 36) * TAU, R * 0.75, R * 0.84), Math.max(1, R * 0.03));
    } else if (t === "C") {
      raised(g, ring(R * 0.86), R * 0.055); raised(g, ring(R * 0.75), R * 0.03); inner = 0.73;
      for (let i = 0; i < 4; i++) { const [x, y] = at((i / 4) * TAU, R * 0.86), s = R * 0.13, d = new Path2D(); d.moveTo(x, y - s); d.lineTo(x + s, y); d.lineTo(x, y + s); d.lineTo(x - s, y); d.closePath(); fill(d); raised(g, d, R * 0.035); }
    } else raised(g, ring(R * 0.8), R * 0.055);
    if (t !== "D") { glass(R * inner, { S: 30, A: 24, B: 18, C: 12 }[t], { S: 80, A: 70, B: 60, C: 45 }[t], { S: 92, A: 78, B: 62, C: 44 }[t]); if (t !== "C") raised(g, ring(R * inner), R * 0.045); }
    g.font = `700 ${R * (t === "S" ? 1 : t === "A" ? 1.02 : 1.1)}px Brygada, serif`; g.textAlign = "center"; g.textBaseline = "alphabetic"; const m = g.measureText(t), x = c + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y = c + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    g.strokeStyle = "#000"; g.lineWidth = R * 0.14; g.strokeText(t, x, y); for (const [w, v] of [[0.06, 70], [0.03, 165]]) { g.strokeStyle = `rgb(255,${v},0)`; g.lineWidth = R * w; g.strokeText(t, x, y); } g.fillStyle = "rgb(255,215,0)"; g.fillText(t, x, y);
  });
}
/** A closed seal. Its rim has `n` notches, and `filled` of them are full of metal. In the middle there's only a keyhole. */
export function seal(size, filled, n) {
  return sheet(`seal|${size}|${filled}`, size, size, (g) => {
    const c = size / 2, R = c - 1, ring = (r) => { const p = new Path2D(); p.arc(c, c, r, 0, TAU); return p; }, thin = Math.max(1, R * 0.022);
    for (let i = 0; i < n; i++) { const a = -TAU / 4 + (i / n) * TAU, p = new Path2D(); p.arc(c, c, R * 0.91, a + 0.035, a + TAU / n - 0.035); if (i < filled) raised(g, p, R * 0.16); else { g.strokeStyle = "rgb(150,70,0)"; g.lineWidth = thin; g.stroke(p); } }
    g.fillStyle = rays(g, c, c, 72, 34); g.fill(ring(R * 0.77)); raised(g, ring(R * 0.75), R * 0.06);
    for (const [r, k, m, wob] of [[0.66, 24, 1, 0.1], [0.66, 24, 1, -0.1], [0.5, 12, 1, 0.16], [0.5, 12, 1, -0.16]]) { const p = new Path2D(); for (let i = 0; i <= 480; i++) { const t = (i / 480) * TAU * m, q = R * r * (1 - Math.abs(wob) + wob * Math.cos(t * k)), x = c + Math.cos(t) * q, y = c + Math.sin(t) * q; i ? p.lineTo(x, y) : p.moveTo(x, y); } groove(g, p, thin); }
    g.fillStyle = flat; g.fill(ring(R * 0.3)); raised(g, ring(R * 0.3), R * 0.07); for (let i = 0; i < 12; i++) dot(g, c + Math.cos((i / 12) * TAU) * R * 0.385, c + Math.sin((i / 12) * TAU) * R * 0.385, R * 0.032);
    g.fillStyle = "#000"; g.beginPath(); g.arc(c, c - R * 0.055, R * 0.085, 0, TAU); g.moveTo(c - R * 0.035, c); g.lineTo(c - R * 0.085, c + R * 0.17); g.lineTo(c + R * 0.085, c + R * 0.17); g.lineTo(c + R * 0.035, c); g.fill();
  });
}
export { sheet, groove, box, flat, rays, lozenges, dots };
