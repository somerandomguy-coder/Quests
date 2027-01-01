// Today: a card in the middle and the hand below it. On the left lies what comes next, and a click deals it into the hand.
// On the right lies what was won today, and the seal of the next level. A card can be dragged between all four places.
import * as Q from "../shared/quests.js";
import { motion } from "../shared/motion.js";
import { el, small, big, arcanum, arcanumName, cardBack, how, px, textHeight, learn, needs, rehearsing, metalOn } from "./card.js";
import { seal as sealPlate } from "./plates.js";
import { run, wake } from "./foil.js";
import { shuffle, turnNext } from "./move.js";
import { play } from "./sound.js";
import { board, ui, stepOf, mission, current, finishedToday, feet, button, redraw, plan, changed, aheadOf } from "./app.js";
import { nextHint } from "./legend/data.js";
import { openForm } from "./form.js";
import { openAsk } from "./arrive.js";

const slot = (card, { x, y, rot = 0, cls = "", tag = "div" } = {}) => { const s = el(tag, { className: `slot ${cls}`, data: { rot } }, card); if (x !== undefined) { s.style.left = px(x); s.style.top = px(y); } if (rot) s.style.transform = `rotate(${rot}deg)`; return s; };
/** Where the messages lie: under what was won. */
const mark = (name, at) => { if (!rehearsing()) document.documentElement.style.setProperty(name, at); };
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const drag = (card) => { card.dataset.drag = ""; return card; };
const write = (cls) => el("button", { type: "button", className: cls, textContent: "Write a quest", onclick: () => openForm() });

