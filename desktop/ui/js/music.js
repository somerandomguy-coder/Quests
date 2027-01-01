// Background music: it starts by itself when Quests opens, all moods shuffled, and once it's turned off it stays off. A small song card under the top bar.
// Plays through <audio>, so a track is streamed and never kept whole in memory. Timers run only during a fade, a pause between tracks or a duck.
import { el } from "./card.js";
import { svg, path } from "./signs.js";
import { MOODS, TRACKS } from "../music/tracks.js";

/** All moods in one shuffle, or only one of them. */
const ALL = { id: "all", name: "Everything", says: `all ${TRACKS.length} tracks, shuffled` }, CHOICES = [ALL, ...MOODS];

const KEY = "quests-music", OUT = "quests-music-out", FILES = new URL("../music/", import.meta.url);
const read = (key, or) => { try { return JSON.parse(localStorage.getItem(key)) ?? or; } catch { return or; } };
const kept = read(KEY, {}), saved = { on: kept.on !== false, mood: CHOICES.some((m) => m.id === kept.mood) ? kept.mood : ALL.id, last: kept.last, volume: kept.volume >= 0 && kept.volume <= 1 ? +kept.volume : 0.5 };
const save = () => localStorage.setItem(KEY, JSON.stringify(saved)), fits = (t) => !!t && (saved.mood === ALL.id || t.mood === saved.mood);

