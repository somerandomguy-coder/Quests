// All quests: a medieval book that lies open on the card table. Left is what's still to do, in ink. Right is what's finished, with paint and metal.
import * as Q from "../../shared/quests.js";
import { motion } from "../../shared/motion.js";
import { el, px } from "../card.js";
import { run, wake, quietly, prepare as upload } from "../foil.js";
import { label } from "../signs.js";
import { board, ui, button, redraw } from "../app.js";
import { openForm } from "../form.js";
import { initial, letterOf, creature, warm, CREATURES, SHAPE } from "./paint.js";
import { measure, body, ahead, edges, shut } from "./body.js";

const GO = "cubic-bezier(.22,1,.36,1)", here = { side: "left", find: "", top: { left: 0, right: 0 }, was: new Map(), stacks: null, tall: new Map() };
const plain = (text) => text.toLocaleLowerCase().replaceAll("đ", "d").normalize("NFD").replace(/\p{M}/gu, "");
const big = () => 1 + (ui.k - 1) * .42; // how much larger text is in a large window
const MANY = 24; // more lines than this, and the book gets a field to find them
let watch = [], lines = new WeakMap(), rows = new Map(), count = {};

// ---------- Lines ----------

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }), DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }), MONTH = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
let days = {}; // asked once for each drawing: with hundreds of lines, asking every time takes longer than the rest
const dayOf = (q, year) => { if (!q.finished_on) return Q.dayText(q).replace(/^From (.)/, (_, c) => c.toUpperCase()); if (q.finished_on === days.today) return "Today"; if (q.finished_on === days.yesterday) return "Yesterday"; const d = new Date(`${q.finished_on}T00:00`); return (year && d.getFullYear() !== new Date().getFullYear() ? DATE : DAY).format(d); };
function line(q, { act = null, year = true, away = false } = {}) {
  const t = Q.tier(q), done = !!q.finished_on, pic = initial(q, t, Math.round(34 * big())); pic.painted = done && !waiting(q);
  const facts = away ? [Q.SIZES[q.difficulty], `Tier ${t}`, label(Q.group(q))] : [Q.SIZES[q.difficulty], dayOf(q, year), `Tier ${t}`, label(Q.group(q)), done ? "" : `${q.reward_xp}\u00a0XP`];
  const li = el("li", { className: `verse${away ? " away" : ""}` }), row = { li, pic, q, side: done || away ? "right" : "left", text: plain(`${q.name} ${facts.join(" ")}`), full: false };
  // Hundreds of lines open at once because most of them are only an empty ruled line until they come near
  row.fill = () => {
    if (row.full) return; row.full = true; li.style.minHeight = "";
    li.append(el("button", { type: "button", className: "go", data: { quest: q.id } }, pic.element, el("span", { className: "words" }, el("b", { textContent: q.name }), el("span", { className: "facts" }, ...facts.map((f) => el("span", { textContent: f }))))), ...(act ? [act] : []));
  };
  const n = (count[row.side] = (count[row.side] ?? 0) + 1); if (n <= 30) row.fill(); else if (here.tall.has(q.id)) li.style.minHeight = px(here.tall.get(q.id));
  lines.set(li, row); rows.set(q.id, row);
  return li;
}
const head = (text) => el("h3", { className: "rubric", textContent: text });
/** A card that's still in the air brings the paint with it. */
const waiting = (q) => ui.landing.has(q.id);

