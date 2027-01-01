// The big moments. This file is small: everything else is loaded only when a scene is waiting.
//   waiting(board)                  the scene that waits for the card to be turned, or null. It gets ready in quiet moments.
//   playScene(id, { from, to, covered })  plays it. `from` is the card on the page, `to` the new portrait (see face.js).
//                                   The card answers at once, also if the scene isn't ready yet. `covered()` is called once the page can't be seen: now the card below can change.
//                                   Resolves when it's over and the page is as it was. Rejects if it can't be shown: play the plain turn then.
//   stillOf(id, w, h)               its picture, as a canvas, for the wardrobe
//   forget()                        the page is closed: gives back what was prepared
import { scenesWaiting } from "../legend/data.js";
import { motion } from "../../shared/motion.js";

let studio = null, readying = null;
const quiet = (f) => (window.requestIdleCallback ?? ((g) => setTimeout(g, 60)))(f, { timeout: 4000 });
const load = () => (studio ??= import("./play.js").catch((e) => { studio = null; throw e; }));

export function waiting(board) {
  const next = board?.player && scenesWaiting(board.player.level, board.kept ?? {})[0];
  if (!next) { forget(); return null; }
  if (readying !== next.id) { readying = next.id; quiet(() => readying === next.id && load().then((s) => readying === next.id && s.prepare(next.id)).catch(() => {})); }
  return next;
}
/** The answer to the click, in the same moment: the card comes up and begins to turn, slower and slower, until the scene is ready and takes over from there. */
const LIFT = 220, pose = (ms) => { const p = Math.min(1, ms / LIFT), up = 1 - (1 - p) ** 3; return { size: 1 + 0.035 * up, turn: 12 * up + (ms > LIFT ? 24 * (1 - Math.exp((LIFT - ms) / 1700)) : 0) }; };
export const cardAt = ({ size, turn }) => `perspective(2200px) scale(${size.toFixed(4)}) rotateY(${turn.toFixed(3)}deg)`;
export function lift(card) {
  if (!card?.animate) return null;
  if (!motion.on) { const a = card.animate([{ filter: "brightness(1.3)" }], { duration: 1, fill: "both" }); return { drop: () => a.cancel() }; }
  const long = 7000, keys = []; for (let ms = LIFT / 11; ms < long; ms += ms < LIFT ? LIFT / 11 : 90) keys.push({ offset: ms / long, transform: cardAt(pose(ms)) }); keys.push({ offset: 1, transform: cardAt(pose(long)) });
  const a = card.animate(keys, { duration: long, fill: "both" }), now = () => Math.min(long, a.currentTime ?? 0);
  // The turn goes on from `pose()`. If nothing comes, the card lies down again.
  return { up: () => new Promise((r) => setTimeout(r, Math.max(0, LIFT - now()))), pose: () => pose(now()), drop: () => a.cancel(), back: () => { const from = cardAt(pose(now())); a.cancel(); card.animate([{ transform: from }, { transform: cardAt(pose(0)) }], { duration: 260, easing: "cubic-bezier(.3,0,.2,1)" }); } };
}
let on = false;
export async function playScene(id, more) {
  if (on) return; on = true; const lifted = lift(more.from);
  try { const s = await load(); readying = null; return await s.play(id, { ...more, lifted, moving: motion.on }); } catch (e) { (lifted?.back ?? lifted?.drop)?.(); throw e; } finally { on = false; }
}
export async function stillOf(id, w = 300, h = w * 1.68) { return (await load()).still(id, w, h); }
export function forget() { readying = null; studio?.then((s) => s.forget()); }