// ---------- Which track ----------
const broken = new Set(), bag = [];
let track = null, last = TRACKS.find((t) => t.id === saved.last) ?? null; // also after a restart, so Quests never opens twice in a row with the same track
/** The next track of this mood: every one once in mixed order, then mixed again, and never the same one twice in a row. Without the ones ticked in listen.html. */
function pick() {
  const out = read(OUT, []), good = TRACKS.filter((t) => fits(t) && !broken.has(t.id)), use = good.filter((t) => !out.includes?.(t.id)), from = use.length ? use : good;
  const left = bag.filter((t) => from.includes(t)); bag.length = 0; bag.push(...left);
  if (!bag.length) { bag.push(...from); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
  if (bag.length > 1 && bag[0] === last) bag.push(bag.shift());
  return bag.shift() ?? null;
}

// ---------- Sound ----------
// A deck is one playing track. Usually there is one. While two cross there are two: the old one goes down as the new one comes up.
const decks = new Set(), low = { at: 1, to: 1, speed: 0 }, STEP = 40, PAUSE = 1400;
let deck = null, moving = 0, then = 0, pause = 0, ducked = 0, waiting = false;
// The ear hears half the power as much more than half as loud, so the slider is curved.
const loud = (d) => Math.min(1, d.at ** 1.6 * low.at * saved.volume ** 1.8);
const apply = () => { for (const d of decks) d.audio.volume = loud(d); };
/** Brings every level a bit closer to where it's going, and stops its own timer when all are there. */
function move() {
  const t = performance.now(), gone = t - then; let busy = false; then = t;
  for (const v of [...decks, low]) { if (v.at === v.to) continue; const by = v.speed * gone; v.at = v.at < v.to ? Math.min(v.to, v.at + by) : Math.max(v.to, v.at - by); if (v.at !== v.to) busy = true; else if (v.to === 0 && v.audio) v.gone(); }
  apply(); if (!busy) { clearInterval(moving); moving = 0; }
}
const fade = (v, to, ms) => { v.to = to; v.speed = 1 / Math.max(ms, 1); if (!moving) { then = performance.now(); moving = setInterval(move, STEP); } };
function drop(d) { decks.delete(d); d.audio.onended = d.audio.onerror = null; d.audio.pause(); d.audio.removeAttribute("src"); d.audio.load(); }
const leave = (d, ms) => { d.leaves = true; d.gone = () => drop(d); d.audio.onended = () => drop(d); d.at ? fade(d, 0, ms) : drop(d); };

/** Everything but this one goes down. */
const others = (d, ms) => { for (const x of [...decks]) if (x !== d && !x.leaves) leave(x, ms); };

/** Starts a track, and the one before goes down only once the new one sounds. A file that's missing or broken is left out until the app starts again, and the next one plays. */
async function start(t, ms) {
  clearTimeout(pause); pause = 0;
  if (!t) { others(null, 900); deck = null; track = null; saved.on = false; save(); return paint(); }
  const audio = new Audio(), d = (deck = { audio, at: 0, to: 0, speed: 0, gone() {} }); decks.add(d); track = last = t; saved.last = t.id; save();
  const skip = () => { if (d.failed) return; d.failed = true; drop(d); if (deck !== d) return; deck = null; broken.add(t.id); if (saved.on) start(pick(), 600); };
  audio.onerror = skip; audio.onended = () => { drop(d); if (deck !== d) return; deck = null; pause = setTimeout(() => start(pick(), 300), PAUSE); };
  audio.volume = 0; audio.src = new URL(`${t.id}.ogg`, FILES); paint();
  try { await audio.play(); }
  catch (e) { if (e.name === "NotAllowedError") { drop(d); if (deck === d) { deck = null; track = null; wait(); paint(); } } else if (e.name !== "AbortError") skip(); return; }
  if (deck !== d) return; waiting = false; unwait(); others(d, 900); if (saved.on) fade(d, 1, ms); paint();
}
function turnOn(ms = 1200) {
  saved.on = true; save(); waiting = false; unwait();
  if (!deck) return start(pick(), ms);
  const d = deck; d.gone = () => {}; d.audio.play().then(() => { if (deck === d && saved.on) fade(d, 1, ms); }, () => {}); paint();
}
function turnOff() {
  saved.on = false; save(); waiting = false; unwait(); clearTimeout(pause); pause = 0; others(deck, 500);
  if (deck) { const d = deck; d.gone = () => d.audio.pause(); d.at ? fade(d, 0, 500) : d.audio.pause(); } paint();
}
const toggle = () => (saved.on && !waiting ? turnOff() : turnOn());
function next() { saved.on = true; save(); return start(pick(), 700); }
function choose(mood) { const same = saved.mood === mood; if (same && saved.on && !waiting) return; saved.mood = mood; if (same) return turnOn(); bag.length = 0; next(); }

/** Music lies under everything else: a scene with its own sound asks for a quieter moment. */
export const duck = (seconds = 2) => { const until = Math.max(ducked, performance.now() + seconds * 1000); ducked = until; fade(low, 0.2, 300); setTimeout(() => { if (ducked === until) { ducked = 0; fade(low, 1, 1400); } }, until - performance.now()); };

// The app may start sound by itself. A browser lets it start only after a click or a key, so there the music waits for the first one. Both ways it comes up slowly.
const FIRST = ["pointerdown", "pointerup", "keydown"];
const first = (e) => { if (!waiting || e.target.closest?.("#music-card") || e.key === "Escape") return; waiting = false; unwait(); start(pick(), 3000); };
const unwait = () => { for (const n of FIRST) removeEventListener(n, first, true); };
function wait() { waiting = true; for (const n of FIRST) addEventListener(n, first, true); }

// ---------- The song card ----------
const DRAWING = {
  all: ["M3 7.5h3.6c4.6 0 6.2 9 10.8 9H21", "M3 16.5h3.6c1.8 0 3.1-1.4 4.2-3M13.2 10.4c1.1-1.6 2.4-2.9 4.2-2.9H21", "M18.4 4.9 21 7.5l-2.6 2.6M18.4 13.9l2.6 2.6-2.6 2.6"],
  tavern: ["M12 9.7c-1 2.7-5.2 3.9-5.2 7.4 0 2.8 2.3 4.7 5.2 4.7s5.2-1.9 5.2-4.7c0-3.5-4.2-4.7-5.2-7.4z", "M11.1 10.9V4.8h1.8v6.1", "M11.1 4.8 14.7 2.4l1 1.5-2.8 1.8", "M12.6 2.1l.7 1.1M15.4 5.2l.7 1.1", "M13.5 15.6a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z", "M10 19.3h4"],
  medieval: ["M6.5 21.5V6c0-2.3 2.2-3.4 4-2.1 2.3 1.7 4.4.9 7.5-.9.9 6.8-3 13.5-11.5 18.5z", "M9.3 7.5v9.8M12 8.2v6.6M14.7 7.8v3.7", "M4.5 21.8h5"],
  adventure: ["M12 21.8V2.5", "M12 4.5h6l2.2 2.2L18 8.9h-6z", "M12 11H6.2L4 13.2l2.2 2.2H12z", "M8.5 21.8h7"],
};
const GLYPH = { note: ["M9 18.2V6.3l10-2.3v11.7", "M9 18.2c0 1.3-1.2 2.3-2.7 2.3S3.6 19.7 3.6 18.5s1.2-2.3 2.7-2.3 2.7.8 2.7 2z", "M19 15.7c0 1.3-1.2 2.3-2.7 2.3s-2.7-.8-2.7-2 1.2-2.3 2.7-2.3 2.7.8 2.7 2z"], off: ["M3.5 20.5 20.5 3.5"], play: ["M8 5.5v13l10.5-6.5z"], pause: ["M8.5 5.5v13M15.5 5.5v13"], next: ["M6 6v12l8.5-6z", "M17.5 6v12"], quiet: ["M4 9.5h3.5L12 5.5v13l-4.5-4H4z", "M15 9.5c1.3 1.5 1.3 3.5 0 5"] };
const glyph = (lines, cls = "glyph") => { const g = svg(24, 24, cls); g.append(...lines.map((d) => path(d))); return g; };
const time = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
let button = null, card = null, parts = null;

/** The button for the top bar, with the same looks as the two switches beside it. Its card lies in the page, closed, until it's pressed. */
export function musicButton() {
  if (button) return button;
  button = el("button", { type: "button", className: "quiet", id: "music", data: { name: "Music" } });
  card = el("div", { id: "music-card", popover: "auto" }); card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "Music");
  const moods = CHOICES.map((m) => { const b = el("button", { type: "button", className: "mood", data: { mood: m.id }, title: m.says[0].toUpperCase() + m.says.slice(1), onclick: () => choose(m.id) }, glyph(DRAWING[m.id], "drawing"), el("span", { textContent: m.name })); return b; });
  const title = el("p", { className: "song" }), by = el("p", { className: "by" }), play = el("button", { type: "button", className: "play", autofocus: true, onclick: toggle }), skip = el("button", { type: "button", className: "skip", title: "Next track", onclick: next, aria: { label: "Next track" } }, glyph(GLYPH.next));
  const volume = el("input", { type: "range", min: 0, max: 100, step: 5, value: Math.round(saved.volume * 100), title: "Volume", aria: { label: "Volume" }, oninput: () => { saved.volume = volume.value / 100; volume.style.setProperty("--full", `${volume.value}%`); apply(); }, onchange: save }); volume.style.setProperty("--full", `${volume.value}%`);
  const now = el("div", { className: "now", aria: { live: "polite" } }, title, by), credits = el("button", { type: "button", className: "credits", textContent: "Credits", onclick: openCredits });
  const group = el("div", { className: "moods" }, moods); group.setAttribute("role", "group"); group.setAttribute("aria-label", "Mood");
  card.append(el("div", { className: "sheet" }, group, now, el("div", { className: "keys" }, play, skip, el("span", { className: "loud" }, glyph(GLYPH.quiet), volume)), credits));
  // The page's own keys (arrows, n, z) don't work from in here.
  card.addEventListener("keydown", (e) => { if (e.key !== "Escape") e.stopPropagation(); });
  card.addEventListener("beforetoggle", (e) => { if (e.newState === "open") { paint(); addEventListener("resize", place); place(); } else removeEventListener("resize", place); button.setAttribute("aria-expanded", e.newState === "open"); });
  parts = { moods, title, by, play }; document.body.append(card); button.popoverTargetElement = card; button.setAttribute("aria-haspopup", "dialog"); button.setAttribute("aria-expanded", "false");
  paint(); keys(); if (saved.on) { wait(); setTimeout(() => { if (waiting) start(pick(), 3000); }, 1200); } return button; // first the board, then the music
}
/** Under its button, and always inside the window. */
/** Under the button, below the whole bar. Set before the card is shown, when it has no size yet, so the width comes from the style sheet. */
function place() {
  const b = button.getBoundingClientRect(), w = "296px*var(--t,1)", under = Math.max(b.bottom, ...[...document.querySelectorAll(".tools .line")].map((e) => e.getBoundingClientRect().bottom));
  card.style.left = `clamp(8px, calc(${Math.round(b.left + b.width / 2)}px - ${w}/2), calc(100vw - ${w} - 8px))`; card.style.top = `${Math.round(under + 6)}px`;
}