export function today(main) {
  const q = current(), W = main.clientWidth || innerWidth, H = innerHeight - main.getBoundingClientRect().top - scrollY, k = ui.k, s = ui.s, t = 1 + (k - 1) * 0.42;
  // `low`: there's no room for two tall sides, so they fold up. `narrow`: and what comes next lies under the hand.
  const hand = mission().filter((m) => m !== q), low = W < 790 || H < 610, narrow = W < 790, gap = 14 * s;
  // The hand first: every name has to be readable on the part that shows.
  let cw = (low ? 144 : 154) * s; const margin = low ? 12 : 34 * s, room = Math.min(W - margin * 2, 1000 * s * 1.12);
  const perRow = low ? Math.max(2, Math.floor((room - cw) / ((narrow ? 120 : 112) * s)) + 1) : ranks(), rows = [];
  // In half a screen a hand of eight would show a word per card. There's height instead, so it's held in two ranks.
  function ranks() { const fit = Math.floor((room - cw) / (118 * s)) + 1; if (H < 850 || hand.length <= fit) return Math.max(hand.length, 1); const n = Math.ceil(hand.length / Math.ceil(hand.length / fit)); cw = Math.min(190 * s, (room - (n - 1) * 10 * s) / n); return n; }
  for (let i = 0; i < hand.length; i += perRow) rows.push(hand.slice(i, i + perRow));
  const held = rows.map((r) => { const step = r.length > 1 ? Math.min(cw + 10 * s, (room - cw) / (Math.max(r.length, low && rows.length > 1 ? perRow : 1) - 1)) : 0, see = r.map((m, i) => (i < r.length - 1 && step ? Math.min(cw, step) : cw));
    if (step && step < cw) share(see, r.map((m) => needs(m.name)), step * (r.length - 1));
    return { r, see, text: Math.max(...r.map((m, i) => textHeight(m.name, see[i], 99, see[i] < cw))), at: r.map((m, i) => (step >= cw ? step * i : see.slice(0, i).reduce((a, b) => a + b, 0))) }; });
  const bow = low ? 0 : 1.5 * s, handH = held.reduce((n, p) => n + p.text + 12 * s, 0) + (low ? 0 : 16 * s) + (hand.length ? 10 : 0);
  main.replaceChildren(); main.classList.toggle("low", low);

  const pw = 104, side = low ? pw + 14 : 0, w = low ? Math.min(W - margin * 2 - side, 640) : Math.round(320 * k), h = low ? 236 : Math.round(Math.max(420, Math.min(500 * k, H - handH - 34))); // whole pixels: the copy that flies to the pile then shares its metal
  // Height that's left shows more of the hand first, then it's shared above and below the card.
  const left = low ? 0 : Math.max(0, H - handH - 8 - h - gap), art = hand.length ? Math.min(left, 130 * s) : 0, y0 = 8 + (left - art) * 0.45, x = narrow ? (W - w - side) / 2 : (W - w) / 2;
  const middle = el("section", { className: `middle${q ? "" : " free"}`, data: { drop: "middle" }, aria: { label: "Do this now" }, css: { left: px(x), top: px(y0), width: px(w), height: px(h) } });
  main.append(middle); let real = h;
  if (q) { const card = drag(big(q, { w, h, wide: low, foot: feet(q, true) })); middle.append(slot(card)); card.finishPrint(); real = card.offsetHeight; middle.style.height = px(real); }
  else if (board.later.length) middle.append(resting(w, h, low)); else if (!finishedToday().length) { middle.remove(); return calm(main, W, H); } else middle.append(allDone(w, h, low));
  main.style.setProperty("--mx", px(x + w / 2));
  const mid = y0 + real, out = (W - w) / 2, edge = low ? 12 : W < 1080 ? 13 : 22, full = out - edge * 2;

  let top = low ? Math.max(mid + gap, 8 + pw * 1.75 + 76) : Math.max(mid + gap, H - handH - art); const handTop = top;
  const list = el("ol", { className: "hand", aria: { label: "Your hand: the other quests for today" } }), ground = el("div", { className: "ground", data: { drop: "hand" }, css: { top: px(top - 6) } });
  for (const p of held) { const front = p === held.at(-1);
    const width = p.at.at(-1) + cw, x1 = low && held.length > 1 ? margin : (W - width) / 2, half = (p.r.length - 1) / 2;
    p.r.forEach((m, i) => { const d = i - half, rot = low ? 0 : +(d * 1.15).toFixed(2); list.append(slot(drag(small(m, { w: cw, h: low ? p.text + 90 * s : Math.max(p.text + 128 * s, front ? H - top + 38 : 0), see: p.see[i], rot })), { x: x1 + p.at[i], y: top + d * d * bow, rot, tag: "li" })); });
    top += p.text + 12 * s;
  }
  if (!hand.length && q) list.append(el("li", { className: "none", css: { top: px(Math.min(top + 14, H - 50)) }, textContent: board.later.length ? "Your hand is empty. Take a card from the left if you want another one." : "That's the last card in your hand." }));

  const tall = Math.min(real, handTop - y0 - 8), handEnd = narrow ? Math.max(top + 90 * s, mid) + 6 : H;
  if (narrow) { won(main, { x: x + w + 14, y: 8, w: pw, h: real }, "small"); top = handEnd + 8; top += coming(main, { x: margin, y: top, w: W - margin * 2, h: 0 }, "shelf", t) + 20; }
  else if (low) { won(main, { x: W - out + edge, y: 8, w: full, h: real }, "small"); coming(main, { x: edge, y: 8, w: full, h: real }, "one", t); }
  else { const lw = Math.min(full, 476 * s), rw = lw; coming(main, { x: (out - lw) / 2, y: y0, w: lw, h: tall }, "column", t); won(main, { x: W - out + (out - rw) / 2, y: y0, w: rw, h: tall }, "large"); }
  main.append(ground, list); ground.style.height = px(Math.max(40, handEnd - handTop));
  main.style.height = px(Math.max(H, top + (low ? 6 : 10)));
}
/** Everyone gets the same, but whoever needs more gets it from the others. The last one isn't covered, so it has no say. */
function share(see, need, total) {
  let open = see.slice(0, -1).map((_, i) => i), left = total;
  for (;;) { const even = left / open.length, more = open.filter((i) => need[i] > even); if (!more.length || more.length === open.length) { for (const i of open) see[i] = even; return; } for (const i of more) { const n = Math.min(need[i], even * 1.3); see[i] = n; left -= n; } open = open.filter((i) => !more.includes(i)); }
}

