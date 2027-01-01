// The big moments. This file is small: everything else is loaded only when a scene is waiting.
//   waiting(board)                  the scene that waits for the card to be turned, or null. It gets ready in quiet moments.
//   playScene(id, { from, to, covered })  plays it. `from` is the card on the page, `to` the new portrait (see face.js).
//                                   `covered()` is called once the page can't be seen: now the card below can change.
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
export async function playScene(id, more) { const s = await load(); readying = null; return s.play(id, { ...more, moving: motion.on }); }
export async function stillOf(id, w = 300, h = w * 1.68) { return (await load()).still(id, w, h); }
export function forget() { readying = null; studio?.then((s) => s.forget()); }