function openLines() {
  const open = Q.openQuests(board), groups = Q.groupBy(Q.sortBy(open, ui.sort), ui.group), name = (g) => (ui.group === "roadmap" ? label(g.title) : ui.group === "tier" ? `Tier ${g.title}` : g.title);
  if (!open.length) return [el("li", { className: "hush" }, el("p", { textContent: "Nothing left to do." }), el("button", { type: "button", className: "slip", textContent: "Write a quest", onclick: () => openForm() }))];
  return groups.flatMap((g) => [g.title && el("li", { className: "part" }, head(name(g))), ...g.quests.map((q) => line(q))]).filter(Boolean);
}
function finishedLines() {
  const { done, put_away } = board, month = (q) => MONTH.format(new Date(`${q.finished_on}T00:00`)), months = done.length > 12 && new Set(done.map(month)).size > 1, out = [];
  let now = "";
  for (const q of done) { if (months && month(q) !== now) out.push(el("li", { className: "part" }, head(now = month(q)))); out.push(line(q, { year: !months, act: q.can_undo ? button("undo", q.id, "Undo", "slip") : null })); }
  if (!done.length) out.push(el("li", { className: "hush" }, el("p", { textContent: "Finish a quest, and its first letter is painted here." })));
  if (put_away.length) out.push(el("li", { className: "part" }, head("Put away")), ...put_away.map((q) => line(q, { away: true, act: button("bring-back", q.id, "Bring back", "slip") })));
  return out;
}

// ---------- The two pages ----------

const pick = (name, text, options, value, set) => { const s = el("select", { id: `pick-${name}`, data: { pick: name }, onchange: (e) => { set(e.target.value); here.top.left = 0; redraw(); } }, ...Object.entries(options).map(([v, t]) => el("option", { value: v, textContent: t, selected: v === value }))); return el("span", { className: `pick ${value}` }, el("label", { textContent: text, htmlFor: s.id }), s); };
function turnTo(side, focus = false) { if (here.side === side) return; here.side = side; const t = document.querySelector("main.all .tome"); if (!t) return; t.dataset.side = side; if (focus) t.querySelector(`.leaf.${side} .turn`)?.focus({ preventScroll: true }); wake(); if (motion.on) { const end = performance.now() + 420; run((ms, now) => { wake(); return now < end; }); } }
const turner = (to, text) => el("button", { type: "button", className: "slip turn", textContent: text, onclick: () => turnTo(to, true) });

function find() {
  const words = plain(here.find).split(/\s+/).filter(Boolean), n = { left: 0, right: 0 };
  for (const { li, text, side } of rows.values()) { li.hidden = !words.every((w) => text.includes(w)); if (!li.hidden) n[side]++; }
  for (const list of document.querySelectorAll("main.all .lines")) { let part = null, some = false; for (const li of list.children) { if (li.classList.contains("part")) { if (part) part.hidden = !some; part = li; some = false; } else some ||= !li.hidden; } if (part) part.hidden = !some; }
  document.querySelector("main.all .nowhere")?.toggleAttribute("hidden", n.left + n.right > 0 || !words.length);
  // With one page on the table, its button says what's on the other one
  for (const b of document.querySelectorAll("main.all .turn")) { b.dataset.all ??= b.textContent; const other = b.closest(".left") ? "right" : "left"; b.textContent = words.length ? `${n[other]} found in ${other === "left" ? "open" : "finished"}` : b.dataset.all; } wake();
}

/** Where the two pages are, and the pictures of the book around them. */
function book(W, H, stacks, s) {
  // In a narrow window the book is wider than the table, and you look at one page of it
  const one = W < 860, m = measure(one ? 2 * W - 28 : W, H, ...stacks, s), slim = one || W < 1000, out = Math.round((slim ? 15 : 24) * s), gut = Math.round((slim ? 25 : 34) * s), box = [[m.L + out, m.G - gut], [m.G + gut, m.R - out]];
  return { one, m, box, ruled: box.map(([a, b]) => [a - 7, a - 3, b + 7]) };
}
/** In quiet moments before it's opened: the cover, the creatures, and the first letters of both pages. */
export function prepare(soon, { W }) {
  const main = document.querySelector("#main"), pad = W < 780 ? 14 : 24, H = Math.max(330, innerHeight - main.offsetTop - 18), open = Q.openQuests(board), { m, ruled } = book(W - 2 * pad, H, [open.length, board.done.length], ui.s);
  soon(() => ahead(m, ruled)); soon(() => edges(m, ruled).forEach(upload)); warm(soon);
  const first = [...Q.sortBy(open, ui.sort), ...board.done.slice(0, 24)], seen = new Set();
  for (const q of first) { const t = Q.tier(q), key = `${q.name[0]} ${t} ${q.difficulty}`; if (!seen.has(key)) { seen.add(key); soon(async () => { const { plate } = await letterOf(q, t); if (q.finished_on) upload(plate); }); } }
}

