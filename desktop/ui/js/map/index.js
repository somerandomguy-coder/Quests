// Roadmap: a sheet of paper on the card table. Every group is a road on it, and finished quests have drawn the land.
// Pick a road, and its cards lie in a row along the bottom. Each card belongs to one place on the map.
import * as Q from "../../shared/quests.js";
import { motion } from "../../shared/motion.js";
import { board, ui, roads, view, findQuest, button, redraw, openQuest } from "../app.js";
import { el, small, arcanum, arcanumName, cardBack, how, px, textHeight } from "../card.js";
import { svg, sign, draw as drawSign, label } from "../signs.js";
import * as cards from "../views.js";
import { Table } from "./table.js";
import { lines, spread, beside } from "./names.js";
import { clamp } from "./ink.js";
import { quietly, noCard, moving } from "../foil.js";

const SET = 22, $ = (s) => page.querySelector(s);
const sheet = el("div", { className: "sheet", data: { decor: "" }, aria: { hidden: "true" } }), slip = el("div", { className: "slip", aria: { hidden: "true" }, hidden: true });
let page = null, table = null, opening = null, rushed = false, broken = false, listening = null;
let collection = false, held = false, pointed = null, near = null, flying = 0;
let frame = null, home = null, row = null, shownRoad = null, fresh = [], items = [];

// ---------- Getting the map ready ----------

let calm = 0; // until then the other pages don't get ready, because that can hold up the whole window for a moment
moving(() => !!page && (performance.now() < calm || (!!table && (table.tweens.length > 0 || !!table.work))));
let hurry = null;
/** Between two steps. In a hurry the steps go on until 7 ms are used up, and then the page gets its turn. */
let since = 0;
const idle = () => new Promise((r) => { if (!rushed) { hurry = r; quietly(() => { r(); return Promise.resolve(); }); } else if (performance.now() - since < 7) r(); else setTimeout(() => { since = performance.now(); r(); }, 0); });
/** Makes the map once. Until it's opened this only happens in quiet moments, and when it's opened first, it hurries. */
function start() {
  return (opening ??= (async () => {
    const canvas = el("canvas");
    sheet.append(canvas);
    const t = new Table(canvas);
    canvas.addEventListener("webglcontextlost", () => { broken = true; table = null; sheet.remove(); if (view() === "roadmap") draw(page); });
    await t.stage.ready(idle);
    const { wide, tall } = page ? frame : shape(innerWidth, Math.max(320, innerHeight - document.querySelector("#main").offsetTop));
    await t.begin(board, wide, tall, idle);
    table = t;
  })().catch((e) => { console.warn(e); broken = true; }));
}
let asked = false;
/** app.js calls this in a quiet moment. It goes on in the same queue, so it stops for every touch. */
export async function prepare(soon, { W }) {
  if (asked || page || noCard()) return; asked = true;
  await idle(); await start();
  if (!table || page) return;
  const H = Math.max(320, innerHeight - document.querySelector("#main").offsetTop);
  while (!page && !table.stage.paintSome(4)) await idle();
  await idle(); if (!page) table.rehearse(W, H);
}

// ---------- The page ----------

/** The country takes the shape of the window: half a screen is tall, a whole one is wide. */
function shape(W, H) {
  const a = (W - (W / H < 1.08 ? 210 : 430)) / (H - 110);
  return { wide: Math.max(0.9, a), tall: a < 1 ? 1.45 : a < 1.25 ? 1.3 : a < 1.5 ? 1.15 : 1 };
}
/** What's on screen, measured from the page's own corner. */
const measure = () => sizes(page.clientWidth, page.getBoundingClientRect().top + scrollY);
function sizes(W, top) {
  const H = Math.max(320, innerHeight - top), narrow = W < 780, m = narrow ? 8 : 18, above = W / H < 1.08;
  // In a tall window the names of the roads stand above the map, and the buttons above the cards.
  return { W, H, top, narrow, m, paper: [m, 4, W - m, H - m], low: H < 560, above, stack: narrow || above, ...shape(W, H), ceil: 40 };
}

