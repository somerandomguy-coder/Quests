// Two steps. First the map itself: paper, coast, roads and drawings, without any light ("plain" below).
// It's only redrawn when something on it changes. Then the light: the same lamp as on the cards, on paper and on gold.
export const NOISE = 256;

const COMMON = `#version 300 es
precision highp float;
uniform sampler2D uNoise, uLandA, uLandB, uWords;
uniform vec4 uLandRectA, uLandRectB, uSheet, uRing;
uniform vec2 uPixel; uniform float uGrow;
const vec3 INK = vec3(.014, .011, .009);
vec4 noise(vec2 p) { return texture(uNoise, p); }

float shore(sampler2D t, vec4 r, vec2 p) {
  vec2 q = (p - r.xy) / r.zw, o = max(max(-q, q - 1.) * r.zw, 0.);
  return texture(t, clamp(q, .002, .998)).r - length(o);
}
/** Distance to the coast: above 0 on land. While land rises, the sea draws back from the new place. */
float land(vec2 p) {
  float b = shore(uLandB, uLandRectB, p);
  return uGrow >= 1. ? b : mix(shore(uLandA, uLandRectA, p), b, uGrow);
}
/** The same cream as the cards, a little older. Linear colour. */
vec3 paper(vec2 p) {
  vec4 a = noise(p / 1900.), b = noise(p / 420. + .37), c = noise(p / 96.);
  float tone = (a.r - .5) * .15 + (b.a - .5) * .09 + (c.g - .5) * .045 + (c.b - .5) * .06;
  return vec3(.755, .670, .490) * (1. + tone) * vec3(1., 1. - .035 * a.a, 1. - .11 * a.a);
}
/** Paper with the thin green wash that lies along the coast. Land is a little paler than the sea. */
vec3 ground(vec2 p, float sd, float w) {
  float sea = smoothstep(2., -2., sd), n = noise(p / 260.).r, wash = sea * (.70 * exp(min(sd, 0.) / 20.) + .20 * exp(min(sd, 0.) / 170.)) * (.62 + .76 * n);
  return paper(p) * mix(vec3(1.), vec3(.30, .50, .44), clamp(wash, 0., .85) * (1. - .6 * w)) * mix(vec3(1.), vec3(1.085, 1.09, 1.10), 1. - sea);
}
float foldAt(float v, float gap) { return (fract(v / gap + .5) - .5) * gap; }
vec2 folds(vec2 p) { return vec2(foldAt(p.x - 330., 610.), foldAt(p.y + 250., 560.)) + (noise(p / 700.).ra - .5) * 5.; }
/** Which way the paper leans here: it was folded, and it never lies quite flat. */
vec2 relief(vec2 p) {
  vec2 d = folds(p), q = p / 640.; float e = .018;
  vec2 wave = vec2(noise(q + vec2(e, 0.)).r - noise(q - vec2(e, 0.)).r, noise(q + vec2(0., e)).r - noise(q - vec2(0., e)).r);
  return clamp(wave * 1.5 + sign(d) * exp(-abs(d) / 30.) * .34 + (noise(p / 74.).bg - .5) * .16, -1., 1.);
}
`;
// There are two pictures: the colour, and how the surface leans with how much of it is gold. Each has its own program and is drawn by itself:
// a program that fills both at once is compiled a second time when it's first used, and the whole window stands still for that.
const OUT = `
float words() { vec2 at = gl_FragCoord.xy * uPixel; return texture(uWords, vec2(at.x, 1. - at.y)).r; }
out vec4 oPicture;
#if PART == 0
void put(vec3 c, float a, vec2 lean, float gold) { oPicture = vec4(sqrt(c), 1.) * a; }
#else
void put(vec3 c, float a, vec2 lean, float gold) { oPicture = vec4(lean * .5 + .5, gold, 1.) * a; }
#endif
`;
/** The same drawing for one of the two pictures. */
export const part = ({ vertex, fragment }, n) => ({ vertex, fragment: fragment.replace("#version 300 es", `#version 300 es\n#define PART ${n}`) });

