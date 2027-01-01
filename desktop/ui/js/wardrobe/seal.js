// Seals: a stamp pressed into metal, into paper or into wax. The same stamp for all three.
// A plate says how high every point stands. foil.js turns it into metal that answers the lamp. Paper and wax are lit once, from the top left.
import { motion } from "../../shared/motion.js";
import { el, px } from "../card.js";
import { foil, run, wake, prepare } from "../foil.js";
import { dot } from "../plates.js";
import { play } from "../sound.js";
import { mark } from "./marks.js";

export const KIND = { bronze: 1, silver: 2, gold: 3, iron: 4, star: 5, daylight: 6 };
const TAU = Math.PI * 2, INK = "#1d1916", kept = new Map(), up = (v) => `rgb(255,${v},0)`;

/** Same seed, same stamp. */
function rng(seed) { let a = seed * 7919 + 11; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** A drawing 200 wide with 0,0 in the middle, made once for every size. */
function plate(key, d, paint) {
  key = `${key}|${d}`; if (kept.has(key)) return kept.get(key);
  const size = Math.round(d * 2), draft = document.createElement("canvas"), c = document.createElement("canvas"); draft.width = draft.height = c.width = c.height = size;
  const g = draft.getContext("2d", { willReadFrequently: true }); g.scale(size / 200, size / 200); g.translate(100, 100); g.lineJoin = g.lineCap = "round"; paint(g);
  const o = c.getContext("2d", { willReadFrequently: true }); o.fillStyle = "#000"; o.fillRect(0, 0, size, size); o.filter = `blur(${Math.max(0.5, size / 260)}px)`; o.drawImage(draft, 0, 0);
  kept.set(key, c); if (kept.size > 180) kept.delete(kept.keys().next().value);
  return c;
}
/** A round that was struck by hand, so it isn't quite round. */
function round(r, seed, rough) { const next = rng(seed), p = new Path2D(), n = 26, wave = Array.from({ length: n }, () => r + (next() - 0.5) * rough); for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, b = ((i + 0.5) / n) * TAU, x = wave[i % n], y = (x + wave[(i + 1) % n]) / 2; if (!i) p.moveTo(Math.cos(a) * x, Math.sin(a) * x); else p.quadraticCurveTo(Math.cos(a) * x, Math.sin(a) * x, Math.cos(b) * y, Math.sin(b) * y); } p.closePath(); return p; }
const line = (g, p, steps) => { for (const [w, v] of steps) { g.strokeStyle = up(v); g.lineWidth = w; g.stroke(p); } };
const circle = (r) => { const p = new Path2D(); p.arc(0, 0, r, 0, TAU); return p; };

/** The sign itself: bright and high, with a groove around it, so it can still be read at 64 pixels. */
function stamp(g, name) {
  const { parts, scale, picture } = mark(name);
  if (picture) return creature(g, picture);
  g.save(); g.scale(scale, scale);
  for (const [kind, d, w] of parts) {
    if (kind === "t") { const size = { 1: 104, 2: 74, 3: 56 }[d.length] ?? 44; g.font = `700 ${size}px Brygada`; g.textAlign = "center"; const m = g.measureText(d), y = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; g.strokeStyle = up(36); g.lineWidth = 7; g.strokeText(d, 0, y); g.fillStyle = up(222); g.fillText(d, 0, y); continue; }
    const p = new Path2D(d), k = 1 / scale;
    if (kind === "u") { line(g, p, [[7 * k, 34]]); g.fillStyle = up(216); g.fill(p, "evenodd"); g.save(); g.clip(p, "evenodd"); line(g, p, [[6 * k, 150]]); g.restore(); }
    else if (kind === "w") line(g, p, [[w + 7, 34], [w, 150], [w * 0.55, 226]]);
    else if (kind === "e") line(g, p, [[(w ?? 3.4) * Math.max(1, k * 0.9), 46]]);
    else { g.fillStyle = up(18); g.fill(p, "evenodd"); }
  }
  g.restore();
}
// The three creatures are drawings. Their paper becomes high metal, and their ink becomes deep.
const pictures = new Map(), NAMES = ["snag", "drawerback", "keep"]; let coming = null;
export const ready = () => (coming ??= Promise.all([document.fonts.load("700 60px Brygada", "XVC"), ...NAMES.map(async (n) => { const i = new Image(); i.src = new URL(`../../art/hero/${n}.webp`, import.meta.url).href; await i.decode(); pictures.set(n, i); })]));
export const isReady = () => pictures.size === NAMES.length;
function creature(g, name) {
  const p = pictures.get(name); if (!p) return;
  const s = 118 / Math.max(p.width, p.height), W = 240, c = document.createElement("canvas"); c.width = W; c.height = Math.round((W * p.height) / p.width); const o = c.getContext("2d", { willReadFrequently: true }); o.imageSmoothingQuality = "high"; o.drawImage(p, 0, 0, c.width, c.height);
  const im = o.getImageData(0, 0, c.width, c.height), a = im.data; for (let i = 0; i < a.length; i += 4) { const light = (a[i] * 0.4 + a[i + 1] * 0.5 + a[i + 2] * 0.1) / 255; a[i] = 255; a[i + 1] = 26 + 196 * Math.min(1, Math.max(0, light * 1.5 - 0.3)); a[i + 2] = 0; } o.putImageData(im, 0, 0);
  g.imageSmoothingQuality = "high"; g.drawImage(c, (-p.width * s) / 2, (-p.height * s) / 2, p.width * s, p.height * s);
}