/** For getting ready: the row of cards as it will lie once this quest is finished, with the two cards that turn over. */
export function sample(quest, W) {
  const road = roads().find((r) => r.key === Q.group(quest)), f = sizes(W, document.querySelector("#main").offsetTop), { node } = cardRow(road, f), [w, h] = ["width", "height"].map((k) => parseFloat(node.querySelector(".done .arcanum").style[k])), next = node.querySelector(".next .card");
  const turned = [small(quest, { w, h, tag: "div" }), next && cardBack(parseFloat(next.style.width), parseFloat(next.style.height), 0, road.next.difficulty)].filter(Boolean);
  for (const t of turned) { t.classList.add("turning"); t.style.transform = "perspective(900px) rotateY(40deg)"; node.querySelector(".slot").append(t); }
  return el("main", { className: `roadmap onmap onroad${f.stack ? " stack" : ""}${f.above ? " above" : ""}`, css: { width: px(W), height: px(f.H) } }, node);
}

export function draw(main) {
  if (!page) calm = performance.now() + 2000;
  page = main;
  const list = roads();
  listen();
  if (ui.road && !list.some((r) => r.key === ui.road)) ui.road = null;
  if (broken) return without(main);
  if (collection && list.length) return layOut(main);
  collection = false;
  const was = shownRoad, road = (shownRoad = list.find((r) => r.key === ui.road) ?? null);
  main.classList.add("onmap");
  main.classList.toggle("onroad", Boolean(road));
  const f = (frame = measure());
  main.style.height = px(f.H);
  row = road ? cardRow(road, f) : null;
  const index = el("div", { className: "index", role: "group", aria: { label: "Roads" } }, el("p", { className: "hint", textContent: "Pick a road" }), ...list.map((r) => roadName(r, road)));
  const acts = el("div", { className: "acts" },
    road ? el("button", { type: "button", className: "line", textContent: "Whole map", onclick: () => pick(null) }) : null,
    road ? el("button", { type: "button", className: "line", textContent: "Collection", data: { open: "collection" }, onclick: () => show(true) }) : null);
  const back = board.done.length && !road ? el("button", { type: "button", className: "line lift", textContent: f.narrow ? "The way I walked" : "Hold to see the way I walked", title: "Or hold Space" }) : null;
  if (back) holdButton(back);
  main.classList.toggle("stack", f.stack); main.classList.toggle("above", f.above);
  if (row && f.stack) acts.style.bottom = px(row.height - 50 + 24);
  const say = !list.length ? "Write a quest, and its road starts here." : road && !road.next ? "Every step on this road is done. The next quest you write for it goes here." : null;
  main.replaceChildren(sheet, ...(list.length ? [index] : []), ...(row ? [row.node] : []), el("div", { className: "names" }), slip, el("div", { className: "dates" }), ...(say ? [el("p", { className: "say", textContent: say })] : []), acts, ...(back ? [back] : []));
  sheet.style.width = px(f.W); sheet.style.height = px(f.H);
  slip.hidden = true; pointed = near = null;
  f.bottom = row ? f.H - row.height - 26 : f.H - f.m - 30;
  // In a tall window a message lies over the cards' right end, next to the buttons, and not on the names of the roads.
  f.deck = f.stack ? (row ? row.height - 50 + 24 : 104) : 0;
  document.documentElement.style.setProperty("--deck", px(f.deck));
  const ready = Boolean(table), now = ready ? table.sync(board, f.wide, f.tall) : [];
  f.left = setIndex(index, f);
  if (say && road) $(".say").style.top = px(f.above ? f.ceil + 12 : 24);
  if (!ready) { rushed = true; hurry?.(); start().then(() => { if (view() === "roadmap" && page) draw(page); }); return; }
  sheet.classList.add("ready");
  table.wake();
  table.resize(f.W, f.H, [0, f.top - scrollY]);
  fresh.push(...now);
  home = wholeMap(f);
  main.classList.toggle("legend", Boolean(road || f.narrow || home.cut));
  table.stage.sheet = sheetFor(home, f);
  const same = was?.key === road?.key && table.goal, goal = road ? closeUp(road, f) : home;
  const moved = aim(goal, { now: !table.goal || (same && !road), wait: fresh.length && road ? 900 : 0 });
  table.follow(road?.key ?? null, !motion.on);
  setNames(moved);
  if (held) { held = false; lift(true); }
  // A finish comes through finished() right after this. Anything else that's new was finished on another page.
  if (fresh.length) setTimeout(() => { if (fresh.length) { const some = fresh.map((p) => table.land.places.get(p.id)).filter(Boolean); fresh = []; some.length > 1 ? table.inkAll(some) : table.ink(some[0], { delay: 320 }); } });
}