// ---------- Left: what comes next ----------
let seenTo = 0; // how many of the cards on the left the next turn of the deck goes past
/** The next quests lie in columns, as in patience. What doesn't fit stays in a small deck, and a click on it turns over the next few. */
function coming(main, { x, y, w, h }, shape, t) {
  const s = ui.s, later = board.later, head = (shape === "one" ? 30 : 64) * t, foot = (shape === "one" ? 42 : 54) * t;
  const box = el("section", { className: `coming ${shape}`, data: { drop: "later", say: "Not today" }, aria: { label: "Up next" }, css: { left: px(x), top: px(y), width: px(w) } }); if (h) box.style.height = px(h);
  main.append(box);
  if (!later.length) { box.append(el("header", {}, el("h2", { textContent: "Up next" })), el("div", { className: "nothing" }, el("p", { textContent: current() ? "Nothing else is waiting. You have it all in your hand." : "Nothing is waiting." }), current() ? write("line") : null)); return box.offsetHeight; }
  const gap = 12 * s, n = shape === "column" ? Math.max(1, Math.min(2, Math.floor((w + gap) / (148 * s + gap)))) : shape === "shelf" ? Math.max(2, Math.floor((w + gap) / (150 * s + gap))) : 1, cw = Math.floor(Math.min(232 * s, (w - (n - 1) * gap) / n)), lines = shape === "one" ? 4 : 3, full = Math.round(cw * (shape === "column" ? 1.15 : 1));
  learn(later.map((q) => q.name), [cw]); const tall = (q) => Math.round(textHeight(q.name, cw, lines));
  const from = (ui.turn %= later.length) || 0, order = [...later.slice(from), ...later.slice(0, from)], space = h - head - foot, cols = Array.from({ length: n }, () => ({ h: 0, cards: [] })); let shown = 0;
  for (const q of order) { const c = cols.reduce((a, b) => (b.h < a.h ? b : a)), add = tall(q); if (shape === "column" ? shown && c.h + add + 44 * s > space : shape === "one" ? shown : shown >= n) break; c.cards.push(q); c.h += add; shown++; }
  const rest = later.length - shown; seenTo = from + shown >= later.length ? 0 : from + shown;
  const stock = rest ? el("button", { type: "button", className: "stockpile", aria: { label: `${plural(rest, "more quest")}. Turn over the next ones` }, onclick: () => { ui.turn = seenTo; play("lift"); redraw(); } }, shape === "one" ? null : pack(later, rest, 27 * t), el("span", { textContent: `${rest} more` })) : null;
  box.append(el("header", {}, el("h2", { textContent: shape === "one" ? "Next" : "Up next" }), shape === "one" ? stock : null, shape === "one" ? null : el("p", { textContent: shape === "shelf" ? "Click a card to take it into your hand today." : "Click one to do it today." })),
    el("div", { className: "cascade", css: { gap: px(gap), } }, ...cols.filter((c) => c.cards.length).map((c) => el("div", { className: "column", css: { width: px(cw) } }, ...c.cards.map((q, i) => { const last = i === c.cards.length - 1, text = tall(q), above = c.cards.slice(0, i).reduce((n, o) => n + tall(o), 0), end = shape === "column" ? Math.min(space, c.h - tall(c.cards.at(-1)) + full) - above : shape === "one" ? space : full;
      // A covered card is only a bit longer than what shows of it: metal that nobody sees costs as much to draw as any other. The last one is as tall as there is room for.
      const high = last ? Math.max(text + 4, Math.min(full, Math.floor(end / 12) * 12)) : Math.round(text + 18 + Math.max(0, textHeight(q.name, cw) - text)), e = slot(drag(small(q, { w: cw, h: high, lines })), { cls: "waits" }); e.style.height = px(last ? high : text); return e; })))),
    el("div", { className: "foot" }, el("button", { type: "button", className: "line choose", textContent: w < 300 ? "Pick for me" : "Pick one for me", data: { do: "pick" }, onclick: pick }), shape === "one" ? null : stock));
  return box.offsetHeight;
}
/** A small closed deck, as thick as it is full. */
function pack(list, n, w) {
  const h = w * 1.5, b = el("span", { className: "deck", css: { width: px(w), height: px(h) } });
  for (let i = Math.min(4, Math.ceil(n / 3)); i > 0; i--) b.append(el("span", { className: "under-card", data: { metal: list[Math.min(i, list.length - 1)].difficulty }, css: { transform: `translate(${-i * 1.5}px,${i * 1.8}px)` } }));
  b.append(cardBack(Math.round(w), Math.round(h), 0, list[0].difficulty)); return b;
}
let picking = false, last = null;
/** For when it's hard to decide: the cards on the left are shuffled, and the top one turns over in the middle. What was sent away today stays out of it. */
export async function pick() {
  if (picking || !board.later.length) return; picking = true;
  try {
    const may = [(q) => q.today !== "out" && q.id !== last, (q) => q.today !== "out", (q) => q.id !== last, () => true].map((f) => board.later.filter(f)).find((l) => l.length), q = may[Math.floor(Math.random() * may.length)]; last = q.id;
    if (motion.on) { aheadOf(q.id); const box = document.querySelector(".coming"), spot = await shuffle(box, board.later.map((l) => l.difficulty), q.difficulty, Math.min(132 * ui.s, box.offsetWidth * 0.62)); turnNext(q.id, { ...spot, metal: q.difficulty }); }
    await plan(q.id, "in", true);
    document.querySelector('.middle [data-do="finish"]')?.focus({ preventScroll: true });
  } finally { picking = false; }
}