/** What's around the sign says which metal it is, also without its colour. */
const BORDER = {
  bronze: (g) => line(g, circle(75), [[2.4, 44]]),
  silver: (g) => { line(g, circle(74), [[4, 60], [2.2, 210]]); for (let i = 0; i < 4; i++) { const a = (i + 0.5) * (TAU / 4); dot(g, Math.cos(a) * 74, Math.sin(a) * 74, 5); } },
  gold: (g) => { for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; dot(g, Math.cos(a) * 73.5, Math.sin(a) * 73.5, 4.9); } },
  iron: (g) => { const p = new Path2D(); for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; p.moveTo(Math.cos(a) * 82, Math.sin(a) * 82); p.lineTo(Math.cos(a) * 95, Math.sin(a) * 95); } line(g, p, [[3.4, 24]]); },
  star: (g) => { for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; dot(g, Math.cos(a) * 74, Math.sin(a) * 74, i % 5 ? 2.4 : 5.4); } },
  daylight: (g) => { const p = new Path2D(); for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU; p.moveTo(Math.cos(a) * (i % 2 ? 70 : 66), Math.sin(a) * (i % 2 ? 70 : 66)); p.lineTo(Math.cos(a) * 79, Math.sin(a) * 79); } line(g, p, [[2.6, 220]]); },
};
const seedOf = (id) => { let n = 7; for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 9973; return n; };
function blank(g, metal, seed, field = 92) {
  const p = round(95.5, seed, metal === "bronze" ? 3.4 : metal === "iron" ? 4 : 1.8); g.fillStyle = up(field); g.fill(p); g.save(); g.clip(p);
  line(g, p, [[26, 96], [21, 150], [14, 206], [7, 236]]); g.restore(); line(g, circle(81), [[3.2, 26]]);
}
const faceOf = (t, d) => plate(`face ${t.id}`, d, (g) => { blank(g, t.metal, seedOf(t.id)); BORDER[t.metal](g); stamp(g, t.sign); });
/** The side nobody looks at: turned on a wheel, with the maker's small nib. */
const backOf = (t, d) => plate(`back ${t.metal}`, d, (g) => { blank(g, t.metal, 5, 128); for (let r = 20; r < 78; r += 5.5) line(g, circle(r), [[1.8, r % 2 > 1 ? 70 : 88]]); g.fillStyle = up(128); g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.fill(); line(g, circle(30), [[3, 60]]); g.scale(0.5, 0.5); stamp(g, "nib"); });
const waxOf = (n, d) => plate(`wax ${n}`, d, (g) => {
  const p = round(88, 31 + n, 15); g.fillStyle = up(120); g.fill(p); g.save(); g.clip(p); line(g, p, [[46, 130], [34, 168], [20, 196], [9, 130], [4, 70]]); g.restore();
  g.fillStyle = up(112); g.beginPath(); g.arc(0, 0, 56, 0, TAU); g.fill(); line(g, circle(56), [[5, 62]]); g.scale(0.86, 0.86); stamp(g, "nib");
});

