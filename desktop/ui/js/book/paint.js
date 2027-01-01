// The pictures in the book: first letters and creatures. Unfinished they're only ink. Finished they get paint, and the metal of their size.
import { el } from "../card.js";
import { foil, run, prepare } from "../foil.js";

const INK = "#1d1916", RED = "#8c1f1b", CREAM = "#f6eeda", METAL = ["", "#a8683a", "#b9bcc0", "#c9973f"];
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZĂÂĐÊÔƠƯ0123456789", CELL = 112, ACROSS = 11, S = 96;
export const CREATURES = ["", "snail", "hare", "dragon"], SHAPE = { snail: [453, 229], hare: [438, 197], dragon: [522, 300] };

const picture = (name) => new Promise((done) => { const i = new Image(); i.onload = () => i.decode().then(() => done(i), () => done(i)); i.onerror = () => done(null); i.src = new URL(`../../art/book/${name}.webp`, import.meta.url); });
const kept = new Map(), keep = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); };
export const get = (name) => keep(`picture ${name}`, () => picture(name));
const sheet = (w, h = w) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); const g = c.getContext("2d"); g.lineJoin = g.lineCap = "round"; return [c, g]; };
const tint = (img, colour) => { const [c, g] = sheet(img.width, img.height); g.drawImage(img, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height); return c; };
const dice = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }; };

// ---------- First letters ----------

/** The letter a name starts with. Tone marks are left off, because they'd be dust at this size: "Ế" becomes "Ê". */
export function firstLetter(name) {
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(name)) {
    if (!/[\p{L}\p{N}]/u.test(segment)) continue;
    const up = segment.toLocaleUpperCase().normalize("NFD").replace(/[\u0300\u0301\u0303\u0309\u0323]/g, "").normalize("NFC"), bare = up.normalize("NFD").replace(/\p{M}/gu, "");
    return LETTERS.includes(up) ? up : LETTERS.includes(bare) ? bare : up;
  }
  return "Q";
}
/** The shape of a letter, white on nothing. Letters that aren't in the picture, like Chinese ones, come from a brush font on this PC. */
function shape(letter, atlas) {
  const [c, g] = sheet(S), i = LETTERS.indexOf(letter), d = S * .9;
  if (i >= 0 && atlas) g.drawImage(atlas, (i % ACROSS) * CELL, Math.floor(i / ACROSS) * CELL, CELL, CELL, (S - d) / 2, (S - d) / 2, d, d);
  else { g.fillStyle = g.strokeStyle = "#fff"; g.font = `700 ${S * .66}px KaiTi, STKaiti, "Microsoft YaHei UI", "Segoe UI", serif`; g.textAlign = "center"; const m = g.measureText(letter), y = S / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; g.fillText(letter, S / 2, y); g.lineWidth = 3; g.strokeText(letter, S / 2, y); }
  return c;
}
/** The same shape, `r` wider on every side. */
const wider = (img, r) => { const [c, g] = sheet(S); for (let a = 0; a < 16; a++) g.drawImage(img, Math.cos(a * Math.PI / 8) * r, Math.sin(a * Math.PI / 8) * r); return c; };
const quad = (random, d) => { const j = () => (random() - .5) * 2.4, p = new Path2D(); [[d, d], [S - d, d], [S - d, S - d], [d, S - d]].forEach(([x, y], i) => p[i ? "lineTo" : "moveTo"](x + j(), y + j())); p.closePath(); return p; };

