// Real metal, drawn by one small WebGL program. Every metal surface on the table shares it.
// metal: 1 bronze (an easy quest), 2 silver (medium), 3 gold (hard, and everything that isn't a quest).
// A plate is a picture where red says "gold here" and green says how high the surface is, so punched dots and
// tooled lines have slopes that catch the lamp. The lamp is the pointer. Nothing is drawn unless something moved.
import { motion } from "../shared/motion.js";

const VERTEX = `#version 300 es
layout(location=0) in vec2 a; out vec2 uv; void main(){ uv = vec2(a.x, 1.-a.y); gl_Position = vec4(a*2.-1.,0.,1.); }`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 result;
uniform sampler2D plate;
uniform vec2 size, texel, tilt, from;     // size in CSS pixels
uniform vec3 lamp, eye, wave;                 // in the card's own space, z is height above the table
uniform float power, reveal, seed, mode, detail, lift, kind0, mixed;
float kind;                              // the metal at this spot: of the whole canvas, or of its blue channel
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
// Bronze is hammered: round dents, a broad warm glow, no sparks, and green where the tool went deep.
vec3 bronze(vec2 slope, vec2 px, float deep){
  vec2 q = px/9.+seed, cell = floor(q), best = vec2(0.); float near = 9.;
  for (int j=-1;j<2;j++) for (int i=-1;i<2;i++) { vec2 c = cell+vec2(i,j), o = c+.5+(vec2(hash(c),hash(c+7.))-.5)*.7 - q; float l = dot(o,o); if (l < near) { near = l; best = o; } }
  vec3 n = normalize(vec3(slope*.9 + best*.34 + (vec2(noise(px*.03+seed),noise(px*.03+seed+9.))-.5)*.35 + tilt, 1.));
  vec3 p = vec3(px,0.), r = reflect(-normalize(eye-p),n), l = normalize(lamp-p);
  float d = max(dot(r,l),0.), room = .58 + .26*smoothstep(-.9,.9,-r.y+.35*r.x) + .15*smoothstep(.42,.0,abs(r.x-.26)) + lift*1.3;
  vec3 c = vec3(.675,.36,.19)*(room + (pow(d,2.5)*.30 + pow(d,9.)*.46)*power) + vec3(1.,.66,.44)*pow(d,30.)*.16*power;
  c *= .90+.18*noise(px/38.+seed*3.);
  return mix(c, vec3(.15,.27,.235)*(.6+.5*room), deep*.6);
}
// Silver is polished: flat and cold, with a hard line where the dark of the room meets the light, and sharp sparks.
vec3 silver(vec2 slope, vec2 px, float deep){
  vec2 q = px*.011+seed; float e=.35, brush = noise(vec2(px.x*.05+seed, px.y*2.3))-.5;
  vec2 wave = vec2(noise(q+vec2(e,0))-noise(q-vec2(e,0)), noise(q+vec2(0,e))-noise(q-vec2(0,e)));
  vec3 n = normalize(vec3(slope*1.15 + wave*.17 + vec2(0.,brush*.05) + tilt, 1.));
  vec3 p = vec3(px,0.), r = reflect(-normalize(eye-p),n), l = normalize(lamp-p);
  float d = max(dot(r,l),0.), h = -r.y+.35*r.x;
  float room = .50 + .16*smoothstep(-.6,.5,h) + .30*smoothstep(-.03,.06,h)*smoothstep(.50,.1,h) + .30*smoothstep(.09,.05,abs(r.x-.24)) + lift*.8;
  vec3 c = vec3(.835,.88,.935)*(room + (pow(d,7.)*.30 + pow(d,46.)*.75)*power) + vec3(.93,.97,1.)*pow(d,260.)*1.9*power;
  c = c/(1.+max(c-.80,0.)*.5);
  return mix(c, vec3(.11,.125,.155), deep*.72);
}
// Used on the hero page only. Dark and rough, and what lies deep in it answers the lamp. wave: a ring that runs over it, from x, y, this far out.
vec3 fourth(vec2 slope, vec2 px, float deep){
  vec2 q = px*.085+seed; vec2 rough = vec2(noise(q+vec2(.5,0.))-noise(q-vec2(.5,0.)), noise(q+vec2(0.,.5))-noise(q-vec2(0.,.5)))*.9 + (vec2(noise(px*.8+seed),noise(px*.8+seed+17.))-.5)*.22;
  vec3 n = normalize(vec3(slope*1.25 + rough*.22 + tilt, 1.));
  vec3 p = vec3(px,0.), r = reflect(-normalize(eye-p),n), l = normalize(lamp-p);
  float d = max(dot(r,l),0.), h = -r.y+.35*r.x;
  float room = .92 + .85*smoothstep(-.5,.7,h) + .55*smoothstep(.16,.0,abs(r.x-.27)) + lift*1.5;
  vec3 c = vec3(.215,.202,.206)*(room + (pow(d,3.)*.80 + pow(d,12.)*1.0)*power) + vec3(.80,.86,.98)*pow(d,80.)*.30*power;
  c = c/(1.+max(c-.40,0.)*1.2);
  c *= .88+.24*noise(px*.07+seed*2.);
  vec2 far = lamp.xy-px; float near = 1./(1.+dot(far,far)/15000.), out_ = length(px-wave.xy)-wave.z, ring = wave.z > 0. ? exp(-out_*out_/700.)*smoothstep(520.,60.,wave.z) : 0.;
  vec4 wide = textureLod(plate, uv, 3.2); float halo = smoothstep(.49,.24,wide.g/max(wide.r,.01))*wide.r, heat = (.20 + 1.15*near)*power + ring*1.5;
  c = mix(c, vec3(.085,.035,.022), deep*.85);
  return c + vec3(1.,.36,.10)*(deep*.85 + halo*.20)*heat + vec3(1.,.74,.34)*deep*deep*max(heat-.62,0.)*.75;
}
// Used on the hero page only. Nearly black, and the light on it changes its colour with the angle. The small lights in it stay where they are.
vec3 fifth(vec2 slope, vec2 px, float deep){
  vec3 n = normalize(vec3(slope*.95 + (vec2(noise(px*.02+seed),noise(px*.02+seed+9.))-.5)*.30 + tilt, 1.)), p = vec3(px,0.), r = reflect(-normalize(eye-p),n), l = normalize(lamp-p);
  float d = max(dot(r,l),0.), h = -r.y+.35*r.x, turn = clamp(.5+.9*r.x-.5*r.y+(noise(px*.008+seed)-.5)*.5, 0., 1.);
  vec3 tint = mix(mix(vec3(.26,.42,.95), vec3(.58,.36,.88), smoothstep(.1,.55,turn)), vec3(.98,.84,.58), smoothstep(.55,.95,turn));
  vec3 c = vec3(.045,.055,.10)*(.8+1.1*smoothstep(-.6,.7,h)+lift*2.) + tint*(smoothstep(.16,.0,abs(h-.34))*.10 + (pow(d,5.)*.20 + pow(d,30.)*.50)*power);
  vec2 cell = floor(px/5.), o = px/5.-cell-.5-(vec2(hash(cell+3.),hash(cell+8.))-.5)*.6; float own = hash(cell);
  if (own > .972) c += mix(vec3(.72,.82,1.),vec3(1.,.9,.7),hash(cell+5.))*smoothstep(.26,.05,length(o))*(.22+.95*pow(.5+.5*cos((own*900.+r.x*1.6+r.y*1.1+lamp.x*.0016)*6.283),6.));
  return mix(c, vec3(.02,.022,.05), deep*.8);
}
vec3 metal(vec2 slope, vec2 px, float deep){
  if (kind < 1.5) return bronze(slope, px, deep);
  if (kind < 2.5) return silver(slope, px, deep);
  if (kind > 3.5 && kind < 4.5) return fourth(slope, px, deep);
  if (kind > 4.5 && kind < 5.5) return fifth(slope, px, deep);
  float day = step(5.5, kind);                 // the sixth is this one with the sun on it
  // Leaf is laid by hand: it lies a little uneven, and each small square of it differs from its neighbour.
  vec2 q = px*.016+seed; float e=.35;
  vec2 wave = vec2(noise(q+vec2(e,0))-noise(q-vec2(e,0)), noise(q+vec2(0,e))-noise(q-vec2(0,e)));
  vec2 grain = vec2(noise(px*.9+seed),noise(px*.9+seed+40.))-.5;
  vec3 n = normalize(vec3(slope + wave*.20 + grain*.05 + tilt, 1.));
  vec3 p = vec3(px,0.), v = normalize(eye-p), r = reflect(-v,n), l = normalize(lamp-p);
  float d = max(dot(r,l),0.);
  float room = .47 + .44*smoothstep(-.5,.6,-r.y+.35*r.x) + .16*smoothstep(.13,.0,abs(r.x-.30)) + lift;  // a dim room with one tall window
  float glow = pow(d,4.)*.42 + pow(d,22.)*.85, spark = pow(d,150.)*1.5*(1.+.6*day); room = mix(room, clamp(room, .90, 1.02), day);
  vec3 c = mix(vec3(.93,.62,.235), vec3(1.,.90,.67), day)*(room + glow*power) + vec3(1.,.90,.66)*spark*power;
  c *= mix(.94+.12*noise(floor(px/46.+seed*3.)+.5), 1., day*.75);
  c = c/(1.+max(c-.72,0.)*.55*(1.-day)); if (day > .5) c = min(c, vec3(1.,.975,.87));
  return mix(c, vec3(dot(c,vec3(.3,.55,.15)))*vec3(1.05,.86,.52), .14*(1.-day));
}
void main(){
  vec4 t = texture(plate, uv); vec2 px = uv*size; kind = kind0;
  if (mixed > .5) { ivec2 whole = textureSize(plate,0); float b = texelFetch(plate, min(ivec2(uv*vec2(whole)), whole-1), 0).b*255.; if (b > 20.) kind = floor(b/40.+.5); }
  float gold, height; vec3 base = vec3(0.); float cover = 0.;
  float up = 0., down = 0., left = 0., right = 0., deep = 0.;
  if (mode < .5) { gold = t.r; deep = smoothstep(.47,.16,t.g/max(t.r,.01)); left = texture(plate,uv-vec2(texel.x,0)).g; right = texture(plate,uv+vec2(texel.x,0)).g; up = texture(plate,uv-vec2(0,texel.y)).g; down = texture(plate,uv+vec2(0,texel.y)).g; }
  else {
    // The 1909 cards: red channel is the line, green the parts painted yellow, blue the parts painted red.
    float line = mode > 2.5 ? smoothstep(.08,.5,t.r) : smoothstep(.16,.62,t.r); cover = 1.;
    #define L(o) smoothstep(.1,.9,texture(plate,uv+o).r)
    left=L(-vec2(texel.x,0)); right=L(vec2(texel.x,0)); up=L(-vec2(0,texel.y)); down=L(vec2(0,texel.y));
    if (mode < 1.5) { gold = line; base = vec3(.062,.058,.052); }                                             // gold lines on black
    else if (mode < 2.5) { gold = max(line, t.g*.0); gold = max(gold, smoothstep(.4,.6,t.g)*(1.-line)*step(.5,1.-line)); base = vec3(.062,.058,.052); } // and gold where she painted yellow
    else if (mode < 3.5) { gold = 1.-line; base = vec3(.07,.055,.04); left=1.-left; right=1.-right; up=1.-up; down=1.-down; }    // a whole gold plate, lines pressed black
    else { gold = smoothstep(.35,.65,t.g)*(1.-line); base = mix(vec3(.925,.885,.79), vec3(.54,.115,.10), t.b*.96); base = mix(base, vec3(.105,.09,.08), line); left=right=up=down=0.; }
  }
  vec2 slope = vec2(right-left, down-up)*detail;
  float hot = 0.;
  if (reveal < 1.5) { // gold running along the lines
    float w = distance(uv*vec2(size.x/size.y,1.), from*vec2(size.x/size.y,1.)) + (noise(px*.055+seed)-.5)*.22;
    float edge = reveal*1.45 - w; hot = smoothstep(-.02,.03,edge)*smoothstep(.20,.02,edge); 
    if (mode > .5 && mode < 3.5) { base = mix(vec3(.062,.058,.052), base, smoothstep(-.01,.03,edge)); }
    gold *= smoothstep(-.015,.02,edge);
  }
  vec3 c = metal(slope, px, deep) + (kind < 1.5 ? vec3(1.,.42,.14)*.75 : kind < 2.5 ? vec3(.72,.88,1.)*1.05 : kind < 3.5 ? vec3(1.,.72,.34)*.9 : kind < 4.5 ? vec3(1.,.40,.12)*.9 : vec3(.95,.86,.80))*hot;
  float bole = smoothstep(.80,.93,noise(px*.16+seed*7.)*.62+noise(px*.55+seed)*.42); // red clay shows where leaf has worn
  if (mode < .5 && kind > 2.5 && kind < 3.5) c = mix(c, vec3(.42,.15,.08), bole*.55);
  float a = max(gold, cover);
  result = vec4(mix(base, c, gold)*a, a);
}`;

let gl, program, U, buffer, dead = false, ready = false, lit = 1;
const textures = new WeakMap(), foils = new Set();
export const lamp = { x: innerWidth * 0.42, y: innerHeight * 0.3, z: 230, power: 1, tx: innerWidth * 0.42, ty: innerHeight * 0.3 };

/** Building the metal takes half a second. That happens in the background: the page is there at once, and the metal lights up when it's done. */
let settle = () => {};
function start() {
  buffer = document.createElement("canvas");
  gl = buffer.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
  if (!gl) { dead = true; return settle(); }
  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); return s; };
  program = gl.createProgram();
  const parts = [shader(gl.VERTEX_SHADER, VERTEX), shader(gl.FRAGMENT_SHADER, FRAGMENT)], background = gl.getExtension("KHR_parallel_shader_compile");
  gl.linkProgram(program);
  buffer.addEventListener("webglcontextlost", () => { dead = true; wake(); });
  const look = () => {
    if (background && !gl.getProgramParameter(program, background.COMPLETION_STATUS_KHR)) return setTimeout(look, 25);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) finishStart(); else { dead = true; console.warn(...parts.map((s) => gl.getShaderInfoLog(s))); }
    settle(); wake();
  };
  setTimeout(look, 25);
}
function finishStart() {
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 2, 0, 0, 2]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  U = Object.fromEntries(["size", "texel", "tilt", "from", "lamp", "eye", "power", "reveal", "seed", "mode", "detail", "lift", "kind0", "mixed", "wave"].map((n) => [n, gl.getUniformLocation(program, n)]));
  ready = true;
  if (motion.on) { lit = 0; run((ms) => { lit = Math.min(1, lit + ms / 420); all = true; return lit < 1; }); }
}

/** Settled once metal can be drawn, shining or flat. */
export const metalReady = new Promise((done) => (settle = done));

/** The largest card decides how large the shared drawing is. Growing it in the middle of a movement would cost a frame. */
export function roomFor(w, h) { if (!gl && !dead) start(); if (!gl || dead) return; const k = dpr(); w = Math.round(w * k); h = Math.round(h * k); if (buffer.width < w || buffer.height < h) { buffer.width = Math.max(buffer.width, w); buffer.height = Math.max(buffer.height, h); wake(); } }
/** Without a graphics card the processor draws everything, and then drawing ahead costs more than it saves. */
let emulated = null; // asked once, because the answer takes a moment
export const noCard = () => { if (!gl && !dead) start(); if (!gl || dead) return true; if (emulated !== null) return emulated; const info = gl.getExtension("WEBGL_debug_renderer_info"); return (emulated = /SwiftShader|Basic Render|llvmpipe/i.test(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); };
/** Hands a picture to the graphics card before it's needed. */
export function prepare(plate) { if (!gl && !dead) start(); if (gl && !dead) texture(plate); }

function texture(plate) {
  if (textures.has(plate)) return textures.get(plate);
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, plate);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
  textures.set(plate, t);
  return t;
}

/** A PC without WebGL still gets flat metal: bronze, silver or gold. */
const FLAT = [[168, 92, 50], [158, 169, 184], [201, 154, 68], [62, 57, 57], [26, 30, 54], [255, 224, 156]], STREAK = [0.14, 0.34, 0.28, 0.4, 0.5, 0.12];
function flat(f) {
  if (f.flat) return; f.flat = true;
  const { width: w, height: h } = f.canvas, c = f.ctx; c.drawImage(f.plate, 0, 0, w, h);
  const p = c.getImageData(0, 0, w, h), d = p.data;
  let tone = FLAT[f.metal - 1], streak = STREAK[f.metal - 1];
  for (let i = 0; i < d.length; i += 4) {
    if (f.mixed) { const m = (d[i + 2] > 20 ? Math.round(d[i + 2] / 40) : f.metal) - 1; tone = FLAT[m] ?? FLAT[2]; streak = STREAK[m] ?? 0.2; }
    const [r, g, b] = [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255], shade = 0.86 + streak * Math.sin((i / 4 / w) * 0.012 + ((i / 4) % w) * 0.01);
    const on = [r, r, r, 1 - r, g * (1 - r)][f.mode], G = tone.map((c) => Math.min(255, c * shade));
    const under = f.mode === 4 ? [236 - 210 * r - 98 * b, 226 - 203 * r - 200 * b, 202 - 182 * r - 176 * b] : [16, 15, 13];
    for (let k = 0; k < 3; k++) d[i + k] = under[k] * (1 - on) + G[k] * on;
    d[i + 3] = f.mode ? 255 : on * 255;
  }
  c.putImageData(p, 0, 0);
}

const dpr = () => Math.min(2, devicePixelRatio || 1);

function draw(f, rect) {
  if (!f.plate) return;
  const k = dpr(), w = Math.round(f.w * k), h = Math.round(f.h * k);
  if (f.canvas.width !== w || f.canvas.height !== h) { f.canvas.width = w; f.canvas.height = h; f.flat = false; }
  if (dead) return flat(f);
  if (!ready) return;
  if (buffer.width < w || buffer.height < h) { buffer.width = Math.max(buffer.width, w); buffer.height = Math.max(buffer.height, h); }
  gl.viewport(0, 0, w, h);
  const t = texture(f.plate); gl.bindTexture(gl.TEXTURE_2D, t);
  const a = -(f.rot * Math.PI) / 180, cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2, grow = f.w / (f.shown || f.w);
  const local = (x, y) => { const dx = (x - cx) * grow, dy = (y - cy) * grow; return [dx * Math.cos(a) - dy * Math.sin(a) + f.w / 2, dx * Math.sin(a) + dy * Math.cos(a) + f.h / 2]; };
  gl.uniform2f(U.size, f.w, f.h); gl.uniform2f(U.texel, 1 / (f.mode ? Math.min(w, f.plate.width) : f.plate.width), 1 / (f.mode ? Math.min(h, f.plate.height) : f.plate.height));
  gl.uniform2f(U.tilt, f.tilt[0], f.tilt[1]); gl.uniform2f(U.from, ...f.from);
  gl.uniform3f(U.lamp, ...(f.lamp ?? local(lamp.x, lamp.y)), lamp.z); gl.uniform3f(U.eye, ...(f.lamp ? [f.w / 2, f.h / 2] : local(innerWidth / 2, innerHeight / 2 + 60)), 1000);
  gl.uniform1f(U.power, lamp.power * (f.lamp ? 1 : lit)); gl.uniform1f(U.reveal, f.reveal); gl.uniform1f(U.seed, f.seed); gl.uniform1f(U.mode, f.mode); gl.uniform1f(U.kind0, f.metal); gl.uniform1f(U.mixed, f.mixed ? 1 : 0); gl.uniform3f(U.wave, ...(f.wave ?? [0, 0, 0])); gl.uniform1f(U.detail, f.mode ? 0.34 : 1.5); gl.uniform1f(U.lift, f.mode && f.mode < 3 ? 0.2 : f.mode === 3 ? 0.13 : f.lift + (!f.mode && f.w < 230 ? 0.1 : 0));
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  f.ctx.globalCompositeOperation = "copy";
  f.ctx.drawImage(buffer, 0, buffer.height - h, w, h, 0, 0, w, h);
}

/** Metal that stands still, under what's already on `g` (a context that counts in CSS pixels at the sharpness of this screen). `at` is where the lamp is. Resolves when it's there. */
export async function press(g, { plate, w, h, metal = 3, mixed = false, seed = 1, lift = 0, at = [w * 0.3, h * 0.2] }) {
  if (!gl && !dead) start(); await metalReady;
  const c = document.createElement("canvas"), f = { canvas: c, ctx: c.getContext("2d"), plate, w, h, mode: 0, metal, mixed, rot: 0, seed, tilt: [0, 0], from: [0.5, 0.8], reveal: 2, lift, lamp: at };
  draw(f, { left: 0, top: 0, width: w, height: h });
  g.save(); g.globalCompositeOperation = "destination-over"; g.drawImage(c, 0, 0, w, h); g.restore();
}
/** Puts metal on a canvas. `plate` is a canvas or picture, or a promise of one. metal: 1 bronze, 2 silver, 3 gold. With `mixed`, blue in the plate says which metal is where: 40 is 1, 80 is 2, 120 is 3, and 0 is `metal`. */
export function foil(canvas, { plate, w, h, mode = 0, rot = 0, seed = 1, metal = 3, mixed = false }) {
  if (!gl && !dead) start();
  const f = { canvas, ctx: canvas.getContext("2d"), plate: null, w, h, mode, metal, mixed, rot, seed, tilt: [0, 0], from: [0.5, 0.8], reveal: 2, lift: 0 };
  Promise.resolve(plate).then((p) => { f.plate = p; wake(); });
  foils.add(f); canvas.foil = f;
  return f;
}

let frame = 0, all = true;
/** Ask for one drawing. Safe to call as often as you like. */
export function wake() { all = true; frame ||= requestAnimationFrame(tick); }

const movers = new Set();
/** `step(ms)` runs every frame until it returns false. */
export function run(step) { movers.add(step); wake(); return () => movers.delete(step); }

const waiting = []; let pumping = false, inner = null;
let touched = -1e9, held = false;
for (const t of ["pointermove", "pointerdown", "wheel", "keydown", "scroll"]) addEventListener(t, () => { touched = performance.now(); }, { passive: true, capture: true });
addEventListener("pointerdown", () => { held = true; }, true); for (const t of ["pointerup", "pointercancel", "blur"]) addEventListener(t, () => { held = false; }, true);
const moves = []; /** Something else on the page can move too: `test` says if it does now. */
export const moving = (test) => moves.push(test);
const busy = () => held || movers.size > 0 || moves.some((test) => test()) || document.hidden || performance.now() - touched < 450 || document.getAnimations().some((a) => a.playState === "running");
/** For work that can wait: small tasks, when the browser has nothing to do, nothing on the table moves and nobody touches anything. When all of it is done, nothing runs. What a task asks for itself comes right after it. */
export function quietly(task) { (inner ?? waiting).push(task); if (!pumping) { pumping = true; setTimeout(pump, 200); } }
function pump() {
  requestIdleCallback(async () => {
    if (busy()) return setTimeout(pump, 300);
    const t0 = performance.now();
    while (waiting.length && performance.now() - t0 < 6) try { const task = waiting.shift(); let wait; inner = []; try { wait = task(); } finally { waiting.unshift(...inner); inner = null; } await wait; } catch (e) { console.warn(e); } // a task may return a promise, and the next one waits for it
    if (waiting.length) pump(); else pumping = false;
  });
}

let before = 0;
function tick(now) {
  frame = 0;
  const ms = Math.min(50, now - before || 16); before = now;
  if (movers.size) touched = performance.now();
  for (const step of [...movers]) if (step(ms, now) === false) movers.delete(step);
  const far = Math.hypot(lamp.tx - lamp.x, lamp.ty - lamp.y);
  if (far > 0.4) { const k = motion.on ? 1 - Math.exp(-ms / 70) : 1; lamp.x += (lamp.tx - lamp.x) * k; lamp.y += (lamp.ty - lamp.y) * k; all = true; }
  if (all && !document.hidden) {
    all = false;
    const seen = [];
    for (const f of foils) {
      if (!f.canvas.isConnected) { if (f.lived) foils.delete(f); continue; }
      f.lived = true;
      const r = f.canvas.getBoundingClientRect();
      if (r.width > 2 && r.bottom > -20 && r.top < innerHeight + 20 && r.right > 0 && r.left < innerWidth) seen.push([f, r]);
    }
    for (const [f, r] of seen) draw(f, r);
    document.documentElement.style.setProperty("--lx", `${lamp.x}px`); document.documentElement.style.setProperty("--ly", `${lamp.y}px`);
  }
  if (movers.size || Math.hypot(lamp.tx - lamp.x, lamp.ty - lamp.y) > 0.4) frame ||= requestAnimationFrame(tick);
}

addEventListener("pointermove", (e) => { lamp.tx = e.clientX; lamp.ty = e.clientY; wake(); }, { passive: true });
addEventListener("scroll", wake, { passive: true, capture: true });
addEventListener("visibilitychange", wake);
