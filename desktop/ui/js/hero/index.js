// SPOILERS in the files next to this one (pieces.js, gear-*.js, portrait.js). Nam, please only open those once you've seen it all.
// The hero: on the left your own card, on the right the sheet a manga artist pins above the desk. Both lie on the table.
import { board, ui, roads, redraw } from "../app.js";
import { invoke } from "../../shared/backend.js";
import * as Q from "../../shared/quests.js";
import { motion } from "../../shared/motion.js";
import { el, px, rehearse } from "../card.js";
import { foil, run, wake, prepare as prepareMetal, roomFor, noCard } from "../foil.js";
import { svg, draw as drawSign, sign, label, roman } from "../signs.js";
import { rarity, raised } from "../plates.js";
import { heroPlate } from "./wheel.js";
import { INK, CREAM, RED, fit, rng, place, load, loaded, sheet } from "./ink.js";
import { shape, figure } from "./portrait.js";
import { wearable, standing, bust, bustSteps, backdrop, plain, standingSteps, tallest, reach, beyond, loose, eyesOf, ripples, GAZE, GAP, gap } from "./pieces.js";
import { slit, specks, wave } from "./alive.js";
import { chartAt, stageAt, scenesWaiting } from "../legend/data.js";
import { drawRoom, sheetParts, lookOf, lookAfter, momentOf, titleOf, turnedOver } from "../wardrobe/index.js";
import { waiting as waitingScene, playScene } from "../scenes/index.js";
export { facedown } from "../wardrobe/state.js";

let turned = false, turning = null, rising = null, paints = [], seen = null, worn = null, playing = false, here = false, entering = false, dry = null, slow = null, faint = false, painted = false;
/** The scene that waits for the card to be turned. While the page is only painted ahead, nothing is made ready for it. */
const waiting = (b) => (dry || faint ? scenesWaiting(b.player.level, b.kept ?? {})[0] : waitingScene(b));
/** How far you've come, in levels: 9.57 is level 9 and a bit more than half. */
const way = () => (board.player ? board.player.level + board.player.xp / board.player.xp_full : 1); // nobody has signed in yet: level 1 is where everyone starts
// In a quiet moment after the start: get the drawings, and remember where you were, so the page can show what you've won since.
(window.requestIdleCallback ?? setTimeout)(function quiet() { load(); board ? (seen ??= way()) : setTimeout(quiet, 200); });

const canvas = (cls) => el("canvas", { className: cls, aria: { hidden: "true" } });
/** Metal. `plate` may be a function that makes it. `dry`: the page is only measured, so the plates are just written down. `slow`: each comes in a frame of its own. */
const gold = (w, h, plate, metal = 3, seed = 4, lift = 0, mixed = false) => {
  const c = canvas("foil"), get = () => (typeof plate === "function" ? plate() : plate); if (dry) { dry.push(get()); return c; }
  foil(c, { plate: slow ? new Promise((done) => slow.push(() => done(get()))) : get(), w, h, seed, metal, mixed }).lift = lift; return c;
};
const frame = () => new Promise((done) => requestAnimationFrame(done));
/** One part after another, as long as it's still wanted: in one frame the drawing, in the next one its metal. A part says `false` if there's no metal to wait for, and `true` if there was nothing to do. */
async function unroll(parts, wanted) { await frame(); for (const part of parts) { if (!wanted()) return false; const said = part(); if (said === true) continue; await frame(); if (said !== false) { wake(); await frame(); } } return true; }
/** The card comes first, then the sheet, then the rest. */
const inOrder = (paints, golds, show) => [...(golds.ahead ?? []), paints[0], golds[0], ...(golds.first ?? []), paints[1], ...(golds.dress ?? []), show, ...paints.slice(2), ...golds.slice(1)].filter(Boolean);
const icon = (group, h) => { const { long, wide } = sign(group), w = long ? h * 0.46 : (h * wide) / 118, s = svg(w, h, "h-sign"); s.append(drawSign(group, `translate(${w / 2} ${h / 2}) scale(${long ? h / 186 : h / 140})`, long ? 2.1 : 1.7)); return s; };
const still = () => { turning?.(); rising?.(); turning = rising = null; };