/** Three pictures of one letter: ink, paint, and the plate that says where the metal is. More of it in a higher tier, as on the cards. */
function letter(l, tier, size, atlas) {
  const random = dice(l), edge = quad(random, 4), inner = quad(random, 15), solid = shape(l, atlas), fat = wider(solid, 3.1), odd = dice(`${l}?`)() > .5, all = tier === "S", rim = all || tier === "A";
  const ring = keep(`ink ${l}`, () => {
    const [c, g] = sheet(S); g.drawImage(tint(fat, INK), 0, 0); g.globalCompositeOperation = "destination-out"; g.drawImage(solid, 0, 0); g.globalCompositeOperation = "destination-over";
    g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(edge); g.lineWidth = 1.5; g.globalAlpha = .75; g.stroke(inner); return c;
  });
  const [paint, p] = sheet(S), ground = all ? METAL[size] : odd ? RED : INK, field = all ? METAL[size] : odd ? INK : RED;
  p.fillStyle = rim ? METAL[size] : ground; p.fill(edge); p.fillStyle = field; p.fill(inner);
  if (!all) { // a white vine in the four corners, where the letter leaves room
    p.save(); p.clip(inner); p.strokeStyle = CREAM; p.lineWidth = 1.9;
    for (const [x, y, t] of [[24, 24, 0], [S - 24, 24, 1], [S - 24, S - 24, 2], [24, S - 24, 3]]) { p.beginPath(); for (let i = 0; i <= 26; i++) { const a = t * Math.PI / 2 + i * .3, r = 9.5 * (1 - i / 34); p[i ? "lineTo" : "moveTo"](x + Math.cos(a) * r, y + Math.sin(a) * r); } p.stroke(); }
    p.restore();
  }
  p.strokeStyle = INK; p.lineWidth = 2.5; p.stroke(edge); p.lineWidth = 2; p.stroke(inner);
  p.drawImage(tint(fat, INK), 0, 0); p.drawImage(tint(solid, all ? RED : METAL[size]), 0, 0);
  const [plate, m] = sheet(S), [high, h] = sheet(S); m.fillStyle = "#000"; m.fillRect(0, 0, S, S);
  const punch = (x, y, r) => { const s = m.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, "rgb(255,30,0)"); s.addColorStop(.7, "rgb(255,205,0)"); s.addColorStop(1, "rgb(255,128,0)"); m.fillStyle = s; m.beginPath(); m.arc(x, y, r, 0, 7); m.fill(); };
  if (rim) {
    m.fillStyle = "rgb(255,128,0)"; m.fill(edge); if (!all) { m.fillStyle = "#000"; m.fill(inner); }
    for (let i = 0; i < 9; i++) for (const [x, y] of [[10 + i * 9.5, 10], [10 + i * 9.5, S - 10], [10, 10 + i * 9.5], [S - 10, 10 + i * 9.5]]) punch(x, y, 3.1);
    if (all) { for (let y = 24; y < S - 18; y += 9) for (let x = 24 + (y % 2) * 4; x < S - 18; x += 9) punch(x, y, 2.2); m.fillStyle = "#000"; m.globalCompositeOperation = "source-over"; m.drawImage(tint(fat, "#000"), 0, 0); m.strokeStyle = "#000"; m.lineWidth = 2; m.stroke(inner); }
    m.strokeStyle = "#000"; m.lineWidth = 2.5; m.stroke(edge);
  } else if (tier === "B") { m.strokeStyle = "rgb(255,200,0)"; m.lineWidth = 3.4; m.stroke(quad(dice(l), 8.5)); p.strokeStyle = METAL[size]; p.lineWidth = 3.4; p.stroke(quad(dice(l), 8.5)); }
  if (!all) { h.filter = "blur(3.4px)"; h.drawImage(tint(solid, "rgb(0,210,0)"), 0, 0); h.filter = "none"; h.globalCompositeOperation = "destination-over"; h.fillStyle = "rgb(0,30,0)"; h.fillRect(0, 0, S, S); h.globalCompositeOperation = "lighter"; h.fillStyle = "#f00"; h.fillRect(0, 0, S, S); h.globalCompositeOperation = "destination-in"; h.drawImage(solid, 0, 0); m.drawImage(high, 0, 0); }
  return { ink: ring, paint, plate };
}
export const letterOf = async (q, tier) => { const l = firstLetter(q.name), atlas = await get("letters"); return keep(`${l} ${tier} ${q.difficulty}`, () => letter(l, tier, q.difficulty, atlas)); };

// ---------- Paint that floods over ink ----------

