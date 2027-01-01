// The sheet of paper: the graphics card keeps the map as a picture, and only the light on it changes with the lamp.
import { GROUND, DRAWING, ROAD, PIN, BACK, LIGHT, NOISE, part } from "./shaders.js";
import { matrix, invert } from "./camera.js";
import { draw, TINT } from "./drawings.js";
import { clamp, lerp } from "./ink.js";

const PAGE = 2048, VARIANTS = 12; // that many different drawings for each kind and size
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = (this.gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" }));
    if (!gl) throw new Error("This PC can't draw the map.");
    this.sheet = [-400, -400, 400, 400];
    this.ring = [0, 0, 0, 0];
    this.spark = [0, 0, 1, 0]; // where gold is being laid, on the map
    this.lift = 0;
    this.reveal = 1e9; // how far the walked way can be seen
    this.ahead = 1;
    this.grow = 1;
    this.places = new Map(); // what stands on the map
    this.plates = new Map(); // the drawings themselves, each made once
    this.roads = [];
    this.pins = [];
    this.route = null;
    this.view = [2, 2, 1];
  }

  program({ vertex, fragment }) {
    const gl = this.gl, p = gl.createProgram(), shaders = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, source]) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(p, s); return s; });
    gl.linkProgram(p);
    return { p, shaders, u: {} };
  }

  /** Waits until the graphics process has done everything so far. A question asked before that makes the whole page wait for the answer. */
  async settled() {
    const gl = this.gl, sign = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sign) return;
    gl.flush();
    for (let n = 0; n < 200 && !gl.isContextLost() && gl.getSyncParameter(sign, gl.SYNC_STATUS) !== gl.SIGNALED; n++) await wait(8);
    gl.deleteSync(sign);
  }

  /** Everything that takes time, in small steps, so that the page never stops for it. */
  async ready(rest = () => wait(0)) {
    const gl = this.gl;
    await this.settled();
    const ext = gl.getExtension("KHR_parallel_shader_compile"); await rest();
    this.sharp = gl.getExtension("EXT_texture_filter_anisotropic"); await rest();
    this.programs = { ...Object.fromEntries(Object.entries({ ground: GROUND, drawing: DRAWING, road: ROAD, pin: PIN }).map(([k, v]) => [k, [0, 1].map((n) => this.program(part(v, n)))])), back: this.program(BACK), light: this.program(LIGHT) };
    const all = Object.values(this.programs).flat(), noise = await makeNoise(rest);
    this.noise = this.texture(gl.REPEAT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, NOISE, NOISE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.words = this.texture();
    this.print([]);
    this.coasts = [this.texture(), this.texture()];
    this.rects = [[0, 0, 1, 1], [0, 0, 1, 1]];
    for (const t of this.coasts) this.fillCoast(t, { w: 2, h: 2, data: new Float32Array(4).fill(-300) });
    this.makeAtlas();
    this.instances = gl.createBuffer();
    this.drawingVao = gl.createVertexArray();
    gl.bindVertexArray(this.drawingVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instances);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(i, 1); }
    this.pinBuffer = gl.createBuffer();
    this.pinVao = gl.createVertexArray();
    gl.bindVertexArray(this.pinVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pinBuffer);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.vertexAttribDivisor(0, 1);
    this.empty = gl.createVertexArray();
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.colour = this.texture(); this.surface = this.texture();
    this.plain = [gl.createFramebuffer(), gl.createFramebuffer()];
    if (ext) while (!all.every(({ p }) => gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR))) await wait(10);
    await this.settled();
    for (const { p, u, shaders } of all) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(shaders.map((s) => gl.getShaderInfoLog(s)).join("\n") || gl.getProgramInfoLog(p));
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
      await rest();
    }
  }

  texture(wrap = this.gl.CLAMP_TO_EDGE) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
    return t;
  }

  // ---------- The atlas: every drawing is made once, on a 2D canvas ----------

  makeAtlas() {
    this.shelf = { page: 0, x: 4, y: 4, h: 0 };
    this.res = clamp(Math.max(innerWidth / 1080, innerHeight / 760) * Math.min(2, devicePixelRatio) * 1.3, 1.7, 2.8);
    this.depth = 0;
    this.allocate(1);
  }

  /** Room for more drawings. What's already there is copied on the graphics card. */
  allocate(depth) {
    const gl = this.gl, old = this.atlas, had = this.depth, aniso = this.sharp;
    this.atlas = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.atlas);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 7, gl.RGBA8, PAGE, PAGE, depth);
    for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, n, v);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    if (old) {
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, f);
      for (let i = 0; i < had; i++) { gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, old, 0, i); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 0, 0, PAGE, PAGE); }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      gl.deleteFramebuffer(f); gl.deleteTexture(old);
    }
    this.depth = depth; this.mips = true;
  }

  /** Paints one drawing into the atlas. Takes a few milliseconds. */
  paint(key) {
    const [kind, size, variant] = key.split("|"), plate = draw(kind, +size, +variant * 7919 + 13), [w, h] = plate.size, pad = 5, gl = this.gl, res = this.res;
    const c = (this.sketchpad ??= document.createElement("canvas")), W = Math.min(PAGE - 8, Math.ceil(w * res) + pad * 2), H = Math.min(PAGE - 8, Math.ceil(h * res) + pad * 2);
    c.width = W; c.height = H;
    plate.paint(c.getContext("2d", { alpha: false, willReadFrequently: true }), pad, pad, res);
    const s = this.shelf;
    if (s.x + W + 4 > PAGE) { s.x = 4; s.y += s.h + 4; s.h = 0; }
    if (s.y + H + 4 > PAGE) { s.page++; s.x = 4; s.y = 4; s.h = 0; }
    if (s.page >= this.depth) this.allocate(s.page + 1);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.atlas);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, s.x, s.y, s.page, W, H, 1, gl.RGBA, gl.UNSIGNED_BYTE, c);
    this.mips = true;
    this.plates.set(key, { box: [plate.box[0] - pad / res, plate.box[1] - pad / res, W / res, H / res], source: [s.x / PAGE, s.y / PAGE, W / PAGE, H / PAGE], page: s.page });
    s.x += W + 4; s.h = Math.max(s.h, H);
  }

  /** Paints what's still missing, for at most `ms`. Returns false when there's more to do. */
  paintSome(ms) {
    const end = performance.now() + ms;
    for (const p of this.places.values()) if (!this.plates.has(p.plate)) { if (performance.now() > end) return false; this.paint(p.plate); }
    return true;
  }

  place(id, kind, size, seed, state) {
    const old = this.places.get(id), p = old ?? { shown: 2, pencil: 0, fade: 0, wash: 0.85 };
    Object.assign(p, { plate: `${kind}|${size}|${seed % VARIANTS}`, tint: TINT[kind], live: true }, state);
    if (!old) this.places.set(id, p);
    return p;
  }

  // ---------- Land and roads ----------

  fillCoast(texture, { w, h, data }) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, data);
  }

  /** The new coast. The old one is kept, so the change can be shown. */
  setCoast(field) {
    this.coasts.reverse(); this.rects.reverse();
    this.fillCoast(this.coasts[1], field);
    this.rects[1] = field.rect;
  }

  ribbon(path, along) {
    const gl = this.gl, data = new Float32Array(path.length * 10);
    for (let i = 0; i < path.length; i++) {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
      data.set([path[i][0], path[i][1], -nx, -ny, along[i], path[i][0], path[i][1], nx, ny, along[i]], i * 10);
    }
    const vao = gl.createVertexArray(), buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const [i, n, o] of [[0, 2, 0], [1, 2, 8], [2, 1, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 20, o); }
    return { vao, buffer, count: path.length * 2, length: along.at(-1) };
  }

  drop(r) { if (r) { this.gl.deleteVertexArray(r.vao); this.gl.deleteBuffer(r.buffer); } }

  setRoads(roads) {
    const old = new Map(this.roads.map((r) => [r.key, r]));
    this.roads.forEach((r) => this.drop(r));
    this.roads = roads.filter((r) => r.path.length > 1).map((r) => ({ ...this.ribbon(r.path, r.along), key: r.key, walked: r.walked, gold: old.get(r.key)?.gold ?? 0, fade: old.get(r.key)?.fade ?? 0 }));
  }

  setRoute(path) {
    this.drop(this.route);
    this.route = path.length > 1 ? this.ribbon(path, path.map((p, i) => i)) : null;
  }

  // ---------- Words on the map ----------

  /** Tells the map where its words are, so that no line runs through them. `list` holds boxes on the sheet, in pixels. */
  print(list) {
    const gl = this.gl, k = 0.5, c = (this.wordpad ??= document.createElement("canvas")).getContext("2d", { alpha: false });
    c.canvas.width = Math.max(2, Math.round(this.view[0] * k)); c.canvas.height = Math.max(2, Math.round(this.view[1] * k));
    c.setTransform(k, 0, 0, k, 0, 0);
    if (list.length) { c.filter = `blur(${3.5 * k}px)`; c.fillStyle = "#f00"; c.beginPath(); for (const [a, b, d, e] of list) c.roundRect(a - 7, b - 2, d - a + 14, e - b + 4, 8); c.fill(); }
    gl.bindTexture(gl.TEXTURE_2D, this.words);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c.canvas);
  }

  // ---------- Drawing ----------

  resize(w, h) {
    const gl = this.gl, k = Math.min(2, devicePixelRatio, Math.sqrt(7e6 / (w * h))), W = Math.round(w * k), H = Math.round(h * k);
    this.view = [w, h, k];
    if (this.canvas.width === W && this.canvas.height === H && this.sized) return;
    this.canvas.width = W; this.canvas.height = H; this.sized = true;
    [this.colour, this.surface].forEach((t, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, this.plain[i]); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  bind(unit, texture, target = this.gl.TEXTURE_2D) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, texture); }

  use({ p, u }, m, extra = {}) {
    const gl = this.gl, [w, h, k] = this.view;
    gl.useProgram(p);
    const all = { uNoise: ["1i", 0], uLandA: ["1i", 1], uLandB: ["1i", 2], uAtlas: ["1i", 3], uWords: ["1i", 4], uColour: ["1i", 1], uSurface: ["1i", 2], uPixel: ["2f", 1 / this.canvas.width, 1 / this.canvas.height], uLandRectA: ["4f", ...this.rects[0]], uLandRectB: ["4f", ...this.rects[1]], uGrow: ["1f", this.grow], uSheet: ["4f", ...this.sheet], uRing: ["4f", ...this.ring], uView: ["2f", w, h], uScale: ["1f", k], ...extra };
    for (const n in all) if (u[n] !== undefined) gl[`uniform${all[n][0]}`](u[n], ...all[n].slice(1));
    if (u.uMatrix) gl.uniformMatrix3fv(u.uMatrix, true, m);
    if (u.uInverse) gl.uniformMatrix3fv(u.uInverse, true, invert(m));
  }

  /** The map without light, kept until something on it changes. */
  drawPlain(camera) {
    const gl = this.gl, [w, h] = this.view, m = matrix(camera, w, h), line = Math.max(1, 0.62 / camera.zoom);
    const list = [...this.places.values()].filter((d) => d.live && (d.shown > 0 || d.pencil > 0) && this.plates.has(d.plate)).sort((a, b) => a.y - b.y), pins = this.pins.filter((p) => p.on > 0), roads = [...this.roads].sort((a, b) => a.gold - b.gold);
    if (list.length) {
      const data = new Float32Array(list.length * 16);
      list.forEach((d, i) => { const { box, source, page } = this.plates.get(d.plate); data.set([d.x + box[0], d.y + box[1], box[2], box[3], ...source, ...d.tint, page, d.shown, d.pencil, d.fade, d.wash], i * 16); });
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instances);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    }
    if (pins.length) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.pinBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pins.flatMap((p) => [p.x, p.y, p.r, p.on * (1 - this.lift)])), gl.DYNAMIC_DRAW);
    }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.bind(1, this.coasts[0]); this.bind(2, this.coasts[1]); this.bind(4, this.words); this.bind(3, this.atlas, gl.TEXTURE_2D_ARRAY);
    if (this.mips) { gl.generateMipmap(gl.TEXTURE_2D_ARRAY); this.mips = false; }
    this.bind(0, this.noise);
    for (const n of [0, 1]) {
      const { ground, road, drawing, pin } = this.programs;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.plain[n]);
      gl.disable(gl.BLEND);
      this.use(ground[n], m);
      gl.bindVertexArray(this.empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      for (const r of roads) {
        this.use(road[n], m, { uWeight: ["1f", line], uWide: ["1f", 7 * line], uWalked: ["1f", r.walked], uGold: ["1f", r.gold], uFade: ["1f", r.fade], uAhead: ["1f", this.ahead] });
        gl.bindVertexArray(r.vao);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, r.count);
      }
      if (list.length) { this.use(drawing[n], m); gl.bindVertexArray(this.drawingVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length); }
      if (pins.length) { this.use(pin[n], m); gl.bindVertexArray(this.pinVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, pins.length); }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return m;
  }

  /** Light on the map. `lamp` and `eye` are in pixels from the sheet's corner. */
  drawLight(camera, m, lamp, eye) {
    const gl = this.gl, zoom = camera.zoom, [sx, sy, sr, on] = this.spark, w = m[6] * sx + m[7] * sy + m[8], top = (m[3] * this.sheet[0] + m[4] * this.sheet[1] + m[5]) / (m[6] * this.sheet[0] + m[7] * this.sheet[1] + m[8]);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.bind(0, this.noise); this.bind(1, this.colour); this.bind(2, this.surface);
    gl.disable(gl.BLEND);
    this.use(this.programs.light, m, { uLamp: ["3f", lamp.x, lamp.y, lamp.z], uPower: ["1f", lamp.power], uEye: ["3f", ...eye], uLift: ["1f", this.lift], uZoom: ["1f", zoom], uSpark: ["4f", (m[0] * sx + m[1] * sy + m[2]) / w, (m[3] * sx + m[4] * sy + m[5]) / w, sr, on], uTuck: ["1f", clamp(-top / 12)] });
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (this.lift > 0 && this.route) {
      const line = Math.max(1, 0.7 / zoom);
      gl.enable(gl.BLEND);
      this.bind(4, this.words);
      this.use(this.programs.back, m, { uWeight: ["1f", line], uWide: ["1f", 6 * line], uOn: ["1f", this.lift], uTo: ["1f", this.reveal] });
      gl.bindVertexArray(this.route.vao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.route.count);
    }
  }
}

