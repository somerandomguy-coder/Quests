// Quests as a hand of cards. This file holds what's showing and what can be done. today.js and views.js draw it, move.js moves it.
import { invoke } from "../shared/backend.js";
import * as Q from "../shared/quests.js";
import { motion } from "../shared/motion.js";
import { el, big, small, arcanum, arcanumName, cardBack, how, RANK, ready, rehearse, px } from "./card.js";
import { sign, draw as drawSign, svg, label, roman } from "./signs.js";
import { wake, quietly, prepare, roomFor, noCard } from "./foil.js";
import { relayout, startFrom, dealNext, place, dragCards, finishFlight, restNow, gild, settle, still, promote } from "./move.js";
import { sound, play } from "./sound.js";
import * as cards from "./views.js";
import { today, landed } from "./today.js";
import * as map from "./map/index.js";
import * as book from "./book/index.js";
import * as hero from "./hero/index.js";
import { waiting } from "./scenes/index.js";
import { musicButton } from "./music.js";
import { openForm } from "./form.js";
import { start, watchFolder, openAsk } from "./arrive.js";

const $ = (s) => document.querySelector(s);
const NAMES = { today: "Today", matrix: "Matrix", tiers: "Tiers", roadmap: "Roadmap", all: "All quests", hero: "Hero" };
export const view = () => (NAMES[location.hash.slice(1)] ? location.hash.slice(1) : "today");
/** What's chosen on screen. None of it is saved. */
export const ui = { current: null, sort: "best", group: "none", road: null, step: null, lap: null, landing: new Set(), notice: null, spread: null, turn: 0 };
/** `var` and not `let`: pages that this file imports may already look at it while they load, and then it's only empty. */
export var board = null;
let reshape = (b) => b;
/** A page has draw(main). It may also have leave(), and prepare(soon, { W, k }) to get ready in quiet moments before it's opened.
 *  For a finish while it's showing: finishing(quest) just before, landing(id) for the element the card lands on, and finished(quest, step) after it's drawn.
 *  On a page with `stays` no card flies: the finished one already lies in its place, and gets its gold there. Without a landing() the card flies to the message. */
const PAGES = { today: { draw: today, landing: () => $(".pile .top") }, matrix: { draw: cards.matrix }, tiers: { draw: cards.tiers }, roadmap: map, all: book, hero, start: { draw: start } };
let shown = null;
export const everyQuest = () => [...Q.openQuests(board), ...board.done, ...board.put_away];
export const findQuest = (id) => everyQuest().find((q) => q.id === id);

/** When a quest was finished, for sorting. Old ones only know their day. */
const when = (q) => `${q.finished_on} ${q.finished_at ?? ""}`, byTime = (a, b) => when(a).localeCompare(when(b));
/** Roads from the shared rules, with the finished steps in the order they were finished. */
export function roads() {
  return Q.roadmaps(board).map((r) => { const done = [...r.done].reverse().sort(byTime); return { ...r, done, steps: [...done, ...r.open] }; });
}
/** Which of the 22 cards a finished quest turned over. */
export const stepOf = (id) => { for (const r of roads()) { const i = r.steps.findIndex((q) => q.id === id); if (i >= 0) return i; } return 0; };
export const mission = () => board.mission;
export const current = () => mission().find((q) => q.id === ui.current) ?? mission()[0] ?? null;
export const finishedToday = () => board.done.filter((q) => q.finished_on === Q.isoDay(0)).sort((a, b) => byTime(b, a));

