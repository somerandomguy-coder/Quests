// The new portrait, in layers, so that light can come between them. The drawings come from the hero page.
import { ready, bust, backdrop, wearable } from "../hero/pieces.js";
import { roman } from "../signs.js";
import { sheet } from "./ink.js";

const picture = async (name) => { const i = new Image(); i.src = new URL(`../../art/${name}`, import.meta.url).href; await i.decode(); return i; };
/** Gets all drawings. The browser has most of them already. */
export async function pictures() { const [stock, cloth] = await Promise.all([picture("stock.webp"), picture("cloth.webp"), ready(), document.fonts.load("700 40px Brygada")]); return { stock, cloth }; }

/** `w` by `h` is the card on the page, `k` how many pixels each of its pixels gets. `look` is what the hero wears, as `wornAt()` says, and `to` the drawing of it, if the page has made it already. */
export function* portrait(film, { from, to, look, level, title, w, h, k, stock }) {
  look = wearable(look); const card = backdrop(look), x = w * 0.082, top = w * 0.175, foot = h - w * 0.215, out = { w, h };
  // Where things sit, as on the hero page.
  out.shape = { cx: w * 0.5, cy: top + (foot - top) * 0.395, r: w * 0.385, x, top, foot };
  out.paper = film.picture(sheet(w, h, k, (g) => { const p = g.createPattern(stock, "repeat"); p.setTransform(new DOMMatrix().scale(0.5)); g.fillStyle = p; g.fillRect(0, 0, w, h); card.under(g, w, h, level); })); yield;
  out.gold = film.picture(card.plate(w, h, level)); yield;
  out.over = film.picture(sheet(w, h, k, (g) => card.over(g, w, h, level))); yield;
  // The words of the card: as the page shows them, or its number and the role.
  out.text = film.picture(sheet(w, h, k, (g) => {
    g.fillStyle = "#1d1916"; g.textAlign = "center"; g.textBaseline = "middle";
    for (const [q, a, b, or, size, wide] of [[".h-numeral", w * 0.056, top, roman(level), w * 0.078, 0.05], [".h-title", foot, h - w * 0.056, title, Math.min(w * 0.083, (w * 0.8) / (title.length * 0.82)), 0.07]]) {
      const e = from?.querySelector(`.front ${q}`), c = e && getComputedStyle(e), px = (c && parseFloat(c.fontSize)) || size, gap = c?.letterSpacing ? parseFloat(c.letterSpacing) || 0 : px * wide /* a card that has left the page has no styles any more */, lines = e ? (e.children.length ? [...e.children].map((n) => n.textContent) : [e.textContent]) : [or];
      g.font = `700 ${px}px Brygada`; g.letterSpacing = `${gap}px`; lines.forEach((line, i) => g.fillText(q === ".h-title" ? line.toUpperCase() : line, w / 2 + gap / 2, (a + b) / 2 + px * (0.03 + i - (lines.length - 1) / 2)));
    }
  })); yield;
  const b = to?.ink ? to : bust(look, w, h), m = b.margin ?? 0; out.figure = film.picture(b.ink); yield; out.metal = b.plate && film.picture(b.plate); out.box = b.box ?? [-m, -m, b.w, b.h]; yield;
  return out;
}