/** What the button and the card say. */
function paint() {
  if (!button) return; const sounds = saved.on && !waiting, mood = CHOICES.find((m) => m.id === saved.mood);
  button.replaceChildren(glyph([...GLYPH.note, ...(saved.on ? [] : GLYPH.off)]), el("span", { textContent: "Music" })); button.dataset.on = saved.on; button.setAttribute("aria-label", `Music, ${saved.on ? "on" : "off"}`); button.title = track && sounds ? `${track.title}, ${track.by}` : "Music";
  for (const b of parts.moods) b.setAttribute("aria-pressed", b.dataset.mood === saved.mood);
  const none = !TRACKS.some((t) => fits(t) && !broken.has(t.id)), say = (e, text) => { if (e.textContent !== text) e.textContent = text; };
  say(parts.title, none ? "No music here" : fits(track) ? track.title : mood.name); say(parts.by, none ? "The files couldn't be played." : fits(track) ? `${track.by}, ${time(track.s)}` : `${mood.says[0].toUpperCase()}${mood.says.slice(1)}`);
  parts.play.replaceChildren(glyph(sounds ? GLYPH.pause : GLYPH.play)); parts.play.setAttribute("aria-label", sounds ? "Pause the music" : "Play music"); parts.play.title = sounds ? "Pause" : "Play"; parts.play.dataset.on = sounds;
  const m = navigator.mediaSession; if (!m) return;
  m.metadata = track ? new MediaMetadata({ title: track.title, artist: track.by, album: `Quests: ${mood.name}` }) : null; m.playbackState = sounds ? "playing" : track ? "paused" : "none";
}
/** The keys on the keyboard and headphones that play, pause and skip, also while another window is in front. */
function keys() { const m = navigator.mediaSession; if (m) for (const [name, run] of [["play", () => turnOn()], ["pause", turnOff], ["stop", turnOff], ["nexttrack", next], ["previoustrack", null], ["seekbackward", null], ["seekforward", null]]) try { m.setActionHandler(name, run); } catch { /* an older browser doesn't know this one */ } }