/** Lights a plate once. Paper only gets its light and shade. Wax is red and wet. With `old`, it's the dark that stays in the low places of worn metal. */
function relief(key, source, wax, old = 0) {
  key = `${key} lit ${old}`; if (kept.has(key)) return kept.get(key);
  const w = source.width, from = source.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, w).data, c = document.createElement("canvas"); c.width = c.height = w; const g = c.getContext("2d"), im = g.createImageData(w, w), o = im.data, k = w / 128;
  for (let y = 1; y < w - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = (y * w + x) * 4, a = from[i]; if (!a) continue;
    const dx = (from[i + 5] - from[i - 3]) * k, dy = (from[i + w * 4 + 1] - from[i - w * 4 + 1]) * k, s = (dx * 0.62 + dy * 0.78) / 255, h = from[i + 1] / 255;
    if (old) { const [r, g2, b, much] = AGE[old - 1]; o[i] = r; o[i + 1] = g2; o[i + 2] = b; o[i + 3] = Math.min(1, Math.max(0, (0.66 - h) / 0.5)) * much * a; }
    else if (wax) { const light = 0.86 + s * 0.85 + (h - 0.5) * 0.34, shine = Math.max(0, s - 0.16) ** 1.5 * 1.25; o[i] = Math.min(255, 150 * light + 255 * shine); o[i + 1] = Math.min(255, 30 * light + 200 * shine); o[i + 2] = Math.min(255, 27 * light + 180 * shine); o[i + 3] = a; }
    else { const dark = Math.max(0, -s) * 1.05 + Math.max(0, 0.34 - h) * 0.62, light = Math.max(0, s) * 1.3; if (light > dark) { o[i] = 255; o[i + 1] = 253; o[i + 2] = 244; o[i + 3] = Math.min(0.95, light) * a; } else { o[i] = 74; o[i + 1] = 52; o[i + 2] = 26; o[i + 3] = Math.min(0.72, dark) * a; } }
  }
  g.putImageData(im, 0, 0); kept.set(key, c); return c;
}
const AGE = [[38, 20, 14, 0.86], [22, 30, 44, 0.66], [72, 34, 4, 0.8], [10, 12, 16, 0.6], [6, 10, 40, 0.6], [122, 66, 6, 0.8]];
function picture(d, draw) { const k = Math.min(2, devicePixelRatio || 1), c = el("canvas", { className: "w-pressed" }); c.width = c.height = Math.round(d * k); const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; draw(g, c.width); return c; }

const shell = (d, cls, ...kids) => { const e = el("span", { className: `w-seal ${cls}`, css: { width: px(d), height: px(d) } }, ...kids); e.setAttribute("aria-hidden", "true"); return e; };
/** Pressed into the paper. The ink on its rim says how far you are. */
export function paperSeal(t, d, part) {
  return shell(d, "paper", picture(d, (g, w) => {
    g.drawImage(relief(`face ${t.id} ${d}`, faceOf(t, d)), 0, 0, w, w); if (part <= 0) return;
    g.strokeStyle = INK; g.lineCap = "round"; g.lineWidth = w * 0.032; g.beginPath(); g.arc(w / 2, w / 2, w * 0.475, -TAU / 4, -TAU / 4 + TAU * Math.min(1, part)); g.stroke();
  }));
}
/** A closed one: red wax over a thread. Nothing on it says what's inside. */
export function waxSeal(n, d) {
  return shell(d, "wax", picture(d, (g, w) => {
    const next = rng(n + 3), a = -0.35 + next() * 0.7, u = w / 200; g.save(); g.translate(w / 2, w / 2); g.rotate(a);
    for (const [x, colour, wide] of [[0, "#5d4b2c", 7], [0, "#e9d9ae", 4.4]]) { g.strokeStyle = colour; g.lineWidth = wide * u; g.beginPath(); g.moveTo(-99 * u, (x + 3) * u); g.quadraticCurveTo(0, -8 * u, 99 * u, 2 * u); g.stroke(); } g.restore();
    g.drawImage(relief(`wax ${n % 5} ${d}`, waxOf(n % 5, d), true), 0, 0, w, w);
  }));
}
const metal = (source, d, t, lift = 0.05) => { const c = el("canvas", { className: "foil" }); foil(c, { plate: source, w: d, h: d, seed: (seedOf(t.id) % 97) / 7, metal: KIND[t.metal] }).lift = lift; return c; };