export function draw(main) {
  const before = look(main), focused = document.activeElement?.closest?.(".go")?.dataset.quest, line = [...rows.values()].filter((r) => r.side === rows.get(focused)?.side).findIndex((r) => r.q.id === focused), W = main.clientWidth - parseFloat(getComputedStyle(main).paddingLeft) * 2, H = Math.max(330, innerHeight - main.getBoundingClientRect().top - scrollY - 18), s = ui.s;
  days = { today: Q.isoDay(0), yesterday: Q.isoDay(-1) }; main.classList.add("fits"); for (const w of watch) w.disconnect(); rows = new Map(); count = {};
  const { done, put_away } = board, open = Q.openQuests(board).length, total = open + done.length + put_away.length;
  // The stacks change thickness when you open the book again, not while you're reading it: painting a new cover takes a moment.
  const { one, m, box, ruled } = book(W, H, (here.stacks ??= [open, done.length]), s), cover = body(m, ruled);
  const search = total > MANY && el("input", { type: "search", className: "find", placeholder: "Find", value: here.find, spellcheck: false, title: "Press / to find a quest", oninput: (e) => { here.find = e.target.value; find(); } }); if (search) search.setAttribute("aria-label", "Find a quest"); else here.find = "";
  const page = (side, top, lines) => { const i = side === "left" ? 0 : 1, [a, b] = box[i]; return el("section", { className: `leaf ${side}`, css: { left: px(a), width: px(b - a), top: px(m.T + 12 * s), height: px(m.B - m.T - 18 * s) } }, top, el("ul", { className: "lines", tabIndex: -1 }, ...lines), el("div", { className: "foot" })); };
  const left = page("left", el("div", { className: "headline" }, el("h1", { textContent: `${open} open` }), one && turner("right", `${done.length} finished`), one && el("i", { className: "next" }), pick("sort", "Sort", Q.SORTS, ui.sort, (v) => (ui.sort = v)), pick("group", "Group", Q.GROUPS, ui.group, (v) => (ui.group = v))), openLines());
  const right = page("right", el("div", { className: "headline" }, el("h2", { textContent: `${done.length} finished` }), one && turner("left", `${open} open`), search), finishedLines());
  const tome = el("div", { className: `tome${one ? " one" : ""}`, data: { side: here.side }, css: { width: px(m.W), height: px(m.H), "--over": px(m.W - W) } }, ...cover, el("div", { className: "light", css: { inset: `${m.T}px ${m.W - m.R}px ${m.H - m.B}px ${m.L}px` } }, el("i")), left, right, el("p", { className: "nowhere", hidden: true, textContent: "No quest like that.", css: { left: px(box[1][0]), top: px(m.T + 70 * s) } }), el("div", { className: "between", ariaHidden: "true" }));
  tome.style.setProperty("--row", px(Math.round(44 * big()))); tome.addEventListener("keydown", keys); tome.addEventListener("focusin", (e) => { if (one) { const l = e.target.closest(".leaf"); if (l) turnTo(l.classList.contains("left") ? "left" : "right"); } });
  main.replaceChildren(el("div", { className: "opening", css: { height: px(H) } }, tome));
  rows.get(focused)?.fill();
  for (const [side, e] of [["left", left], ["right", right]]) { const l = e.querySelector(".lines"); l.scrollTop = here.top[side]; l.addEventListener("scroll", () => (here.top[side] = l.scrollTop), { passive: true }); }
  if (here.find) find();
  creatures(left, right, s);
  const near = new IntersectionObserver((seen) => { for (const e of seen) { const r = lines.get(e.target); if (e.isIntersecting) r.fill(); r.pic.near(e.isIntersecting); } }, { rootMargin: "60px" });
  watch = [near, ...[left, right].map((e) => new IntersectionObserver((seen, o) => { for (const { target, isIntersecting } of seen) if (isIntersecting) { lines.get(target).fill(); o.unobserve(target); } }, { root: e.querySelector(".lines"), rootMargin: "700px 0px" }))];
  for (const r of rows.values()) { near.observe(r.li); if (!r.full) watch[r.side === "left" ? 1 : 2].observe(r.li); }
  warm(quietly);
  if (before.find) { const f = tome.querySelector(".find"); f?.focus({ preventScroll: true }); f?.setSelectionRange(...before.find); }
  settle(before, tome, one);
  // The app gives focus back to the same quest. If that one just left for the other page, the line that took its place gets it, so you can keep going.
  const side = before.was.get(focused), next = side && rows.get(focused)?.side !== side && [...rows.values()].filter((r) => r.side === side).slice(0, line + 1).at(-1);
  if (next) queueMicrotask(() => { next.fill(); next.li.querySelector(".go").focus({ preventScroll: true }); });
  here.was = new Map([...rows].map(([id, r]) => [id, r.side]));
}
/** A finished card lands on its letter. With one page on the table, that's on the other page, so it lands on the button that goes there. */
export const landing = (id) => document.querySelector("main.all .tome.one .leaf.left .turn") ?? rows.get(id)?.pic.element;
export function leave() { for (const w of watch) w.disconnect(); watch = []; here.was = new Map(); here.stacks = null; rows = new Map(); shut(); }

