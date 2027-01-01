// Draws the Matrix, the Tiers and the plain Roadmap. Today has its own file. Every card sits in a .slot, which holds its place and its turn; move.js animates the slot.
import * as Q from "../shared/quests.js";
import { el, small, arcanum, arcanumName, cardBack, how, px, textHeight, learn, metalOn, RANK } from "./card.js";
import { crest as crestPlate } from "./plates.js";
import { svg, draw as drawSign, sign, label, roman } from "./signs.js";
import { wake } from "./foil.js";
import { board, ui, roads, current, button, redraw, openQuest } from "./app.js";

const slot = (card, { x, y, rot = 0, cls = "", tag = "div" } = {}) => { const s = el(tag, { className: `slot ${cls}`, data: { rot } }, card); if (x !== undefined) { s.style.left = px(x); s.style.top = px(y); } if (rot) s.style.transform = `rotate(${rot}deg)`; return s; };
const icon = (group, h = 26) => { const { long, wide } = sign(group), w = long ? h * 0.46 : (h * wide) / 118, s = svg(w, h, "icon"); s.append(drawSign(group, `translate(${w / 2} ${h / 2}) scale(${long ? h / 186 : h / 140})`, long ? 2.1 : 1.7)); return s; };
const drag = (card) => { card.dataset.drag = ""; return card; };

// ---------- Matrix: four places on the cloth, each with its cards laid down like patience ----------
const four = (n) => Math.floor(n / 4) * 4; // fewer different widths means fewer names to measure
/** How many columns a part could have, and how wide their cards would be. */
function widths(count, inner) {
  const s = ui.s, gap = 10, most = Math.max(1, Math.min(count, Math.floor((inner + gap) / (130 * s + gap))));
  return Array.from({ length: most }, (_, i) => most - i).map((n) => [n, four(Math.min((n > 1 ? 180 : 240) * s, (inner - (n - 1) * gap) / n))]);
}
/** Deals cards into columns, always onto the shortest one. `art` is how much of the last card's picture shows, `lines` how long a name may be. */
function deal(list, inner, art, lines, from = 0) {
  const s = ui.s; let best = null;
  for (const [n, cw] of widths(list.length, inner)) { if (cw < from) continue;
    const cols = Array.from({ length: n }, () => ({ h: 0, cards: [] }));
    for (const q of list) { const c = cols.reduce((x, y) => (y.h < x.h ? y : x)), t = textHeight(q.name, cw, lines); c.cards.push([q, t, lines]); c.h += t + 1; }
    const h = Math.max(0, ...cols.map((c) => c.h)) + art * s; if (!best || h < best.h - 6) best = { h, cw, cols, art, lines };
  }
  return best ?? { h: 0, cols: [] };
}
const cascade = ({ cols, cw, art: pic }) => el("div", { className: "cascade" }, ...cols.map((c) => el("div", { className: "column", css: { width: px(cw) } }, ...c.cards.map(([q, t, lines], i) => { const art = pic + (c.extra ?? 0) / ui.s;
  const last = i === c.cards.length - 1, h = Math.round(Math.max(t + (last ? art : 66) * ui.s, last ? 0 : textHeight(q.name, cw) + 14)), x = slot(drag(small(q, { w: cw, h, lines }))); x.style.height = px(last ? h : t + 1); return x; }))));
