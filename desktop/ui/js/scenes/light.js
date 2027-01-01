// The shaders of the scenes: cloth, prints with real metal on them, sparks, and what the lens does with light.
// Everything is in window pixels. (0, 0, 0) is the middle of the window on the table, z comes towards you.

const QUAD = `#version 300 es
layout(location=0) in vec2 a;
uniform mat4 uM; uniform vec4 uBox, uUV; uniform vec3 uCam; uniform vec2 uView; uniform float uFar;
out vec2 uv, loc; out vec3 world;
void main(){
  uv = mix(uUV.xy, uUV.zw, a); loc = uBox.xy + a*uBox.zw; world = (uM*vec4(loc, 0., 1.)).xyz;
  vec2 p = (world.xy - uCam.xy)*uCam.z;
  gl_Position = vec4(p*2./uView*vec2(1., -1.), 0., 1. - world.z*uCam.z/uFar);
}`;

const TOOLS = `#version 300 es
precision highp float;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float box(vec2 p, vec4 b, float r){ vec2 c = (b.xy+b.zw)*.5, d = abs(p-c) - (b.zw-b.xy)*.5 + r; return length(max(d,0.)) + min(max(d.x,d.y),0.) - r; }`;

/** The same three metals as in foil.js, but lit in the room instead of on the card, so they also work on something that turns. */
const METAL = `
uniform vec3 uLamp, uKey, uRoom; uniform float uFar, uSeed; uniform mat3 uTurn;
vec3 lit; // how much of the lamp arrives here
vec3 bounce(vec2 s, vec3 P){ vec3 n = normalize(uTurn*vec3(s, 1.)); return reflect(-normalize(vec3(0.,0.,uFar)-P), n); }
vec3 bronze(vec2 slope, vec2 px, float deep, vec3 P){
  vec2 q = px/9.+uSeed, cell = floor(q), best = vec2(0.); float near = 9.;
  for (int j=-1;j<2;j++) for (int i=-1;i<2;i++) { vec2 c = cell+vec2(i,j), o = c+.5+(vec2(hash(c),hash(c+7.))-.5)*.7 - q; float l = dot(o,o); if (l < near) { near = l; best = o; } }
  vec3 r = bounce(slope*.9 + best*.34 + (vec2(noise(px*.03+uSeed),noise(px*.03+uSeed+9.))-.5)*.35, P);
  float d = max(dot(r,normalize(uLamp-P)),0.), room = .58 + .26*smoothstep(-.9,.9,-r.y+.35*r.x) + .15*smoothstep(.42,.0,abs(r.x-.26));
  vec3 c = vec3(.675,.36,.19)*(room*uRoom + (pow(d,2.5)*.34 + pow(d,9.)*.62)*lit) + vec3(1.,.66,.44)*pow(d,30.)*.34*lit;
  c *= .90+.18*noise(px/38.+uSeed*3.);
  return mix(c, vec3(.15,.27,.235)*(.6+.5*room)*(uRoom+lit*.35), deep*.6);
}
vec3 silver(vec2 slope, vec2 px, float deep, vec3 P){
  vec2 q = px*.011+uSeed; float e=.35, brush = noise(vec2(px.x*.05+uSeed, px.y*2.3))-.5;
  vec2 wave = vec2(noise(q+vec2(e,0))-noise(q-vec2(e,0)), noise(q+vec2(0,e))-noise(q-vec2(0,e)));
  vec3 r = bounce(slope*1.15 + wave*.17 + vec2(0.,brush*.05), P);
  float d = max(dot(r,normalize(uLamp-P)),0.), h = -r.y+.35*r.x;
  float room = .50 + .16*smoothstep(-.6,.5,h) + .30*smoothstep(-.03,.06,h)*smoothstep(.50,.1,h) + .30*smoothstep(.09,.05,abs(r.x-.24));
  vec3 c = vec3(.835,.88,.935)*(room*uRoom + (pow(d,7.)*.34 + pow(d,46.)*.9)*lit) + vec3(.93,.97,1.)*pow(d,260.)*1.9*lit;
  return mix(c, vec3(.11,.125,.155)*(uRoom+lit*.3), deep*.72);
}
vec3 gold(vec2 slope, vec2 px, float deep, vec3 P){
  vec2 q = px*.016+uSeed; float e=.35;
  vec2 wave = vec2(noise(q+vec2(e,0))-noise(q-vec2(e,0)), noise(q+vec2(0,e))-noise(q-vec2(0,e))), grain = vec2(noise(px*.9+uSeed),noise(px*.9+uSeed+40.))-.5;
  vec3 r = bounce(slope + wave*.20 + grain*.05, P); float d = max(dot(r,normalize(uLamp-P)),0.);
  float room = .47 + .44*smoothstep(-.5,.6,-r.y+.35*r.x) + .16*smoothstep(.13,.0,abs(r.x-.30));
  vec3 c = vec3(.93,.62,.235)*(room*uRoom + (pow(d,4.)*.42 + pow(d,22.)*.85)*lit) + vec3(1.,.90,.66)*pow(d,150.)*1.5*lit;
  return c*(.94+.12*noise(floor(px/46.+uSeed*3.)+.5));
}
// Black iron: nearly all of what you see of it is what it mirrors.
vec3 iron(vec2 slope, vec2 px, float deep, vec3 P){
  vec2 q = px*.05+uSeed; float e=.4; vec2 dent = vec2(noise(q+vec2(e,0))-noise(q-vec2(e,0)), noise(q+vec2(0,e))-noise(q-vec2(0,e))) + (vec2(noise(px*.7+uSeed),noise(px*.7+uSeed+40.))-.5)*.16;
  vec3 r = bounce(slope*1.1 + dent*.16, P); float d = max(dot(r,normalize(uLamp-P)),0.);
  float room = .34 + .42*smoothstep(-.3,.7,-r.y+.35*r.x) + .5*smoothstep(.14,.0,abs(r.x-.28));
  return mix(vec3(.10,.104,.122)*room*uRoom*1.5 + vec3(.72,.75,.82)*(pow(d,4.)*.17 + pow(d,24.)*.62)*lit + pow(d,150.)*1.1*lit, vec3(.012,.012,.015), deep*.75);
}
vec3 metal(float kind, vec2 slope, vec2 px, float deep, vec3 P){ return kind < 1.5 ? bronze(slope,px,deep,P) : kind < 2.5 ? silver(slope,px,deep,P) : kind < 3.5 ? gold(slope,px,deep,P) : iron(slope,px,deep,P); }`;