// ---------- Drawing ----------
function focusKey() { const a = document.activeElement; if (!a || a === document.body || a.closest("dialog")) return null; return { do: a.dataset.do, id: a.dataset.id, quest: a.dataset.quest, pick: a.dataset.pick, road: a.dataset.road, step: a.dataset.step }; }
function refocus(k) {
  if (!k || document.querySelector("dialog[open]")) return;
  const main = $("#main"), first = (s) => [...document.querySelectorAll(s)].find((e) => e.getClientRects().length);
  const e = (k.quest && first(`main button[data-quest="${CSS.escape(k.quest)}"]`)) || (k.pick && first(`[data-pick="${k.pick}"]`)) || (k.road && first(`[data-road="${CSS.escape(k.road)}"]`)) || (k.do && (first(`main [data-do="${k.do}"][data-id="${k.id}"]`) || first(`main [data-do="${k.do}"]`))) || (k.quest && first('main [data-do="finish"]'));
  if (e) e.focus({ preventScroll: true }); else if (k.quest || k.do) { main.tabIndex = -1; main.focus({ preventScroll: true }); }
}
/** How large the one large card is. It stands alone, so in half a screen it can use the height. */
export const largeScale = () => Math.max(1, Math.min(1.9, innerWidth / 680, innerHeight / 760));
/** How large everything is, or the cards of one page. */
const scaleOf = (v) => (v === "today" || v === "start" ? largeScale() : Math.max(1, Math.min(1.9, innerWidth / 1080, innerHeight / 760)));
/** Pages that turned out longer than the window. They get their scrollbar before they're drawn, so they know how wide they are. The others get none. */
const long = {};
export function draw(keepScroll = true) {
  const v = board.player ? view() : "start", k = focusKey(), y = scrollY;
  const s = scaleOf(), root = document.documentElement.style;
  ui.k = scaleOf(v); ui.s = 1 + (s - 1) * 0.66; root.setProperty("--t", 1 + (s - 1) * 0.42); root.setProperty("--k", ui.k); root.setProperty("--s", ui.s);
  document.body.dataset.view = v; document.title = NAMES[v] ? `${NAMES[v]} - Quests` : "Quests"; $("header").hidden = v === "start";
  for (const b of $("#nav").children) { const on = b.dataset.view === v; b.classList.toggle("on", on); on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); }
  const main = $("#main"); main.className = v; main.style.height = "";
  if (shown && shown !== v) PAGES[shown].leave?.();
  shown = v; root.overflowY = long[v] ? "scroll" : ""; PAGES[v].draw(main);
  const longer = document.documentElement.scrollHeight > innerHeight + 1;
  if (longer !== !!long[v]) { long[v] = longer; root.overflowY = longer ? "scroll" : ""; PAGES[v].draw(main); root.overflowY = ""; }
  notice(); refocus(k); if (v === "hero" && !hero.facedown) looked();
  if (keepScroll) scrollTo(0, y);
  if (v !== "start") { clearTimeout(quiet); if (readyKey() !== readyFor) round++; quiet = setTimeout(getReady, ui.landing.size ? 1800 : 300); }
}
// ---------- Getting ready ----------
// In quiet moments every page is drawn once out of sight, without its metal. That says which plates it needs, and those are made one by one.
// It gives way to every touch, and once all of it is done, nothing runs.
let quiet = 0, round = 0, readyFor = "";
const loaded = new Set(), painted = new Set();
const readyKey = () => [seen, view(), ui.current, innerWidth, innerHeight].join("|");
function getReady() {
  const now = readyKey(); if (now === readyFor) return;
  if (ui.landing.size) { quiet = setTimeout(getReady, 600); return; }
  readyFor = now; const mine = ++round, soon = (task) => quietly(() => (mine === round ? task() : null));
  const make = (notes) => { for (const n of notes) soon(async () => prepare(await n())); };
  // The finish comes first: the 1909 cards that today's quests will turn over, and the table as it will be then.
  const all = roads(), q = current(), load = (q) => { const n = (all.find((r) => r.key === Q.group(q))?.done.length ?? 0) % 22; if (!loaded.has(n)) { loaded.add(n); quietly(() => ready(n)); } };
  if (q) { load(q); soon(() => showFlight(q, soon)); }
  for (const other of [...mission(), ...board.later]) load(other);
  soon(() => roomFor(210 * largeScale(), 210 * 1.75 * largeScale()));
  if (view() !== "today") soon(() => make(outOfSight("today").notes));
  if (q) soon(() => make(outOfSight("today", guess(q), mission().find((m) => m !== q)?.id).notes));
  for (const v of ["matrix", "tiers"]) if (v !== view()) soon(() => { const { notes, box } = outOfSight(v); make(notes); show(v, box, soon); });
  for (const v of ["roadmap", "all", "hero"]) if (v !== view()) soon(() => { PAGES[v].prepare?.(soon, { W: innerWidth - (long[v] ? 12 : 0), k: scaleOf(v) }); });
  if (q) soon(() => showRoad(q, soon));
}
/** Draws a page where nobody sees it. Gives back the page, and notes of the metal it needs. */
function outOfSight(v, as = board, id = ui.current) {
  const real = board, was = [ui.current, ui.k], stage = el("main", { className: v }), box = el("div", { className: "rehearsal", css: { "--k": scaleOf(v) } }, stage);
  try {
    board = as; ui.current = id; ui.k = scaleOf(v); document.body.append(box);
    const draw = () => { stage.style.width = px(innerWidth - (long[v] ? 12 : 0)); stage.style.top = px($("#main").offsetTop - scrollY); return rehearse(() => PAGES[v].draw(stage)); };
    let notes = draw();
    if (v !== "today" && !long[v] && !stage.classList.contains("fits") && stage.getBoundingClientRect().bottom + scrollY > innerHeight + 1) { long[v] = true; notes = draw(); }
    return { notes, box };
  } finally { board = real; [ui.current, ui.k] = was; box.remove(); }
}
/** The first time it draws a new sort of shape, shadow or clip, the graphics card needs a moment too. So each page is also painted once for real, too faint to see:
 *  first the table, and then one card of each look at a time. */
