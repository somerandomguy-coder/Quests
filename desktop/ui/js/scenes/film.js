// A small film studio: one canvas over the window, a camera above the table, and light.
// A scene says what's there at a time `t`, and the same time always gives the same picture.
import { SHADERS, MORE } from "./light.js";

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
/** How far `t` is between a and b, 0 to 1. */
export const part = (t, a, b) => clamp((t - a) / (b - a));
export const ease = {
  out: (t) => 1 - (1 - t) ** 3, out5: (t) => 1 - (1 - t) ** 5, in: (t) => t ** 3, in2: (t) => t * t, both: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), soft: (t) => t * t * (3 - 2 * t),
  /** Goes past its end and comes back. */
  over: (t, k = 1.7) => 1 + (k + 1) * (t - 1) ** 3 + k * (t - 1) ** 2,
  /** Pulls back before it goes. */
  wind: (t, k = 1.5) => t * t * ((k + 1) * t - k),
  /** Swings around its end and comes to rest: 0 to 1. */
  spring: (t, n = 2.5, damp = 5) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-damp * t) * Math.cos(n * TAU * t)),
};
export function rng(seed) { let a = seed * 7919 + 11; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Where something is and how it's turned. Each step works in the space of the one before. */
export class Place {
  constructor(m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) { this.m = m; }
  times(b) { const a = this.m, o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return new Place(o); }
  move(x, y, z = 0) { return this.times([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
  size(x, y = x, z = 1) { return this.times([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]); }
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return this.times([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return this.times([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return this.times([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  point(x, y, z = 0) { const m = this.m; return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]]; }
}
export const at = (x, y, z = 0) => new Place().move(x, y, z);

const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
function invert([a, b, c, d, e, f, g, h, i]) { const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C || 1e-9; return [A / D, (c * h - b * i) / D, (b * f - c * e) / D, B / D, (a * i - c * g) / D, (c * d - a * f) / D, C / D, (b * g - a * h) / D, (a * e - b * d) / D]; }

export class Film {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = (this.gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" }));
    if (!gl) throw new Error("No WebGL");
    this.half = Boolean(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));
    gl.getExtension("OES_texture_float_linear");
    this.far = 1500; this.cam = [0, 0, 1]; this.programs = {}; this.targets = {}; this.dots = [];
    // The light of the moment. Scenes change these.
    this.light = { lamp: [0, -200, 300], key: [1, 1, 1], room: [1, 1, 1], reach: 600 };
    this.glow = 1; this.rays = { on: 0, x: 0, y: 0, long: 0.6 };
  }

  /** Builds the shaders in the background, if the browser can. */
  async ready(rest = () => new Promise((r) => setTimeout(r)), needs = []) {
    const gl = this.gl, later = gl.getExtension("KHR_parallel_shader_compile"), all = [];
    for (const [name, [v, f]] of Object.entries({ ...SHADERS, ...Object.fromEntries(needs.map((n) => [n, MORE[n]])) })) {
      const p = gl.createProgram(), made = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([type, text]) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); return s; });
      gl.linkProgram(p); all.push([name, p, made]);
    }
    for (const [name, p, made] of all) {
      while (later && !gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 8));
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${made.map((s) => gl.getShaderInfoLog(s)).join("\n")}${gl.getProgramInfoLog(p)}`);
      const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const { name: n } = gl.getActiveUniform(p, i); u[n.replace("[0]", "")] = gl.getUniformLocation(p, n); }
      this.programs[name] = { p, u }; await rest();
    }
    this.corners = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.corners); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.many = gl.createVertexArray(); gl.bindVertexArray(this.many); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.list = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.list);
    for (const [i, n, o] of [[1, 3, 0], [2, 3, 12], [3, 4, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); gl.vertexAttribDivisor(i, 1); }
    if (needs.includes("leaf")) {
      this.stack = gl.createVertexArray(); gl.bindVertexArray(this.stack); gl.bindBuffer(gl.ARRAY_BUFFER, this.corners); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); this.pile = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.pile);
      let o = 0; for (const [i, n] of [[1, 3], [2, 3], [3, 3], [4, 4], [5, 4], [6, 2]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 76, o); gl.vertexAttribDivisor(i, 1); o += n * 4; }
    }
    if (needs.includes("ribbon") || needs.includes("silk")) { this.long = gl.createVertexArray(); gl.bindVertexArray(this.long); this.line = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.line); let o = 0; for (const [i, n] of [[0, 3], [1, 2], [2, 2], [3, 2]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, o); o += n * 4; } }
    if (needs.includes("stars")) {
      this.sky = gl.createVertexArray(); gl.bindVertexArray(this.sky); gl.bindBuffer(gl.ARRAY_BUFFER, this.corners); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); this.points = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.points);
      for (const [i, n, o] of [[1, 4, 0], [2, 4, 16], [3, 4, 32]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); gl.vertexAttribDivisor(i, 1); }
    }
    if (needs.includes("prick")) { this.field = gl.createVertexArray(); gl.bindVertexArray(this.field); gl.bindBuffer(gl.ARRAY_BUFFER, this.corners); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); this.seeds = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.seeds); for (const [i, o] of [[1, 0], [2, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(i, 1); } }
    if (needs.includes("thread")) { this.yarn = gl.createVertexArray(); gl.bindVertexArray(this.yarn); this.spun = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.spun); for (const [i, n, o] of [[0, 2, 0], [1, 4, 8], [2, 2, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); } }
    gl.bindVertexArray(null);
    const one = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }); this.blank = this.picture(one);
    const g = one.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 1, 1); this.plain = this.picture(one);
  }

  /** A canvas or picture on the graphics card. Give `old` to change one that's there. */
  picture(source, { old, wrap = false, mip = true } = {}) {
    const gl = this.gl, t = old ?? { id: gl.createTexture() };
    gl.bindTexture(gl.TEXTURE_2D, t.id); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (old && t.w === source.width && t.h === source.height) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (!old) { const edge = wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE; for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, edge], [gl.TEXTURE_WRAP_T, edge]]) gl.texParameteri(gl.TEXTURE_2D, n, v); }
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    t.w = source.width; t.h = source.height; return t;
  }

  /** What `draw` draws, kept as a picture. `box` is a part of the window. It's upside down: its `y` runs the other way. */
  snap([x, y, w, h], draw) {
    const gl = this.gl, k = this.k, t = { id: gl.createTexture(), f: gl.createFramebuffer(), w: Math.round(w * k), h: Math.round(h * k) }, was = [this.w, this.h, this.cam]; gl.bindTexture(gl.TEXTURE_2D, t.id); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, t.w, t.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.id, 0); this.into(t); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.w = w; this.h = h; this.cam = [x + w / 2, y + h / 2, 1]; draw(); [this.w, this.h, this.cam] = was; this.into(this.targets.full ?? null); return t;
  }
  forgetPicture(t) { if (!t) return; this.gl.deleteTexture(t.id); if (t.f) this.gl.deleteFramebuffer(t.f); }

  size(w, h) {
    const k = Math.min(devicePixelRatio || 1, Math.sqrt(3.4e6 / (w * h)), 2); this.w = w; this.h = h; this.k = k;
    const W = Math.round(w * k), H = Math.round(h * k); if (this.canvas.width === W && this.canvas.height === H && this.targets.full) return;
    this.canvas.width = W; this.canvas.height = H; for (const t of Object.values(this.targets)) { this.gl.deleteTexture(t.id); this.gl.deleteFramebuffer(t.f); } this.targets = {};
    const make = (name, w, h) => {
      const gl = this.gl, t = { id: gl.createTexture(), f: gl.createFramebuffer(), w: Math.max(2, Math.round(w)), h: Math.max(2, Math.round(h)) };
      gl.bindTexture(gl.TEXTURE_2D, t.id); gl.texImage2D(gl.TEXTURE_2D, 0, this.half ? gl.RGBA16F : gl.RGBA8, t.w, t.h, 0, gl.RGBA, this.half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.id, 0); this.targets[name] = t;
    };
    make("full", W, H); for (let i = 1; i <= 6; i++) make(`b${i}`, W / 2 ** i, H / 2 ** i); make("r1", W / 2, H / 2); make("r2", W / 2, H / 2);
  }

  into(t) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); gl.viewport(0, 0, t ? t.w : this.canvas.width, t ? t.h : this.canvas.height); }
  use(name) { const s = this.programs[name]; this.gl.useProgram(s.p); return (this.u = s.u); }
  set(name, ...v) { const l = this.u[name], gl = this.gl; if (l === undefined) return; if (v.length === 1 && v[0].length === 9) gl.uniformMatrix3fv(l, false, v[0]); else if (v.length === 1 && v[0].length === 16) gl.uniformMatrix4fv(l, false, v[0]); else if (v.length === 1 && v[0].length === 12) gl.uniform4fv(l, v[0]); else gl[`uniform${v.length}f`](l, ...v); }
  hold(unit, t, name) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t.id); if (this.u[name] !== undefined) gl.uniform1i(this.u[name], unit); }

  // ---------- One picture ----------

  begin() { const gl = this.gl; this.into(this.targets.full); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.vao); this.window = null; }
  camera() { this.set("uCam", ...this.cam); this.set("uView", this.w, this.h); this.set("uFar", this.far); this.set("uScale", this.k); }

  /** From here on, prints can be cut off at a frame: `box` on the plane of `place`. */
  frame(place, box, round = 0) {
    const m = place.m, [cx, cy, z] = this.cam, f = z / this.far;
    // Rows of the matrix from that plane to the window, turned around.
    const rows = invert([m[0] * z, m[4] * z, (m[12] - cx) * z, m[1] * z, m[5] * z, (m[13] - cy) * z, -m[2] * f, -m[6] * f, 1 - m[14] * f]);
    this.window = { to: [rows[0], rows[3], rows[6], rows[1], rows[4], rows[7], rows[2], rows[5], rows[8]], box, round };
  }
  clip(on, grow = [0, 0, 0, 0]) { const w = on && this.window; this.set("uClipR", w ? w.round : -1); if (w) { const [a, b, c, d] = w.box; this.set("uClip", a - grow[0], b - grow[1], c + grow[2], d + grow[3]); this.set("uToCard", w.to); } }

  /** Draws a print. `box` is where it lies around its place: x, y, width, height. */
  print(place, box, { ink, plate, kind = 3, detail = 1.5, alpha = 1, clip = true, grow, round = null, tint = [1, 1, 1], flat = null, wave = null, heat = [0, 0, 0], after = [1, 1], glow = 0, rim = null, cut = [0, 0, 1, 1], light = {}, seed = 4, fine = 1, grain = 1, soak = 1, boost = 1, uncover = false, worn = false, smear = 0 } = {}) {
    if (alpha < 0.003) return;
    const gl = this.gl, L = { ...this.light, ...light }, m = place.m; this.use("print"); this.camera(); gl.bindVertexArray(this.vao);
    this.set("uM", m); this.set("uBox", ...box); this.set("uUV", ...cut);
    const X = unit(m[0], m[1], m[2]), Y = unit(m[4], m[5], m[6]), Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], s = Z[2] < 0 ? -1 : 1; this.set("uTurn", [...X, ...Y, Z[0] * s, Z[1] * s, Z[2] * s]);
    this.hold(0, ink ?? this.blank, "uInk"); this.hold(1, plate ?? this.blank, "uPlate"); this.set("uHas", ink ? 1 : 0, plate ? 1 : 0);
    if (plate) this.set("uTexel", fine / plate.w, fine / plate.h);
    this.set("uKind", kind); this.set("uGrain", grain); this.set("uSoak", soak); this.set("uBoost", boost); this.set("uUncover", +uncover); this.set("uWorn", +worn); this.set("uDetail", detail); this.set("uSeed", seed); this.set("uAlpha", alpha); this.set("uTint", ...tint); this.set("uFlat", ...(flat ?? [-1, 0, 0]));
    this.set("uLamp", ...L.lamp); this.set("uKey", ...L.key); this.set("uRoom", ...L.room); this.set("uLampR", L.reach);
    this.set("uRoundR", round ? round[4] : -1); if (round) this.set("uRound", ...round.slice(0, 4));
    this.set("uWave", ...(wave ?? [0, 0, 0, 0])); this.set("uHeat", ...heat); this.set("uAfter", ...after); this.set("uGlow", glow); this.set("uSmear", smear);
    this.set("uRim", ...(rim ? [rim.x, rim.y, 0, 1] : [0, 0, 0, 0])); if (rim) this.set("uRimColor", ...rim.color);
    this.clip(clip, grow); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  cloth(tile, { cover = 1, room = 1, rings = [], shadow = [0, 0, 0, 0], shade = [30, 0], spill = [0, 0, 0], spillAt = [0, 0, 400, 400], light = {}, hole = 0, slide = [0, 0], glint = [0, 0, 0] } = {}) {
    if (cover < 0.003) return;
    const gl = this.gl, L = { ...this.light, ...light }; this.use("cloth"); gl.bindVertexArray(this.vao); this.camera(); this.set("uCam", 0, 0, 1);
    this.set("uM", new Place().m); this.set("uBox", -this.w / 2, -this.h / 2, this.w, this.h); this.set("uUV", 0, 0, 1, 1); this.hold(0, tile, "uTile");
    this.set("uRing", [0, 1, 2].flatMap((i) => rings[i] ?? [0, 0, 0, 0])); this.set("uShadow", ...shadow); this.set("uShade", ...shade); this.set("uSpill", ...spill); this.set("uSpillAt", ...spillAt);
    this.set("uLamp", ...L.lamp); this.set("uKey", ...L.key); this.set("uLampR", L.reach); this.set("uRoomLight", room); this.set("uCover", cover); this.set("uHole", hole); this.set("uSlide", ...slide); this.set("uGlint", ...glint); this.clip(hole > 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  beam(place, box, { tint, alpha = 1, time = 0, soft = [0.3, 1], clip = true, grow } = {}) {
    if (alpha < 0.003) return; const gl = this.gl; this.use("beam"); gl.bindVertexArray(this.vao); this.camera(); this.set("uM", place.m); this.set("uBox", ...box); this.set("uUV", 0, 0, 1, 1);
    this.set("uTint", ...tint); this.set("uAlpha", alpha); this.set("uTime", time); this.set("uSoft", ...soft); this.clip(clip, grow); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** Many thin plates at once: `data` has 19 numbers for each, see LEAF_V. */
  leaves(place, box, data, n, { plate, halo, back, cells = [1, 1], heat = [0, 0, 0], cut = [0, 0, 0, 1], clip = false, grow, detail = 1.5, fine = 1, grain = 1, alpha = 1, seed = 2, light = {} }) {
    if (!n) return; const gl = this.gl, L = { ...this.light, ...light }; this.use("leaf"); this.camera(); gl.bindVertexArray(this.stack); gl.bindBuffer(gl.ARRAY_BUFFER, this.pile); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * 19), gl.STREAM_DRAW);
    this.set("uM", place.m); this.set("uBox", ...box); this.hold(0, plate, "uPlate"); this.hold(1, halo, "uHalo"); this.hold(2, back ?? this.blank, "uBack"); this.set("uTexel", fine / plate.w, fine / plate.h); this.set("uCells", ...cells); this.set("uHeat", ...heat); this.set("uCut", ...cut); this.set("uDetail", detail); this.set("uGrain", grain); this.set("uSeed", seed); this.set("uAlpha", alpha);
    this.set("uLamp", ...L.lamp); this.set("uKey", ...L.key); this.set("uRoom", ...L.room); this.set("uLampR", L.reach); this.clip(clip, grow); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.bindVertexArray(this.vao);
  }
  /** Fire along the x axis of `place`. */
  fire(place, box, { way, flow, time, wide = 1, alpha = 1 }) { const gl = this.gl; this.use("fire"); gl.bindVertexArray(this.vao); this.camera(); this.set("uM", place.m); this.set("uBox", ...box); this.set("uUV", 0, 0, 1, 1); this.set("uWay", ...way); this.set("uFlow", flow[0], flow[1], 0, 0); this.set("uTime", time); this.set("uWide", wide); this.set("uAlpha", alpha); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

  /** Falling water, as large as `box`. */
  falls(place, box, { body, flow, line = [1e4, 0, 0, 0], rush = 0, tint = [1, 1, 1], sun = [0, 0, 0], alpha = 1, clip = true }) { if (alpha < 0.003) return; const gl = this.gl; this.use("falls"); gl.bindVertexArray(this.vao); this.camera(); this.set("uM", place.m); this.set("uBox", ...box); this.set("uUV", 0, 0, 1, 1); this.set("uBody", ...body, 0); this.set("uFlow", flow); this.set("uLine", ...line); this.set("uRush", rush); this.set("uTint", ...tint); this.set("uSun", ...sun); this.set("uAlpha", alpha); this.clip(clip); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  /** Puts a long body on the graphics card: 9 numbers for each corner, two corners for each point of its curve. */
  lay(data, n) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.line); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * 9), gl.STREAM_DRAW); }
  /** Draws the one that was laid down last, from one of its points to another. */
  ribbon(from, to, { ink, plate, gold = [1e4, 1, 1], dark = [0, 0, 0], heat = [0, 0, 0], flat = null, shift = [0, 0, 0], tube = 0.5, detail = 1.2, fine = 1, grain = 1, alpha = 1, seed = 4, boost = 1, soak = 1, clip = false, light = {} }) {
    const gl = this.gl, L = { ...this.light, ...light }; this.use("ribbon"); this.set("uBoost", boost); this.set("uSoak", soak); gl.bindVertexArray(this.long); this.camera(); this.hold(0, ink, "uInk"); this.hold(1, plate, "uPlate"); this.set("uTexel", fine / plate.w, fine / plate.h); this.set("uShift", ...shift); this.set("uGold", ...gold); this.set("uDark", ...dark); this.set("uHeat", ...heat); this.set("uFlat", ...(flat ?? [0, 0, 0, 0])); this.set("uTube", tube); this.set("uDetail", detail); this.set("uGrain", grain); this.set("uSeed", seed); this.set("uAlpha", alpha);
    this.set("uLamp", ...L.lamp); this.set("uKey", ...L.key); this.set("uRoom", ...L.room); this.set("uLampR", L.reach); this.clip(clip); gl.drawArrays(gl.TRIANGLE_STRIP, from * 2, (to - from + 1) * 2); gl.bindVertexArray(this.vao);
  }

  /** Puts stars on the graphics card, once: twelve numbers each, see STARS_V. */
  strew(data) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.points); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); this.many_ = data.length / 12; }
  /** Draws them. `place` is where (0, 0) lies in the window and how large a unit is. */
  stars(place, eye, now, { sun = [0, 0, 0, 0], loose = [0, 0], turn = [0, 0] } = {}) { if (!this.many_ || now[3] < 0.003) return; const gl = this.gl; this.use("stars"); gl.bindVertexArray(this.sky); this.set("uPlace", ...place); this.set("uEye", ...eye); this.set("uLoose", ...loose); this.set("uTurn", Math.sin(turn[0]), Math.cos(turn[0]), Math.sin(turn[1]), Math.cos(turn[1])); this.set("uView", this.w, this.h); this.set("uNow", ...now); this.set("uSun", ...sun); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.many_); gl.bindVertexArray(this.vao); }
  /** Puts one long line on the graphics card, once: points [x, y, width, colour]. */
  spin(points) {
    const n = points.length, d = new Float32Array(n * 16); let tx = 1, ty = 0;
    points.forEach(([x, y, w, c], i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 1e-4) { tx = (b[0] - a[0]) / l; ty = (b[1] - a[1]) / l; } for (const v of [-1, 1]) d.set([x, y, -ty / 2, tx / 2, v, i / (n - 1), w, c], (i * 2 + (v > 0 ? 1 : 0)) * 8); });
    const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.spun); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); this.long_ = n;
  }
  thread(place, now, { tint, tint2 = tint, wide = 1, least = 0, sun = [0, 0, 0, 0] }) { if (now[0] <= 0 || now[1] < 0.003) return; const gl = this.gl; this.use("thread"); gl.bindVertexArray(this.yarn); this.set("uPlace", ...place); this.set("uView", this.w, this.h); this.set("uWide", wide, least); this.set("uNow", ...now); this.set("uTint", ...tint); this.set("uTint2", ...tint2); this.set("uSun", ...sun); gl.drawArrays(gl.TRIANGLE_STRIP, 0, Math.min(this.long_, Math.ceil(now[0] * (this.long_ - 1)) + 1) * 2); gl.bindVertexArray(this.vao); }
  drop(place, [x, y, r, tip], { neck = 0.2, flat = 1, gloss = 1, alpha = 1, inside = [0, 0, 0], shine = [1, 1, 1] } = {}) { if (alpha < 0.003) return; const gl = this.gl, top = Math.min(tip, y - r * 1.3) - 0.5; this.use("drop"); gl.bindVertexArray(this.vao); this.camera(); this.set("uM", place.m); this.set("uBox", x - r * 1.6, top, r * 3.2, y + r * 1.5 - top); this.set("uUV", 0, 0, 1, 1); this.set("uDrop", x, y, r, tip); this.set("uForm", neck, flat, gloss, alpha); this.set("uInside", ...inside); this.set("uShine", ...shine); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  /** The sky, as large as `box`. See DAWN. */
  dawn(place, box, { sun, sky, front, disc, disc2 = disc, calm = 1, grain = 4, alpha = 1, clip = true, seed = 9, light = {} }) { if (alpha < 0.003) return; const gl = this.gl, L = { ...this.light, ...light }; this.use("dawn"); gl.bindVertexArray(this.vao); this.camera(); this.set("uM", place.m); this.set("uBox", ...box); this.set("uUV", 0, 0, 1, 1); this.set("uTurn", [1, 0, 0, 0, 1, 0, 0, 0, 1]); this.set("uSeed", seed); this.set("uSun", ...sun); this.set("uSky", ...sky); this.set("uFront", ...front); this.set("uDisc", ...disc); this.set("uDisc2", ...disc2); this.set("uCalm", calm); this.set("uGrain", grain); this.set("uAlpha", alpha); this.set("uLamp", ...L.lamp); this.set("uKey", ...L.key); this.set("uRoom", ...L.room); this.set("uLampR", L.reach); this.clip(clip); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

  /** Paper that is snow. See SNOW. `now`: how far beyond the card, how much dusk, where the snow begins, how cold. */
  snow(place, box, { now, move = [0, 0, 1, 1], shade = 0.5, alpha = 1 }) { if (alpha < 0.003) return; const gl = this.gl; this.use("snow"); gl.bindVertexArray(this.vao); this.camera(); this.set("uM", place.m); this.set("uBox", ...box); this.set("uUV", 0, 0, 1, 1); this.set("uNow", ...now); this.set("uMove", ...move); this.set("uShade", shade); this.set("uAlpha", alpha); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  gust(place, box, now, tint) { if (now[1] < 0.003) return; const gl = this.gl; this.use("gust"); gl.bindVertexArray(this.vao); this.camera(); this.set("uM", place.m); this.set("uBox", ...box); this.set("uUV", 0, 0, 1, 1); this.set("uNow", ...now, 0); this.set("uTint", ...tint); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

  // ---------- A page that's only paper (level 70). Everything here counts in window pixels. ----------
  /** Draws only where nothing is yet. */
  under(on = true) { const gl = this.gl; if (on) gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
  /** `tear` is how deep it lies, how far the page has fallen, from where to where. Without `light` it takes away everything that's still page. */
  rift(tear, rag, light = null) {
    const gl = this.gl; this.use("rift"); gl.bindVertexArray(this.vao); this.camera(); this.set("uCam", 0, 0, 1); this.set("uM", new Place().m); this.set("uBox", -this.w / 2, -this.h / 2, this.w, this.h); this.set("uUV", 0, 0, 1, 1); this.set("uTear", ...tear); this.set("uRag", ...rag, 0); this.set("uMode", light ? 1 : 0);
    if (!light) { gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); return; }
    this.set("uDim", ...light.dim, 0); this.set("uSpot", ...light.spot); this.set("uSpill", ...light.spill); this.set("uCard", ...(light.shadow ?? [0, 1, 0]), 0); this.set("uCardAt", ...(light.card ?? [0, 0, 0, 0])); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /** What lies above the tear, with a picture of it, and it rolls up. `roll`: how far, how wide, how soft, how much wind. */
  flap(tear, rag, photo, at_, roll, time, glow, { dim, spot }) { const gl = this.gl; this.use("flap"); gl.bindVertexArray(this.vao); this.set("uDim", ...dim, 0); this.set("uSpot", ...spot); this.hold(0, photo, "uInk"); this.set("uView", this.w, this.h); this.set("uFar", this.far); this.set("uScale", this.k); this.set("uTear", ...tear); this.set("uRag", ...rag, 0); this.set("uRoll", ...roll); this.set("uPhoto", ...at_); this.set("uTime", time); this.set("uGlow", ...glow); gl.drawArrays(gl.TRIANGLES, 0, 96 * 40 * 6); }
  /** Draws the long body that was laid down last as a band of silk. */
  silk(from, to, { look, time = 0, alpha = 1 }) { if (to <= from) return; const gl = this.gl; this.use("silk"); gl.bindVertexArray(this.long); this.camera(); this.set("uLook", ...look); this.set("uTime", time); this.set("uAlpha", alpha); gl.drawArrays(gl.TRIANGLE_STRIP, from * 2, (to - from + 1) * 2); gl.bindVertexArray(this.vao); }
  heaven(place, box, { now, sun, tint = [1, 1, 1], alpha = 1 }) { const gl = this.gl; this.use("heaven"); gl.bindVertexArray(this.vao); this.camera(); this.set("uM", place.m); this.set("uBox", ...box); this.set("uUV", 0, 0, 1, 1); this.set("uNow", ...now); this.set("uSun", ...sun, ...(sun.length < 4 ? [0] : [])); this.set("uTint", ...tint); this.set("uAlpha", alpha); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  wipe(now, tint = [1, 1, 1]) { const gl = this.gl; this.use("wipe"); gl.bindVertexArray(this.vao); this.camera(); this.set("uCam", 0, 0, 1); this.set("uM", new Place().m); this.set("uBox", -this.w / 2, -this.h / 2, this.w, this.h); this.set("uUV", 0, 0, 1, 1); this.set("uNow", ...now); this.set("uTint", ...tint); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

  // ---------- Dark metal with dots in it (level 85) ----------
  /** See DEEP. `lights` is eight times four numbers. */
  deep(place, box, { lights, tide, card, warm, cold, now }) { if (now[0] < 0.003) return; const gl = this.gl; this.use("deep"); gl.bindVertexArray(this.vao); this.camera(); this.set("uM", place.m); this.set("uBox", ...box); this.set("uUV", 0, 0, 1, 1); gl.uniform4fv(this.u.uL, lights); this.set("uTide", ...tide, 0, 0); this.set("uCard", ...card); this.set("uWarm", ...warm); this.set("uCold", ...cold); this.set("uNow", ...now); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  /** Puts the dots on the graphics card, once: eight numbers each, see PRICK_V. */
  sow(data) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.seeds); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); this.sown = data.length / 8; }
  pricks(place, { lights, tide, card, warm, cold, eye, wind, now }) { if (!this.sown) return; const gl = this.gl; this.use("prick"); gl.bindVertexArray(this.field); this.camera(); this.set("uM", place.m); gl.uniform4fv(this.u.uL, lights); this.set("uTide", ...tide, 0, 0); this.set("uCard", ...card); this.set("uWarm", ...warm); this.set("uCold", ...cold); this.set("uEye", ...eye); this.set("uWind", ...wind); this.set("uNow", ...now); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.sown); gl.bindVertexArray(this.vao); }

  /** One spark for the next `flush`. `cover` 0 is pure light, 1 hides what's behind it. */
  dot(x, y, z, size, color, { cover = 0, long = 1, turn = 0 } = {}) { this.dots.push(x, y, z, size, long, turn, color[0], color[1], color[2], cover); }
  flush(how = "dots") {
    const n = this.dots.length / 10; if (!n) return; const gl = this.gl; this.use(how); this.camera(); gl.bindVertexArray(this.many); gl.bindBuffer(gl.ARRAY_BUFFER, this.list);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.dots), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); this.dots.length = 0; gl.bindVertexArray(this.vao);
  }

  /** Glow and rays, and onto the window. */
  end() {
    const gl = this.gl, T = this.targets, pass = (name, from, to, more) => { this.into(to); this.use(name); this.hold(0, from, "uT"); this.set("uPx", 1 / from.w, 1 / from.h); more?.(); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    gl.bindVertexArray(this.vao); gl.disable(gl.BLEND);
    pass("bright", T.full, T.b1); for (let i = 1; i < 6; i++) pass("down", T[`b${i}`], T[`b${i + 1}`]);
    if (this.rays.on > 0) { const from = () => this.set("uFrom", this.rays.x / this.w + 0.5, 0.5 - this.rays.y / this.h); pass("rays", T.b1, T.r1, () => { from(); this.set("uLong", this.rays.long); this.set("uK", 1); }); pass("rays", T.r1, T.r2, () => { from(); this.set("uLong", this.rays.long * 0.3); this.set("uK", 1); }); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = 6; i > 1; i--) pass("up", T[`b${i}`], T[`b${i - 1}`], () => this.set("uK", 0.82)); gl.disable(gl.BLEND);
    this.into(null); this.use("lens"); this.hold(0, T.full, "uT"); this.hold(1, T.b1, "uBloom"); this.hold(2, this.rays.on > 0 ? T.r2 : this.blank, "uRays"); this.set("uGains", 0.34 * this.glow, this.rays.on, 0); this.set("uView", this.w, this.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** Gives all memory back. */
  free() { this.gl.getExtension("WEBGL_lose_context")?.loseContext(); this.canvas.width = this.canvas.height = 1; this.canvas.remove(); }
}

/** Keys: [second, { numbers }, how it gets there]. Gives all numbers at `t`. */
export function track(keys, t, mix = blend) {
  let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++; if (i === keys.length - 1 || t <= keys[0][0]) return keys[t <= keys[0][0] ? 0 : i][1];
  const [a, A] = keys[i], [b, B, how = ease.both] = keys[i + 1]; return mix(A, B, how(part(t, a, b)));
}
export const blend = (a, b, v) => (typeof a === "number" ? lerp(a, b ?? a, v) : Array.isArray(a) ? a.map((x, i) => blend(x, b[i], v)) : Object.fromEntries(Object.keys(a).map((n) => [n, blend(a[n], b[n], v)])));
/** A push that dies away: 1 at the start, then swinging to rest. */
export const ring = (t, n = 9, damp = 7) => (t < 0 ? 0 : Math.exp(-damp * t) * Math.cos(n * TAU * t));