/** One creature on each page: on the left in ink, for the quest on top. On the right painted, for the newest finished one. Big when the page is still empty. */
let newest = null;
function creatures(left, right, s) {
  const top = Q.sortBy(Q.openQuests(board), ui.sort)[0], last = board.done[0];
  for (const [page, size, painted] of [[left, top?.difficulty ?? 2, false], [right, last?.difficulty ?? 3, !!last]]) {
    page.classList.toggle("low", innerHeight < 560); const list = page.querySelector(".lines"), end = list.lastElementChild, room = list.clientHeight - (end ? end.offsetTop + end.offsetHeight : 0), foot = page.querySelector(".foot"), [w, h] = SHAPE[CREATURES[size]], most = Math.min(list.clientWidth * .66, 300 * s);
    const wide = room > 130 * s, tall = wide ? Math.min((most * h) / w, (room - 30 * s) * .8 + foot.clientHeight) : foot.clientHeight * .94, pic = creature(size, (tall * w) / h);
    pic.near(true); pic.painted = painted && !waiting(last); foot.append(pic.element); page.classList.toggle("full", room < 0); if (room > 8) list.append(el("li", { className: "ruled", ariaHidden: "true", css: { height: px(room - 2) } })); page.creature = pic;
  }
  newest = last?.id ?? null;
}

// ---------- Moving ----------