let list = null;
/** Who made the music, and where it's from. The licences ask for this. */
function openCredits() {
  if (!list) {
    const line = (t) => el("li", {}, el("b", { textContent: t.title }), ` by ${t.by}. `, el("a", { href: t.page, target: "_blank", rel: "noreferrer", textContent: "Page", aria: { label: `Page of ${t.title}` } }), ", ", el("a", { href: t.where, target: "_blank", rel: "noreferrer", textContent: t.licence, aria: { label: `${t.licence}, the licence of ${t.title}` } }));
    list = el("dialog", { id: "music-credits" }, el("div", { className: "sheet" }, el("h2", { id: "music-credits-title", textContent: "The music" }), el("p", { textContent: "Made and shared by these musicians. For this app the tracks were trimmed, brought to the same loudness and made smaller." }),
      el("div", { className: "makers", tabIndex: 0, role: "group", aria: { label: "Tracks" } }, MOODS.map((m) => el("section", {}, el("h3", { textContent: m.name }), el("ul", {}, TRACKS.filter((t) => t.mood === m.id).map(line))))), el("div", { className: "foot" }, el("button", { type: "button", className: "main", textContent: "Close", onclick: () => list.close() }), el("a", { href: new URL("listen.html", FILES).href, textContent: "Listen to them one by one" }))));
    list.setAttribute("aria-labelledby", "music-credits-title"); list.addEventListener("click", (e) => { if (e.target === list) list.close(); }); list.addEventListener("keydown", (e) => { if (e.key !== "Escape") e.stopPropagation(); }); list.addEventListener("close", () => button.focus({ preventScroll: true })); document.body.append(list);
  }
  card.hidePopover(); list.showModal(); list.querySelector(".main").focus({ preventScroll: true }); list.querySelector(".makers").scrollTop = 0;
}
