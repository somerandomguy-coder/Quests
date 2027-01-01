// SPOILERS. Nam, please close this file.
//
// What Nam has, what's still face down, and what's worn. Only the choices are saved. Everything else follows from the level and the finished quests.
import { board } from "../app.js";
import { invoke } from "../../shared/backend.js";
import { SLOTS, CAN_BE_EMPTY, gearAt, wornAt, outfitsAt, titlesFor, titlesAhead, scenesWaiting } from "../legend/data.js";
import { drawn, wearable } from "./parts.js";

const levelOf = (b) => b.player?.level ?? 1;
/** How far the story may go. While a big moment waits for the card to be turned, it ends just before it, however high the level is. */
const until = (b) => { const level = levelOf(b), [scene] = scenesWaiting(level, b.kept ?? {}); return scene ? scene.level - 1 : level; };

/** Saves a choice. The page doesn't wait for it, and doesn't have to be drawn again. */
export function keep(key, value) { if ((board.kept[key] ?? null) === value) return; value === null ? delete board.kept[key] : (board.kept[key] = value); invoke("keep", { key, value }).catch(() => {}); }

// ---------- Gear ----------
const turned = new Set(); // two pieces can come at one level, so the level alone doesn't say which of them was turned
const owned = (b, to = until(b)) => gearAt(to).owned.filter((g) => drawn(g.id));
/** Up to which level the pieces have been turned over. On the first start with an old database, only the newest one is new. */
function seenTo(b) { if (b.kept["gear.seen"] !== undefined) return +b.kept["gear.seen"] || 1; const newest = Math.max(1, ...owned(b, levelOf(b)).map((g) => g.level)); return Math.max(1, newest - 1); }
/** Pieces that were won and still lie face down, in the order they're turned. The one Nam expects comes first. */
export function facedown(b = board) { const to = seenTo(b); return owned(b).filter((g) => g.level > to && !turned.has(g.id)).sort((x, y) => x.level - y.level || !!x.secret - !!y.secret); }
/** The level whose moment the page tells: the name of the stage, the clothes and the tale always belong to the same one. While the card waits, that's the last moment that was turned over. */
export function momentOf(b = board) { const to = until(b), [next] = facedown(b); return to < levelOf(b) && next ? Math.min(to, next.level - 1) : to; }
/** Every slot with what's in it: { slot, pieces, down }. */
export function slots(b = board) { const down = new Set(facedown(b).map((g) => g.id)), all = owned(b); return SLOTS.map((slot) => ({ slot, pieces: all.filter((g) => g.slot === slot), down })); }
/** What the hero wears now: { slot: piece or null }. Pieces that are still face down wait. */
export function lookOf(b = board) {
  const to = momentOf(b), down = new Set(facedown(b).map((g) => g.id)), look = wornAt(to, b.kept), before = gearAt(to > 100 ? 1 : Math.min(to, seenTo(b))).worn; // after 100, whatever still waits is replaced by what you set out with
  for (const slot of SLOTS) if (look[slot] && (down.has(look[slot].id) || !drawn(look[slot].id))) look[slot] = before[slot] && drawn(before[slot].id) ? before[slot] : owned(b).findLast((g) => g.slot === slot && !down.has(g.id)) ?? null;
  for (const g of owned(b)) if (g.level > to && turned.has(g.id) && (b.kept[`wear.${g.slot}`] ?? g.id) === g.id) look[g.slot] = g; // one of two that came together, turned over while the card still waits
  return look;
}
/** What the hero wears once the card was turned for this scene. */
export const lookAfter = (scene, b = board) => lookOf({ ...b, kept: { ...b.kept, [`scene.${scene.id}`]: "seen", "gear.seen": String(Math.max(seenTo(b), scene.level)) } });
/** What the hero would wear without any choices. */
export const usual = (b = board) => lookOf({ ...b, kept: Object.fromEntries(Object.entries(b.kept).filter(([k]) => !k.startsWith("wear."))) });
/** Puts on one piece, or takes it off with null. Wearing what the level gives isn't a choice, so then the next new piece can take its place. */
export function wear(slot, id) { const usual = gearAt(until(board)).worn[slot]?.id ?? null; keep(`wear.${slot}`, id === usual ? null : (id ?? "none")); }
export const canTakeOff = (slot) => CAN_BE_EMPTY.includes(slot);
export function wearAll(outfit) { for (const slot of SLOTS) outfit ? wear(slot, outfit[slot]?.id ?? null) : keep(`wear.${slot}`, null); }
export function turnPiece(g) {
  turned.add(g.id); if (!facedown().some((x) => x.level <= g.level)) keep("gear.seen", String(g.level)); keep(`wear.${g.slot}`, null); wear(g.slot, g.id);
}
/** For a scene that was seen: what was won up to its level doesn't have to be turned over again. What came later still waits. */
export function turnedOver(b = board, level = Infinity) { const all = facedown(b).filter((g) => g.level <= level); for (const g of all) turned.add(g.id); if (all.length) keep("gear.seen", String(Math.max(...all.map((g) => g.level)))); }
/** Earlier selves, oldest first, without the one of today. */
export const earlier = (b = board) => outfitsAt(until(b)).slice(1).reverse().map((o) => ({ ...o, worn: wearable(o.worn) })).filter((o, i, all) => !i || !same(o.worn, all[i - 1].worn));
/** The very first time: writes down what counts as seen, so that from now on everything new waits on its face, also if Nam doesn't look for a while. */
export function remember() {
  if (!board?.player) return false;
  if (board.kept["gear.seen"] === undefined) keep("gear.seen", String(seenTo(board)));
  if (board.kept["title.seen"] === undefined) keep("title.seen", won().slice(0, -1).map((t) => t.id).join(","));
  return true;
}
export const same = (a, b) => SLOTS.every((s) => (a[s]?.id ?? null) === (b[s]?.id ?? null));

// ---------- Titles ----------
let known = null, count = null; // walking through every finished quest is only done once for each board
function titles(b) { if (known !== b.done || count?.level !== levelOf(b)) { known = b.done; count = { level: levelOf(b), won: titlesFor(b), ahead: null }; } return count; }
/** Won, in the order they were won. */
export const won = (b = board) => titles(b).won;
export const ahead = (b = board) => (titles(b).ahead ??= titlesAhead(b));
/** Won, but still on its face. On the first start with an old database that's only the newest one. */
export function fresh(b = board) { const all = won(b), seen = b.kept["title.seen"]; if (seen === undefined) return all.slice(-1); const ids = new Set(seen.split(",")); return all.filter((t) => !ids.has(t.id)); }
export function turnTitles() { keep("title.seen", won().map((t) => t.id).join(",")); }
/** The title that's worn, or null. */
export function titleOf(b = board) { const t = won(b).find((t) => t.id === b.kept.title); return t && !fresh(b).some((f) => f.id === t.id) ? t : null; }
export const wearTitle = (id) => keep("title", id);