function show(v, box, soon) {
  if (painted.has(v)) return;
  const looks = new Map();
  for (const c of box.querySelectorAll(".card")) { const look = `${c.className} ${c.dataset.tier} ${c.dataset.size}`, slot = c.closest(".slot"); if (looks.has(look)) slot.remove(); else { looks.set(look, slot); slot.style.visibility = "hidden"; } }
  for (const slot of [null, ...looks.values()]) paintOnce(box, slot, soon);
  soon(() => { painted.add(v); });
}
/** The same for a finish: the card in the air, the card it turns into, the light and the message. */
function showFlight(q, soon) {
  if (painted.has("flight")) return;
  const k = largeScale(), air = (deg, e) => el("div", { className: "carried", css: { transform: `translate(300px,300px) perspective(1100px) rotate(2deg) rotateY(${deg}deg) scale(.9)` } }, e);
  rehearse(() => {
    const card = big(q, { w: 320 * k, h: 500 * k, tag: "div", title: "h2", foot: stillFeet(q, true) }), slip = el("p", { className: "slip-copy" }, el("span", { className: "slot leans" }, arcanum(0, { w: 58 })), el("span", { className: "say", textContent: q.name }), el("span", { className: "line", textContent: "Undo" }));
    for (const e of [air(20, card), air(-20, arcanum(0, { w: 210 * k })), air(-20, cardBack(210 * k, 328 * k)), el("div", { className: "flash", data: { metal: 3 }, css: { transform: "translate(-10%,-10%) scale(.7)", opacity: .5, willChange: "transform, opacity" } }), slip]) paintOnce(el("div", { className: "rehearsal" }, e), null, soon);
  });
  soon(() => { painted.add("flight"); });
}
/** And for a finish on the map, where the cards lie in a row. */
function showRoad(q, soon) {
  const real = board; let row = null, notes = [];
  try { board = guess(q); notes = rehearse(() => { row = PAGES.roadmap.sample(q, innerWidth); }); } finally { board = real; }
  for (const n of notes) soon(async () => prepare(await n()));
  if (!painted.has("road")) { paintOnce(el("div", { className: "rehearsal" }, row), null, soon); soon(() => { painted.add("road"); }); }
}
function paintOnce(box, slot, soon) {
  if (noCard()) return;
  box.classList.add("faint"); box.inert = true; box.dataset.decor = ""; box.setAttribute("aria-hidden", "true");
  for (const e of box.querySelectorAll("[data-quest], [data-do], [id]")) { delete e.dataset.quest; delete e.dataset.do; e.removeAttribute("id"); }
  soon(() => { if (slot) slot.style.visibility = ""; document.body.append(box); return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => { box.remove(); if (slot) slot.style.visibility = "hidden"; done(); }))); });
}
/** A card is open, so it may be finished next. The others then lie differently, and that needs other plates. */
function expect(q) { const mine = ++round, v = view(); readyFor = ""; if (v === "roadmap") quietly(() => { if (mine === round) showRoad(q, (task) => quietly(() => (mine === round ? task() : null))); });
  if (v === "matrix" || v === "tiers") quietly(() => { if (mine === round) for (const n of outOfSight(v, guess(q)).notes) quietly(async () => { if (mine === round) prepare(await n()); }); }); }