// What to give up first when it gets full: the pictures, then the ends of long names, then the line under each title (the two arrows say the same).
const ROOMY = [[99, [104, 92, 80, 66, 52, 40]], [4, [66, 52, 40, 30]], [3, [66, 52, 40, 30]], [3, [52, 30], true], [2, [66, 52, 40, 30], true]].flatMap(([lines, arts, tight = false]) => arts.map((art) => [lines, art, tight]));
function matrix(main) {
  const W = main.clientWidth || innerWidth, narrow = W < 780, full = W - (narrow ? 28 : 48) - 22, pad = narrow ? 16 : 28, open = Q.openQuests(board), t = 1 + (ui.k - 1) * 0.42, room = innerHeight - main.getBoundingClientRect().top - scrollY - 6 - 22 * t - 12;
  const keys = ["plan", "do", "wait", "quick"], lists = keys.map((key) => open.filter((q) => Q.quadrant(q) === key)), splits = narrow ? [0.5] : [0.5, 0.53, 0.47, 0.56, 0.44, 0.59, 0.41, 0.62, 0.38, 0.65, 0.35];
  lists.forEach((l, i) => l.length && learn(l.map((q) => q.name), new Set(splits.flatMap((f) => widths(l.length, full * (i % 2 ? 1 - f : f) - pad).map(([, cw]) => cw)))));
  // The part with the most cards gets the most room: try the split and the size of everything until it fits.
  // If nothing does, the page scrolls: names of three lines at most, and pictures of a normal size.
  let pick = null, least = null;
  search: for (const [lines, art, tight] of ROOMY) for (const f of splits) {
    const head = (tight ? 46 : 72) * t, plans = lists.map((l, i) => deal(l, full * (i % 2 ? 1 - f : f) - pad, art, lines)), rows = [0, 2].map((i) => head + Math.max(60, plans[i].h, plans[i + 1].h)), all = rows[0] + rows[1];
    if (all <= room) { pick = { plans, rows, all, f, tight }; break search; }
    if (lines === 3 && art === 66 && (!least || all < least.all - 1)) least = { plans, rows, all, f };
  }
  pick ??= least;
  const spare = Math.max(0, room - pick.all) / 2;
  // With room to spare the cards are wider, in fewer columns, if everything still fits.
  if (pick !== least && !pick.tight) lists.forEach((l, i) => { const row = i - (i % 2), high = Math.max(60, pick.plans[row].h, pick.plans[row + 1].h) + spare, wider = l.length && pick.plans[i].cw < 150 * ui.s ? [pick.plans[i].art, 80, 66].map((art) => deal(l, full * (i % 2 ? 1 - pick.f : pick.f) - pad, art, 99, 150 * ui.s)).find((p) => p.cw && p.h < high - 8) : null; if (wider) pick.plans[i] = { ...wider, was: pick.plans[i].h }; });
  // A column with room to spare gives its names back in full, and then its last card stands at its full height.
  pick.plans.forEach(({ cols, cw, art }, i) => { const row = [i - (i % 2), i - (i % 2) + 1].map((k) => pick.plans[k].was ?? pick.plans[k].h), high = Math.max(60, ...row) + spare;
    for (const c of cols) { let slack = high - c.h - art * ui.s; for (const card of c.cards) { const more = textHeight(card[0].name, cw) - card[1]; if (more > 0 && more <= slack) { card[1] += more; card[2] = 99; slack -= more; } } c.extra = Math.max(0, Math.min(slack - 8, cw * 1.5 - art * ui.s - (c.cards.at(-1)?.[1] ?? 0))); } });
  const zones = keys.map((key, i) => { const { title, important, urgent } = Q.QUADRANTS[key];
    return el("section", { className: `zone q-${key}`, data: { quadrant: key }, aria: { label: title } }, el("h2", { textContent: title }), el("p", { textContent: `${important ? "Important" : "Less important"}, ${urgent ? "urgent" : "not urgent"}` }), lists[i].length ? cascade(pick.plans[i]) : el("p", { className: "none", textContent: "No cards here." })); });
  main.classList.toggle("fits", pick.all <= room); main.classList.toggle("tight", !!pick.tight);
  main.replaceChildren(el("div", { className: "axis up", aria: { hidden: "true" } }, el("span", { textContent: "More important" })), el("div", { className: "axis right", aria: { hidden: "true" } }, el("span", { textContent: "More urgent" })), el("div", { className: "cross", css: { gridTemplateColumns: `${pick.f}fr ${1 - pick.f}fr`, gridTemplateRows: pick.rows.map((r) => `minmax(${px(r + spare)}, auto)`).join(" ") } }, ...zones));
}