// ---------- Right: what was won today ----------
const SPREAD = 4;
const many = (all) => (all.length > 1 ? `See all ${all.length}` : "See more");
function won(main, { x, y, w, h }, shape) {
  const all = finishedToday(), s = ui.s, t = 1 + (ui.k - 1) * 0.42, xp = all.reduce((n, q) => n + q.reward_xp, 0), tiny = shape === "small", wide = w >= 310 && !tiny, open = tiny ? !!ui.spread && (all.length > 0 || changed()) : all.length > 1 && (ui.spread ?? w >= 480);
  const box = el("section", { className: `pile ${shape}${open ? " open" : ""}${wide ? " wide" : ""}`, data: { drop: "finish", say: "Done" }, aria: { label: "Won today" }, css: { left: px(x), top: px(y), width: px(w), height: px(h) } });
  const toggle = () => { ui.spread = !open; play("lift"); redraw(); };
  box.append(el("header", {}, el("h2", { textContent: tiny ? "Won" : "Won today" }), xp ? el("span", { className: "sum", textContent: `${xp} XP` }) : null));
  main.append(box);
  const mini = (q, cw, { rot = 0, cls = "", label: name } = {}) => { const n = stepOf(q.id), b = el("button", { type: "button", className: `turned leans ${cls}`, data: { quest: q.id }, aria: { label: name ?? `Finished: ${q.name}. ${arcanumName(n)[0]}` } }, arcanum(n % 22, { w: cw, how: how(q), rot })); if (ui.landing.has(q.id)) b.style.opacity = 0; return b; };
  const words = (q) => el("div", { className: "what" }, el("b", { textContent: q.name }), el("span", {}, `${q.reward_xp} XP`, q.can_undo ? button("undo", q.id, "Undo", "link") : null));
  const levelH = tiny ? 0 : (wide ? 132 : 216) * t, space = h - 46 * t - levelH - (tiny ? 0 : 76 * t), fan = wide && all.length <= SPREAD ? Math.round(Math.min(176 * s, (w - (all.length - 1) * 18) / all.length, (space - 92 * s) / 1.75)) : 0;
  const spread = el("button", { type: "button", className: "link spread", textContent: open ? "Stack them" : `Spread out all ${all.length}`, onclick: toggle });
  if (!all.length && !open) { const q = current(), cw = tiny ? Math.min(84, w * 0.7) : Math.min(150 * s, w * 0.62, (space - 70 * t) / 1.75);
    box.append(el("div", { className: "heap first", css: { width: px(cw), height: px(cw * 1.75) } }, slot(el("span", { className: "leans top" }, cardBack(Math.round(cw), Math.round(cw * 1.75), 0, q?.difficulty ?? 3)), { cls: "inpile" })), el("p", { className: "hint", textContent: tiny ? "Finish a quest to turn it over" : "Finish a quest, and its card turns over here." })); }
  else if (open && fan >= 96) { const cw = fan; box.append(el("ol", { className: "figures" }, ...all.map((q, i) => el("li", { css: { width: px(cw + (all.length < 4 ? 20 : 0)) } }, slot(mini(q, cw, { cls: i ? "" : "top" })), words(q))))); }
  else if (open) box.append(el("ol", { className: "rows", css: { maxHeight: px(tiny ? 99999 : space) } }, ...all.map((q, i) => el("li", {}, slot(mini(q, Math.round(44 * s), { cls: i ? "" : "top" })), words(q)))));
  else { const cw = tiny ? Math.min(84, w * 0.72) : Math.round(wide ? Math.min(176 * s, w * 0.45, space / 1.75) : Math.min(160 * s, w * 0.64, (space - 86 * s) / 1.75)), turns = [3.5, -4, 2, -2.5, 5], several = all.length > 1;
    const heap = el("div", { className: "heap", css: { width: px(cw), height: px(cw * 1.75) } }), shown = all.slice(0, 4).reverse();
    shown.forEach((q, i) => { const top = i === shown.length - 1, rot = top ? 0 : turns[(q.id.length + stepOf(q.id)) % 5], b = mini(q, cw, { rot, cls: top ? "top" : "", ...(several ? { label: `${all.length} cards won today. Spread them out` } : {}) }); if (several || tiny) { b.onclick = (e) => { e.stopPropagation(); toggle(); }; b.setAttribute("aria-expanded", false); if (!top) { b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); } } heap.append(slot(b, { rot, cls: "inpile" })); });
    if (wide) box.append(el("div", { className: "stacked" }, heap, el("div", {}, words(all[0]), several ? spread : null)));
    else box.append(heap, tiny ? null : words(all[0]));
  }
  if (all.length > 1 && !tiny && !spread.parentElement) box.append(spread);
  if (tiny && !open && (all.length || changed())) box.append(el("button", { type: "button", className: "link spread", textContent: changed() ? "Your card changed" : many(all), onclick: toggle }));
  if (tiny && open) { box.append(level(96, true), el("button", { type: "button", className: "line", textContent: "Close", onclick: toggle })); }
  if (tiny) { mark("--px", "0px"); return; }
  const next = level(wide ? 108 * t : 92 * t, wide); box.append(next);
  mark("--px", px(x + w / 2)); mark("--py", px(main.getBoundingClientRect().top + scrollY + y + next.offsetTop + next.offsetHeight + 8)); mark("--pw", px(Math.min(w, 420)));
}

