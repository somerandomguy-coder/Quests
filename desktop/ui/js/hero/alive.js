// SPOILERS. Nam, please close this file: it moves things that wait for you on the hero page.
//
// What answers the pointer on the card and on the sheet. Nothing here runs by itself: every part stops when the pointer rests, and without movement all of it lies still.
import { motion } from "../../shared/motion.js";
import { el, px } from "../card.js";
import { run, wake } from "../foil.js";
import { INK, CREAM, TAU, fit } from "./ink.js";
import { scatter } from "./sights.js";

const layer = () => el("canvas", { className: "h-layer", aria: { hidden: "true" } });
/** Listens as long as `node` is on the page. */
function onMove(node, use) { const move = (e) => { if (!node.isConnected) return removeEventListener("pointermove", move); use(e); }; setTimeout(() => addEventListener("pointermove", move, { passive: true })); }

/** A dark slit that turns towards the pointer, and gets narrow when it comes near. `r` is how large the circle around it is. */
export function slit({ x, y, r, path }) {
  const c = layer(), W = Math.ceil(r * 0.7), H = Math.ceil(r * 2), g = fit(c, W, H); g.translate(W / 2, H / 2); g.fillStyle = INK; g.fill(path(r));
  Object.assign(c.style, { left: px(x - W / 2), top: px(y - H / 2) });
  onMove(c, (e) => {
    if (!motion.on) { c.style.transform = ""; return; }
    const q = c.parentElement.getBoundingClientRect(), k = q.width / (c.parentElement.offsetWidth || 1), dx = (e.clientX - q.x) / k - x, dy = (e.clientY - q.y) / k - y, far = Math.hypot(dx, dy) || 1, m = Math.min(1, far / (r * 1.4)) * r * 0.12;
    c.style.transform = `translate(${((dx / far) * m).toFixed(1)}px, ${((dy / far) * m).toFixed(1)}px) scaleX(${(0.36 + 0.64 * Math.min(1, far / (r * 2.2))).toFixed(3)})`;
  });
  return c;
}

/** Rings around one point. Each turns a little with the pointer, at a speed of its own. */
export function wheels({ x, y, rings }) {
  const box = el("span", { className: "h-layer", aria: { hidden: "true" } }), all = rings.map((q) => { const c = layer(), R = Math.ceil(q.r), g = fit(c, 2 * R, 2 * R); g.translate(R, R); q.paint(g); Object.assign(c.style, { left: px(x - R), top: px(y - R), transform: `rotate(${q.rest}deg)` }); return [c, q]; }); box.append(...all.map(([c]) => c));
  onMove(box, (e) => { const q = box.getBoundingClientRect(), k = motion.on ? Math.max(-1, Math.min(1, (e.clientX - q.x - q.width / 2) / (innerWidth / 2))) + Math.max(-1, Math.min(1, (e.clientY - q.y - q.height / 2) / innerHeight)) * 0.5 : 0; for (const [c, r] of all) c.style.transform = `rotate(${(r.rest + k * r.far).toFixed(2)}deg)`; });
  return box;
}

/** Small things in the air. They lie still, and the wind of the pointer carries them. */
export function specks(w, h, what) {
  const [l, t, r, b] = what.box.map((v) => v * w), flat = what.flat ?? 0.5, W = Math.round(r - l), H = Math.round(b - t), c = layer(), g = fit(c, W, H);
  Object.assign(c.style, { left: px(l), top: px(t) });
  const all = scatter(what, w);
  const paint = () => { g.clearRect(0, 0, W, H); for (const p of all) { g.fillStyle = p.c; g.beginPath(); g.ellipse(p.x, p.y, p.s, p.s * flat, p.a, 0, TAU); g.fill(); } };
  let last = null, blowing = false; paint();
  const blow = () => { if (blowing) return; blowing = true; run((ms) => {
    const k = Math.exp(-ms / 620), s = ms / 1000; let most = 0;
    for (const p of all) { p.x += p.u * s; p.y += p.v * s; p.a += p.u * s * 0.03; p.u *= k; p.v *= k; most = Math.max(most, Math.abs(p.u) + Math.abs(p.v)); const q = p.s; if (p.x < -q) p.x += W + 2 * q; if (p.x > W + q) p.x -= W + 2 * q; if (p.y < -q) p.y += H + 2 * q; if (p.y > H + q) p.y -= H + 2 * q; }
    paint(); if (most < 3 || !c.isConnected || !motion.on) { blowing = false; return false; }
  }); };
  onMove(c, (e) => {
    const now = { x: e.clientX, y: e.clientY, t: e.timeStamp }, was = last; last = now; if (what.fall && motion.on && was && now.t - was.t < 120) { const f = Math.min(40, Math.hypot(now.x - was.x, now.y - was.y)) * 3; for (const p of all) p.v = Math.min(w * (0.6 + (p.s / w) * 24), p.v + f); return blow(); } if (!motion.on || !was || now.t - was.t > 120) return;
    const q = c.getBoundingClientRect(), k = q.width / W || 1, X = (now.x - q.x) / k, Y = (now.y - q.y) / k, near = w * 0.3; if (X < -near || Y < -near || X > W + near || Y > H + near) return;
    for (const p of all) { const d = Math.hypot(p.x - X, p.y - Y); if (d < near) { const f = (1 - d / near) * 7; p.u = Math.max(-170, Math.min(170, p.u + (now.x - was.x) * f)); p.v = Math.max(-170, Math.min(170, p.v + (now.y - was.y) * f)); } } blow();
  });
  return c;
}

/** When the pointer comes onto the figures, one ring runs over the metal from there. `top`: nothing above this line starts one. */
export function wave(box, foil, top) {
  let inside = false, going = false;
  onMove(box, (e) => {
    const q = box.getBoundingClientRect(), x = e.clientX - q.x, y = e.clientY - q.y, now = x > 0 && x < q.width && y > top && y < q.height; if (now === inside) return; inside = now;
    if (!now || going || !motion.on) return; going = true; let t = 0;
    run((ms) => { t += ms / 1100; foil.wave = t < 1 ? [x, y, 1 + t * 520] : null; wake(); if (t >= 1) { going = false; return false; } });
  });
}
