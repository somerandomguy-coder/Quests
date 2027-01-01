// Builds a card. The same card is used everywhere: small in the hand and lists, large in the middle and when it's opened.
import { foil, prepare } from "./foil.js";
import { rarity, back } from "./plates.js";
import { svg, pips, frame, path, label, ARCANA } from "./signs.js";
import { group, tier, SIZES, dayText } from "../shared/quests.js";

export function el(tag, props = {}, ...kids) {
  const { data = {}, css = {}, aria = {}, ...rest } = props, e = Object.assign(document.createElement(tag), rest);
  Object.assign(e.dataset, data);
  for (const k in aria) e.setAttribute(`aria-${k}`, aria[k]);
  for (const k in css) k.startsWith("--") ? e.style.setProperty(k, css[k]) : (e.style[k] = css[k]);
  e.append(...kids.flat().filter((k) => k !== null && k !== undefined && k !== false));
  return e;
}
let notes = null;
/** Runs `draw`, makes no metal, and gives back what it would have made: functions that each make one plate. */
export function rehearse(draw) { const list = (notes = []); try { draw(); } finally { notes = null; } return list; }
export const rehearsing = () => notes !== null;
/** Metal on a canvas, or only a note of it. */
export const metalOn = (canvas, make, options) => { if (notes) notes.push(make); else foil(canvas, { plate: make(), ...options }); };
const seedOf = (id) => { let n = 3; for (const c of String(id)) n = (n * 33 + c.charCodeAt(0)) % 997; return n / 13; };
const px = (n) => `${Math.round(n)}px`;