/** A print: ink and paper from one picture, metal from a plate under it (red: how much, green: how high). */
const PRINT = `${TOOLS}${METAL}
in vec2 uv, loc; in vec3 world; out vec4 result;
uniform sampler2D uInk, uPlate; uniform vec2 uHas, uTexel, uView; uniform float uBoost, uSoak, uGrain, uKind, uDetail, uLampR, uAlpha, uScale, uEdge, uClipR, uRoundR, uGlow;
uniform float uUncover; uniform vec4 uClip, uRound, uWave, uRim; uniform mat3 uToCard; uniform vec3 uTint, uHeat, uRimColor, uFlat; uniform vec2 uAfter;
void main(){
  float show = uAlpha;
  if (uRoundR >= 0.) { float d = box(loc, uRound, uRoundR); show *= clamp(.5 - d/max(fwidth(d),.0001), 0., 1.); }
  if (uClipR >= 0.) { vec2 s = gl_FragCoord.xy/uScale - uView*.5; vec3 q = uToCard*vec3(s.x, -s.y, 1.); float d = box(q.xy/q.z, uClip, uClipR); show *= clamp(.5 - d/max(fwidth(d),.0001), 0., 1.); }
  if (show < .002) discard;
  vec3 to = uLamp - world; lit = uKey*(uLampR*uLampR/(dot(to,to) + uLampR*uLampR));
  float front = 0., hot = 0., r = 0.;
  if (uWave.w > 0.) { r = distance(loc, uWave.xy); float e = uWave.z - r; hot = smoothstep(-uWave.w*.12, 0., e)*exp(-max(e,0.)/uWave.w); float in_ = smoothstep(-2., uWave.w*.3, e); lit *= mix(uAfter.x, uAfter.y, in_); front = in_; if (uUncover > 0.) show *= in_; else if (uUncover < 0.) show *= 1. - in_; }
  vec4 ink = uHas.x > 0. ? texture(uInk, uv) : vec4(0.);
  vec3 c = ink.rgb*(uRoom + lit*uSoak)*uTint; float a = ink.a;
  if (uFlat.r >= 0.) c = uFlat*a;
  if (uRim.w > 0.) { float out_ = 1. - texture(uInk, uv + uRim.xy).a; c += uRimColor*a*smoothstep(.15,.9,out_); }
  if (uHas.y > 0.) {
    vec4 t = texture(uPlate, uv); float amount = t.r;
    if (amount > .003) {
      vec2 slope = vec2(texture(uPlate,uv+vec2(uTexel.x,0)).g - texture(uPlate,uv-vec2(uTexel.x,0)).g, texture(uPlate,uv+vec2(0,uTexel.y)).g - texture(uPlate,uv-vec2(0,uTexel.y)).g)*uDetail;
      float deep = smoothstep(.47,.16,t.g/max(amount,.01));
      float which = floor(texelFetch(uPlate, ivec2(uv*vec2(textureSize(uPlate,0))), 0).b*255./40. + .5); // blue can say which metal
      vec3 m = metal(which > .5 ? which : uKind, slope, loc*uGrain, deep, world)*uTint*uBoost;
      float line = clamp(length(slope)*1.5, 0., 1.);
      m += uHeat*hot*(.25 + 1.5*line) + uHeat*uGlow*front*line;
      c = m*amount*(1.-a) + c; a = amount*(1.-a) + a;
    }
  }
  result = vec4(c, a)*show;
}`;