/** Another page opens: no frames, no listeners. */
export function leave() {
  listening?.abort(); listening = null;
  table?.sleep();
  ui.road = null; collection = held = false; shownRoad = null; pointed = near = null; page = null;
  if (table) { table.goal = null; table.stage.lift = 0; table.stage.ring = [0, 0, 0, 0]; table.stage.grow = 1; }
}

/** A finished card already lies in its place, in the row of its own road. */
export const stays = true;
export function finishing(quest) { ui.road = Q.group(quest); ui.lap = null; }
export const landing = (id) => $(`.deal [data-quest="${CSS.escape(id)}"]`);
/** The card turns over first. Then the road runs on and the land grows. */
export function finished(quest) {
  const q = fresh.find((p) => p.id === quest.id);
  if (!table || collection || !q) return;
  fresh = fresh.filter((p) => p !== q);
  const ms = [460, 680, 1050][quest.difficulty - 1];
  table.ink(table.land.places.get(quest.id), { delay: ms * 0.45 });
  const card = $(`.along [data-quest="${CSS.escape(quest.id)}"]`), next = $(".along .next .card");
  if (card) turn(card, small(quest, { w: card.offsetWidth, h: card.offsetHeight, tag: "div" }), ms * 0.5, 0);
  if (next) turn(next, cardBack(next.offsetWidth, next.offsetHeight, 0, findQuest(next.dataset.quest)?.difficulty), 420, ms * 0.55);
}
/** Turns a card over in its place: `old` is the side that was up. */
function turn(card, old, ms, delay) {
  const box = card.parentElement, far = "perspective(900px) ";
  old.classList.add("turning"); delete old.dataset.quest; old.style.width = card.style.width || px(card.offsetWidth);
  old.style.left = px(card.offsetLeft); old.style.top = px(card.offsetTop);
  box.append(old);
  card.animate([{ transform: `${far}rotateY(-90deg)` }, { transform: `${far}rotateY(0)` }], { duration: ms / 2, delay: delay + ms / 2, easing: "cubic-bezier(.2,.8,.4,1)", fill: "backwards" });
  old.animate([{ transform: `${far}rotateY(0)` }, { transform: `${far}rotateY(90deg)` }], { duration: ms / 2, delay, easing: "cubic-bezier(.6,0,.9,.5)", fill: "forwards" }).onfinish = () => old.remove();
}

// ---------- The names of the roads ----------

function roadName(r, road) {
  const { long, wide } = sign(r.key), h = 26, w = long ? h * 0.46 : (h * wide) / 118, s = svg(w, h, "icon");
  s.append(drawSign(r.key, `translate(${w / 2} ${h / 2}) scale(${long ? h / 186 : h / 140})`, long ? 2.3 : 1.9));
  const b = el("button", { type: "button", data: { road: r.key }, aria: { pressed: String(r === road) }, onclick: () => pick(r === road ? null : r.key) }, el("span", { className: "sign-box" }, s), el("span", { className: "what" }, el("b", { textContent: label(r.key) }), el("small", { textContent: `${r.done.length} of ${r.steps.length}` })));
  b.onpointerenter = b.onfocus = () => glance(r.key); b.onpointerleave = b.onblur = () => glance(null);
  return b;
}
/** Each name stands at the height of its road, if there's room. Returns where the map starts. */
function setIndex(index, f) {
  const all = [...index.querySelectorAll("button")]; if (!all.length) return f.m + 40;
  const lanes = table?.land ? new Map(table.land.roads.map((r) => [r.key, r.lane])) : null;
  const h = all[0].offsetHeight;
  if (lanes) index.append(...all.sort((a, b) => (lanes.get(a.dataset.road) ?? 9) - (lanes.get(b.dataset.road) ?? 9)));
  if (f.above) { const side = f.m + (f.narrow ? 32 : 46), slip = f.narrow ? 14 : 20; const road = page.classList.contains("onroad"); index.style.left = px(side); index.style.top = px(road ? (f.narrow ? 24 : 30) : f.narrow ? 50 : 62); inRows(index, all, f.W - side * 2); f.ceil = index.offsetTop + index.offsetHeight + (road ? 10 : slip) + 6; return side; }
  // The same place whether a road is picked or not, so that nothing moves away from under the pointer.
  const top = f.narrow ? 56 : 76, room = f.H * (f.low || f.narrow ? 0.52 : 0.68) - top, step = Math.min(h + (f.narrow ? 8 : 14), (room - h) / Math.max(1, all.length - 1));
  page.classList.toggle("tight", step < Math.max(32, h * 0.82));
  index.style.top = px(Math.max(top, top + (room - step * (all.length - 1) - h) / 2));
  index.style.left = px(f.m + (f.narrow ? 34 : 42));
  index.style.rowGap = px(Math.max(0, step - h));
  return index.offsetLeft + index.offsetWidth + (f.narrow ? 4 : 18);
}