const LINE = `
float ln(float d, float w, float px) { return (1. - smoothstep(max(0., w - px) * .5, (w + px) * .5 + px * .15, abs(d))) * min(1., w / px); }`;

export const SCREEN = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

export const GROUND = {
  vertex: SCREEN,
  fragment: `${COMMON}${OUT}${LINE}
uniform mat3 uInverse; uniform vec2 uView; uniform float uScale;
void main() {
  float W = words();
  vec3 q = uInverse * vec3(gl_FragCoord.x / uScale, uView.y - gl_FragCoord.y / uScale, 1.);
  vec2 p = q.xy / q.z;
  float px = clamp(length(fwidth(p)) * .72, .2, 14.);
  vec4 n1 = noise(p / 330.), n2 = noise(p / 61.);
  vec2 e = abs(p - (uSheet.xy + uSheet.zw) * .5) - (uSheet.zw - uSheet.xy) * .5;
  float inside = -max(e.x, e.y), rim = length(max(e + 16., 0.)) + min(max(e.x, e.y) + 16., 0.) - 16. + n1.r * 5. + n2.r * 2.5;
  if (rim > px) { oPicture = vec4(0.); return; }

  float sd = land(p) + (n2.r - .5) * 2.6 + (n1.g - .5) * 1.2;
  vec3 c = ground(p, sd, W);
  vec2 lean = relief(p), fold = abs(folds(p));
  float ink = 0., gold = 0., pen = .85 + .6 * n2.a;
  // Coast: heavier on the shores that face away from the engraver's light.
  vec2 g = vec2(land(p + vec2(9., 0.)) - land(p - vec2(9., 0.)), land(p + vec2(0., 9.)) - land(p - vec2(0., 9.)));
  float away = clamp(dot(-normalize(g + 1e-4), vec2(.62, .78)), 0., 1.);
  ink = max(ink, ln(sd + away * .8, (1.9 + 1.7 * away) * pen, px) * .96);
  // Lines on the water, each gap a quarter wider than the last.
  if (sd < 0. && sd > -62.) {
    float at = 0., gap = 5.2;
    for (int k = 0; k < 5; k++) {
      at += gap; gap *= 1.27;
      float broken = smoothstep(.30, .46, noise(p / 210. + float(k) * .21).r + .1 * n2.r);
      ink = max(ink, ln(sd + at + (n1.b - .5) * 1.6, 1.2 * pen, px) * (.64 - .11 * float(k)) * broken);
    }
  }
  // The frame, with black and white pieces like a ruler.
  float along = e.x > e.y ? p.y : p.x, big = max(1., px * 1.1), at = inside / big;
  ink = max(ink, max(ln(at - 15., 1.7, px / big), ln(at - 27., 1.2, px / big)) * .85 * step(13., at));
  ink = max(ink, step(.5, fract(along / 120.)) * (1. - smoothstep(2.6, 3.4, abs(at - 21.))) * .95);
  ink *= (.93 + .1 * n1.g) * (1. - .95 * W);
  // A gold ring around the place that's pointed at.
  if (uRing.w > 0.) {
    vec2 v = (p - uRing.xy) * vec2(1., 2.1); float r = length(v), wide = length(vec2(v.x, v.y * 2.1)) / max(r, 1.), d = (r - uRing.z) / max(1., wide), on = uRing.w * (1. - W);
    c *= 1. + .10 * on * smoothstep(1., -6., d);
    ink = max(ink * (1. - .8 * on * smoothstep(5., 2., abs(d))), ln(d, 7.4, px) * on * .9); gold = ln(d, 4.6, px) * on;
    lean = mix(lean, normalize(v + 1e-3) * clamp(d / 2.3, -1., 1.) * .8, gold);
  }
  c *= 1. - vec3(.10, .15, .2) * smoothstep(60., 0., inside) * (.4 + n1.r);
  c *= 1. - .17 * (exp(-fold.x * fold.x / 2.4) + exp(-fold.y * fold.y / 2.4));
  put(mix(c, INK, clamp(ink, 0., 1.)), 1. - smoothstep(-px * .6, px * .6, rim), lean, gold);
}`,
};