/** What was where, just before the page is drawn again. */
function look(main) {
  const f = document.activeElement, out = { at: new Map(), find: f?.classList.contains("find") ? [f.selectionStart, f.selectionEnd] : null, was: here.was, newest };
  if (main.querySelector(".tome")) for (const [id, { li, full }] of rows) if (full && li.offsetHeight) here.tall.set(id, li.offsetHeight);
  if (motion.on && main.querySelector(".tome")) for (const [id, { li }] of rows) { const r = li.getBoundingClientRect(), l = li.parentElement?.getBoundingClientRect(); if (l && r.height && r.bottom > l.top && r.top < l.bottom) out.at.set(id, r); }
  return out;
}
/** A quest that changed sides travels over the fold on its own strip of vellum. The others close the gap. */
function settle(before, tome, one) {
  const moved = [...rows].filter(([id]) => before.was.has(id) && before.was.get(id) !== rows.get(id).side);
  for (const [, { li, fill }] of moved) { fill(); const list = li.parentElement, y = li.offsetTop; if (!one && (y < list.scrollTop || y + li.offsetHeight > list.scrollTop + list.clientHeight)) list.scrollTop = Math.max(0, y - list.clientHeight / 2); }
  for (const [id, r] of moved) { const fresh = r.q.finished_on && before.newest !== id && newest === id; if (!r.q.finished_on) continue;
    const page = tome.querySelector(".leaf.right"), paint = () => { r.pic.flood(560); if (fresh) page.creature.flood(820); };
    if (waiting(r.q)) run(() => { if (waiting(r.q)) return true; paint(); return false; }); else if (motion.on && before.at.size) { r.pic.painted = false; r.pic.show(); if (fresh) { page.creature.painted = false; page.creature.show(); } setTimeout(paint, 260); } }
  if (!motion.on || !before.at.size) return;
  const over = tome.getBoundingClientRect(); let n = 0;
  for (const [id, { li, pic, side }] of rows) {
    const old = before.at.get(id); if (!old) continue;
    const r = li.getBoundingClientRect(), l = li.parentElement.getBoundingClientRect(), dx = old.left - r.left, dy = old.top - r.top; if (!r.height || Math.abs(dx) + Math.abs(dy) < 2) continue;
    if (before.was.get(id) === side) { if (r.top < l.bottom + 60 && r.bottom > l.top - 60) li.animate([{ transform: `translateY(${Math.max(-900, Math.min(900, dy))}px)` }, { transform: "none" }], { duration: 300, easing: GO, delay: Math.min(n++, 14) * 5, fill: "backwards" }); continue; }
    if (one) continue;
    pic.ready.then(() => {
      const ghost = li.cloneNode(true), from = li.querySelectorAll("canvas"); ghost.querySelectorAll("canvas").forEach((c, i) => { c.width = from[i].width; c.height = from[i].height; if (c.width) c.getContext("2d").drawImage(from[i], 0, 0); });
      for (const e of [ghost, ...ghost.querySelectorAll("*")]) { delete e.dataset.quest; delete e.dataset.do; delete e.dataset.id; e.tabIndex = -1; }
      ghost.classList.add("strip"); Object.assign(ghost.style, { left: px(r.left - over.left), top: px(r.top - over.top), width: px(r.width), height: px(r.height) }); tome.querySelector(".between").append(ghost); li.style.opacity = 0;
      const end = () => { ghost.remove(); li.style.opacity = ""; }, a = ghost.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: `translate(${dx * .5}px,${dy * .5 - 16}px)`, offset: .5 }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.45,.05,.25,1)" }); a.onfinish = a.oncancel = end;
    });
  }
  const end = performance.now() + 420; run((ms, now) => { wake(); return now < end; });
}

// ---------- Keyboard ----------

addEventListener("keydown", (e) => {
  if (e.key !== "/" || e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.("input, textarea, select") || document.querySelector("dialog[open]")) return;
  const f = document.querySelector("main.all .find"); if (f) { e.preventDefault(); f.focus({ preventScroll: true }); f.select(); }
});

function keys(e) {
  if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.target.closest("select")) return;
  const seen = (side) => [...rows.values()].filter((r) => r.side === side && !r.li.hidden), search = e.target.closest(".find"), side = e.target.closest(".left") ? "left" : "right", list = seen(side), i = list.findIndex((r) => r.li.contains(e.target));
  const to = { ArrowDown: list[i + 1], ArrowUp: i > 0 ? list[i - 1] : null, Home: list[0], End: list.at(-1), ArrowRight: side === "left" ? seen("right")[0] : null, ArrowLeft: side === "right" ? seen("left")[0] : null }[e.key];
  if (search && e.key === "Escape" && here.find) { search.value = here.find = ""; find(); return e.preventDefault(); }
  if (search && e.key !== "ArrowDown") return;
  if (!to) return; e.preventDefault(); to.fill(); to.li.querySelector(".go").focus();
}
