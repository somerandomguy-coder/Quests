// One camera over one table. Pitch 0 looks straight down, and more pitch looks towards the far edge.
const DEEP = 1500; // how strong the perspective is, in pixels

/** pose: { x, y, zoom, pitch, yaw, ox, oy }. x and y are the spot on the map that sits at ox, oy from the window's centre. */
export function matrix(c, w, h) {
  const s = Math.sin(c.yaw), k = Math.cos(c.yaw), z = c.zoom, cp = Math.cos(c.pitch), sp = Math.sin(c.pitch) / DEEP;
  const ux = k * z, uy = -s * z, u0 = -(c.x * ux + c.y * uy), vx = s * z, vy = k * z, v0 = -(c.x * vx + c.y * vy);
  const wx = -vx * sp, wy = -vy * sp, w0 = 1 - v0 * sp, cx = w / 2 + c.ox, cy = h / 2 + c.oy;
  return [ux + cx * wx, uy + cx * wy, u0 + cx * w0, vx * cp + cy * wx, vy * cp + cy * wy, v0 * cp + cy * w0, wx, wy, w0];
}

/** Map to screen: [x, y, scale]. */
export function project(m, x, y) {
  const w = m[6] * x + m[7] * y + m[8];
  return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w, 1 / w];
}

export function invert(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = 1 / (a * A + b * B + c * C);
  return [A * D, (c * h - b * i) * D, (b * f - c * e) * D, B * D, (a * i - c * g) * D, (c * d - a * f) * D, C * D, (b * g - a * h) * D, (a * e - b * d) * D];
}

/** Screen to map. */
export function unproject(m, sx, sy) {
  const q = invert(m), w = q[6] * sx + q[7] * sy + q[8];
  return [(q[0] * sx + q[1] * sy + q[2]) / w, (q[3] * sx + q[4] * sy + q[5]) / w];
}

export const blend = (a, b, t) => {
  const out = {};
  for (const k of ["x", "y", "zoom", "pitch", "yaw", "ox", "oy"]) out[k] = k === "zoom" ? a[k] * (b[k] / a[k]) ** t : a[k] + (b[k] - a[k]) * t;
  return out;
};