export const DRAWING = {
  vertex: `${COMMON}
uniform mat3 uMatrix; uniform vec2 uView;
layout(location = 0) in vec4 aRect;  // map: x, y, w, h
layout(location = 1) in vec4 aSource; // atlas: x, y, w, h, 0 to 1
layout(location = 2) in vec4 aTint;  // colour, atlas page
layout(location = 3) in vec4 aState; // how much is drawn, pencil, faded, wash
out vec2 vMap; out vec3 vSource; out vec4 vTint, vState;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1), p = aRect.xy + aRect.zw * c;
  vec3 s = uMatrix * vec3(p, 1.);
  gl_Position = vec4(s.x / uView.x * 2. - s.z, s.z - s.y / uView.y * 2., 0., s.z);
  vMap = p; vSource = vec3(aSource.xy + aSource.zw * c, aTint.w); vTint = aTint; vState = aState;
}`,
  fragment: `${COMMON}${OUT}
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
in vec2 vMap; in vec3 vSource; in vec4 vTint, vState;
void main() {
  float W = words(); vec3 t = texture(uAtlas, vSource).rgb;
  // Lines are laid in gold, and dry to ink behind the pen: 1.35 is when the last one is dry.
  float when = t.g / clamp(t.b / .3, .02, 1.), shown = vState.x >= 1.35 ? 1. : 1. - smoothstep(vState.x * 1.05 - .05, vState.x * 1.05, when);
  float small = clamp(length(fwidth(vSource.xy)) * 2048. / 1.42 - 1., 0., 3.), full = (1. - pow(1. - t.r, 1.6 + small * .8)) * (1. - .95 * W);
  float ink = full * shown, mask = smoothstep(.02, .28, t.b) * shown, wash = clamp((t.b - .3) / .7, 0., 1.) * shown * (1. - .85 * W) * (1. - .55 * vState.z), pencil = full * (1. - shown) * vState.y;
  float wet = vState.x >= 1.35 || vState.x <= 0. ? 0. : smoothstep(vState.x - .36, vState.x - .26, when) * ink;
  float a = max(max(mask, ink), pencil);
  if (a < .004) discard;
  vec3 c = ground(vMap, 9., W) * mix(vec3(1.), vTint.rgb, wash * vState.w * (.8 + .4 * noise(vMap / 140.).r));
  put(mix(c, INK, clamp(max(ink * (.88 + .2 * noise(vMap / 48.).a), pencil) * (1. - wet) * (1. - .6 * vState.z), 0., 1.)), a, relief(vMap), wet);
}`,
};

export const ROAD = {
  vertex: `${COMMON}
uniform mat3 uMatrix; uniform vec2 uView; uniform float uWide;
layout(location = 0) in vec2 aPoint; layout(location = 1) in vec2 aSide; layout(location = 2) in float aAlong;
out vec2 vMap, vSlope; out float vSide, vAlong;
void main() {
  vec2 p = aPoint + aSide * uWide; vec3 s = uMatrix * vec3(p, 1.);
  gl_Position = vec4(s.x / uView.x * 2. - s.z, s.z - s.y / uView.y * 2., 0., s.z);
  vMap = p; vSide = float(gl_VertexID & 1) * 2. - 1.; vSlope = aSide; vAlong = aAlong;
}`,
  fragment: `${COMMON}${OUT}
uniform float uWide, uWalked, uGold, uFade, uAhead, uWeight;
in vec2 vMap, vSlope; in float vSide, vAlong;
void main() {
  float W = words(), d = abs(vSide) * uWide, px = max(fwidth(vSide) * uWide, .05), n = noise(vMap / 70.).r, sd = land(vMap);
  bool walked = vAlong <= uWalked;
  float w = (walked ? 2.9 + 2.9 * uGold : 3.1 + .5 * uGold) * uWeight * (.85 + .3 * n), body = (1. - smoothstep(max(0., w * .5 - px * .5), w * .5 + px * .5, d)) * min(1., w / px);
  float a = fract(vAlong / 15.), dashes = smoothstep(.0, .08, a) * smoothstep(.52, .44, a), b = fract(vAlong / 13.), dots = smoothstep(0., .08, b) * smoothstep(.40, .32, b);
  float show = walked ? mix(dashes, 1., max(smoothstep(-2., 4., sd), uGold)) * .94 : dots * .8 * uAhead;
  float on = body * show * (1. - uFade * .68) * (1. - .95 * W);
  // Gold leaf with a thin line of ink on both sides.
  float core = walked ? uGold * (1. - smoothstep(w * .5 - 1.5 * uWeight, w * .5 - .8 * uWeight, d)) : 0.;
  put(mix(INK, paper(vMap), core), on, mix(vec2(0.), vSlope * clamp(vSide * uWide / (w * .5), -1., 1.) * .75, core), core);
}`,
};