// ---------- Tiers: pockets sewn into the cloth. The more a quest matters, the more of its card is metal ----------
/** The head of a row: a medal with the letter on it, as large as the row allows. */
function crest(t, z, word) {
  z = Math.round(z / 2) * 2; const c = el("canvas", { className: "foil" }); metalOn(c, () => crestPlate(t, z), { w: z, h: z, seed: 3 + "SABCD".indexOf(t) * 1.3, metal: 3 }); if (c.foil) c.foil.lift = 0.3;
  return el("h2", {}, el("span", { className: "crest leans", css: { width: px(z), height: px(z) } }, c), el("b", { textContent: t }), word ? el("span", { className: "word", textContent: RANK[t] }) : null);
}
function tiers(main) {
  const W = main.clientWidth || innerWidth, s = ui.s, t1 = 1 + (ui.k - 1) * 0.42, narrow = W < 780, head = narrow ? 54 : 104 * t1, gap = 12, room = Math.min(1900, W - (narrow ? 28 : 48) - head) - 16, open = Q.openQuests(board);
  const most = Math.max(2, Math.floor((room + gap) / (138 * s + gap))), H = innerHeight - main.getBoundingClientRect().top - scrollY - 14;
  const sets = Object.keys(Q.TIERS).map((t) => { const list = open.filter((q) => Q.tier(q) === t), rows = Math.ceil(list.length / most) || 1, per = narrow ? most : Math.ceil(list.length / rows) || 1; return { t, list, per, cw: four(Math.min(172 * s, (room - (per - 1) * gap) / per)) }; });
  for (const { list, cw } of sets) if (list.length) learn(list.map((q) => q.name), [cw]);
  const filled = sets.filter((p) => p.list.length).length;
  // A full tier stands in its pocket in several ranks, the next one always in front. Long names are cut short only when it's crowded.
  const lay = ([lines, tight = false, bare = tight ? 42 : 48]) => { const lip = tight ? 10 : 15, over = lip + (tight ? 11 : 13), peek = (tight ? 2 : 5) * s, need = (tight ? 1 : 4) * s * filled, plan = sets.map(({ t, list, per, cw }) => { const ranks = []; for (let i = 0; i < list.length; i += per) { const part = list.slice(i, i + per); ranks.push({ part, text: Math.max(...part.map((q) => textHeight(q.name, cw, lines))) }); } return { t, cw, ranks }; });
    return { lines, tight, lip, peek, need, plan, bare, free: H - plan.reduce((n, p) => n + over + (p.ranks.length ? p.ranks.reduce((m, r) => m + r.text, 0) + peek * (p.ranks.length - 1) : bare * s), 0) }; };
  const { lines, tight, lip, peek, need, plan, bare, free } = [[99, false, 92], [99, false, 64], [99], [4], [3], [3, true], [2, true]].map(lay).find((l) => l.free >= l.need) ?? lay([3]);
  // What's left over goes to the pictures in front, the same amount in every pocket that holds cards.
  const art = Math.max(free < need ? 30 * s : need / Math.max(1, filled), Math.min(150 * s, free / Math.max(1, filled)));
  main.classList.toggle("fits", free >= need); main.classList.toggle("tight", tight);
  main.replaceChildren(...plan.map(({ t, cw, ranks }) => { const shows = ranks.map((r, i) => Math.floor(r.text + (i === ranks.length - 1 ? art : peek))), all = ranks.length ? shows.reduce((a, b) => a + b, 0) : bare * s, high = all + lip + 8, word = !narrow && high >= 78 * t1;
    return el("section", { className: `pocket t-${t}${ranks.length ? "" : " bare"}`, data: { tier: t }, css: { gridTemplateColumns: `${px(head)} 1fr` }, aria: { label: `Tier ${t}, ${RANK[t]}` } }, crest(t, Math.min(head - (narrow ? 6 : 14), high - 4 - (word ? 21 * t1 : 0), 92 * t1), word),
      el("div", { className: "rail", css: { height: px(high), "--lip": px(lip) } }, ranks.length ? null : el("p", { className: "none", textContent: "Drag a quest here" }), ...ranks.map(({ part }, i) => el("div", { className: "rank" }, ...part.map((q) => { const x = slot(drag(small(q, { w: cw, h: shows[i] + lip + 44 * s, lines }))); x.style.height = px(shows[i]); return x; }))))); }));
}