/** The green cloth of the table, with the card's shadow on it, waves running through it, and light that falls on it. */
const CLOTH = `${TOOLS}
in vec2 uv; in vec3 world; out vec4 result;
uniform sampler2D uTile; uniform vec2 uView; uniform vec3 uLamp, uKey, uSpill, uGlint; uniform vec4 uRing[3], uShadow, uSpillAt; uniform vec2 uShade; uniform float uRoomLight, uCover, uLampR, uHole, uScale; uniform vec4 uClip; uniform float uClipR; uniform mat3 uToCard; uniform vec2 uSlide;
float soft(float b, float s){ return s < .5 ? b - (1.-2.*s)*b*(1.-b) : b + (2.*s-1.)*((b < .25 ? ((16.*b-12.)*b+4.)*b : sqrt(b)) - b); }
void main(){
  vec2 p = world.xy, bend = vec2(0.);
  for (int i=0;i<3;i++) if (uRing[i].w > 0.) { vec2 d = p - uRing[i].xy; float l = length(d)+.001, e = (l - uRing[i].z)/46.; bend += d/l*(-e*2.)*exp(-e*e)*uRing[i].w; bend += d/l*(-(e+3.1)*1.1)*exp(-(e+3.1)*(e+3.1)*.55)*uRing[i].w*.4; }
  vec2 at = p + uView*.5 - bend*13.;
  vec3 t = texture(uTile, (at + uSlide)/384.).rgb;
  float g = length((at - vec2(uView.x*.5, 300.))/vec2(1100., 760.));
  vec3 base = mix(mix(vec3(.129,.224,.180), vec3(.078,.145,.118), clamp(g/.55,0.,1.)), vec3(.039,.078,.063), clamp((g-.55)/.45,0.,1.));
  vec3 c = vec3(soft(base.r,t.r), soft(base.g,t.g), soft(base.b,t.b));
  vec3 to = uLamp - vec3(p,0.); float fall = uLampR*uLampR/(dot(to,to)+uLampR*uLampR);
  float lean = dot(bend, normalize(to.xy + .001));
  vec3 n = normalize(vec3(-bend*.9, 1.)); float sheen = pow(max(dot(n, normalize(normalize(to)+vec3(0.,0.,1.))),0.), 18.);
  c *= uRoomLight*(1. + lean*1.5) + uKey*fall*(1.+lean*2.2);
  c += vec3(.30,.50,.40)*abs(lean)*sheen*uKey*fall*.55;
  c += (c*5. + vec3(.05,.045,.03))*uGlint*max(dot(bend, normalize(uSpillAt.xy - p + .001)), 0.); // waves catch the light of the card
  float d = box(p, vec4(uShadow.xy-uShadow.zw, uShadow.xy+uShadow.zw), 14.); c *= 1. - uShade.y*smoothstep(uShade.x, -uShade.x*.55, d);
  vec2 s = (p - uSpillAt.xy)/uSpillAt.zw; c += (c*3. + vec3(.035,.045,.03))*uSpill*exp(-dot(s,s));
  float show = uCover;
  if (uHole > 0. && uClipR >= 0.) { vec2 o = gl_FragCoord.xy/uScale - uView*.5; vec3 q = uToCard*vec3(o.x, -o.y, 1.); float e = box(q.xy/q.z, uClip, uClipR); show *= 1. - uHole*clamp(.5 - e/max(fwidth(e),.0001), 0., 1.); }
  result = vec4(c, 1.)*show;
}`;