/** Brass pins on the next step of each road. Always the same size on screen. */
export const PIN = {
  vertex: `${COMMON}
uniform mat3 uMatrix; uniform vec2 uView;
layout(location = 0) in vec4 aPin; // x, y, radius in pixels, how much it's there
out vec2 vAt; out float vSize, vOn;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vec3 s = uMatrix * vec3(aPin.xy, 1.);
  vec2 at = s.xy / s.z + c * (aPin.z + 7.); vAt = c * (aPin.z + 7.); vSize = aPin.z; vOn = aPin.w;
  gl_Position = vec4(at / uView * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`,
  fragment: `#version 300 es
precision highp float;
uniform sampler2D uWords; uniform vec2 uPixel;${OUT}
in vec2 vAt; in float vSize, vOn;
void main() {
  float d = length(vAt), px = fwidth(vAt.x), top = 1. - smoothstep(vSize - px, vSize, d), line = 1. - smoothstep(vSize + .9 - px * .5, vSize + .9 + px * .5, d), shade = .55 * smoothstep(vSize + 6., vSize - 2., length(vAt - vec2(1., 2.6)));
  float a = max(line, shade) * vOn;
  if (a < .004) discard;
  vec2 v = vAt / vSize;
  put(vec3(.02, .014, .008), a, top > 0. ? v * (.25 + .75 * d / vSize) : vec2(0.), top);
}`,
};

/** The way that was walked, on the back of the sheet. Drawn last, on top of the light. */
export const BACK = {
  vertex: ROAD.vertex,
  fragment: `#version 300 es
precision highp float;
uniform float uWide, uWeight, uOn, uTo; uniform sampler2D uWords; uniform vec2 uPixel;
in vec2 vMap; in float vSide, vAlong; out vec4 color;
void main() {
  float d = abs(vSide) * uWide, px = max(fwidth(vSide) * uWide, .05), w = 3.6 * uWeight; vec2 at = gl_FragCoord.xy * uPixel;
  color = vec4(.27, .04, .02, 1.) * (1. - smoothstep(w * .5 - px * .5, w * .5 + px * .5, d)) * .92 * uOn * step(vAlong, uTo) * (1. - .95 * texture(uWords, vec2(at.x, 1. - at.y)).r);
}`,
};