/** All names in one row if there's any way to fit them, and otherwise shared evenly over as few rows as they need. */
function inRows(index, all, room) {
  const is = (c, on) => index.classList.toggle(c, on), gap = () => parseFloat(getComputedStyle(index).columnGap), one = () => all.reduce((s, b) => s + b.getBoundingClientRect().width, 0) + gap() * (all.length - 1);
  index.style.width = ""; is("close", false); is("bare", false);
  if (one() > room) is("close", true);
  if (one() > room) is("bare", true); // without the signs
  const widths = all.map((b) => b.getBoundingClientRect().width), g = gap(), rows = (w) => { let n = 1, x = 0; for (const b of widths) { if (x && x + g + b > w) { n++; x = b; } else x += (x ? g : 0) + b; } return n; };
  const need = rows(room); let w = Math.min(room, one());
  if (need > 1) { is("bare", false); const again = all.map((b) => b.getBoundingClientRect().width); widths.splice(0, widths.length, ...again); const n = rows(room); w = room; while (w > Math.max(...widths) && rows(w - 4) === n) w -= 4; }
  index.style.width = px(Math.ceil(w) + 1);
}

// ---------- Where the camera looks ----------

const posed = (zoom, x, y, sx, sy, f) => ({ zoom, x, y, pitch: 0, yaw: 0, ox: sx - f.W / 2, oy: sy - f.H / 2 });
const edge = (p, f, sx, sy) => [(sx - f.W / 2 - p.ox) / p.zoom + p.x, (sy - f.H / 2 - p.oy) / p.zoom + p.y];

function wholeMap(f) {
  const [x0, y0, x1, y1] = table.land.country, t = 1 + (ui.k - 1) * 0.42, L = f.left + (f.above ? 8 : 0), R = f.W - f.m - (f.narrow ? 96 : 168 * t), T = f.ceil, B = f.H - f.m - 52;
  const fit = Math.min((R - L) / (x1 - x0), (B - T) / (y1 - y0), 1.75 * ui.k), zoom = Math.max(fit, Math.min((f.narrow ? 0.44 : 0.5) * ui.k, (B - T) / (y1 - y0)));
  // A very long past runs off the west side of the paper. Holding the map up shows all of it.
  return fit < zoom * 0.98 ? Object.assign(posed(zoom, x1, (y0 + y1) / 2, R, (T + B) / 2, f), { cut: true }) : posed(zoom, (x0 + x1) / 2, (y0 + y1) / 2, (L + R) / 2, (T + B) / 2, f);
}
/** The paper is cut so that it fills the table when the whole map is shown. */
function sheetFor(p, f) {
  const [x0, y0] = edge(p, f, f.paper[0], f.paper[1]), [x1, y1] = edge(p, f, f.paper[2], f.paper[3]);
  return [p.cut ? Math.min(x0, table.land.country[0] - 150) : x0, y0, x1, y1];
}
/** One road: the last steps that are done, the next one, and some ahead. */
function closeUp(road, f) {
  const land = table.land.roads.find((r) => r.key === road.key), n = land.done, near = land.steps.slice(Math.max(0, Math.min(n, land.steps.length - 1) - 2), n + 4).map((q) => table.land.places.get(q.id)), t = 1 + (ui.k - 1) * 0.42;
  const L = f.left, R = f.W - f.m - 34, T = f.above ? f.ceil : 30, B = f.bottom, words = f.narrow ? 96 : 150 * t;
  const x0 = Math.min(...near.map((p) => p.x - p.w)), x1 = Math.max(...near.map((p) => p.x + 16)), y0 = Math.min(...near.map((p) => p.y - p.h)), y1 = Math.max(...near.map((p) => p.y + 26));
  const zoom = clamp(Math.min((R - L - words) / (x1 - x0), (B - T) / (y1 - y0)), home.zoom * 1.12, Math.max(home.zoom * 1.12, 1.7 * ui.k)), goal = near.find((p) => p.next) ?? near.at(-1);
  const wide = (x1 - x0) * zoom > R - L - words + 2, p = posed(zoom, wide ? goal.x : (x0 + x1) / 2, (y0 + y1) / 2, wide ? L + (R - L) * 0.4 : (L + R - words) / 2, (T + B) / 2, f);
  // If everything that matters can already be seen, the map stays where it is.
  const old = table.goal;
  if (old && shownRoad === road && same(road) && old.zoom > home.zoom * 1.05) { const seen = near.slice(0, 4).every((q) => { const [x, y] = table.at(q.x, q.y, old); return x > L + 20 && x < R - 60 && y > T + q.h * 0.4 && y < B - 8; }); if (seen) return keep(old, f); }
  return keep(p, f);
}
let lastPicked = null;
const same = (road) => lastPicked === road.key;
/** The sheet may slide, but never so far that the table shows beside it. */
function keep(p, f) {
  const s = table.stage.sheet, z = p.zoom, x = (v) => (v - p.x) * z + f.W / 2 + p.ox, y = (v) => (v - p.y) * z + f.H / 2 + p.oy, out = { ...p };
  if (x(s[0]) > f.paper[0]) out.ox -= x(s[0]) - f.paper[0]; else if (x(s[2]) < f.paper[2]) out.ox += f.paper[2] - x(s[2]);
  if (y(s[1]) > f.paper[1]) out.oy -= y(s[1]) - f.paper[1]; else if (y(s[3]) < f.bottom + 4) out.oy += f.bottom + 4 - y(s[3]);
  return out;
}
function aim(goal, { now = false, wait = 0 } = {}) {
  const g = table.goal, far = !g || Math.hypot((g.x - goal.x) * goal.zoom - g.ox + goal.ox, (g.y - goal.y) * goal.zoom - g.oy + goal.oy) > 3 || Math.abs(g.zoom / goal.zoom - 1) > 0.01;
  lastPicked = shownRoad?.key ?? null;
  if (far || now) table.fly(goal, { now: now || !motion.on, delay: wait });
  return far && !now && motion.on ? 430 + wait : 0;
}