/** Sparks, dust and flakes. Each one is a soft spot that can be drawn out along its way. */
const DOTS_V = `#version 300 es
layout(location=0) in vec2 a; layout(location=1) in vec3 at; layout(location=2) in vec3 form; layout(location=3) in vec4 tone;
uniform vec3 uCam; uniform vec2 uView; uniform float uFar; out vec2 q; out vec4 c; out float hard;
void main(){
  float w = 1. - at.z*uCam.z/uFar; vec2 p = (a*2.-1.)*vec2(form.x*form.y, form.x); float s = sin(form.z), k = cos(form.z); p = vec2(p.x*k - p.y*s, p.x*s + p.y*k);
  q = a*2.-1.; c = tone; gl_Position = vec4(((at.xy - uCam.xy)*uCam.z + p*uCam.z)*2./uView*vec2(1.,-1.), 0., w);
}`;
const DOTS = `#version 300 es
precision highp float; in vec2 q; in vec4 c; out vec4 result;
void main(){ float d = dot(q,q); if (d > 1.) discard; float f = (1.-d)*(1.-d); result = vec4(c.rgb*f, c.a*f); }`;

/** A beam of light from a window: bright at its start, soft at the sides, with dust in it. */
const BEAM = `${TOOLS}
in vec2 uv, loc; in vec3 world; out vec4 result;
uniform vec3 uTint; uniform float uTime, uAlpha, uScale, uClipR; uniform vec4 uClip; uniform vec2 uView, uSoft; uniform mat3 uToCard;
void main(){
  float show = uAlpha;
  if (uClipR >= 0.) { vec2 s = gl_FragCoord.xy/uScale - uView*.5; vec3 q = uToCard*vec3(s.x, -s.y, 1.); float d = box(q.xy/q.z, uClip, uClipR); show *= clamp(.5 - d/max(fwidth(d),.0001), 0., 1.); }
  float side = smoothstep(0., uSoft.x, uv.x)*smoothstep(1., 1.-uSoft.x, uv.x), along = pow(1.-uv.y, uSoft.y)*smoothstep(0.,.04,uv.y);
  float smoke = .62 + .55*noise(vec2(loc.x*.021 + uTime*.05, loc.y*.006 - uTime*.16)) * noise(loc*.013 + 7.);
  result = vec4(uTint*side*along*smoke*show, 0.);
}`;

