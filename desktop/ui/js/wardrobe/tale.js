// SPOILERS. Nam, please close this file.
//
// The tale so far, as one page of a book. Only what has already happened is on it.
import { el, px, cardBack } from "../card.js";
import { board } from "../app.js";
import { TALE, CONSTELLATIONS, SCENES, stageAt, taleAt } from "../legend/data.js";
import { capital } from "./seal.js";
import { still, again, soon } from "./parts.js";
import { momentOf } from "./state.js";

/** [{ id, name, metal, lines }], up to this level. Long after the last line, every ten stars are one more. */
function chapters(level) {
  const list = [], add = (at, text) => { const s = stageAt(at), last = list.at(-1); if (last?.id === s.id) { last.name = s.name; last.lines.push(text); } else list.push({ id: s.id, name: s.name, metal: s.metal, lines: [text] }); };
  for (let l = 1; l <= Math.min(level, TALE.length); l++) add(l, TALE[l - 1]);
  for (let l = 110; l <= level && l / 10 - 11 < CONSTELLATIONS.length; l += 10) add(l, taleAt(l));
  if (level > TALE.length && level % 10) add(level, taleAt(level));
  return list;
}

/** A card in the margin. It shows its moment again. */
function scene(s) {
  const w = 116, h = 195, card = el("span", { className: "w-still", css: { width: px(w), height: px(h) } }, cardBack(w, h, 0, 3)), b = el("button", { type: "button", className: "w-again", data: { do: "scene", id: s.id }, aria: { label: `See it again: ${s.title}` } }, card, el("span", { textContent: s.title }));
  b.onclick = () => again(s.id).catch(() => b.remove());
  soon(() => b.isConnected && still(s.id, w, h).then((c) => card.replaceChildren(c), () => b.remove())); return b;
}

export function taleRoom({ W }) {
  const level = momentOf(), all = chapters(level), d = W < 700 ? 56 : 68, page = el("article", { className: "w-page" }, el("h1", { textContent: "The tale so far" }));
  all.forEach((c, n) => {
    const first = [...c.lines[0]][0], ps = Array.from({ length: Math.ceil(c.lines.length / 5) }, () => el("p")); ps[0].append(capital(first, c.metal, d));
    if (ps.length > 1 && c.lines.length % 5 === 1) ps.pop(); // one line alone isn't a paragraph
    // The large letter is a picture, so the text keeps its own first letter for everyone who listens.
    c.lines.forEach((l, i) => (ps[Math.floor(i / 5)] ?? ps.at(-1)).append(el(n === all.length - 1 && i === c.lines.length - 1 ? "strong" : "span", {}, i ? l : el("span", { className: "w-hide", textContent: first }), i ? null : [...l].slice(1).join("")), " "));
    const seen = SCENES.filter((s) => s.level <= level && board.kept[`scene.${s.id}`] && stageAt(s.level).id === c.id).map(scene);
    page.append(el("section", {}, el("h2", { textContent: c.name }), seen, ...ps));
  });
  return { node: el("div", { className: "w-tale-room", css: { maxWidth: px(Math.min(W - 28, 760)) } }, page), now: page.querySelector("strong") };
}