// ---------- The seal of the next level: its rim fills with gold, and what's inside stays closed ----------
const NOTCHES = 24; let shown = null;
const progress = () => { const p = board.player; return Math.min(NOTCHES, Math.floor((p.xp / p.xp_full) * NOTCHES)); }, state = () => `${board.player.level}|${progress()}|${changed()}`;
/** When something has changed on the Hero page, a small card lies here face down instead. It waits as long as it likes, and it's the one way out of this side. */
function level(size, wide) {
  size = Math.round(size / 2) * 2;
  // While a card is still in the air, everything here stays as it was.
  if (ui.landing.size && !rehearsing() && shown && +shown.dataset.size === size && shown.classList.contains("wide") === wide) return shown;
  const p = board.player, n = progress(), hint = nextHint(p.level), props = { className: `level${wide ? " wide" : ""}`, data: { size, state: state() } }; let e;
  if (changed()) { const w = Math.round(size * 0.62); e = el("button", { type: "button", ...props, onclick: () => (location.hash = "hero") }, el("span", { className: "leans waiting" }, cardBack(w, Math.round(w * 1.56), 0, 3)), el("span", { className: "lines" }, el("b", { textContent: "Your card has changed." }), el("span", { textContent: `You're level ${p.level}.` }), el("span", { className: "go", textContent: "Turn it over" }))); }
  else { const c = el("canvas", { className: "foil" }); metalOn(c, () => sealPlate(size, n, NOTCHES), { w: size, h: size, seed: 4.2, metal: 3 }); if (c.foil) c.foil.lift = 0.14;
    e = el("div", props, el("span", { className: "seal leans", css: { width: px(size), height: px(size) } }, c), el("p", { className: "lines" }, el("b", { textContent: `Level ${p.level}` }), el("span", { textContent: `${p.xp_full - p.xp} XP to level ${p.level + 1}` }), hint ? el("span", { className: "shut", textContent: hint.text }) : null)); }
  if (!rehearsing()) shown = e; return e;
}
/** The card has landed: gold runs around the rim of the seal. */
export function landed() {
  const old = document.querySelector("main .level"); if (!old || ui.landing.size || old.dataset.state === state()) return;
  const fresh = level(+old.dataset.size, old.classList.contains("wide")); old.replaceWith(fresh); const f = fresh.querySelector("canvas").foil, start = performance.now(); if (!motion.on || !f) return wake();
  f.reveal = 0; f.from = [0.5, 1]; run((ms, now) => { const t = Math.min(1, (now - start) / 620); f.reveal = t * 1.12; wake(); if (t < 1) return true; f.reveal = 2; return false; });
}