/** Which open quests are for today. The same rules as in the backend: 5 easy, 3 medium and 1 hard, those dealt in by hand on top of that, and those sent away never. */
function share(open) {
  const key = (x) => [x.days_left !== null && x.days_left <= 0 ? 1 : 0, x.importance, x.urgency, x.difficulty], room = [5, 3, 1], mission = [], later = [];
  for (const o of open.sort((a, b) => { const x = key(a), y = key(b), i = x.findIndex((v, n) => v !== y[n]); return i < 0 ? b.created_at.localeCompare(a.created_at) : y[i] - x[i]; })) ((o.today ? o.today === "in" : room[o.difficulty - 1]-- > 0) ? mission : later).push(o);
  return { mission, later };
}
/** What the board will probably look like once this quest is finished. */
function guess(q) {
  const p = { ...board.player, xp: board.player.xp + q.reward_xp };
  if (p.xp >= p.xp_full) Object.assign(p, { level: p.level + 1, xp: p.xp - p.xp_full });
  return { ...board, player: p, ...share([...board.mission, ...board.later].filter((m) => m !== q)), done: [{ ...q, finished_on: Q.isoDay(0), finished_at: "9", can_undo: true }, ...board.done] };
}
/** Does something on the Hero page still lie face down? The Hero page knows, if it exports `facedown(board)`, a list. Until then it's any level won since it was last open. */
export function changed() { const { level } = board.player; return !!waiting(board) || (hero.facedown ? hero.facedown(board).length > 0 : level > +(board.kept["hero.level"] ?? 1)); }
async function looked() { const level = String(board.player.level); if (board.kept["hero.level"] === level) return; board.kept["hero.level"] = level; await invoke("keep", { key: "hero.level", value: level }); await load(); }
/** While the cards are shuffled it's already known which one comes up. So its table is made meanwhile, one plate for each frame. */
export async function aheadOf(id) {
  const { notes } = outOfSight("today", { ...board, ...share([...board.mission, ...board.later].map((o) => (o.id === id ? { ...o, today: "in" } : o))) }, id);
  for (const n of notes) { await new Promise(requestAnimationFrame); prepare(await n()); }
}
export const redraw = () => relayout(() => draw());
let seen = "";
async function load() { const fresh = await invoke("board"); seen = JSON.stringify(fresh); return reshape(fresh); }
/** Asks for the board again. Only if something changed, it's drawn, and quests that are new are dealt onto the table. */
export async function update() {
  const before = seen, old = new Set(everyQuest().map((q) => q.id)), fresh = await load(); if (seen === before) return;
  dealNext(Q.openQuests(fresh).filter((q) => !old.has(q.id)).map((q) => q.id));
  await relayout(() => { board = fresh; draw(); });
}
/** A short message. Good news leaves by itself, problems stay until they're hidden. */
export function tell(text, stay = false, short = "") { const m = (ui.notice = { text, short, news: true, hide: stay }); notice(); if (!stay) setTimeout(() => { if (ui.notice === m) { ui.notice = null; notice(); } }, 10_000); }
/** Runs a command, asks for the board again and draws it. A problem comes back as a sentence, and is shown. */
export async function act(name, args, after) {
  try { const r = await (reshape.run?.(name, args) ?? invoke(name, args)); await relayout(async () => { board = await load(); await after?.(r); draw(); }); return true; }
  catch (e) { ui.notice = { text: String(e?.message ?? e), hide: true }; notice(); return false; }
}

/** Where a message is shown. On Today there's room beside the large card. On the other pages it lies in the top bar, where it covers nothing:
 *  the switches give up their names for it, and if that's still too little room, it says it shortly. Only a long problem lies over the table. */