// ---------- Names on the map ----------

const where = (p) => table.at(p.x, p.y + 7);
function setNames(wait) {
  const f = frame, road = shownRoad, land = table.land, list = [], holder = $(".names"), toast = !ui.notice || ui.notice.short ? [] : f.deck ? [[f.W - 690, f.H - f.deck - 92, f.W, f.H - f.deck]] : [[f.W - 690, 0, f.W, 124]];
  const tag = (p, first) => { const q = p.quest, b = el("button", { type: "button", className: `tag${first ? " first" : ""}${q.name.length > 56 ? " long" : ""}`, data: { quest: q.id } }, el("span", { className: "name", textContent: q.name }), el("span", { className: "day", textContent: Q.dayText(q) })); if (road) b.tabIndex = -1; const [x, y] = where(p); list.push({ node: b, x, y, place: p }); };
  if (road) { const r = land.roads.find((r) => r.key === road.key), all = r.steps.map((q) => land.places.get(q.id)); for (const p of all.slice(r.done)) if (!p.dot) tag(p, p.next); }
  else for (const r of land.roads) if (r.next) tag(land.places.get(r.next.id), true);
  holder.replaceChildren(...list.map((i) => i.node));
  const bounds = { left: f.left, right: f.W - f.m - 32, top: f.ceil - 6, bottom: road ? f.bottom + 2 : f.H - f.m - 34 }, lift = $(".lift"), block = lift && !road ? [[0, lift.offsetTop - 4, lift.offsetLeft + lift.offsetWidth + 8, f.H]] : [];
  // Names keep off what's already drawn, if they can.
  const z = table.goal.zoom, drawn = land.finished.slice(-40).map((p) => { const [x, y] = table.at(p.x, p.y); return [x - p.w * 0.8 * z, y - p.h * 0.9 * z, x + p.w * 0.8 * z, y + 6]; });
  const settle = () => spread(list, bounds, [...toast, ...block], drawn, (box) => (f.narrow ? 0.3 : 1) * table.strong(box));
  settle();
  items = list;
  clearTimeout(flying);
  page.classList.toggle("moving", wait > 0);
  const print = () => { if (!table || !page) return; if (wait) settle(); page.classList.remove("moving"); printNames(); }; // by now the new coast is there
  if (wait) { table.stage.print([]); flying = setTimeout(print, wait); } else print();
}
function printNames() {
  if (!table || !page || held) return;
  const corner = [0, frame.top - scrollY];
  table.stage.print([...items.filter((i) => !i.hidden).map((i) => i.node), ...page.querySelectorAll(page.classList.contains("legend") ? ".say" : ".index .what, .say")].flatMap((n) => lines(n, corner)));
  table.redraw();
}