/** How large the card and the sheet are in a window this wide. */
function sizes(W, k, above) {
  const narrow = W < 800;
  // In a high window, such as half a screen, the card grows and the three creatures lie under it. In a wide one they're on the sheet.
  const room = Math.max(390, innerHeight - above - 30), beside = Math.min(W - Math.min(W * 0.565, 600 * k) - 96, room / 1.68), over = Math.min(W * 0.42, (room - 40 - 64 * (1 + (k - 1) * 0.42)) / 2.143), tall = !narrow && over > beside;
  const w = Math.round(narrow ? Math.min(330, W - 90, room / 1.68) : tall ? over : beside), h = Math.round(w * 1.68), sheetW = Math.round(narrow ? Math.min(W - 28, 620) : tall ? Math.min(W - w - 96, 620 * k) : Math.min(Math.max(W * 0.565, room < 560 ? W - w - 96 : 0), 600 * k + 40 * (room < 560)));
  return { narrow, room, tall, w, h, sheetW };
}
/** In quiet moments: the gold of your card, back and front, and of the three creatures. */
export function prepare(soon, { W, k }) {
  const size = sizes(W, k, document.querySelector("#main").offsetTop), { narrow, room, tall, w, h, sheetW } = size, p = board.player, f = board.finished, b = tall ? (w - 28) / 3 / 82 : sheetScale(sheetW) * (board.skills.length > 6 || (room < 560 && !narrow) || sheetW < 560 ? 0.84 : 1);
  // The hero in front is larger than the card, so the shared drawing grows now (`roomFor`) and not when the page opens.
  const look = lookOf(board); const picture = backdrop(look); for (const part of picture.ahead?.(w, h) ?? []) soon(() => void part()); soon(() => prepareMetal(picture.plate(w, h, p.level)));
  if (!plain(look, "card")) soon(() => load().then(() => { for (const part of bustSteps(wearable(look), w, h)) soon(() => void part()); soon(() => { const { plate, w: W, h: H } = bust(wearable(look), w, h); if (plate) soon(() => { prepareMetal(plate); roomFor(W, H); }); }); }));
  [f.easy, f.medium, f.hard].forEach((n, i) => soon(() => prepareMetal(creature(i + 1, n, b).plate()))); soon(() => prepareMetal(heroPlate(w, h, board, p.xp / p.xp_full).plate));
  // The sheet is laid out once where nobody sees it, because how large the hero stands on it depends on all the words around.
  soon(() => load().then(() => soon(() => {
    const was = paints, stage = el("main", { className: "hero", css: { width: px(W) } }), box = el("div", { className: "rehearsal" }, stage); let plates = [], dress = null; paints = []; dry = []; document.body.append(box);
    try { rehearse(() => { dress = lay(stage, size, false).desk.dress(); }); } finally { box.remove(); paints = was; plates = dry; dry = null; }
    for (const plate of plates) soon(() => prepareMetal(plate)); for (const make of dress ?? []) soon(() => { const made = make(); if (made?.plate) soon(() => { prepareMetal(made.plate); roomFor(made.ink.width / Math.min(2, devicePixelRatio || 1), made.ink.height / Math.min(2, devicePixelRatio || 1)); }); });
    soon(() => soon(() => paintAhead(W, size))); // after all of these
  })));
}
/** Puts the card and the sheet on the page. `card: false` only keeps the card's place free. */
function lay(main, { narrow, room, tall, w, h, sheetW }, real = true) {
  const card = real ? portrait(w, h) : { node: el("div", { css: { width: px(w), height: px(h), flex: "none" } }) }, desk = paper(sheetW, narrow || tall ? 0 : h, tall, room < 560 && !narrow);
  main.replaceChildren(el("div", { className: `h-page${narrow ? " narrow" : tall ? " tall" : ""}` }, tall ? el("div", { className: "h-side", css: { width: px(w) } }, card.node, beasts((w - 28) / 3 / 82, false, "h-won")) : card.node, desk.node));
  desk.measure(); return { card, desk };
}
/** The first time it draws a new sort of shape or light, the graphics card needs up to a tenth of a second. So the page is painted once for real in a quiet moment, too faint to see, one part in every frame. */
async function paintAhead(W, size) {
  if (painted || here || noCard()) return;
  const was = paints, stage = el("main", { className: "hero", css: { width: px(W), top: px(document.querySelector("#main").offsetTop - scrollY) } }), box = el("div", { className: "rehearsal faint", inert: true, data: { decor: "" }, aria: { hidden: "true" } }, stage); let parts = [];
  document.body.append(box); paints = []; slow = []; faint = true;
  try {
    try { rehearse(() => { const { desk } = lay(stage, size); parts = inOrder(paints, slow, () => desk.show(way())); }); } finally { faint = false; slow = null; paints = was; }
    for (const e of box.querySelectorAll("[data-do], [id]")) { delete e.dataset.do; e.removeAttribute("id"); }
    if (await unroll([...parts, () => {}], () => !here)) { painted = true; performance.mark("hero-ready"); }
  } finally { box.remove(); }
}
export function draw(main) {
  still(); if (playing) return; paints = []; if (drawRoom(main)) return; entering = !here; here = true;
  // Opened before it was painted ahead: then it builds up in a few frames, and nothing stands still.
  const from = seen ?? way(), to = way(), golds = (slow = painted ? null : []); let made; try { made = lay(main, sizes(main.clientWidth || innerWidth, ui.k, main.offsetTop)); } finally { slow = null; }
  const { card, desk } = made, climb = motion.on && to > from, mine = paints, show = () => desk.show(climb ? from : to);
  const paint = () => { if (!golds || painted) { for (const p of mine) p(); show(); return wake(); } unroll(inOrder(mine, golds, show), () => card.node.isConnected).then((all) => { if (all && loaded()) painted = true; }); };
  seen = to; paint();
  if (!climb) { if (!loaded()) load().then(() => card.node.isConnected && paint()); return; }
  if (waiting(board)) { if (!loaded()) load().then(() => card.node.isConnected && paint()); desk.show(to); return; } // the card waits face down, and the rest waits with it
  // You've won something since you last looked: the ink runs on, the arrow rises, and a new level is a new card.
  let t = 0; card.number(Math.floor(from));
  load().then(() => {
    if (!card.node.isConnected) return;
    paint(); if (Math.floor(to) > Math.floor(from) && !turned) card.spin();
    rising = run((ms) => { t = Math.min(1, t + ms / 900); desk.show(from + (to - from) * (1 - (1 - t) ** 3)); if (t === 1) { rising = null; return false; } });
  });
}
export function leave() { still(); paints = []; here = false; }