/** Text in a quest, with links that can be clicked. Never as HTML. */
export function rich(text) {
  const out = []; let last = 0;
  for (const m of text.matchAll(/https?:\/\/[^\s<>"]+[^\s<>".,;:!?)]/g)) { out.push(text.slice(last, m.index), el("a", { href: m[0], target: "_blank", rel: "noreferrer", textContent: m[0].replace(/^https?:\/\//, "") })); last = m.index + m[0].length; }
  out.push(text.slice(last)); return out;
}

/** What a tier is called. */
export const RANK = { S: "Legendary", A: "Epic", B: "Rare", C: "Uncommon", D: "Common" };
/** What's printed under the text: metal, then ink. `art` is the part the sign sits in. */
function print(card, q, w, h, art, inset, rot, big) {
  const t = tier(q), ink = svg(w, h, "ink"), a = art, c = el("canvas", { className: "foil" });
  card.dataset.rarity = t; card.dataset.metal = q.difficulty;
  card.append(c); metalOn(c, () => rarity(t, q.difficulty, w, h, art, inset), { w, h, rot, seed: seedOf(q.id), metal: q.difficulty });
  if (t === "B" || t === "C") { for (const d of frame(q.difficulty, inset, inset, w - 2 * inset, h - 2 * inset)) ink.append(path(d, "rule")); if (a.h >= 20) ink.append(path(`M${a.x},${a.y}H${a.x + a.w}V${a.y + a.h}H${a.x}Z`, "rule thin")); }
  if (t === "S" && a.h >= 20) ink.append(path(`M${a.x},${a.y}H${a.x + a.w}V${a.y + a.h}H${a.x}Z`, "rule thin"));
  if (a.h < 20) return card.append(ink); // no room for a picture: the name comes first
  const pad = big ? Math.min(a.h, a.w) * 0.07 : Math.min(5, a.h * 0.07), s = pips(group(q), q.difficulty, a.w - pad * 2, a.h - pad * 2, big);
  s.setAttribute("transform", `translate(${a.x + pad} ${a.y + pad})`); ink.append(s); card.append(ink);
}

const says = (q) => `${q.name}. ${SIZES[q.difficulty]}, ${dayText(q)}, ${label(group(q))}`;

/** The small card. `see` is how much of its width shows when the next card lies over it. `lines` cuts a long name short until it's pointed at. */
export function small(q, { w = 150, h = 214, see = w, rot = 0, tag = "button", lines = 99 } = {}) {
  const card = el(tag, { className: "card small", data: { quest: q.id }, css: { width: px(w), height: px(h) }, aria: { label: says(q) } });
  if (tag === "button") card.type = "button";
  const name = el("span", { className: `name${isLong(q.name) ? " long" : ""}`, textContent: q.name }), day = el("span", { className: "day", textContent: dayText(q) });
  const over = see < w, text = el("span", { className: "text", css: { width: px(see - 16), ...(over ? { paddingRight: "3px" } : {}) } }, name, day);
  card.append(el("span", { className: "stock" }));
  const inset = 8;
  // The name decides how much room is left for the sign, so measure it first.
  const top = textHeight(q.name, see, lines, over), more = lines < 99 ? textHeight(q.name, see) - top : 0;
  if (more > 1) { card.classList.add("cut"); card.style.setProperty("--lines", lines); card.style.setProperty("--more", px(more)); }
  const art = { x: inset, y: Math.round(top), w: w - inset * 2, h: Math.max(0, Math.round(h - inset - top)) };
  print(card, q, w, h, art, inset, rot, false);
  card.append(text); return card;
}

let pen;
/** How much of a card under another has to show, so its longest word isn't broken in two. */
export function needs(name) {
  const s = scale(); pen ??= document.createElement("canvas").getContext("2d"); pen.font = `650 ${(isLong(name) ? 14 : 15) * s}px Brygada`;
  return Math.ceil(Math.max(0, ...name.split(/[\s-]+/).filter((w) => !/[\u2e80-\uffef]/.test(w)).map((w) => pen.measureText(w).width))) + 29;
}
let ruler;
const scale = () => parseFloat(document.documentElement.style.getPropertyValue("--s")) || 1;
/** How tall the text of a small card is, when `see` of its width can be seen (`over`: because another card lies on the rest), and a name may take `lines` lines. */
export const textHeight = (name, see, lines = 99, over = false) => { const s = scale(), line = isLong(name) ? 16 : 18; return 8 + 9 + Math.min(lines, measure(name, see - (over ? 27 : 32), line * s)) * line * s + 23 * s + 6; };
/** Measures many names in one go. One by one, 40 names in 50 widths would take the browser a tenth of a second. */
export function learn(names, sees) {
  const s = scale(), box = el("div", { className: "rulers" }), todo = [];
  for (const see of sees) for (const name of names) { const line = (isLong(name) ? 16 : 18) * s, key = `${Math.round(see - 32)}|${line}|${name}`; if (known.has(key)) continue; known.set(key, 1); const r = el("span", { className: `ruler name${isLong(name) ? " long" : ""}`, textContent: name, css: { width: px(see - 32) } }); box.append(r); todo.push([key, r, line]); }
  if (!todo.length) return;
  document.body.append(box); for (const [key, r, line] of todo) known.set(key, Math.max(1, Math.round(r.offsetHeight / line))); box.remove();
}
const isLong = (name) => name.length > 56;
const known = new Map();
function measure(text, width, line) {
  const key = `${Math.round(width)}|${line}|${text}`; if (known.has(key)) return known.get(key);
  if (known.size > 9000) known.clear();
  ruler ??= document.body.appendChild(el("span", { className: "ruler name", aria: { hidden: "true" } }));
  ruler.style.width = px(width); ruler.textContent = text; ruler.classList.toggle("long", isLong(text));
  const n = Math.max(1, Math.round(ruler.offsetHeight / line)); ruler.textContent = ""; known.set(key, n); return n;
}

/** The large card. `foot` holds its buttons. */
export function big(q, { w = 320, h = 500, foot = [], tag = "article", wide = false, title = "h1" } = {}) {
  const card = el(tag, { className: `card big${wide ? " wide" : ""}`, data: { quest: q.id }, css: { width: px(w), height: px(h) } }, el("span", { className: "stock" }));
  const facts = el("p", { className: "facts" }, ...[dayText(q), SIZES[q.difficulty], label(group(q)), q.reward_xp && `${q.reward_xp} XP`].filter(Boolean).map((t) => el("span", { textContent: t })));
  const words = el("div", { className: "words" }, el(title, { className: `name${q.name.length > 60 ? " long" : q.name.length > 34 ? " mid" : ""}`, textContent: q.name }), q.description ? el("p", { className: "about" }, ...rich(q.description)) : null, facts);
  const panel = el("div", { className: "panel" }, words, foot.length ? el("div", { className: "foot" }, ...foot) : null);
  card.append(panel);
  card.finishPrint = () => { // needs to be on the page, so the text can say how much room is left
    // The facts stay on one line if that only takes a little less room between them.
    facts.classList.remove("close"); if (facts.offsetHeight > 30 * (parseFloat(getComputedStyle(facts).fontSize) / 15)) { facts.classList.add("close"); if (facts.offsetHeight > 30 * (parseFloat(getComputedStyle(facts).fontSize) / 15)) facts.classList.remove("close"); }
    const inset = 13, artW = wide ? Math.round(w * 0.3) : w - inset * 2;
    if (wide) { panel.style.left = px(inset + artW); panel.style.width = px(w - inset * 2 - artW); }
    if (wide) { h = Math.max(h, panel.offsetHeight + inset * 2); card.style.height = px(h); }
    const room = wide ? h - inset * 2 : Math.max(84, h - inset * 2 - panel.offsetHeight);
    card.querySelector(".foil")?.remove(); card.querySelector(".ink")?.remove();
    const holder = document.createDocumentFragment(), fake = { dataset: card.dataset, append: (x) => holder.append(x) };
    print(fake, q, w, h, { x: inset, y: inset, w: artW, h: room }, inset, 0, true);
    card.insertBefore(holder, panel);
  };
  return card;
}

const pictures = new Map();
const picture = (n) => { if (!pictures.has(n)) { const i = new Image(); i.src = new URL(`../art/arcana/${String(n).padStart(2, "0")}.webp`, import.meta.url).href; pictures.set(n, i.decode().then(() => i)); } return pictures.get(n); };

/** Loads one of the 22 cards in advance, so nothing waits for it when it turns over. */
export const ready = (n) => picture(n).then(prepare);

/** One of the 22 cards. how: "easy" (bronze), "medium" (silver) or "hard" (gold) when it's reached, "print" when it's next: then `metal` says what it will be. */
export function arcanum(n, { w, h = w * 1.75, how = "easy", rot = 0, seed = n * 1.7 + 1, metal = { easy: 1, medium: 2 }[how] ?? 3 }) {
  const c = el("canvas", { className: "foil" }), e = edge(w);
  metalOn(c, () => picture(n), { w: w - 2 * e, h: h - 2 * e, rot, seed, metal, mode: { easy: 1, medium: 2, hard: 3, print: 4 }[how] });
  c.style.inset = px(e); c.style.width = px(w - 2 * e); c.style.height = px(h - 2 * e);
  return el("span", { className: `arcanum ${how}`, data: { metal }, css: { width: px(w), height: px(h) }, title: "" }, c);
}
const edge = (w) => (w > 140 ? 7 : w > 90 ? 5 : 3);
export const arcanumName = (step) => ARCANA[step % 22];
export const how = (q) => ["", "easy", "medium", "hard"][q.difficulty];

/** The back of a card. Its rosettes are in the metal of the quest on the other side. */
export function cardBack(w, h, rot = 0, metal = 3) {
  const c = el("canvas", { className: "foil" }); metalOn(c, () => back(w, h), { w, h, rot, seed: 5, metal });
  return el("span", { className: "arcanum back", data: { metal }, css: { width: px(w), height: px(h) } }, c);
}
export { px, says };