// ---------- The row of cards ----------

function cardRow(road, f) {
  const s = ui.s, n = road.done.length, from = Math.floor(Math.min(n, road.steps.length - 1) / SET) * SET, steps = road.steps.slice(from, from + SET), at = road.next ? n - from : -1;
  const ch = Math.round(clamp(f.H * (f.low ? 0.25 : f.above && !f.narrow ? 0.225 : 0.205), 92, 260)), cw = Math.round(ch / 1.75), gap = Math.round(14 * s), nw = road.next ? Math.round(Math.max(150 * s, cw * 1.2)) : 0;
  const text = road.next ? textHeight(road.next.name, nw) : 0, button_h = 46, nh = road.next ? Math.round(Math.max(text + 8, Math.min(text + 74 * s, ch * 1.08 - (f.low ? 20 : 0)))) : 0, tall = road.next ? Math.max(ch, nh + 8 + button_h) : ch;
  // As many cards as fit, each with a part that can be pointed at. The ones closest to the next step stay.
  const side = f.narrow ? 14 : f.stack ? 34 : 176 * (1 + (ui.k - 1) * 0.42), room = f.W - side * 2, others = steps.map((q, i) => i).filter((i) => i !== at), space = room - (nw ? nw + gap * 2 : 0);
  let shown = others, step = cw + gap;
  const fits = (count) => (count > 1 ? Math.min(cw + gap, (space - (at > 0 && at < steps.length - 1 ? 2 : 1) * (cw + gap)) / Math.max(1, count - 2)) : cw + gap);
  while (shown.length > 2 && (step = fits(shown.length)) < 30) { const a = shown[0], b = shown.at(-1); shown = Math.abs(a - at) >= Math.abs(b - at) && at >= 0 ? shown.slice(1) : at < 0 ? shown.slice(1) : shown.slice(0, -1); }
  step = Math.floor(fits(shown.length));
  const list = el("ol", { className: "deal along", aria: { label: `Cards of ${label(road.key)}` } }), order = [...shown, ...(at >= 0 ? [at] : [])].sort((a, b) => a - b);
  let x = 0;
  for (const i of order) {
    const q = steps[i], k = from + i, last = i === order.at(-1), state = q.finished_on ? "done" : i === at ? "next" : "ahead";
    let inner, w = cw;
    if (state === "next") { w = nw; if (x) x += Math.max(0, cw + gap - step); inner = [small(q, { w: nw, h: nh }), button("finish", q.id, "Finish", "main")]; inner[0].dataset.step = k; }
    else inner = [el("button", { type: "button", className: `turned leans ${state}`, data: { quest: q.id, step: k }, aria: { label: `Step ${k + 1}: ${q.name}. ${state === "done" ? arcanumName(k)[0] : "Still face down"}` } }, state === "done" ? arcanum(k % SET, { w: cw, how: how(q) }) : cardBack(cw, ch, 0, q.difficulty))];
    list.append(el("li", { className: `slot ${state}`, data: { rot: 0 }, css: { left: px(x), top: px(tall - (state === "next" ? nh + 8 + button_h : ch)), width: px(w), zIndex: state === "next" ? 40 : i < at || at < 0 ? i : 39 - i } }, ...inner));
    x += state === "next" ? w + gap : last ? w : step;
  }
  const width = [...list.children].reduce((m, c) => Math.max(m, parseFloat(c.style.left) + parseFloat(c.style.width)), 0);
  const centre = at >= 0 && !f.stack ? clamp(f.W / 2, side + width / 2, f.W - side - width / 2) : f.W / 2;
  list.style.width = px(width); list.style.height = px(tall); list.style.left = px(centre - width / 2);
  const acts = f.stack ? 50 : 0;
  return { node: list, height: tall + acts };
}

// ---------- Choosing and pointing ----------