// ---------- Your card ----------
/** The hero in front of the picture. It's larger than the card, because hats and feathers reach over the edge. */
function heroLayer(look, w, h) {
  const box = el("span", { className: "h-figure", aria: { hidden: "true" } }); if (slow && loaded() && !plain(look, "card")) slow.first = bustSteps(look, w, h);
  paints.push(() => {
    if (!loaded() || box.childElementCount) return;
    if (plain(look, "card")) { const c = canvas("h-layer"); figure(fit(c, w, h), w, h); return box.append(c); }
    const made = bust(look, w, h), { ink, plate, w: W, h: H, margin } = made, top = canvas("h-layer"); fit(top, W, H).drawImage(ink, 0, 0, W, H);
    const all = plate ? [gold(W, H, plate, 1, 4, 0.06, true), top] : [top]; for (const c of all) Object.assign(c.style, { left: px(-margin), top: px(-margin), width: px(W), height: px(H) }); box.append(...all); wake();
    const eyes = eyesOf(look, "face"); if (eyes) box.append(gaze(eyes.map((e) => ({ x: made.x + e.x * made.k - margin, y: made.y + e.y * made.k - margin, r: e.r * made.k })), GAZE.face));
  });
  return box;
}
function portrait(w, h) {
  const p = board.player, role = Q.role(board.skills), s = shape(w, h), look = wearable(lookOf(board)), scene = waiting(board), title = titleOf(board)?.name, the = `The ${role.name}`, says = title ?? the, picture = backdrop(look), a = canvas("h-layer"), b = canvas("h-layer"); if (slow) slow.ahead = picture.ahead?.(w, h);
  paints.push(() => { picture.under(fit(a, w, h), w, h); picture.over(fit(b, w, h), w, h, p.level, true); });
  // A long name gets smaller letters, and a longer one two lines. 0.82 is about how wide one capital is.
  const words = (y, tall, text = says) => { const lines = text.length > 16 ? halves(text) : [text], most = Math.max(...lines.map((l) => l.length)), size = Math.min(w * (lines.length > 1 ? 0.062 : 0.083), (w * 0.8) / (most * 0.82)); return el("span", { className: "h-title", css: { top: px(y), height: px(tall), fontSize: px(size) } }, ...lines.map((textContent) => el("span", { textContent }))); };
  const front = el("span", { className: "h-face front" }, el("span", { className: "stock" }), a, gold(w, h, () => picture.plate(w, h, p.level), 3, 9, 0.06, !!picture.mixed), b, ...(picture.slit ? [slit(picture.slit(w, h))] : []), ...(picture.specks ? [specks(w, h, picture.specks)] : []), heroLayer(look, w, h), el("span", { className: "h-numeral", css: { top: px(s.numeral[0]), height: px(s.numeral[1] - s.numeral[0]), fontSize: px(w * 0.078) } }), words(s.title[0], s.title[1] - s.title[0]));
  const geo = heroPlate(w, h, board, p.xp / p.xp_full), ink = svg(w, h, "ink"), many = roman(p.level).length;
  for (const g of geo.signs) ink.append(drawSign(g.group, `translate(${g.x} ${g.y}) scale(${g.s})`, 1.5));
  const back = el("span", { className: "h-face back" }, gold(w, h, geo.plate, 3, 9, 0.12), ink, el("span", { className: "h-numeral", css: { top: px(geo.cy - w * 0.1), height: px(w * 0.2), fontSize: px(w * Math.min(0.12, 0.27 / many)) } }), words(geo.title, h - geo.title - w * 0.035, scene ? "Turn your card over" : says));
  const turn = el("span", { className: "h-turn" }, front, back), card = el("button", { type: "button", className: `h-card leans${scene ? " waits" : ""}`, css: { width: px(w), height: px(h) }, data: { do: "turn" } }, turn);
  const number = (n) => { for (const e of card.querySelectorAll(".h-numeral")) e.textContent = roman(n); };
  const say = () => card.setAttribute("aria-label", scene ? "Your card lies face down. Turn it over." : `Your card: ${says}, level ${p.level}. ${turned ? "The back shows your skills. Turn it to the front." : "Turn it over to see your skills."}`);
  let at = turned || scene ? 180 : 0;
  const show = () => { turn.style.transform = at % 360 ? `perspective(2200px) rotateY(${at.toFixed(2)}deg)` : ""; const facing = Math.cos((at * Math.PI) / 180); front.hidden = facing < 0; turn.style.setProperty("--z", Math.max(0, facing).toFixed(3)); back.hidden = !front.hidden; };
  const go = (to, ms, done) => {
    turning?.(); turning = null;
    if (!motion.on) { at = to; show(); done?.(); return wake(); }
    const from = at, foils = [...card.querySelectorAll(".foil")].map((x) => x.foil); let t = 0; card.classList.add("turning");
    turning = run((step) => {
      t = Math.min(1, t + step / ms); const u = t ** 0.72; at = from + (to - from) * u * u * (3 - 2 * u); show();
      const lean = Math.sin((at * Math.PI) / 180) * (front.hidden ? -1 : 1); for (const f of foils) f.tilt = [lean * 0.9, 0]; wake();
      if (Math.abs(at) > 90) done?.(); // at the edge, where nobody sees it change
      if (t === 1) { turning = null; card.classList.remove("turning"); return false; }
    });
  };
  card.onclick = async () => {
    if (!scene) { turned = !turned; say(); number(p.level); at %= 360; return go(turned ? 180 : 0, 480); }
    if (playing) return; playing = true; turned = false;
    const next = wearable(lookAfter(scene)), to = plain(next, "card") ? null : bust(next, w, h); if (to) to.box = [-to.margin, -to.margin, to.w, to.h];
    // As soon as nobody can see the card, it becomes the new one.
    const renew = () => { if (renew.done) return; renew.done = true; board.kept[`scene.${scene.id}`] = "seen"; turnedOver(board, scene.level); const from = paints.length, fresh = portrait(w, h); card.replaceChildren(...fresh.node.childNodes); for (const f of paints.slice(from)) f(); wake(); };
    try { await playScene(scene.id, { from: card, to, covered: renew }); renew(); } catch (e) { console.warn(e); await seenScene(scene.id); turnedOver(board, scene.level); }
    playing = false; await redraw(); document.querySelector('main [data-do="turn"]')?.focus({ preventScroll: true });
  };
  number(p.level); say(); show();
  (window.requestIdleCallback ?? setTimeout)(() => card.isConnected && prepareMetal(geo.plate)); // so the first turn doesn't wait for it
  return { node: card, number, spin: () => go(360, 900, () => number(p.level)) };
}
/** Two eyes that follow the pointer. They lie exactly on the ones in the drawing. Without movement they look where they were drawn to look. */
function gaze(eyes, rest) {
  const [a, b] = eyes, m = a.r + 2, left = Math.min(a.x, b.x) - m, top = Math.min(a.y, b.y) - m, w = Math.ceil(Math.abs(a.x - b.x) + 2 * m), h = Math.ceil(Math.abs(a.y - b.y) + 2 * m), c = canvas("h-layer"), g = fit(c, w, h); c.style.left = px(left); c.style.top = px(top);
  const circle = (x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, paint = (x, y) => { g.clearRect(0, 0, w, h); for (const e of eyes) { circle(e.x - left, e.y - top, e.r, CREAM); circle(e.x - left + x * e.r * 0.42, e.y - top + y * e.r * 0.42, e.r * 0.5, INK); } };
  let last = rest; paint(...rest);
  const follow = (v) => { if (!c.isConnected) return removeEventListener("pointermove", follow); if (!motion.on) { if (last !== rest) paint(...(last = rest)); return; } const q = c.getBoundingClientRect(), dx = v.clientX - q.x - q.width / 2, dy = v.clientY - q.y - q.height / 2, far = Math.hypot(dx, dy) || 1, near = Math.min(1, far / 60), now = [(dx / far) * near, (dy / far) * near]; if (Math.hypot(now[0] - last[0], now[1] - last[1]) > 0.04) paint(...(last = now)); };
  setTimeout(() => addEventListener("pointermove", follow, { passive: true })); return c;
}
/** If a scene can't be shown, it still counts as seen, so the card doesn't wait forever. */
async function seenScene(id) { const key = `scene.${id}`; board.kept[key] = "1"; await invoke("keep", { key, value: "1" }).catch(() => {}); }
/** A long name in two lines that are about equal. */
function halves(text) { const words = text.split(" "); let best = [text], least = 1e9; for (let i = 1; i < words.length; i++) { const two = [words.slice(0, i).join(" "), words.slice(i).join(" ")], most = Math.max(two[0].length, two[1].length); if (most < least) { least = most; best = two; } } return best; }

// ---------- The character sheet ----------
const METAL = ["", "bronze", "silver", "gold"], BEAST = ["", "snag", "drawerback", "keep"], MOST = 12;
const sheetScale = (w) => Math.max(1, Math.min(1.9, w / 600));
function paper(w, h, tall, short) {
  const p = board.player, role = Q.role(board.skills), next = Q.nextRank(p.level), pad = Math.round(w * 0.042), inner = w - pad * 2, k = sheetScale(w), slim = w < 560;
  const skills = board.skills, top = Math.max(1, ...skills.map((s) => s.xp)), crowd = skills.length > 6 || short, size = (crowd ? 28 : 34) * k;
  // Groups that have quests but no finished one yet are drawn in gold line: the next skills. More than twelve skills is a list for the back of the card.
  const coming = roads().filter((r) => !r.done.length && !skills.some((s) => s.group === r.key)).slice(0, Math.max(0, 6 - skills.length)), rest = skills.length - MOST;
  const row = (group, note, part) => el("li", { className: part === null ? "later" : "" }, el("span", { className: "h-mark", css: { width: px(size * 1.06) } }, icon(group, size)), el("span", { className: "h-what" }, el("b", { textContent: label(group), title: label(group) }), el("small", { textContent: note }), part === null ? null : el("span", { className: "h-part", aria: { hidden: "true" } }, el("i", { css: { width: `${Math.max(3, part * 100)}%` } }))));
  const list = [...skills.slice(0, MOST).map((s) => row(s.group, `${s.finished} finished, ${s.xp}\u00a0XP`, s.xp / top)), ...coming.map((r) => row(r.key, `${r.open.length} to do`, null))];
  const long = p.name.length > 22 ? " longest" : p.name.length > 10 ? " long" : "", look = wearable(lookOf(board)), { title, tale, next: piece, door } = sheetParts(board), scene = waiting(board);
  const note = el("div", { className: "h-note" }, el("div", { className: "h-who" }, el("h1", { className: long.trim(), textContent: p.name }), el("p", { className: "h-stage", textContent: stageAt(momentOf(board)).name }), title), el("p", { className: "h-says", textContent: role.line }), el("p", { className: "h-rank" }, el("b", { textContent: `Rank ${Q.rank(p.level)}` }), el("span", { textContent: next ? `Rank ${next.name} comes at level\u00a0${next.level}.` : "The top line of this sheet." })), tall ? null : door);
  const chart = el("div", { className: "h-chart" }, tall ? null : note), xp = canvas("h-xp");
  const node = el("section", { className: `h-sheet${crowd ? " crowd" : ""}${slim ? " slim" : ""}`, css: { width: px(w), minHeight: h ? px(h) : "", padding: `${Math.round(pad * 0.8)}px ${pad}px` } },
    tall ? note : null, chart,
    el("div", { className: "h-now" }, el("div", { className: "h-level" }, el("p", {}, el("b", { textContent: `Level ${p.level}` }), ` ${p.xp} of ${p.xp_full} XP to level ${p.level + 1}`), xp, tale), tall || scene ? null : piece),
    tall ? el("div", { className: "h-ahead" }, scene ? null : piece, door) : null,
    el("div", {}, el("h2", { textContent: "Skills" }), list.length ? el("ul", { className: "h-skills" }, ...list) : el("p", { className: "h-more", textContent: "Every group of quests you add becomes a skill." }), rest > 0 ? el("p", { className: "h-more", textContent: `And ${rest} more, on the back of your card.` }) : null),
    tall ? null : beasts(k * (crowd || slim ? 0.84 : 1), slim));
  let ranks = null, stroke = inner, high = 0, last = null;
  return {
    node,
    /** Once it's on the page: the chart takes the room that's left. */
    measure() {
      for (const e of chart.querySelectorAll(":scope > :not(.h-note)")) e.remove();
      const least = tall ? 250 : Math.max(crowd ? 196 : 236, note.offsetHeight + (crowd ? 14 : 24));
      chart.style.minHeight = px(least); chart.style.maxHeight = px(Math.max(least, inner * (tall ? 1.02 : 0.62)));
      const right = tall ? inner : Math.round(inner - note.offsetWidth - 18); if (!tall) note.style.bottom = "18px";
      stroke = !tall && piece && !scene && !slim ? Math.round(inner - piece.offsetWidth - 26) : inner; ranks = heights(chart, right, inner, k, look, tall ? note.offsetHeight : 0);
      // A font or a style that comes late can still change the room there is.
      if (!high) new ResizeObserver(() => { if (chart.isConnected && Math.abs(chart.clientHeight - high) > 1) { this.measure(); if (last !== null) this.show(last); wake(); } }).observe(chart);
      high = chart.clientHeight;
    },
    /** `at` is a level with a part, like 9.57. */
    dress: () => ranks.dress,
    show(at) { last = at; ranks(at); strokeTo(xp, stroke, at - Math.floor(at)); },
  };
}

/** Experience: a gold line, inked over as far as you've come. */
function strokeTo(c, w, part) {
  const g = fit(c, w, 20), r = rng(8), end = 2 + (w - 4) * part;
  g.strokeStyle = "#a87c33"; g.lineWidth = 1.5; for (const o of [0, 1.8]) { g.beginPath(); g.moveTo(0, 9 + o); g.quadraticCurveTo(w / 2, 10.5 - o, w, 9.6 + o * 0.4); g.stroke(); }
  if (part < 0.004) return;
  g.fillStyle = INK; g.beginPath(); g.moveTo(1, 8); for (let x = 2; x < end - 6; x += 22) g.lineTo(x, 5 + r() * 1.7); g.lineTo(end, 10); for (let x = Math.floor((end - 8) / 22) * 22; x > 2; x -= 22) g.lineTo(x, 14 + r() * 1.7); g.lineTo(1, 12.5); g.fill();
}

/** The ranks are the lines of a height chart. The red arrow is how far you've come. `above` is how much free room there is over the chart. */
function heights(chart, right, w, k, look, above) {
  const h = chart.clientHeight, R = chartAt(board.player.level), n = R.length - 1, top = 15, floor = h - 12, left = 32 * k, line = (i) => floor - ((floor - top) * i) / n, until = (i) => (i ? right : w);
  const plate = () => sheet(`ranks|${w}|${h}|${right}|${n}`, w, h, (g) => R.forEach((_, i) => { const l = new Path2D(); l.moveTo(left, line(i)); l.lineTo(until(i), line(i)); raised(g, l, 2.2); }));
  const c = canvas("h-layer"), old = plain(look, "sheet"); chart.prepend(gold(w, h, plate, 3, 2, 0), c);
  const stand = Math.min((right - left) / 2.14, h * 0.62), middle = (left + right) / 2, hero = el("span", { className: "h-hero", aria: { hidden: "true" } }); if (!old) c.after(hero);
  const how = { left, right, floor: floor + 4, above }, show = (at) => {
    const g = fit(c, w, h), step = R.findLastIndex(([l]) => at >= l), next = R[step + 1], y = line(step + (next ? (at - R[step][0]) / (next[0] - R[step][0]) : 0));
    g.font = `700 ${17 * k}px Brygada`; g.textBaseline = "middle"; g.textAlign = "center";
    R.forEach(([l, name], i) => { const on = at >= l; g.fillStyle = on ? INK : "#7a5518"; g.fillText(name, 10 * k, line(i) + 1); if (on) { g.fillStyle = INK; g.fillRect(left, line(i) - 1, until(i) - left, 2); } });
    g.fillStyle = RED; g.fillRect(left - 2, y - 1.3, right - left + 2, 2.6); g.beginPath(); g.moveTo(left - 11, y); g.lineTo(left + 1, y - 7); g.lineTo(left + 1, y + 7); g.fill();
    if (old) { place(g, "front", { x: middle - stand * 1.01, y: 2, w: stand, h: floor + 2 }); place(g, "back", { x: middle + stand * 0.01, y: 2, w: stand, h: floor + 2 }); }
    else if (loaded() && !hero.childElementCount) dressed(hero, look, how);
  };
  if (slow && !old && loaded()) slow.dress = standParts(look, how);
  return Object.assign(show, { dress: old ? [] : [...(dry ? standParts(look, how) : []).map((part) => () => void part()), () => stands(look, how), () => void loose(look, "front", measures(look, how).size)] });
}
/** The hero in new clothes, front and back, as paper with real metal in it. */
const standParts = (look, how) => { const { W, H, size, pad } = measures(look, how); return standingSteps(look, W, H, { k: size, x: pad, y: H - 14 - 900 * size, live: true }); };
const stands = (look, how) => { const { W, H, size, pad } = measures(look, how); return standing(look, W, H, { k: size, x: pad, y: H - 14 - 900 * size, live: true }); };
/** How large the two figures can be between the letters and the edge, and the canvas they need. */
function measures(look, { left, right, floor, above }) {
  const u = tallest(look), out = reach(look), more = beyond(look), up = above ? 15 : 12, space = gap(look), size = Math.min((right - left) / (1016 - 46 - GAP + space + Math.max(46, out) + more), (floor + up) / (900 + u)), pad = Math.ceil(Math.max(150, out + 12) * size), wide = (475 * 2 + space) * size, middle = Math.min(Math.max((left + right) / 2, left + 8 + out * size + wide / 2), more ? right - more * size - wide / 2 : Infinity);
  return { size, pad, wide, middle, W: Math.ceil(wide + 2 * pad), H: Math.ceil((900 + u) * size + 24) };
}
function dressed(hero, look, how) {
  const { W, H, size, pad, wide, middle } = measures(look, how), { ink, plate } = stands(look, how), { floor } = how, top = canvas("h-layer"); fit(top, W, H).drawImage(ink, 0, 0, W, H);
  Object.assign(hero.style, { left: px(middle - wide / 2 - pad), top: px(floor + 14 - H), width: px(W), height: px(H) });
  const metal = plate && gold(W, H, plate, 1, 6, 0.1, true); hero.append(...[metal, top].filter(Boolean));
  const X = (x) => pad + x * size, Y = (y) => H - 14 - (900 - y) * size, eyes = eyesOf(look, "front"); let swims = null; if (metal && ripples(look)) wave(hero, metal.foil, Y(300));
  for (const m of loose(look, "front", size)) {
    const c = m.canvas, left = X(m.x + m.left), top = Y(m.y + m.top), e = el("span", { className: "h-loose", css: { left: px(left), top: px(top), width: c.style.width, height: c.style.height, transformOrigin: `${-m.left * size}px ${-m.top * size}px` } }, c); hero.append(e);
    if (m.sort === "swim") swims = { e, left, top }; if (!motion.on || !entering) continue;
    // Once, when the page opens: what hangs swings twice, and what swims swims one round.
    if (m.sort === "swing") e.animate([[0, 11], [0.24, -8], [0.5, 5], [0.74, -2.2], [1, 0]].map(([offset, a]) => ({ offset, transform: `rotate(${a}deg)`, easing: "ease-in-out" })), { duration: 1150 });
    else e.animate(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * 2 * Math.PI - Math.PI / 2, side = Math.cos(a + Math.PI / 2), x = Math.cos(a) * 74 * size, y = (Math.sin(a) + 1) * 30 * size - Math.cos(a) * 14 * size; return { transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scaleX(${(Math.sign(side || 1) * Math.max(0.3, Math.min(1, Math.abs(side) * 1.6))).toFixed(2)})` }; }), { duration: 1200, easing: "cubic-bezier(.35,.1,.4,1)" });
  }
  if (eyes) { const o = swims ?? { e: hero, left: 0, top: 0 }; o.e.append(gaze(eyes.map((e) => ({ x: X(e.x) - o.left, y: Y(e.y) - o.top, r: e.r * size })), GAZE.front)); }
  const now = Object.values(look).map((g) => g?.id).join(); if (metal && motion.on && worn && worn !== now) { let t = 0; const f = metal.foil; f.reveal = 0; run((ms) => { t = Math.min(1, t + ms / 900); f.reveal = t * 1.5; wake(); if (t === 1) { f.reveal = 2; return false; } }); }
  worn = now; wake();
}

/** What you've finished, as three cards. They lie on the sheet, or on the cloth under your own card. */
function beasts(k, slim, cls = "") {
  const f = board.finished, all = f.easy + f.medium + f.hard;
  return el("div", { className: cls }, el("h2", { textContent: all ? `${all} ${all === 1 ? "quest" : "quests"} finished` : "The first card is waiting" }), el("ul", { className: "h-beasts" }, ...[["Easy", f.easy], ["Medium", f.medium], ["Hard", f.hard]].map(([name, n], i) => beast(i + 1, name, n, k, slim))));
}

/** One card per size of quest, in its metal. Until the first one is finished, the creature is a drawing that waits for its ink. */
function creature(d, n, k) { const w = Math.round(82 * k), h = Math.round(114 * k), inset = 6, art = { x: inset, y: inset, w: w - inset * 2, h: h - inset * 2 }; return { w, h, plate: () => rarity(n ? "S" : "B", d, w, h, art, inset) }; }
function beast(d, name, n, k, slim) {
  const { w, h, plate } = creature(d, n, k), top = canvas("h-layer");
  paints.push(() => place(fit(top, w, h), n ? BEAST[d] : `${BEAST[d]}-line`, { x: w * 0.1, y: h * 0.14, w: w * 0.8, h: h * 0.72 }));
  const card = el("span", { className: "h-beast", css: { width: px(w), height: px(h) } }, el("span", { className: "stock" }), gold(w, h, plate, d, d * 3, 0.08), top);
  return el("li", {}, card, el("span", {}, n ? el("b", { textContent: n }) : null, el("span", { className: "h-size", textContent: name }), el("small", { textContent: !n ? "none yet" : slim ? METAL[d] : `${METAL[d]} card${n === 1 ? "" : "s"}` })));
}