function notice() {
  const n = $("#notice"), m = ui.notice, today = view() === "today", tight = today && (innerWidth < 790 || innerHeight < 668), beside = today && !tight, news = m?.news ? " news" : "";
  document.body.classList.remove("says"); n.className = ""; n.title = ""; if (!m) return n.replaceChildren();
  let text = m.text, bar = false, high = 50;
  if (!beside) {
    document.body.classList.add("says");
    const nav = $("#nav").getBoundingClientRect(), tools = $(".tools").getBoundingClientRect(), row = tools.top < nav.bottom, left = (row ? nav.right : tools.right) + 6, w = (row ? tools.left : innerWidth - 4) - 6 - left, full = w >= 430 && m.text.length < 130;
    bar = full || !!m.short; if (bar) { text = full ? m.text : m.short.replace(", ", ",\n"); if (!full) n.title = m.text; for (const [k, v] of [["left", left], ["width", w], ["height", (high = row ? 50 : 42)], ["top", tools.top + (tools.height - high) / 2]]) n.style.setProperty(`--at-${k}`, px(v)); } else document.body.classList.remove("says");
  }
  n.className = `shown${bar ? ` bar${scrollY > 8 ? " over" : ""}` : beside ? "" : " toast"}${news}`;
  const mini = !today && m.step !== undefined ? arcanum(m.step % 22, { w: bar ? Math.round(high * 0.57) : 58, how: how(m.quest) }) : null;
  if (mini && ui.landing.has(m.quest.id)) mini.style.opacity = 0;
  n.replaceChildren(...[mini && el("span", { className: "slot leans" }, mini), el("span", { className: "say", textContent: text }), m.undo && !(today && m.quest && !tight) && el("button", { type: "button", className: "line", textContent: "Undo", data: { do: "undo", id: m.id ?? "" }, onclick: m.undo }), m.hide && el("button", { type: "button", className: "line", textContent: "Hide", onclick: () => { ui.notice = null; notice(); } })].filter(Boolean)); wake();
}