/** Soft noise that repeats, in four sorts: clouds, grain, fibres and blots. */
async function makeNoise(rest) {
  const n = NOISE, data = new Uint8Array(n * n * 4), cell = (seed) => { const t = new Float32Array(65536); let a = seed; for (let i = 0; i < t.length; i++) { a = (Math.imul(a, 1664525) + 1013904223) | 0; t[i] = ((a >>> 8) & 0xffff) / 65535; } return t; };
  const sorts = [[[4, 4, 0.5], [9, 9, 0.27], [21, 21, 0.15], [47, 47, 0.08]], [[34, 34, 0.5], [73, 73, 0.3], [128, 128, 0.2]], [[10, 64, 0.45], [23, 128, 0.35], [90, 31, 0.2]], [[7, 7, 0.55], [16, 16, 0.3], [37, 37, 0.15]]];
  for (let c = 0; c < 4; c++) {
    const sum = new Float32Array(n * n);
    for (const [i, [w, h, a]] of sorts[c].entries()) {
      const t = cell(c * 17 + i * 5 + 3);
      for (let y = 0; y < n; y++) {
        const fy = (y / n) * h, j = Math.floor(fy), v = fy - j, b = v * v * (3 - 2 * v), r0 = (j % h) * 256, r1 = ((j + 1) % h) * 256;
        for (let x = 0; x < n; x++) { const fx = (x / n) * w, k = Math.floor(fx), u = fx - k, s = u * u * (3 - 2 * u), q = (k + 1) % w; sum[y * n + x] += a * lerp(lerp(t[r0 + k], t[r0 + q], s), lerp(t[r1 + k], t[r1 + q], s), b); }
      }
      await rest();
    }
    for (let i = 0; i < sum.length; i++) data[i * 4 + c] = clamp((sum[i] - 0.5) * 1.5 + 0.5) * 255;
  }
  return data;
}