// ---------- When the middle is empty ----------
/** Everything for today is done or sent away, but there's more on the left. */
function resting(w, h, low) {
  const n = finishedToday().length, cw = low ? 96 : Math.min(190 * ui.k, (h - 200 * ui.k) / 1.75);
  return el("div", { className: "rest" }, el("button", { type: "button", className: "closed leans", aria: { label: "Pick one for me" }, onclick: pick }, cardBack(Math.round(cw), Math.round(cw * 1.75), 0, 3)), el("div", {}, el("h1", { textContent: n ? "That's it for today." : "Nothing has to be done today." }), el("p", { textContent: "Everything else can wait. If you'd like one more, take it from the left, or turn this card over." })));
}
function allDone(w, h, low) {
  const all = finishedToday().slice(0, 7).reverse(), c = low ? 84 : Math.min(120 * ui.k, (h - 190 * ui.k) / 1.75), step = all.length > 1 ? Math.min(c * 0.5, (w - c - 10) / (all.length - 1)) : 0, fan = el("div", { className: "goldfan", css: { height: px(c * 1.75 + 20) } });
  all.forEach((q, i) => { const d = i - (all.length - 1) / 2, rot = d * 3.2, card = arcanum(stepOf(q.id) % 22, { w: c, how: how(q), rot }); fan.append(slot(el("span", { className: "leans" }, card), { x: w / 2 - c / 2 + d * step, y: 4 + d * d * 1.6, rot })); });
  return el("div", { className: "rest" }, low ? null : fan, el("div", {}, el("h1", { textContent: "That's the whole hand." }), el("p", { textContent: "Nothing else is waiting. Enjoy the rest of the day." }), write("main")));
}
/** No quests at all, and nothing won today. */
function calm(main, W, H) {
  const w = Math.min(620 * ui.k, W - 32), line = write("line"), box = el("section", { className: "calm", css: { left: px((W - w) / 2), width: px(w) } }, el("h1", { textContent: "Your hand is empty." }), el("p", { textContent: "Ask an AI that knows your plans, or write one yourself. New quests are dealt to you here." }), el("div", { className: "send" }, el("button", { type: "button", className: "main", textContent: "Get quests from an AI", onclick: openAsk }), line));
  main.append(box); const top = Math.max(16, (H - box.offsetHeight) * 0.36 - 10); box.style.top = px(top); main.style.height = px(Math.max(H, 0));
  mark("--px", px(W / 2)); mark("--py", px(main.getBoundingClientRect().top + scrollY + top + box.offsetHeight + 18)); mark("--pw", "320px");
}