function pick(key) {
  ui.road = key; ui.step = ui.lap = null;
  redraw();
}
/** A road lights up while its name, or the road itself, is pointed at. */
function glance(key) {
  if (key === near || shownRoad || held) return;
  near = key;
  for (const b of page.querySelectorAll("[data-road]")) b.classList.toggle("near", b.dataset.road === key);
  table?.glance(key);
}
/** A place and its card belong together: pointing at one lights up both. */
function point(id) {
  if (id === pointed || !page || held) return;
  for (const n of page.querySelectorAll(".lit")) n.classList.remove("lit");
  pointed = id; slip.hidden = true;
  const p = id && table?.land.places.get(id);
  if (table?.land) table.pointAt(p || null);
  if (!p) return;
  for (const n of page.querySelectorAll(`[data-quest="${CSS.escape(id)}"]`)) n.classList.add("lit");
  const f = frame, bounds = { left: f.left, right: f.W - f.m - 30, top: f.ceil - 10, bottom: f.bottom };
  let [x, y] = where(p);
  if (shownRoad && (x < bounds.left + 30 || x > bounds.right - 20 || y < bounds.top + 20 || y > bounds.bottom)) {
    const g = table.goal, to = keep({ ...g, ox: g.ox + clamp(f.W * 0.45 - x, x < bounds.left + 30 ? 0 : -1e9, x > bounds.right - 20 ? 0 : 1e9), oy: g.oy + (y < bounds.top + 20 || y > bounds.bottom ? (bounds.top + bounds.bottom) / 2 - y : 0) }, f);
    setNames(aim(to));
    for (const n of page.querySelectorAll(`[data-quest="${CSS.escape(id)}"]`)) n.classList.add("lit");
    [x, y] = where(p);
  }
  if (!items.some((i) => i.place.id === id && !i.hidden)) {
    const q = p.quest;
    slip.replaceChildren(el("span", { className: "name", textContent: q.name }), el("span", { className: "day", textContent: Q.dayText(q) }));
    slip.hidden = false; beside(slip, x, y, bounds);
  }
}

/** What's under the pointer on the paper: a place, or a road. */
function under(x, y) {
  const [mx, my] = table.under(x, y), z = table.camera.zoom, far = 13 / z;
  let place = null, best = Infinity, road = null, close = far;
  for (const p of table.land.all) {
    const r = p.dot ? 14 / z : 0, hit = p.dot ? Math.hypot(mx - p.x, my - p.y) < r : Math.abs(mx - p.x) < Math.max(p.w * 0.9, 17 / z) && my > p.y - Math.max(p.h, 24 / z) && my < p.y + Math.max(12, 14 / z);
    const d = Math.hypot(mx - p.x, my - p.y + p.h * 0.3) + (shownRoad && p.group !== shownRoad.key ? 400 : 0);
    if (hit && d < best) { best = d; place = p; }
  }
  if (!place) for (const r of table.land.roads) for (const [a, b] of r.path) { const d = Math.hypot(mx - a, my - b); if (d < close) { close = d; road = r.key; } }
  return { place, road };
}

function listen() {
  if (listening) return;
  listening = new AbortController();
  const on = (target, name, run, more = {}) => target.addEventListener(name, run, { signal: listening.signal, ...more });
  on(window, "pointermove", () => table?.light(), { passive: true });
  on(page, "pointermove", (e) => {
    if (collection || held || !table?.land || !table.camera) return;
    const card = e.target.closest("[data-quest]");
    if (card) return point(card.dataset.quest);
    if (!e.target.closest(".sheet")) { point(null); return; }
    const { place, road } = under(e.clientX, e.clientY - frame.top + scrollY);
    sheet.classList.toggle("can", Boolean(place || (road && road !== shownRoad?.key)));
    point(place?.id ?? null); glance(place?.group ?? road);
  }, { passive: true });
  on(page, "pointerleave", () => { point(null); glance(null); });
  on(page, "focusin", (e) => { if (!collection) point(e.target.closest("[data-quest]")?.dataset.quest ?? null); });
  on(sheet, "click", (e) => {
    if (collection || held || !table?.camera) return;
    const { place, road } = under(e.clientX, e.clientY - frame.top + scrollY);
    if (place) return openQuest(place.id);
    if (road && road !== shownRoad?.key) return pick(road);
    if (shownRoad) pick(null);
  });
  on(window, "keydown", (e) => {
    if (document.querySelector("dialog[open]") || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "Escape") { if (collection) show(false); else if (shownRoad) pick(null); }
    if (e.key !== " " || collection || e.target.closest("input, textarea, select") || (e.target.closest("button, a") && e.target.matches(":focus-visible"))) return;
    e.preventDefault();
    if (!e.repeat) lift(true);
  });
  on(window, "keyup", (e) => { if (e.key === " " && held && !e.target.closest(".lift:focus-visible")) { e.preventDefault(); lift(false); } });
  on(window, "blur", () => { if (held) lift(false); });
  on(window, "motionchange", () => table?.redraw());
  on(document, "visibilitychange", () => table?.redraw());
}

