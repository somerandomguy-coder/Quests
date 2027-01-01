// SPOILERS. Nam, please close this file.
//
// The drawings of the hero and of every piece. They come from js/hero/pieces.js, and only what's really drawn is shown.
import { board } from "../app.js";
import { el, px } from "../card.js";
import { role } from "../../shared/quests.js";
import { roman } from "../signs.js";
import * as drawings from "../hero/pieces.js";
import { playScene, stillOf } from "../scenes/index.js";

export const drawn = (id) => drawings.DRAWN.has(id);
/** The same look, with the newest drawn piece wherever one is still missing. */
export const wearable = (look) => drawings.wearable(look);
export const ready = () => drawings.ready();
const quiet = (c) => { c.classList.add("w-drawing"); c.setAttribute("aria-hidden", "true"); return c; };
const cuts = new Map();
/** Where the ink of a drawing really is: [x, y, w, h] from 0 to 1. */
function cut(id, c) {
  if (cuts.has(id)) return cuts.get(id);
  const n = 72, s = document.createElement("canvas"); s.width = s.height = n; const g = s.getContext("2d", { willReadFrequently: true }); g.drawImage(c, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data; let l = n, t = n, r = -1, b = -1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 40) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  const box = r < 0 ? [0, 0, 1, 1] : [Math.max(0, l - 1) / n, Math.max(0, t - 1) / n, Math.min(n, r - l + 3) / n, Math.min(n, b - t + 3) / n]; cuts.set(id, box); return box;
}
/** One piece of gear, alone, as large as the card allows. */
export function piece(id, w, h) {
  const big = drawings.piece(id, w * 2, h * 2), c = document.createElement("canvas"), g = c.getContext("2d"), k = Math.min(2, devicePixelRatio || 1); c.width = w * k; c.height = h * k; c.style.width = `${w}px`; c.style.height = `${h}px`; g.imageSmoothingQuality = "high";
  const [x, y, bw, bh] = cut(id, big), s = Math.min(c.width / (bw * big.width), c.height / (bh * big.height)), dw = bw * big.width * s, dh = bh * big.height * s;
  const draw = () => { g.clearRect(0, 0, c.width, c.height); g.drawImage(big, x * big.width, y * big.height, bw * big.width, bh * big.height, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh); };
  draw(); big.ready.then(draw); return quiet(c);
}
/** The hero from head to toe, cut out of paper. */
export const figure = (look, w, h) => quiet(drawings.figure({ ...look, card: null }, w, h, { front: true })); // what can't be seen here doesn't count, so a drawing is made only once
/** The big card, small. */
export const portrait = (look, w, h, title) => quiet(drawings.portrait({ ...look, limbs: null }, w, h, { level: board.player.level, numeral: roman(board.player.level), title: title ?? `The ${role(board.skills).name}` }));
let line = Promise.resolve();
/** Small pictures that may come a moment later: one after another, whenever the page has time. */
export const soon = (task) => (line = line.then(() => new Promise((r) => (window.requestIdleCallback ?? setTimeout)(r, { timeout: 250 }))).then(task).catch(() => {}));
const stills = new Map();
/** The picture of a scene that was seen already, made once. */
export function still(id, w, h) { const k = `${id}|${w}`; if (!stills.has(k)) stills.set(k, stillOf(id, w, h).then((c) => { c.style.width = `${w}px`; c.style.height = `${h}px`; return quiet(c); })); return stills.get(k); }
/** Shows it again. It starts and ends where the big card lies on the hero page, so there's room for the words beside it. */
export async function again(id) {
  const w = Math.round(Math.min(innerWidth * 0.42, (innerHeight - 60) / 1.68, 560)), h = Math.round(w * 1.68), spot = el("span", { className: "w-spot", css: { left: px(scrollX + Math.max(24, (innerWidth - w - 620) / 2)), top: px(scrollY + (innerHeight - h) / 2), width: px(w), height: px(h) } });
  document.body.append(spot); try { await playScene(id, { from: spot }); } finally { spot.remove(); }
}