// ---------- What you can do ----------
let lastFinish = 0;
export async function finish(id, from = null) {
  const q = findQuest(id), was = document.querySelector(`main [data-quest="${CSS.escape(id)}"]`), dialog = $("#detail"), open = dialog.open;
  const card = open ? dialog.querySelector(".card") : was, spot = from ?? (card ? place(card) : null);
  const step = roads().find((r) => r.key === Q.group(q))?.done.length ?? 0, now = performance.now(), quick = now - lastFinish < 1500; lastFinish = now;
  if (open) dialog.close();
  const page = PAGES[view()], stays = page.stays; page.finishing?.(q);
  if (motion.on && spot && !stays) ui.landing.add(id);
  const next = mission().filter((m) => m.id !== id);
  if (ui.current === id || !ui.current) ui.current = next[0]?.id ?? null;
  restNow(current()?.id === id ? next[0]?.id : current()?.id);
  const ok = await act("finish", { id }, (r) => {
    ui.step = null;
    ui.notice = { text: `${arcanumName(step)[0]}. ${arcanumName(step)[1]} ${r.xp}\u00a0XP.${r.levelled_up ? ` You reached level ${r.level}.` : ""}`, short: `${r.xp}\u00a0XP${r.levelled_up ? `, level ${r.level}` : ""}`, undo: () => undo(id), id, step, quest: q };
  });
  if (!ok) return ui.landing.delete(id);
  if (stays && motion.on) { const c = page.landing?.(id); if (c) gild(c, q.difficulty); page.finished?.(q, step); }
  if (!ui.landing.has(id)) return;
  const pile = page.landing?.(id) ?? $("#notice .arcanum"), box = pile?.getBoundingClientRect();
  const show = () => { ui.landing.delete(id); for (const e of document.querySelectorAll(".pile .top, #notice .arcanum")) e.style.opacity = ""; if (view() === "today") { document.querySelector(".pile .top") || draw(); landed(); } wake(); };
  if (!box?.width) return show();
  // The large card itself goes up, so nothing has to be drawn again. Its buttons are only there to look at now.
  const held = !from && card?.classList.contains("big") ? card : null; if (held) { delete held.dataset.quest; held.finishPrint = null; for (const b of held.querySelectorAll("button")) { delete b.dataset.do; b.onclick = null; b.tabIndex = -1; } }
  const front = held ?? (spot.w > 230 ? big(q, { w: spot.w, h: spot.h, wide: spot.w > spot.h, title: "h2", tag: "div", foot: stillFeet(q, view() === "today") }) : small(q, { w: spot.w, h: spot.h, tag: "div" }));
  finishFlight({ size: q.difficulty, front, behind: arcanum(step % 22, { w: 210 * ui.k, how: how(q) }), from: spot, to: { x: box.left + box.width / 2, y: box.top + box.height / 2, w: pile.offsetWidth, rot: 0 }, on: pile, scale: largeScale(), quick, landed: show });
}
export function undo(id) { ui.notice = null; ui.landing.delete(id); return act("undo", { id }, () => { ui.current = id; }); }
/** Deals a quest into today ("in") or sends it back to the left ("out"). `middle` puts it in the middle at once. Both only count for today. */
export function plan(id, choice, middle = false) {
  const q = findQuest(id), was = q.today, text = choice === "in" ? `In your hand today: ${q.name}` : `Not today: ${q.name}`;
  if (choice === "in") { if (middle) ui.current = id; else ui.current ??= current()?.id ?? null; } else if (current()?.id === id) { ui.current = mission().find((m) => m.id !== id)?.id ?? null; restNow(ui.current); }
  ui.turn = 0; play("land");
  return act("plan_today", { id, choice }, () => { ui.notice = { text, short: choice === "in" ? "In your hand" : "Not today", id, undo: () => { ui.notice = null; if (choice === "out") ui.current = id; act("plan_today", { id, choice: was }); } }; });
}
export const putAway = (id, away = true) => { const q = findQuest(id); $("#detail").close(); return act("put_away", { id, away }, () => { if (away && ui.current === id) ui.current = null; ui.notice = { text: away ? `Put away: ${q.name}` : `Back in the deck: ${q.name}`, short: away ? "Put away" : "Back in the deck", id, undo: () => { ui.notice = null; act("put_away", { id, away: !away }); } }; }); };
export async function change(id, changes, text, short = "Moved") {
  if (!changes) return false;
  const q = findQuest(id), old = Object.fromEntries(Object.keys(changes).map((k) => [k, q[k]])); play("land");
  return act("edit_quest", { id, changes }, () => { ui.notice = { text, short, id, undo: () => { ui.notice = null; act("edit_quest", { id, changes: old }); } }; });
}
export const bring = (id) => { ui.current = id; play("lift"); return redraw(); };
export const button = (what, id, text, cls = "line") => el("button", { type: "button", className: cls, textContent: text, data: { do: what, id }, onclick: (e) => { e.stopPropagation(); ({ finish: () => finish(id), undo: () => { $("#detail").close(); undo(id); }, "put-away": () => putAway(id), "not-today": () => plan(id, "out"), "bring-back": () => putAway(id, false), edit: () => { $("#detail").close(); openForm(findQuest(id)); } })[what](); } });
/** The buttons of a large card. On Today it can go back to the left, and putting it away for good is found under Edit. */
export const feet = (q, today = false) => [button("edit", q.id, "Edit", "plain"), button("finish", q.id, "Finish", "main"), today ? button("not-today", q.id, "Not today", "plain") : button("put-away", q.id, "Put away", "plain")];

/** The same buttons on a card that's only being carried: to look at, not to press. */
const stillFeet = (q, today) => feet(q, today).map((b) => { delete b.dataset.do; b.tabIndex = -1; return b; });