/** Hundreds of thin plates at once. Each has its own place and turn: metal in front, paper inside. They can be cut along a line, measured where they lay at rest. */
const LEAF_V = `#version 300 es
layout(location=0) in vec2 a; layout(location=1) in vec3 iX; layout(location=2) in vec3 iY; layout(location=3) in vec3 iP; layout(location=4) in vec4 iRest; layout(location=5) in vec4 iLook; layout(location=6) in vec2 iMore;
uniform mat4 uM; uniform vec4 uBox; uniform vec3 uCam; uniform vec2 uView; uniform float uFar;
out vec2 uv, loc, rest; out vec3 world; flat out mat3 vT; flat out vec4 look; flat out vec2 more;
void main(){
  uv = a; loc = uBox.xy + a*uBox.zw; world = (uM*vec4(iP + iX*loc.x + iY*loc.y, 1.)).xyz; vec3 X = normalize(mat3(uM)*iX), Y = normalize(mat3(uM)*iY), Z = cross(X, Y); vT = mat3(X, Y, Z); look = iLook; more = iMore;
  float s = sin(iRest.z), k = cos(iRest.z); rest = iRest.xy + vec2(loc.x*k - loc.y*s, loc.x*s + loc.y*k)*iRest.w;
  vec2 p = (world.xy - uCam.xy)*uCam.z; gl_Position = vec4(p*2./uView*vec2(1., -1.), 0., 1. - world.z*uCam.z/uFar);
}`;
const LEAF = `${TOOLS}${METAL.replace("uniform mat3 uTurn;", "flat in mat3 vT; mat3 vTurned;").replaceAll("uTurn", "vTurned")}
in vec2 uv, loc, rest; in vec3 world; flat in vec4 look; flat in vec2 more; out vec4 result;
uniform sampler2D uPlate, uHalo, uBack; uniform vec2 uTexel, uView, uCells; uniform float uLampR, uScale, uDetail, uGrain, uClipR, uAlpha; uniform vec4 uCut, uClip; uniform mat3 uToCard; uniform vec3 uHeat;
void main(){
  float show = look.w*uAlpha;
  if (look.y != 0.) { float e = dot(rest - uCut.xy, uCut.zw)*look.y; show *= clamp(.5 + e/max(fwidth(e),.0001), 0., 1.); }
  if (uClipR >= 0.) { vec2 s = gl_FragCoord.xy/uScale - uView*.5; vec3 q = uToCard*vec3(s.x, -s.y, 1.); float d = box(q.xy/q.z, uClip, uClipR); show *= clamp(.5 - d/max(fwidth(d),.0001), 0., 1.); }
  if (show < .003) discard;
  vec4 t = texture(uPlate, uv); float halo = texture(uHalo, uv).r, front = dot(vT[2], vec3(0.,0.,uFar) - world);
  if (t.r < .004 && halo < .004) discard;
  vec3 to = uLamp - world; lit = uKey*(uLampR*uLampR/(dot(to,to) + uLampR*uLampR));
  vTurned = front > 0. ? vT : mat3(vT[0], vT[1], -vT[2]);
  vec3 ember = uHeat*look.z, c;
  if (front > 0.) {
    vec2 slope = vec2(texture(uPlate,uv+vec2(uTexel.x,0)).g - texture(uPlate,uv-vec2(uTexel.x,0)).g, texture(uPlate,uv+vec2(0,uTexel.y)).g - texture(uPlate,uv-vec2(0,uTexel.y)).g)*uDetail;
    float which = floor(texelFetch(uPlate, ivec2(uv*vec2(textureSize(uPlate,0))), 0).b*255./40. + .5);
    c = metal(which, slope, loc*uGrain + more.x*31., smoothstep(.47,.16,t.g/max(t.r,.01)), world) + ember*smoothstep(.97,.55,halo)*.6;
  } else if (look.x < 0.) c = vec3(.05,.035,.03)*(uRoom + lit) + ember*(.25 + .75*smoothstep(.98,.5,halo));
  else { vec2 cell = vec2(mod(look.x, uCells.x), floor(look.x/uCells.x + .001)); vec4 p = texture(uBack, (cell + vec2(1. - uv.x, uv.y))/uCells); vec3 n = vTurned[2]; c = p.rgb*(uRoom*(.72 + .28*n.z) + lit*max(dot(n, normalize(to)),0.)); }
  c *= more.y;
  float out_ = halo*(1. - t.r); result = vec4(c*t.r + ember*out_*1.3, t.r + out_*.62*(1. - min(1., look.z*.8)))*show;
}`;

/** Fire that comes out of one place, in one direction, and splits around something that stands in its way. In flat tones with a dark line, like a print. */
const FIRE = `${TOOLS}
in vec2 uv, loc; in vec3 world; out vec4 result;
uniform vec4 uWay, uFlow; uniform float uTime, uAlpha, uWide; // way: length so far, where it's split, half width there, how open the gap is behind. flow: start of the tongue, strength
float fbm(vec2 p){ float v = 0., a = .5; for (int i=0;i<4;i++) { v += a*noise(p); p = p*2.03 + 17.1; a *= .5; } return v; }
void main(){
  float x = loc.x, y = loc.y;
  // Around the one who stands there, everything is pushed aside.
  float past = x - uWay.y, gap = uWay.z*sqrt(clamp(past/uWay.z + 1., 0., 1.)) + max(past, 0.)*uWay.w, side = abs(y);
  float half_ = 5. + uWide*pow(max(x, 0.)*.01, .8)*46., across = past > -uWay.z ? mix(side, max(side - gap, 0.)*half_/max(half_ - gap*.55, 1.), smoothstep(-uWay.z, uWay.z*1.5, past)) : side;
  float split_ = past > -uWay.z ? smoothstep(-1.5, 2.2, side - gap) : 1.;
  float speed = uTime*2.6; vec2 q = vec2(x*.021 - speed, sign(y)*across*.045);
  vec2 warp = vec2(fbm(q*1.1 + 3.), fbm(q*1.1 + 9. - vec2(speed*.35, 0.))) - .5;
  float n = fbm(q*vec2(1., 1.5) + warp*1.5), fine = fbm(q*vec2(2.4, 3.6) + warp*2.6 + 5.);
  float edge = 1. - across/half_, tip = (uWay.x - x)/26., tail = (x - uFlow.x)/22.;
  float f = edge*1.15 + (n - .5)*1.55 + (fine - .5)*.5; f = min(f, tip + (n - .5)*2.2); f = min(f, tail + (n - .5)*2.2); f = mix(-.3, f, split_); f *= uFlow.y;
  float w = fwidth(f)*1.1 + .004;
  vec3 c = vec3(.055,.02,.016); float a = smoothstep(.10-w, .10+w, f);
  c = mix(c, vec3(.58,.085,.03), smoothstep(.17-w, .17+w, f)); c = mix(c, vec3(1.25,.34,.06), smoothstep(.36-w, .36+w, f)); c = mix(c, vec3(1.7,.86,.24), smoothstep(.60-w, .60+w, f)); c = mix(c, vec3(1.95,1.62,.98), smoothstep(.88-w, .88+w, f));
  result = vec4(c*a, a)*uAlpha;
}`;