/** The outline of a wet blot that grows from `from` until it covers the whole picture. */
function blot(from, size, seed) {
  const random = dice(seed), far = Math.hypot(Math.max(from[0], 1 - from[0]), Math.max(from[1], 1 - from[1])) * 100 * size;
  return `polygon(${Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2, r = far * (1 + random() * .34); return `${(from[0] * 100 + Math.cos(a) * r).toFixed(1)}% ${(from[1] * 100 + Math.sin(a) * r).toFixed(1)}%`; }).join(",")})`;
}
/** A picture in layers: ink, or paint with metal on top. `painted` shows it finished, `flood` paints it now. Each layer is drawn once. */
class Picture {
  constructor(cls, w, h, load, metal, from) { this.element = el("span", { className: cls, css: { width: `${w}px`, height: `${h}px` } }); Object.assign(this, { w, h, load, metal, from, painted: false, here: false }); this.element.setAttribute("aria-hidden", "true"); }
  /** Drawn when it first comes into view, so a book with hundreds of lines opens at once. */
  get ready() { return (this.started ??= this.load().then((p) => { this.made = p; this.show(); })); }
  layer(kind, on) {
    const old = this.element.querySelector(`.${kind}`); if (!on) return void old?.remove(); if (old) return old;
    const k = Math.min(2, devicePixelRatio || 1), c = el("canvas", { className: `layer ${kind}` }); c.width = Math.round(this.w * k); c.height = Math.round(this.h * k);
    const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(this.made[kind], 0, 0, c.width, c.height); kind === "ink" ? this.element.prepend(c) : this.element.insertBefore(c, this.element.querySelector(".foil")); return c;
  }
  show() { if (!this.made) return; this.layer("ink", !this.painted); this.layer("paint", this.painted); this.painted && this.here ? this.shine() : this.dull(); }
  /** Live metal costs a little every time the lamp moves, so only pictures on screen have it. */
  shine() { if (this.foil || !this.made.plate) return; const c = el("canvas", { className: "foil" }); this.element.append(c); this.foil = foil(c, { plate: this.made.plate, w: this.w, h: this.h, seed: this.w / 9 + this.metal, metal: this.metal }); this.foil.lift = .1; }
  dull() { this.foil?.canvas.remove(); this.foil = null; }
  near(yes) { if (this.here === yes) return; this.here = yes; if (yes && !this.made) return void this.ready; if (this.painted) yes && this.made ? this.shine() : this.dull(); }
  async flood(time = 520) {
    await this.ready; this.painted = this.here = true; this.layer("ink", true); const paint = this.layer("paint", true); this.shine(); const f = this.foil, start = performance.now(); if (f) { f.reveal = 0; f.from = this.from; }
    paint.animate([{ clipPath: blot(this.from, .02, "a") }, { clipPath: blot(this.from, .55, "b"), offset: .4 }, { clipPath: blot(this.from, 1.1, "c") }], { duration: time, easing: "ease-out" }).finished.then(() => this.layer("ink", false), () => {});
    if (f) run((ms, now) => { const t = Math.min(1, (now - start) / time), e = 1 - (1 - t) ** 2; f.reveal = t < 1 ? Math.min(1, Math.max(0, e * 1.25 - .15)) * 1.12 : 2; return t < 1; });
  }
}
export function initial(q, tier, w) { return new Picture("initial", w, w, () => letterOf(q, tier), q.difficulty, [.5, .6]); }

/** Makes the other creatures before they're needed, so finishing a quest never waits for a picture. */
let warmed = false;
export const warm = (soon) => { if (warmed) return; warmed = true; for (const size of [1, 2, 3]) soon(async () => prepare((await creature(size, 300).load()).plate)); };
export function creature(size, w) {
  const name = CREATURES[size], [sw, sh] = SHAPE[name];
  return new Picture(`creature ${name}`, Math.round(w), Math.round((w * sh) / sw), async () => {
    const [colour, grey] = await Promise.all([get(name), get(`${name}-lines`)]);
    return keep(`creature ${name}`, () => {
      const [paint, c] = sheet(sw, sh); c.drawImage(colour, 0, 0);
      const all = new OffscreenCanvas(sw, sh * 3), a = all.getContext("2d", { willReadFrequently: true }); a.drawImage(grey, 0, 0, sw, sh * 3); const d = a.getImageData(0, 0, sw, sh * 3).data, n = sw * sh, [ink, i] = sheet(sw, sh), [plate, p] = sheet(sw, sh), I = i.createImageData(sw, sh), P = p.createImageData(sw, sh);
      for (let k = 0; k < n; k++) { const o = k * 4; I.data.set([29, 25, 22, d[o]], o); P.data.set([d[(n + k) * 4], d[(2 * n + k) * 4], 0, 255], o); }
      i.putImageData(I, 0, 0); p.putImageData(P, 0, 0); return { ink, paint, plate };
    });
  }, size, name === "dragon" ? [.35, .5] : [.45, .6]);
}