export const LIGHT = {
  vertex: SCREEN,
  fragment: `#version 300 es
precision highp float;
uniform sampler2D uColour, uSurface, uNoise;
uniform mat3 uInverse; uniform vec4 uSheet, uSpark; uniform vec3 uLamp, uEye; uniform vec2 uView; uniform float uScale, uPower, uLift, uZoom, uTuck;
out vec4 color;
vec4 noise(vec2 p) { return texture(uNoise, p); }
/** The same gold as in foil.js: uneven leaf in a dim room with one tall window, and the lamp. */
vec3 metal(vec2 slope, vec2 px) {
  vec2 q = px / 64.; float e = .022;
  vec2 wave = vec2(noise(q * .25 + vec2(e, 0.)).r - noise(q * .25 - vec2(e, 0.)).r, noise(q * .25 + vec2(0., e)).r - noise(q * .25 - vec2(0., e)).r), grain = noise(px / 90.).bg - .5;
  vec3 n = normalize(vec3(slope + wave * .5 + grain * .12, 1.)), p = vec3(px, 0.), r = reflect(-normalize(uEye - p), n), l = normalize(uLamp - p);
  float d = max(dot(r, l), 0.), room = .47 + .44 * smoothstep(-.5, .6, -r.y + .35 * r.x) + .16 * smoothstep(.13, .0, abs(r.x - .30)) + .12;
  vec3 c = vec3(.93, .62, .235) * (room + (pow(d, 4.) * .42 + pow(d, 22.) * .85) * uPower) + vec3(1., .90, .66) * pow(d, 150.) * 1.5 * uPower;
  c = c / (1. + max(c - .72, 0.) * .55);
  return mix(c, vec3(dot(c, vec3(.3, .55, .15))) * vec3(1.05, .86, .52), .14);
}
float box(vec2 e, float blur) { return smoothstep(blur, -blur, e.x) * smoothstep(blur, -blur, e.y); }
void main() {
  vec2 uv = gl_FragCoord.xy / (uView * uScale), px = vec2(uv.x, 1. - uv.y) * uView;
  vec4 a = texture(uColour, uv), b = texture(uSurface, uv);
  float cover = a.a;
  // The sheet's shadow on the cloth, like the cards': a dark edge right under it, and a wide soft one below.
  vec3 q = uInverse * vec3(px, 1.); vec2 p = q.xy / q.z, e = (abs(p - (uSheet.xy + uSheet.zw) * .5) - (uSheet.zw - uSheet.xy) * .5) * uZoom;
  vec2 side = sign(p - (uSheet.xy + uSheet.zw) * .5);
  float shadow = 1. - (1. - .62 * box(e - vec2(0., 2.) * side, 4.)) * (1. - .5 * box(e - vec2(0., 7.) * side + 3., 13.));
  shadow *= 1. - uLift * .5;
  if (cover < .004) { color = vec4(0., 0., 0., shadow); return; }
  vec3 c = a.rgb / cover; c *= c;
  vec3 s = b.rgb / max(b.a, .004); vec2 lean = s.rg * 2. - 1.;
  // Paper: daylight from the room, and a warm pool under the lamp. Away from the lamp the light comes from the side, so folds show.
  vec2 to = uLamp.xy - px; float far = dot(to, to), pool = exp(-far / 340000.), low = dot(lean, normalize(vec3(to, uLamp.z * 1.7)).xy);
  vec3 light = vec3(.845, .84, .825) + vec3(.195, .165, .115) * pool * uPower;
  light *= 1. + low * (.30 + .12 * pool);
  float spark = uSpark.w * exp(-dot(px - uSpark.xy, px - uSpark.xy) / (uSpark.z * uSpark.z));
  light += vec3(1., .72, .34) * spark * .55;
  vec3 o = sqrt(c * light);
  if (s.b > .003) o = mix(o, min(metal(lean, px) + vec3(1., .72, .34) * spark * .8, 1.), clamp(s.b, 0., 1.));
  // Held up to the lamp: the paper glows, and ink turns dark.
  if (uLift > 0.) {
    float i = .66 + .42 * exp(-far / 420000.), thin = .86 + .55 * (noise(p / 1500.).r - .5) + .3 * (noise(p / 130.).b - .5) + low * .3, dark = smoothstep(.44, .05, dot(c, vec3(.3, .6, .1)));
    o = mix(o, sqrt(mix(vec3(.93, .36, .085), vec3(1., .66, .27), smoothstep(.62, 1.05, i)) * i * thin) * (1. - dark * .62), uLift);
  }
  o *= mix(1., .42 + .58 * smoothstep(-1., 15., px.y), uTuck); // the cloth above it throws a shadow
  o += (fract(sin(dot(px, vec2(12.9898, 78.233))) * 43758.5) - .5) / 255.;
  color = vec4(o * cover, cover + shadow * (1. - cover));
}`,
};