// ---------- Roadmap: the 22 cards from 1909, turned over one finished step at a time ----------
function roadmap(main) {
  const list = roads(), W = main.clientWidth || innerWidth, H = innerHeight - 60, road = list.find((r) => r.key === ui.road) ?? list.find((r) => current() && r.key === Q.group(current())) ?? list[0];
  if (!road) return main.replaceChildren(el("p", { className: "calm", textContent: "Finish or write a quest with a group, and its road starts here." }));
  const picker = el("div", { className: "roads", role: "group", aria: { label: "Roads" } }, ...list.map((r) => { const b = el("button", { type: "button", data: { road: r.key }, onclick: () => { ui.road = r.key; ui.step = ui.lap = null; redraw(); } }, icon(r.key, 26 * (1 + (ui.k - 1) * 0.42)), el("span", {}, el("b", { textContent: label(r.key) }), el("small", { textContent: `${r.done.length} of ${r.steps.length}` }))); b.setAttribute("aria-pressed", r === road); return b; }));
  main.replaceChildren(picker);
  const nextAt = road.next ? road.done.length : road.steps.length - 1, at = road.steps.findIndex((q) => q.id === ui.step), shownAt = at < 0 ? nextAt : at;
  const laps = Math.ceil(road.steps.length / 22), lap = Math.min(laps - 1, ui.lap ?? Math.floor(shownAt / 22)), narrow = W < 780, cols = narrow ? (W < 480 ? 6 : 8) : 11, gap = narrow ? 8 : 9 * ui.s;
  const rowsN = Math.ceil(22 / cols), free = H - picker.offsetHeight - (laps > 1 ? 46 : 0) - 40, cw = Math.min((Math.min(W - 48, 2000) - gap * (cols - 1)) / cols, narrow ? 90 : (free * 0.51 - gap) / rowsN / 1.75), ch = cw * 1.75;
  const feature = el("section", { className: "feature" });
  const show = (i) => { const q = road.steps[i], [name, line] = arcanumName(i), state = q.finished_on ? "done" : i === nextAt ? "next" : "ahead", fw = narrow ? Math.min(132, W * 0.26) : Math.max(120, Math.min(420, (free - rowsN * (ch + gap)) / 1.75));
    const pic = state === "ahead" ? cardBack(fw, fw * 1.75, 0, q.difficulty) : arcanum(i % 22, { w: fw, how: state === "done" ? how(q) : "print", metal: q.difficulty }), later = road.steps.slice(i + 1).filter((x) => !x.finished_on).slice(0, narrow ? 2 : 3);
    feature.replaceChildren(el("div", { className: `leans pic ${state}` }, pic), el("div", { className: "words" }, el("p", { className: "which", textContent: state === "next" ? `Next step, ${i + 1} of ${road.steps.length}` : `Step ${i + 1} of ${road.steps.length}` }), el("h1", { className: q.name.length > 50 ? "long" : "", textContent: q.name }), el("p", { textContent: state === "ahead" ? "Its card is still face down." : `${name}. ${line}` }), el("p", { className: "quietly", textContent: `${Q.dayText(q)}, ${Q.SIZES[q.difficulty].toLowerCase()}` }),
      el("div", { className: "row" }, state === "done" ? (q.can_undo ? button("undo", q.id, "Undo") : null) : button("finish", q.id, "Finish", "main"), el("button", { type: "button", className: "line", textContent: "Open", onclick: () => openQuest(q.id) })),
      later.length && !narrow ? el("p", { className: "then" }, el("span", { textContent: "After that: " }), later.map((x) => x.name).join("; ") + ".") : null)); ui.step = q.id; wake(); };
  const spots = Array.from({ length: 22 }, (_, n) => { const i = lap * 22 + n, q = road.steps[i]; if (!q) return el("li", { className: "ahead-spot", css: { width: px(cw), height: px(ch) }, data: { decor: "" }, textContent: roman(n) });
    const state = q.finished_on ? "done" : i === nextAt ? "next" : "ahead", b = el("button", { type: "button", className: `turned leans ${state}`, data: { quest: q.id, step: i }, aria: { label: `Step ${i + 1}: ${q.name}. ${state === "done" ? arcanumName(i)[0] : state === "next" ? "Next" : "Ahead"}` } }, state === "ahead" ? cardBack(cw, ch, 0, q.difficulty) : arcanum(i % 22, { w: cw, how: state === "done" ? how(q) : "print", metal: q.difficulty }));
    b.onpointerenter = b.onfocus = () => { if (ui.step !== q.id) { show(i); for (const o of deal.querySelectorAll(".picked")) o.classList.remove("picked"); b.classList.add("picked"); } }; if (i === shownAt) b.classList.add("picked");
    return slot(b, { tag: "li" }); });
  const deal = el("ol", { className: "deal", css: { gridTemplateColumns: `repeat(${cols}, ${px(cw)})`, gap: px(gap) } }, ...spots);
  const rounds = laps > 1 ? el("div", { className: "laps", role: "group", aria: { label: "Rounds" } }, el("span", { textContent: "Round" }), ...Array.from({ length: laps }, (_, n) => { const b = el("button", { type: "button", textContent: n + 1, onclick: () => { ui.lap = n; ui.step = road.steps[Math.min(n * 22 + (n === Math.floor(nextAt / 22) ? nextAt % 22 : 0), road.steps.length - 1)].id; redraw(); } }); b.setAttribute("aria-label", `Round ${n + 1}`); b.setAttribute("aria-pressed", n === lap); return b; })) : null;
  main.replaceChildren(picker, feature, ...(rounds ? [rounds] : []), deal); show(shownAt);
}

export { matrix, tiers, roadmap };