/** Any quest, from any view: its card, large, over the darkened table. */
export function openQuest(id) {
  const q = findQuest(id), d = $("#detail"), from = document.querySelector(`main [data-quest="${CSS.escape(id)}"]`), spot = from?.closest(".slot") ? place(from) : null;
  const close = el("button", { type: "button", className: "line close", textContent: "Close", onclick: () => d.close() }), k = largeScale(), wide = innerHeight < 640, w = Math.min(innerWidth - 32, wide ? 520 : 320 * k), h = wide ? 270 : Math.min(500 * k, innerHeight - 110);
  let body, card = null; d.style.setProperty("--k", k);
  if (q.finished_on) {
    const n = stepOf(id), [name, line] = arcanumName(n), aw = Math.min(250 * k, (innerHeight - 150) / 1.75, innerWidth * 0.36);
    body = el("div", { className: "opened done" }, el("span", { className: "slot leans" }, arcanum(n % 22, { w: aw, how: how(q) })), el("div", { className: "words" }, el("h2", { textContent: q.name }), el("p", { textContent: `${Q.dayText(q)}. ${label(Q.group(q))}, step ${n + 1}: ${name}.` }), el("p", { className: "say", textContent: line }), q.can_undo ? button("undo", id, "Undo") : null));
  } else {
    const away = board.put_away.some((p) => p.id === id);
    card = big(q, { w, h, wide, title: "h2", foot: away ? [button("edit", id, "Edit", "plain"), button("bring-back", id, "Bring back", "main")] : feet(q) });
    body = el("div", { className: "opened" }, el("div", { className: "slot" }, card));
  }
  d.replaceChildren(body, close); d.showModal(); card?.finishPrint();
  (d.querySelector('[data-do="finish"],[data-do="bring-back"],[data-do="undo"]') ?? close).focus({ preventScroll: true });
  if (motion.on && spot && card) { const to = place(card); card.parentElement.animate([{ transform: `translate(${spot.x - to.x}px,${spot.y - to.y}px) scale(${spot.w / to.w}) rotate(${spot.rot}deg)` }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.22,1,.36,1)" }); }
  play("lift"); wake(); if (card) expect(q);
}
$("#detail").addEventListener("close", () => { clearTimeout(quiet); quiet = setTimeout(getReady, ui.landing.size ? 1800 : 300); });
$("#detail").addEventListener("click", (e) => { if (!e.target.closest(".card, .opened.done > *, button")) $("#detail").close(); });

/** Another tier. On its way up, the card keeps its old metal until the new one has grown over it. */
async function rank(id, to) {
  const q = findQuest(id), t = Object.keys(Q.TIERS), find = () => $(`main [data-quest="${CSS.escape(id)}"]`), up = t.indexOf(to) < t.indexOf(Q.tier(q)), was = up && motion.on && find() ? still(find()) : null;
  const ok = await change(id, Q.toTier(q, to), `Now ${to}, ${RANK[to]}.`, `Now ${to}`), card = find(); if (ok && was && card) promote(card, was, q.difficulty, $(`.t-${to} .crest`)); return ok;
}
dragCards({
  copy(card) {
    const q = findQuest(card.dataset.quest);
    if (card.classList.contains("big")) return big(q, { w: card.offsetWidth, h: card.offsetHeight, wide: card.classList.contains("wide"), tag: "div", title: "h2", foot: stillFeet(q, true) });
    return small(q, { w: card.offsetWidth, h: Math.max(card.offsetHeight, 190), tag: "div" });
  },
  can(id, zone) { const { drop } = zone.dataset, waits = board.later.some((q) => q.id === id); return drop === "later" ? !waits : drop === "hand" ? waits : drop === "middle" ? current()?.id !== id : true; },
  async drop(id, zone, spot) {
    const q = findQuest(id), { tier, quadrant, drop } = zone.dataset;
    if (drop === "finish") { await finish(id, spot); return true; }
    startFrom(id, spot);
    if (drop === "later") return plan(id, "out");
    if (drop === "hand") return plan(id, "in");
    if (drop === "middle") { await (board.later.includes(q) ? plan(id, "in", true) : bring(id)); return true; }
    return tier ? rank(id, tier) : quadrant ? change(id, Q.toQuadrant(q, quadrant), `Moved to "${Q.QUADRANTS[quadrant].title}".`) : false;
  },
});

// ---------- Mouse and keyboard ----------
/** In a small window the won cards lie over the table. Escape or a click beside them closes them. */
const closeWon = () => { const open = !!$(".pile.small.open"); if (open) { ui.spread = false; redraw(); } return open; };
$("#main").addEventListener("click", (e) => {
  if (!e.target.closest(".pile") && closeWon()) return;
  const c = e.target.closest("[data-quest]"); if (!c || e.target.closest("a, [data-do]")) return;
  const id = c.dataset.quest;
  if (view() === "today" && c.classList.contains("small")) return board.later.some((q) => q.id === id) ? plan(id, "in") : bring(id);
  if (c.classList.contains("big")) return;
  openQuest(id);
});
addEventListener("keydown", (e) => {
  if (!board.player || document.querySelector("dialog[open]") || e.target.closest("input, textarea, select") || e.ctrlKey || e.altKey || e.metaKey) return;
  const id = e.target.closest?.("[data-quest]")?.dataset.quest, v = view(), arrow = e.key.startsWith("Arrow") && e.key.slice(5);
  if (e.shiftKey && arrow && id) {
    const q = Q.openQuests(board).find((o) => o.id === id); if (!q) return;
    if (v === "today" && (arrow === "Left" || arrow === "Right")) { const waits = board.later.includes(q); e.preventDefault(); if (waits === (arrow === "Right")) plan(id, waits ? "in" : "out"); }
    if (v === "tiers") { const t = Object.keys(Q.TIERS), to = t[t.indexOf(Q.tier(q)) + ({ Up: -1, Down: 1 }[arrow] ?? 0)]; e.preventDefault(); if (to) rank(id, to); }
    if (v === "matrix") { const important = arrow === "Up" || (arrow !== "Down" && Q.isImportant(q)), urgent = arrow === "Right" || (arrow !== "Left" && Q.isUrgent(q)), to = Object.keys(Q.QUADRANTS).find((x) => Q.QUADRANTS[x].important === important && Q.QUADRANTS[x].urgent === urgent); e.preventDefault(); change(id, Q.toQuadrant(q, to), `Moved to "${Q.QUADRANTS[to].title}".`); }
    return;
  }
  if (e.shiftKey) return;
  if (v === "today" && (arrow === "Left" || arrow === "Right") && mission().length > 1) { const m = mission(), i = m.findIndex((q) => q.id === current().id); e.preventDefault(); const onFinish = document.activeElement?.dataset.do === "finish"; bring(m[(i + (arrow === "Right" ? 1 : m.length - 1)) % m.length].id).then(() => { if (onFinish || id) $('main [data-do="finish"]')?.focus({ preventScroll: true }); }); }
  if (e.key === "Escape") closeWon();
  if (e.key === "n") { e.preventDefault(); openForm(); }
  if (e.key === "z" && ui.notice?.undo) ui.notice.undo();
});

$("#nav").append(...Object.entries(NAMES).map(([v, t]) => el("button", { type: "button", textContent: t, data: { view: v }, onclick: () => (location.hash = v) })));
$('[data-do="write"]').onclick = () => openForm(); $('[data-do="ask"]').onclick = openAsk;
/** The two switches: a small picture with a name. In a wide window the name is the whole sentence. */
const GLYPH = { motion: ["M8.5 5.5h9v13h-9z", "M5.5 8v8M2.5 10v4"], sound: ["M4 9.5h3.5L12 5.5v13l-4.5-4H4z", "M15 9.5c1.3 1.5 1.3 3.5 0 5M17.8 7c2.6 3 2.6 7 0 10"], off: "M3.5 20.5 20.5 3.5" };
function paintSwitch(id, name, on) {
  const b = $(`#${id}`), g = svg(24, 24, "glyph"), line = (d) => { const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d); g.append(p); }, text = `Turn ${on ? "off" : "on"} ${name}`;
  line(GLYPH[id][0]); line(on ? GLYPH[id][1] : GLYPH.off); b.replaceChildren(g, el("span", { textContent: text })); b.dataset.name = name[0].toUpperCase() + name.slice(1); b.dataset.on = on; b.setAttribute("aria-label", text); b.title = text;
}
const switches = () => { paintSwitch("motion", "movement", motion.on); paintSwitch("sound", "sound", sound.on); };
$("#motion").onclick = () => { motion.on = !motion.on; switches(); wake(); };
$("#sound").onclick = () => { sound.on = !sound.on; switches(); };
addEventListener("hashchange", () => { ui.notice = null; ui.step = ui.lap = null; if ($("#detail").open) $("#detail").close(); relayout(() => { draw(false); scrollTo(0, 0); }).then(() => settle($("#main"))); });
let sized = 0; addEventListener("resize", () => { cancelAnimationFrame(sized); sized = requestAnimationFrame(() => { ui.landing.clear(); draw(); wake(); }); });

switches(); $("#sound").after(musicButton());
board = await load();
await Promise.all([document.fonts.load("650 15px Brygada"), document.fonts.load("450 16px Brygada")]);
draw(false); wake(); watchFolder();