const FULL = `#version 300 es
layout(location=0) in vec2 a; out vec2 uv; void main(){ uv = a; gl_Position = vec4(a*2.-1., 0., 1.); }`;
/** What's brighter than paper glows. */
const BRIGHT = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx;
vec3 b(vec2 d){ vec3 c = texture(uT, uv + d*uPx).rgb; float l = max(c.r, max(c.g, c.b)); return min(c*smoothstep(.92, 1.5, l), vec3(5.)); }
void main(){ o = vec4((b(vec2(-.5,-.5)) + b(vec2(.5,-.5)) + b(vec2(-.5,.5)) + b(vec2(.5,.5)))*.25, 1.); }`;
const DOWN = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx;
void main(){ vec3 c = texture(uT,uv).rgb*4.; for (int i=0;i<4;i++) c += texture(uT, uv + (vec2(i&1, i>>1)*2.-1.)*uPx).rgb; o = vec4(c/8., 1.); }`;
const UP = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uPx; uniform float uK;
void main(){ vec3 c = vec3(0.); for (int i=0;i<4;i++) { vec2 d = vec2(i&1, i>>1)*2.-1.; c += texture(uT, uv + d*uPx*.5).rgb*2.; c += texture(uT, uv + (i<2 ? vec2(d.x,0.) : vec2(0.,d.x))*uPx).rgb; } o = vec4(c/12.*uK, 1.); }`;
/** Rays from a bright place, with shadows in them wherever something stands in front of it. */
const RAYS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D uT; uniform vec2 uFrom; uniform float uLong, uK;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec2 d = (uFrom-uv)*uLong/20.; vec2 at = uv + d*hash(gl_FragCoord.xy)*uK; vec3 c = vec3(0.); float w = 1., all = 0.; for (int i=0;i<20;i++) { c += texture(uT, at).rgb*w; all += w; w *= .955; at += d; } o = vec4(c/all, 1.); }`;
const LENS = `${TOOLS}
in vec2 uv; out vec4 o; uniform sampler2D uT, uBloom, uRays; uniform vec3 uGains; uniform vec2 uView;
void main(){
  vec4 s = texture(uT, uv); vec3 c = s.rgb + texture(uBloom, uv).rgb*uGains.x + texture(uRays, uv).rgb*uGains.y;
  float m = max(c.r, max(c.g, c.b)); if (m > 1.) c = mix(c/m, vec3(1.), 1.-exp(-(m-1.)*.42)); // up to 1 nothing changes, above it runs to white
  c += (hash(gl_FragCoord.xy*.37)-.5)*.012*s.a;
  o = vec4(c, max(s.a, 0.));
}`;

export const SHADERS = { print: [QUAD, PRINT], cloth: [QUAD, CLOTH], dots: [DOTS_V, DOTS], beam: [QUAD, BEAM], bright: [FULL, BRIGHT], down: [FULL, DOWN], up: [FULL, UP], rays: [FULL, RAYS], lens: [FULL, LENS] };
/** Only some scenes need these. They name them in `needs`. */
export const MORE = { leaf: [LEAF_V, LEAF], fire: [QUAD, FIRE] };