/** Metal. `down` leaves it on its face, with a light around it, until turn(). */
export function metalSeal(t, d, down = false) {
  const front = el("span", { className: "w-face" }, metal(faceOf(t, d), d, t), picture(d, (g, w) => g.drawImage(relief(`face ${t.id} ${d}`, faceOf(t, d), false, KIND[t.metal]), 0, 0, w, w))), back = down ? el("span", { className: "w-face back" }, metal(backOf(t, d), d, t)) : null, coin = el("span", { className: "w-coin" }, front, back);
  const e = shell(d, `metal${down ? " down" : ""}${t.hidden ? " waxed" : ""}`, t.hidden ? picture(d * 1.16, (g, w) => g.drawImage(relief(`wax ${seedOf(t.id) % 5} ${d}`, waxOf(seedOf(t.id) % 5, d), true), 0, 0, w, w)) : null, coin); e.dataset.metal = KIND[t.metal];
  if (down) front.hidden = true;
  const f = front.firstChild.foil;
  /** Up from the paper, around, and down again with its weight. Then the light runs over it. */
  e.turn = (wait = 0) => new Promise((done) => {
    if (!down) return done(); down = false;
    const end = () => { e.classList.remove("down", "turning"); back.remove(); front.hidden = false; front.lastChild.style.opacity = ""; coin.style.transform = ""; f.reveal = 2; f.tilt = [0, 0]; wake(); };
    if (!motion.on) { end(); return done(); }
    const high = Math.min(34, d * 0.24), time = 560; let t0 = -wait, landed = false; front.hidden = true; e.classList.add("turning"); f.reveal = 0.34; front.lastChild.style.opacity = 0; f.from = [0.5, 0.5]; if (!wait) play("lift");
    run((ms) => {
      if (!e.isConnected) { end(); done(); return false; }
      t0 += ms; if (t0 < 0) return true;
      const p = Math.min(1, t0 / time), s = p * p * (3 - 2 * p), a = 180 * (1 - s), air = Math.sin(Math.PI * p), lean = Math.sin((a * Math.PI) / 180);
      if (!landed) { coin.style.transform = `perspective(900px) translateY(${(-high * air).toFixed(1)}px) scale(${(1 + 0.13 * air).toFixed(3)}) rotateY(${a.toFixed(1)}deg) rotateZ(${(lean * 5).toFixed(1)}deg)`; front.hidden = a > 90; back.hidden = !front.hidden; f.tilt = back.firstChild.foil.tilt = [a > 90 ? -lean * 0.8 : lean * 0.8, 0]; }
      f.reveal = Math.min(1.12, 0.34 + Math.max(0, (t0 - time * 0.5) / 560) * 0.78); front.lastChild.style.opacity = Math.min(1, f.reveal); wake();
      if (p === 1 && !landed) { landed = true; coin.style.transform = ""; f.tilt = [0, 0]; back.hidden = true; e.classList.remove("down"); play("land", 2); play("gold", Math.min(3, KIND[t.metal])); joy(e, d, t); done(); }
      if (t0 < time + 700) return true; end(); return false;
    });
  });
  return e;
}
/** What a landing leaves behind for half a second: a ring that runs out, and a few flakes of leaf. */
function joy(e, d, t) {
  e.querySelector(".w-coin").animate([{ scale: 1.03 }, { scale: 0.965, offset: 0.4 }, { scale: 1 }], { duration: 210, easing: "ease-out" });
  const ring = el("i", { className: "w-ring" }); e.append(ring); ring.animate([{ transform: "scale(.96)", opacity: 0.9 }, { transform: `scale(${1.34 + 12 / d})`, opacity: 0 }], { duration: 520, easing: "cubic-bezier(.2,.7,.3,1)" }).onfinish = () => ring.remove();
  const next = rng(seedOf(t.id)), many = d > 120 ? 14 : 7;
  for (let i = 0; i < many; i++) {
    const a = ((i + next() * 0.7) / many) * TAU, far = d * (0.62 + next() * 0.3), s = 2.5 + next() * 3.5, x = Math.cos(a), y = Math.sin(a), leaf = el("i", { className: "w-leaf", css: { width: px(s + 1), height: px(s) } }); e.append(leaf);
    leaf.animate([{ transform: `translate(${x * d * 0.46}px,${y * d * 0.46}px) rotate(0deg)`, opacity: 1 }, { transform: `translate(${x * far}px,${y * far - 10}px) rotate(${next() * 300}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${x * far * 1.06}px,${y * far + 14 + next() * 14}px) rotate(${next() * 500}deg)`, opacity: 0 }], { duration: 560 + next() * 260, easing: "cubic-bezier(.15,.6,.4,1)" }).onfinish = () => leaf.remove();
  }
}
/** In a quiet moment: what the next turn will need. */
export const prepareSeal = (t, d) => { prepare(faceOf(t, d)); prepare(backOf(t, d)); };
/** The first letter of a paragraph, stamped into a small square of metal. */
export function capital(letter, kind, d) {
  const t = { id: `letter ${letter}`, metal: KIND[kind] ? kind : "bronze" }, box = (r) => { const p = new Path2D(); p.roundRect(-r, -r, 2 * r, 2 * r, 9); return p; };
  const source = plate(`letter ${letter} ${t.metal}`, d, (g) => {
    const p = box(95); g.fillStyle = up(92); g.fill(p); g.save(); g.clip(p); line(g, p, [[24, 96], [19, 150], [13, 206], [7, 236]]); g.restore(); line(g, box(80), [[3, 30]]);
    for (const x of [-71, 71]) for (const y of [-71, 71]) dot(g, x, y, 6);
    g.font = "700 158px Brygada"; g.textAlign = "center"; const m = g.measureText(letter), y = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; g.strokeStyle = up(34); g.lineWidth = 9; g.strokeText(letter, 0, y); g.fillStyle = up(218); g.fillText(letter, 0, y);
  });
  const e = shell(d, "capital metal"); e.append(el("span", { className: "w-face" }, metal(source, d, t), picture(d, (g, w) => g.drawImage(relief(`${t.id} ${t.metal} ${d}`, source, false, KIND[t.metal]), 0, 0, w, w)))); return e;
}