// ---------- The collection ----------

/** All 22 cards of this road, laid out on the cloth as in the cards version. The map slides off the table. */
function show(on) { collection = on; held = false; point(null); ui.step = ui.lap = null; if (on) { slide = "off"; } else slide = "on"; redraw(); }
let slide = null;
function layOut(main) {
  main.classList.remove("onmap", "onroad", "moving", "held");
  cards.roadmap(main);
  const picker = main.querySelector(".roads"), back = el("button", { type: "button", className: "line tomap", textContent: "Back to the map", data: { open: "map" }, onclick: () => show(false) });
  main.prepend(back);
  if (picker) back.style.top = px(picker.offsetTop + picker.offsetHeight + 12);
  if (slide === "off" && motion.on && table?.camera) { main.prepend(sheet); sheet.animate([{ transform: "none" }, { transform: `translateY(${px(innerHeight)})` }], { duration: 420, easing: "cubic-bezier(.5,0,.8,.4)", fill: "forwards" }).onfinish = (e) => { if (collection) { sheet.remove(); table?.sleep(); } e.target.cancel(); }; }
  else if (slide !== "off") table?.sleep();
  slide = null;
}

/** Without a graphics card there's no map, and the cards alone do the job. */
function without(main) { main.classList.remove("onmap"); cards.roadmap(main); }

// ---------- The walked way ----------

function holdButton(b) {
  let since = 0;
  b.onpointerdown = (e) => { if (e.button) return; since = performance.now(); if (!held) { b.setPointerCapture(e.pointerId); lift(true); b.dataset.fresh = "1"; } else delete b.dataset.fresh; };
  // A long press shows it while it's held. A short one, or the keyboard, keeps it until the next press.
  b.onpointerup = () => { if (performance.now() - since > 350 || !b.dataset.fresh) lift(false); };
  b.onclick = (e) => { if (!e.detail) lift(!held); };
  b.setAttribute("aria-pressed", "false");
}
function lift(on) {
  if (!table || on === held || (on && !board.done.length)) return;
  point(null); glance(null);
  held = on;
  page.classList.toggle("held", on);
  $(".lift")?.setAttribute("aria-pressed", String(on));
  const dates = $(".dates"), f = frame;
  dates.replaceChildren(); clearTimeout(flying); page.classList.remove("moving");
  table.hold(on);
  if (!on) { const goal = shownRoad ? closeUp(shownRoad, f) : home; setNames(aim(goal)); return; }
  const land = table.land, [x0, y0, , y1] = land.country, x1 = Math.max(...land.finished.map((p) => p.x)) + 130, L = f.m + 46, R = f.W - f.m - 46, T = 34, B = f.H - f.m - 76;
  const zoom = Math.min((R - L) / (x1 - x0), (B - T) / (y1 - y0), 1.5 * ui.k);
  aim(keep(posed(zoom, (x0 + x1) / 2, (y0 + y1) / 2, f.W / 2, (T + B) / 2, f), { ...f, bottom: f.paper[3] - 4 }));
  // One date for each day, wherever there's room.
  const taken = [], seen = new Set(), all = [];
  for (const p of [...land.finished].reverse()) {
    const [x, y] = table.at(p.x, p.y), day = p.quest.finished_on, box = [x - 36, y + 8, x + 36, y + 34], dot = el("i"); dot.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; all.push(dot);
    if (seen.has(day) || taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) continue;
    seen.add(day); taken.push(box);
    const d = new Date(`${day}T00:00`), t = el("span", { textContent: day === Q.isoDay(0) ? "Today" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) }); t.style.transform = `translate(${Math.round(x)}px, ${Math.round(y + 9)}px) translateX(-50%)`; all.push(t);
  }
  const days = new Set(land.finished.map((p) => p.quest.finished_on)).size, n = land.finished.length;
  dates.replaceChildren(...all, el("p", { textContent: n === 1 ? "1 quest so far" : `${n} quests on ${days} ${days === 1 ? "day" : "days"}, in the order you finished them` }));
  table.stage.print([...dates.querySelectorAll("span, p")].flatMap((node) => lines(node, [0, f.top - scrollY])));
}
