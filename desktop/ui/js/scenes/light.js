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
// The same metal as the hero page draws it, for the portrait at the end.
vec3 worn(vec2 slope, vec2 px, float deep, vec3 P, vec2 wide){
  vec2 q = px*.085+uSeed; vec2 rough = vec2(noise(q+vec2(.5,0.))-noise(q-vec2(.5,0.)), noise(q+vec2(0.,.5))-noise(q-vec2(0.,.5)))*.9 + (vec2(noise(px*.8+uSeed),noise(px*.8+uSeed+17.))-.5)*.22;
  vec3 r = bounce(slope*1.25 + rough*.22, P); float d = max(dot(r,normalize(uLamp-P)),0.), h = -r.y+.35*r.x, room = .92 + .85*smoothstep(-.5,.7,h) + .55*smoothstep(.16,.0,abs(r.x-.27));
  vec3 c = vec3(.215,.202,.206)*(room*uRoom + (pow(d,3.)*.80 + pow(d,12.))*lit) + vec3(.80,.86,.98)*pow(d,80.)*.30*lit;
  c = c/(1.+max(c-.40,0.)*1.2)*(.88+.24*noise(px*.07+uSeed*2.));
  vec2 far = uLamp.xy-P.xy; float halo = smoothstep(.49,.24,wide.g/max(wide.r,.01))*wide.r, heat = (.20 + 1.15/(1.+dot(far,far)/15000.))*uKey.r;
  c = mix(c, vec3(.085,.035,.022)*uRoom, deep*.85);
  return c + vec3(1.,.36,.10)*(deep*.85 + halo*.20)*heat + vec3(1.,.74,.34)*deep*deep*max(heat-.62,0.)*.75;
}
// Dark blue metal with points of light in it.
vec3 night(vec2 slope, vec2 px, float deep, vec3 P){
  vec3 r = bounce(slope*1.1, P); float d = max(dot(r,normalize(uLamp-P)),0.), h = -r.y+.35*r.x;
  vec2 q = px/5.+uSeed, cell = floor(q), o = fract(q)-vec2(hash(cell),hash(cell+7.))*.7-.15; float point = step(.72,hash(cell+3.))*smoothstep(.16,.02,length(o));
  return mix(vec3(.03,.04,.085), vec3(.13,.18,.34), smoothstep(-.4,.9,h))*uRoom + vec3(.45,.58,.95)*(pow(d,5.)*.2 + pow(d,40.)*.75)*lit + vec3(.75,.86,1.1)*point*(.45+d)*uRoom*(1.-deep);
}
// White gold.
vec3 daylight(vec2 slope, vec2 px, float deep, vec3 P){
  vec2 q = px*.013+uSeed; float e=.35; vec2 wave = vec2(noise(q+vec2(e,0))-noise(q-vec2(e,0)), noise(q+vec2(0,e))-noise(q-vec2(0,e)));
  vec3 r = bounce(slope*1.05 + wave*.16, P); float d = max(dot(r,normalize(uLamp-P)),0.), h = -r.y+.35*r.x;
  float room = .60 + .34*smoothstep(-.6,.6,h) + .16*smoothstep(.12,.0,abs(r.x-.28));
  vec3 c = mix(vec3(1.,.76,.40), vec3(1.,.95,.82), smoothstep(-.75,.45,h))*(room*uRoom + (pow(d,4.)*.34 + pow(d,26.)*.7)*lit) + vec3(1.,.97,.88)*pow(d,170.)*1.5*lit;
  return mix(c, vec3(.17,.095,.035)*(uRoom+lit*.3), deep*.9);
}
// These two as the hero page draws them, for the portrait at the end.
vec3 wornNight(vec2 slope, vec2 px, float deep, vec3 P){
  vec3 r = bounce(slope*.95 + (vec2(noise(px*.02+uSeed),noise(px*.02+uSeed+9.))-.5)*.30, P); float d = max(dot(r,normalize(uLamp-P)),0.), h = -r.y+.35*r.x, turn = clamp(.5+.9*r.x-.5*r.y+(noise(px*.008+uSeed)-.5)*.5, 0., 1.);
  vec3 tint = mix(mix(vec3(.26,.42,.95), vec3(.58,.36,.88), smoothstep(.1,.55,turn)), vec3(.98,.84,.58), smoothstep(.55,.95,turn));
  vec3 c = vec3(.045,.055,.10)*(.8+1.1*smoothstep(-.6,.7,h))*uRoom + tint*(smoothstep(.16,.0,abs(h-.34))*.10*uRoom + (pow(d,5.)*.20 + pow(d,30.)*.50)*lit);
  vec2 cell = floor(px/5.), o = px/5.-cell-.5-(vec2(hash(cell+3.),hash(cell+8.))-.5)*.6; float own = hash(cell);
  if (own > .972) c += mix(vec3(.72,.82,1.),vec3(1.,.9,.7),hash(cell+5.))*smoothstep(.26,.05,length(o))*(.22+.95*pow(.5+.5*cos((own*900.+r.x*1.6+r.y*1.1+uLamp.x*.0016)*6.283),6.))*uRoom;
  return mix(c, vec3(.02,.022,.05)*uRoom, deep*.8);
}
vec3 wornDay(vec2 slope, vec2 px, float deep, vec3 P){
  vec2 q = px*.016+uSeed; float e=.35; vec2 wave = vec2(noise(q+vec2(e,0))-noise(q-vec2(e,0)), noise(q+vec2(0,e))-noise(q-vec2(0,e))), grain = vec2(noise(px*.9+uSeed),noise(px*.9+uSeed+40.))-.5;
  vec3 r = bounce(slope + wave*.20 + grain*.05, P); float d = max(dot(r,normalize(uLamp-P)),0.);
  float room = clamp(.47 + .44*smoothstep(-.5,.6,-r.y+.35*r.x) + .16*smoothstep(.13,.0,abs(r.x-.30)), .90, 1.02);
  vec3 c = vec3(1.,.90,.67)*(room*uRoom + (pow(d,4.)*.42 + pow(d,22.)*.85)*lit) + vec3(1.,.90,.66)*pow(d,150.)*2.4*lit;
  return min(c*(.94+.12*noise(floor(px/46.+uSeed*3.)+.5)), vec3(1.,.975,.87)*max(uRoom,1.));
}
vec3 metal(float kind, vec2 slope, vec2 px, float deep, vec3 P){ return kind < 1.5 ? bronze(slope,px,deep,P) : kind < 2.5 ? silver(slope,px,deep,P) : kind < 3.5 ? gold(slope,px,deep,P) : kind < 4.5 ? iron(slope,px,deep,P) : kind < 5.5 ? night(slope,px,deep,P) : daylight(slope,px,deep,P); }`;

/** A print: ink and paper from one picture, metal from a plate under it (red: how much, green: how high). */
const PRINT = `${TOOLS}${METAL}
in vec2 uv, loc; in vec3 world; out vec4 result;
uniform sampler2D uInk, uPlate; uniform vec2 uHas, uTexel, uView; uniform float uBoost, uSoak, uGrain, uKind, uDetail, uLampR, uAlpha, uScale, uEdge, uClipR, uRoundR, uGlow, uSmear;
uniform float uUncover, uWorn; uniform vec4 uClip, uRound, uWave, uRim; uniform mat3 uToCard; uniform vec3 uTint, uHeat, uRimColor, uFlat; uniform vec2 uAfter;
void main(){
  float show = uAlpha;
  if (uRoundR >= 0.) { float d = box(loc, uRound, uRoundR); show *= clamp(.5 - d/max(fwidth(d),.0001), 0., 1.); }
  if (uClipR >= 0.) { vec2 s = gl_FragCoord.xy/uScale - uView*.5; vec3 q = uToCard*vec3(s.x, -s.y, 1.); float d = box(q.xy/q.z, uClip, uClipR); show *= clamp(.5 - d/max(fwidth(d),.0001), 0., 1.); }
  if (show < .002) discard;
  vec3 to = uLamp - world; lit = uKey*(uLampR*uLampR/(dot(to,to) + uLampR*uLampR));
  float front = 0., hot = 0., r = 0.;
  if (uWave.w > 0.) { r = distance(loc, uWave.xy); float e = uWave.z - r; hot = smoothstep(-uWave.w*.12, 0., e)*exp(-max(e,0.)/uWave.w); float in_ = smoothstep(-2., uWave.w*.3, e); lit *= mix(uAfter.x, uAfter.y, in_); front = in_; if (uUncover > 0.) show *= in_; else if (uUncover < 0.) show *= 1. - in_; }
  vec4 ink = uHas.x > 0. ? texture(uInk, uv) : vec4(0.);
  if (uSmear != 0. && uHas.x > 0.) { for (float i = -4.; i < 5.; i++) if (i != 0.) ink += texture(uInk, uv + vec2(0., uSmear*(i + hash(gl_FragCoord.xy) - .5)/8.)); ink /= 9.; } // too fast for the eye
  vec3 c = ink.rgb*(uRoom + lit*uSoak)*uTint; float a = ink.a;
  if (uFlat.r >= 0.) c = uFlat*a;
  if (uRim.w > 0.) { float out_ = 1. - texture(uInk, uv + uRim.xy).a; c += uRimColor*a*smoothstep(.15,.9,out_); }
  if (uHas.y > 0.) {
    vec4 t = texture(uPlate, uv); float amount = t.r;
    if (amount > .003) {
      vec2 slope = vec2(texture(uPlate,uv+vec2(uTexel.x,0)).g - texture(uPlate,uv-vec2(uTexel.x,0)).g, texture(uPlate,uv+vec2(0,uTexel.y)).g - texture(uPlate,uv-vec2(0,uTexel.y)).g)*uDetail;
      float deep = smoothstep(.47,.16,t.g/max(amount,.01));
      float which = floor(texelFetch(uPlate, ivec2(uv*vec2(textureSize(uPlate,0))), 0).b*255./40. + .5); // blue can say which metal
      float kind = which > .5 ? which : uKind; vec3 m = (uWorn > .5 && kind > 3.5 ? (kind < 4.5 ? worn(slope, loc*uGrain, deep, world, textureLod(uPlate, uv, 3.2).rg) : kind < 5.5 ? wornNight(slope, loc*uGrain, deep, world) : wornDay(slope, loc*uGrain, deep, world)) : metal(kind, slope, loc*uGrain, deep, world))*uTint*uBoost;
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

/** Falling water, in flat tones with ink lines. `way()` is the line of ink that somebody draws through it: the water goes around it. */
const FALLS = `${TOOLS}
in vec2 uv, loc; in vec3 world; out vec4 result;
uniform vec4 uLine, uBody, uClip; uniform vec3 uTint, uSun; uniform float uFlow, uAlpha, uScale, uClipR, uRush; uniform vec2 uView; uniform mat3 uToCard;
// line: how high the ink has come, half its width, how much the water gives way, its strength. body: top, foot, half its width, -
float way(float y){ float q = clamp((58.-y)/134., 0., 1.); return mix(16., 0., q) + sin(q*6.2832)*12.*(1.-q); }
float step_(float a, float v){ float w = fwidth(v)*.8 + .0015; return smoothstep(a-w, a+w, v); }
void main(){
  float show = uAlpha;
  if (uClipR >= 0.) { vec2 s = gl_FragCoord.xy/uScale - uView*.5; vec3 q = uToCard*vec3(s.x, -s.y, 1.); float d = box(q.xy/q.z, uClip, uClipR); show *= clamp(.5 - d/max(fwidth(d),.0001), 0., 1.); }
  float x = loc.x, y = loc.y, px = fwidth(x);
  float side = uBody.z + (noise(vec2(y*.11, 4. + step(0.,x)*9.)) - .5)*9. + (noise(vec2(y*.5 - uFlow*.12, 2.)) - .5)*2.; show *= clamp((side - abs(x))/px + .5, 0., 1.);
  float lip = uBody.x + (noise(vec2(x*.16, 7.)) - .5)*3.; show *= clamp((y - lip)/fwidth(y) + .5, 0., 1.);
  if (show < .003) discard;
  float there = smoothstep(uLine.x - 2., uLine.x + 7., y)*uLine.w*step(y, 62.), d = x - way(y), wide = uLine.y*(.72 + .5*noise(vec2(y*.07, 3.)))*smoothstep(uLine.x - 4., uLine.x + 16., y);
  float sx = x - sign(d)*uLine.z*there*exp(-abs(d)/9.) + (noise(vec2(x*.09, y*.018 - uFlow*.004)) - .5)*4.;
  float fall = y - uFlow, deep = smoothstep(uBody.x, uBody.y, y);
  // Broad sheets of water, in four flat tones.
  float sheet = noise(vec2(sx*.15, (y - uFlow*.72)*.0085))*.55 + noise(vec2(sx*.47 + 31., (y - uFlow*.9)*.014))*.3 + noise(vec2(sx*1.35 + 7., fall*.02))*.15;
  sheet += (1. - smoothstep(0., 9., y - lip))*.22 + smoothstep(uBody.y - 26., uBody.y, y)*.2;
  vec3 c = vec3(.155,.235,.225); c = mix(c, vec3(.30,.415,.385), step_(.40, sheet)); c = mix(c, vec3(.52,.635,.58), step_(.515, sheet)); c = mix(c, vec3(.875,.9,.82), step_(.64, sheet));
  // Lines of ink that run down with it, and thin light ones.
  float n1 = noise(vec2(sx*.95 + 3., fall*.0125)), n2 = noise(vec2(sx*1.7 + 40., (y - uFlow*1.14)*.0145)), w1 = .018 + .03*noise(vec2(sx*.3, fall*.03)), a1 = 1. - smoothstep(w1, w1 + fwidth(n1) + .008, abs(n1 - .5)), a2 = 1. - smoothstep(.012, .012 + fwidth(n2) + .008, abs(n2 - .5));
  float fine = clamp(1.3 - px*1.7, 0., 1.);
  c = mix(c, vec3(.9,.92,.85), a2*.75*fine); c = mix(c, vec3(.055,.085,.085), a1*mix(.55, .95, fine));
  // Very fast: everything turns into long straight strokes.
  if (uRush > 0.) { float r1 = noise(vec2(sx*1.15 + 11., fall*.0016)), r2 = noise(vec2(sx*2.6 + 50., fall*.0024)); vec3 f = mix(vec3(.15,.23,.215), vec3(.54,.64,.585), step_(.49, r1)); f = mix(f, vec3(.88,.9,.82), step_(.645, r2)); f = mix(f, vec3(.045,.07,.07), step_(.655, noise(vec2(sx*1.9 + 90., fall*.002)))); c = mix(c, f, uRush); }
  // The ink: thick at its foot, with the hairs of the brush in it higher up. The water foams along it.
  {
    float e = abs(d) - wide, hair = noise(vec2(d*2.7 + 5., y*.045 + uFlow*.0)), dry = smoothstep(40., -70., y)*.5, ink = (1. - smoothstep(-px*.7, px*.7, e + (noise(vec2(y*.6, sign(d)*4.)) - .5)*1.1))*(1. - step_(1. - dry*.62, hair)*.9);
    float curl = noise(vec2(y*.62 - uFlow*.2, sign(d)*7. + d*.2))*.7 + noise(vec2(y*1.5 - uFlow*.34, sign(d)*3. + d*.4))*.3, foam = step_(.34, curl - abs(e - .3 - curl*.9)*.5);
    c = mix(c, vec3(.95,.96,.9), foam*there*.95); c = mix(c, vec3(.035,.032,.036), ink*there);
  }
  c *= uTint*(1. - deep*.22); c += uSun*(1. - deep)*(.25 + .75*smoothstep(.45, .7, sheet));
  result = vec4(c, 1.)*show;
}`;

/** A long body along a curve: a picture that repeats, lit like something round. Before `uGold.x` it's gold, after it only a dark shape. */
const RIBBON_V = `#version 300 es
layout(location=0) in vec3 iP; layout(location=1) in vec2 iUv; layout(location=2) in vec2 iT; layout(location=3) in vec2 iMore;
uniform vec3 uCam, uShift; uniform vec2 uView; uniform float uFar; out vec2 uv, loc; out vec3 world; out vec2 along; out float shade, far_;
void main(){ uv = vec2(iUv.x, iUv.y*.5 + .5); loc = vec2(iMore.x, iUv.y*20.); along = iT; shade = iMore.y; far_ = iMore.x; world = iP + uShift; vec2 p = (world.xy - uCam.xy)*uCam.z; gl_Position = vec4(p*2./uView*vec2(1., -1.), 0., 1. - world.z*uCam.z/uFar); }`;
const RIBBON = `${TOOLS}${METAL.replace("uniform mat3 uTurn;", "mat3 vTurned;").replaceAll("uTurn", "vTurned")}
in vec2 uv, loc, along; in vec3 world; in float shade, far_; out vec4 result;
uniform sampler2D uInk, uPlate; uniform vec2 uTexel, uView; uniform float uLampR, uDetail, uGrain, uAlpha, uTube, uScale, uClipR, uBoost, uSoak; uniform vec3 uGold, uHeat, uDark; uniform vec4 uFlat, uClip; uniform mat3 uToCard;
void main(){
  vec4 ink = texture(uInk, uv), t = texture(uPlate, uv); float a = max(ink.a, t.r)*uAlpha;
  if (uClipR >= 0.) { vec2 s = gl_FragCoord.xy/uScale - uView*.5; vec3 q = uToCard*vec3(s.x, -s.y, 1.); float d = box(q.xy/q.z, uClip, uClipR); a *= clamp(.5 - d/max(fwidth(d),.0001), 0., 1.); }
  if (a < .003) discard;
  if (uFlat.a > 0.) { result = vec4(uFlat.rgb, 1.)*a*uFlat.a; return; }
  vec2 T = normalize(along); vTurned = mat3(vec3(T, 0.), vec3(-T.y, T.x, 0.), vec3(0., 0., 1.));
  vec3 to = uLamp - world; lit = uKey*(uLampR*uLampR/(dot(to,to) + uLampR*uLampR));
  float v = uv.y*2. - 1., round_ = clamp((v + .12)/.8, -1., 1.); vec2 slope = vec2(texture(uPlate,uv+vec2(uTexel.x,0)).g - texture(uPlate,uv-vec2(uTexel.x,0)).g, texture(uPlate,uv+vec2(0,uTexel.y)).g - texture(uPlate,uv-vec2(0,uTexel.y)).g)*uDetail; slope.y += round_*uTube;
  float which = floor(texelFetch(uPlate, ivec2(fract(uv)*vec2(textureSize(uPlate,0))), 0).b*255./40. + .5);
  vec3 m = metal(which > .5 ? which : 3., slope, loc*uGrain, smoothstep(.47,.16,t.g/max(t.r,.01)), world)*uBoost;
  vec3 c = ink.rgb*(uRoom + lit*uSoak)*(1. - .35*round_*round_)*ink.a + m*t.r*(1. - ink.a); c /= max(max(ink.a, t.r), .01); c *= shade;
  float on = smoothstep(uGold.x + uGold.y, uGold.x - uGold.y*.2, far_), hot = on*smoothstep(uGold.x - uGold.z, uGold.x, far_);
  c = mix(uDark, c, on) + uHeat*hot*(.18 + 1.4*t.r*(1. - ink.a));
  result = vec4(c, 1.)*a;
}`;

/** Stars that stand still in a wide room. From the front (`uTurn` 0) and from far enough away (`uEye.z` 1) each one is exactly where it belongs in the picture, from anywhere else they're a cloud. */
const STARS_V = `#version 300 es
layout(location=0) in vec2 a; layout(location=1) in vec4 iF; layout(location=2) in vec4 iC; layout(location=3) in vec4 iM;
uniform vec3 uPlace, uEye; uniform vec2 uView, uLoose; uniform vec4 uTurn, uNow, uSun; // turn: sine and cosine, around the upright axis and around the level one. loose: how far some of them still are from their places. now: seconds, how far the line has come, how much they twinkle, how bright. sun: where its light has come to
out vec2 q; out vec3 c;
void main(){
  vec3 P = vec3(iF.x*iF.z, (iF.y + 30.)*iF.z, (iF.z - 1.)*170.); P.xz = vec2(P.x*uTurn.y + P.z*uTurn.x, P.z*uTurn.y - P.x*uTurn.x); P.yz = vec2(P.y*uTurn.w - P.z*uTurn.z, P.z*uTurn.w + P.y*uTurn.z);
  float w = uEye.z + P.z/170.; vec2 at = (P.xy - uEye.xy)/max(w, .001) - vec2(0., 30.); if (iM.z != 0.) at = mix(at, iM.zw, uLoose.x);
  float age = uNow.x - iF.w, on = smoothstep(0., .05, age), flash = on*exp(-max(age, 0.)*5.), past = uNow.y - iM.x, met = step(0., past)*exp(-max(past, 0.)*22.);
  float day = uSun.w > 0. ? smoothstep(0., uSun.w, length(at - uSun.xy) - uSun.z) : 1., tw = 1. + uNow.z*.3*sin(uNow.x*(4. + iM.y*7.) + iM.y*40.);
  float size = iC.w*pow(clamp(1./max(w, .05), .3, 7.), .6)*(1. + flash*1.3 + met*.8);
  c = iC.rgb*on*smoothstep(.04, .17, w)*tw*uNow.w*day*(1. + flash*2. + met*1.6); q = a*2. - 1.; vec2 p = uPlace.xy + (at + q*size)*uPlace.z;
  gl_Position = c.r + c.g + c.b < .003 ? vec4(3., 3., 0., 1.) : vec4(p*2./uView*vec2(1., -1.), 0., 1.);
}`;
const STARS = `#version 300 es
precision highp float; in vec2 q; in vec3 c; out vec4 o;
void main(){
  float r = dot(q,q); if (r > 1.) discard; vec2 b = abs(q);
  float f = exp(-r*60.)*1.6 + exp(-r*10.)*.085 + (exp(-b.y*52.)*exp(-b.x*4.2) + exp(-b.x*52.)*exp(-b.y*4.2))*.40; o = vec4(c*f*(1.-r)*(1.-r), 0.);
}`;
/** One long thin line of light that grows from its first point to its last. */
const THREAD_V = `#version 300 es
layout(location=0) in vec2 iP; layout(location=1) in vec4 iN; layout(location=2) in vec2 iW;
uniform vec3 uPlace; uniform vec2 uView, uWide; out float v, l, tone; out vec2 loc;
void main(){ float w = iW.x < .05 ? 0. : max(iW.x*uWide.x, uWide.y); loc = iP; v = iN.z; l = iN.w; tone = iW.y; vec2 p = uPlace.xy + (iP + iN.xy*iN.z*w)*uPlace.z; gl_Position = vec4(p*2./uView*vec2(1., -1.), 0., 1.); }`;
const THREAD = `#version 300 es
precision highp float; in float v, l, tone; in vec2 loc; out vec4 o;
uniform vec4 uNow, uSun; uniform vec3 uTint, uTint2; // now: how far it has come, how bright, how hot its end is, how long that lasts
void main(){
  float b = uNow.x - l; if (b < 0.) discard; float e = fwidth(v)*1.2, a = 1. - smoothstep(1. - max(e, .5), 1., abs(v));
  float day = uSun.w > 0. ? smoothstep(0., uSun.w, length(loc - uSun.xy) - uSun.z) : 1.;
  vec3 c = mix(uTint, uTint2, clamp(tone, 0., 1.)); c = mix(c, vec3(2.6,2.2,1.4), exp(-b*uNow.w)*.75)*(1. + uNow.z*exp(-b*uNow.w)); o = vec4(c*a*uNow.y*day, 0.);
}`;
/** A drop of ink: a ball with a neck that reaches up to where it hangs. */
const DROP = `${TOOLS}
in vec2 loc; out vec4 o; uniform vec4 uDrop, uForm; uniform vec3 uInside, uShine; // drop: middle x, y, radius, where its neck ends. form: half the neck's width, how flat, gloss, strength
// It's round all the way up, so how wide it is at a height says everything about its shape.
float half_(float y){ float R = uDrop.z, v = (y - uDrop.y)/(y > uDrop.y ? R : max(uDrop.y - uDrop.w, .01)); if (v >= 1. || v <= -1.) return 0.; return v > 0. ? R*sqrt(1. - v*v) : uForm.x*smoothstep(1., .96, -v) + (R - uForm.x)*pow(1. - v*v, mix(.5, 2.1, smoothstep(0., .75, -v))); }
void main(){
  vec2 p = vec2((loc.x - uDrop.x)/uForm.y, uDrop.y + (loc.y - uDrop.y)*uForm.y), q = (p - vec2(0., uDrop.y))/uDrop.z; float e = .02*uDrop.z, b = half_(p.y), slope = clamp((half_(p.y + e) - half_(p.y - e))/(2.*e), -4., 4.), w = fwidth(loc.x), d = q.y > 0. ? (length(q) - 1.)*uDrop.z : (abs(p.x) - b)/sqrt(1. + slope*slope); if (d > w || p.y < uDrop.w) discard;
  float across = clamp(p.x/max(b, .0001), -1., 1.); vec3 n = normalize(vec3(across, -slope, sqrt(max(1. - across*across, 0.)))); float t = sqrt(max(1. - n.z*n.z, 0.));
  vec3 c = vec3(.010,.009,.013);
  // A window of light on its shoulder, a soft one below on the other side, and a thin edge all around.
  float win = smoothstep(.035, -.02, abs(length((q - vec2(.10, .06))*vec2(1., .94)) - .66) - .10)*smoothstep(.0, .09, .62 - abs(atan(q.y - .06, q.x - .10) + 2.42)); win *= 1. - .85*smoothstep(.03, .0, abs(atan(q.y - .06, q.x - .10) + 2.72) - .02);
  c += uShine*win*uForm.z; c += uShine*vec3(.50,.36,.22)*pow(max(dot(normalize(n.xy + .0001), normalize(vec2(.55,.8))), 0.), 3.)*smoothstep(.6,.97,t)*.5*uForm.z; c += uShine*pow(t, 7.)*.22;
  // What's inside of it: first a spark, at last the whole morning.
  float inner = exp(-dot(q - vec2(.0,.12), q - vec2(.0,.12))*5.5); c += uInside*(inner*1.25 + pow(t,3.)*.18);
  float a = clamp(.5 - d/w, 0., 1.)*uForm.w; o = vec4(c*a, a);
}`;
/** The sky: night, the first light over the edge of the land, and rays that turn it to gold one after another. */
const DAWN = `${TOOLS}${METAL}
in vec2 uv, loc; in vec3 world; out vec4 result;
uniform vec4 uSun, uSky, uFront, uClip; uniform vec3 uDisc, uDisc2; uniform float uAlpha, uLampR, uGrain, uScale, uClipR, uCalm; uniform vec2 uView; uniform mat3 uToCard;
// sun: x, y, radius, how much of it is there. sky: edge of the land, strength of the first light, its half width, how blue. front: how far the gold has come, how hot its edge is, how unequal the rays are, how deep they're cut
void main(){
  float show = uAlpha; if (uClipR >= 0.) { vec2 s = gl_FragCoord.xy/uScale - uView*.5; vec3 q = uToCard*vec3(s.x, -s.y, 1.); float d = box(q.xy/q.z, uClip, uClipR); show *= clamp(.5 - d/max(fwidth(d),.0001), 0., 1.); }
  if (show < .002) discard;
  vec2 p = loc, d = p - uSun.xy; float r = length(d), up = max(uSky.x - p.y, 0.), g = uSky.y, wide = exp(-pow(p.x/uSky.z, 2.));
  vec3 c = vec3(.016,.015,.022) + vec3(.014,.014,.030)*uSky.w*smoothstep(-100., uSky.x, p.y); c *= .93 + .14*noise(p*1.7);
  c += g*wide*(vec3(.20,.045,.05)*exp(-up/46.) + vec3(.62,.20,.05)*exp(-up/17.) + vec3(1.15,.66,.22)*exp(-up/5.));
  if (uFront.x > 0.) {
    vec3 to = uLamp - world; lit = uKey*(uLampR*uLampR/(dot(to,to) + uLampR*uLampR));
    // Rays of three widths. Each one is a flat strip with cut sides, and sets off on its own.
    float k = (atan(d.x, -d.y)/6.28318 + .5)*84., i = floor(k), f = fract(k), h = hash(vec2(i, 3.)), side = mix(.30, .70, h); float j = i*2. + step(side, f), edge = min(min(f, abs(f - side)), 1. - f)*6.28318*r/84., own = hash(vec2(j, 11.));
    float come = uFront.x*(1. + (own - .5)*uFront.z) - r, on = smoothstep(0., 1.2 + r*.012, come);
    if (on > 0.) {
      float lean = f < side ? (f < side*.5 ? -1. : 1.) : (f < (1. + side)*.5 ? -1. : 1.), cut = (1. - smoothstep(.12, .62, edge))*min(1., r/40.); vec2 T = vec2(-d.y, d.x)/max(r, .01);
      vec2 slope = T*(lean*cut*.9 + (own - .5)*.34)*uFront.w; float line = smoothstep(.34, .12, edge)*smoothstep(8., 40., r);
      vec3 m = gold(slope, loc*uGrain, line*.85*uFront.w, world); c = mix(c, m, on);
    }
    c += vec3(2.2,1.15,.34)*uFront.y*exp(-abs(come)/(2.5 + r*.03))*(.5 + .5*own);
  }
  if (uSun.w > 0.) { float s = smoothstep(.35, -.35, r - uSun.z), q = clamp(r/max(uSun.z, .01), 0., 1.); vec3 sun = mix(uDisc, uDisc2, smoothstep(.55, 1., q)); c = mix(c, sun, s*uSun.w); c += uDisc2*.34*exp(-max(r - uSun.z, 0.)/(uSun.z*.22))*(1. - s)*uSun.w*uCalm; }
  result = vec4(c, 1.)*show;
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

/** Paper that turns out to be snow: flat tones, as in a print made from wood. Dusk runs down over it like a wet brush, and the picture grows over the edge of the card. */
const SNOW = `${TOOLS}
in vec2 uv, loc; in vec3 world; out vec4 result;
uniform vec4 uNow, uMove; uniform float uAlpha, uTime, uShade; // now: how far it reaches beyond the card, how far the dusk has come (0 to 1), where the snow begins, how cold. move: where the far things are, how large, and how much they lag behind
float fbm(vec2 p){ return noise(p)*.5 + noise(p*2.03 + 7.)*.27 + noise(p*4.1 + 3.)*.15 + noise(p*8.3 + 11.)*.08; }
void main(){
  float d = box(loc, vec4(-50.,-84.,50.,84.), 3.4), px = fwidth(loc.x), show = clamp(.5 - d/px, 0., 1.);
  if (uNow.x > 0.) { float e = d - uNow.x*1.2 + fbm(loc*.045 + 3.)*46. + fbm(loc*.2)*9.; show = max(show, clamp(.5 - e/max(px, 1.6), 0., 1.)); }
  show *= uAlpha; if (show < .003) discard;
  vec2 p = (loc - uMove.xy)/uMove.z; float g = uNow.z;
  vec3 paper = vec3(.963,.931,.857) + (noise(loc*vec2(1.3,7.)) - .5)*.016 + (noise(loc*2.9 + 40.) - .5)*.012;
  // The sky: three inks, laid on wet, and the grain of the wood in them.
  float h = clamp((g - p.y)/118., 0., 1.4), grain = noise(vec2(p.x*.035 + fbm(p*.03)*1.6, p.y*.85))*.6 + noise(vec2(p.x*.09, p.y*2.6))*.4;
  vec3 sky = mix(vec3(.70,.775,.80), vec3(.44,.545,.605), smoothstep(.0, .42, h)); sky = mix(sky, vec3(.185,.255,.33), smoothstep(.34, 1.15, h)); sky *= 1. + (grain - .5)*.13*smoothstep(.05,.5,h);
  // Two banks of snow.
  float far_ = g + (noise(vec2(p.x*.028, 2.)) - .5)*9. + (noise(vec2(p.x*.11, 5.)) - .5)*2., near_ = g + 15. + (noise(vec2(p.x*.02 + 4., 8.)) - .5)*12. + (noise(vec2(p.x*.09, 1.)) - .5)*2.2, w = fwidth(p.y);
  vec3 c = mix(sky, vec3(.775,.84,.865) + .05*smoothstep(0., 9., p.y - far_), smoothstep(-w, w, p.y - far_));
  c = mix(c, vec3(.90,.93,.935) - .15*smoothstep(8., 62., p.y - near_ + (noise(vec2(p.x*.03, 9.)) - .5)*20.), smoothstep(-w, w, p.y - near_));
  float hollow = fbm(vec2(p.x*.03, p.y*.13) + 20.); c -= vec3(.055,.035,.022)*smoothstep(.52, .6, hollow)*smoothstep(0., 12., p.y - near_);
  c = mix(c, c*vec3(.93,.97,1.02), uNow.w);
  float front = mix(-170., g + 136., uNow.y), wet = smoothstep(26., -14., p.y - front + (fbm(vec2(p.x*.06, p.y*.02)) - .5)*34.); c = mix(paper, c, wet);
  vec2 v = loc/vec2(215., 150.); c *= 1. - uShade*smoothstep(.25, 1.5, dot(v,v));
  result = vec4(c, 1.)*show;
}`;
/** Snow that the wind drives over everything. */
const GUST = `${TOOLS}
in vec2 uv, loc; out vec4 result; uniform vec4 uNow; uniform vec3 uTint; // now: how far it has blown, how dense, how hard the edges, -
float fbm(vec2 p){ return noise(p)*.5 + noise(p*2.03 + 7.)*.27 + noise(p*4.1 + 3.)*.15 + noise(p*8.3 + 11.)*.08; }
void main(){
  vec2 p = loc; p.y += sin(p.x*.011 + uNow.x*2.)*16. + p.x*.1; float go = uNow.x*420.;
  vec2 q = vec2((p.x + go)*.0085, p.y*.032); vec2 warp = vec2(fbm(q*1.2 + 3.), fbm(q*1.2 + 9.)) - .5;
  float n = fbm(q + warp*1.5), m = fbm(vec2((p.x + go*1.5)*.013, p.y*.075) + warp*2. + 30.), e = .035;
  float top = 1.02 - uNow.y*1.06, w = fwidth(n)*1.2 + .004, a = smoothstep(top - w, top + w, n), b = smoothstep(top + .13, top + .13 + w*1.5, n + (m - .5)*.5);
  float line = noise(vec2((p.x + go*2.1)*.007, p.y*.5)), s = smoothstep(.9 - uNow.y*.22, .95 - uNow.y*.2, line)*min(1., uNow.y*2.);
  vec3 c = mix(uTint*.86, uTint, b); c = mix(c, uTint*1.13, s*.9); a = max(a, s*min(1., uNow.y*1.6)); result = vec4(c*a, a);
}`;
/** A flake: a small round piece of paper with an edge. */
const FLAKE = `#version 300 es
precision highp float; in vec2 q; in vec4 c; out vec4 result;
void main(){ float r = length(q), a = atan(q.y, q.x), e = .88 + .05*sin(a*3. + c.r*40.) + .035*sin(a*5. + 2.), w = max(fwidth(r), .02)*1.2; float f = 1. - smoothstep(e - w, e, r); if (f < .004) discard; result = vec4(c.rgb*c.a, c.a)*f; }`;

/** The page is only paper. `uMode` 0 takes away what isn't page any more, 1 is the light that lies on the page, and the torn edge. All in window pixels. */
const TEAR = `
uniform vec4 uTear, uRag; // tear: how deep it lies, how far the page has fallen, and from where to where it's torn. rag: how ragged, how wide the white edge, how large everything is
float rag(float x){ x /= uRag.z; return uRag.z*uRag.x*((noise(vec2(x*.03, 3.))-.5)*13. + (noise(vec2(x*.13, 8.))-.5)*6. + (noise(vec2(x*.7, 1.))-.5)*2.4); }
uniform vec4 uDim, uSpot; // dim: how dark the page gets, outside and inside of the light, and how soft its edge is
float dusk(vec2 p){ vec2 q = (p - uSpot.xy)/uSpot.zw; return mix(uDim.x, uDim.y, smoothstep(1. + uDim.z, 1. - uDim.z, length(q))); }`;
const RIFT = `${TOOLS}${TEAR}
in vec2 uv, loc; in vec3 world; out vec4 result;
uniform float uMode, uScale; uniform vec2 uView; uniform vec4 uCard, uCardAt; uniform vec3 uSpill; // card: how dark its shadow is, how soft
void main(){
  vec2 p = gl_FragCoord.xy/uScale - uView*.5; p.y = -p.y;
  float e = uTear.x + uTear.y + rag(p.x), w = 1.1/uScale, in_ = smoothstep(-1., 1., p.x - uTear.z)*smoothstep(1., -1., p.x - uTear.w)*smoothstep(2., 12., uTear.w - uTear.z), up = smoothstep(w, -w, p.y - e), page = 1. - in_*up;
  if (uMode < .5) { result = vec4(0., 0., 0., page); return; }
  if (page < .003) discard;
  float dark = dusk(p);
  if (uCard.x > 0.) { float d = box(p - vec2(0., uCard.z), uCardAt, 3.*uRag.z); dark = 1. - (1. - dark)*(1. - uCard.x*(d > 0. ? exp(-d/uCard.y) : 0.)*step(0., box(p, uCardAt, 3.*uRag.z))); }
  // The light that falls through the gap, and the grain it finds on the way.
  float below = max(p.y - e, 0.), wide = (uTear.w - uTear.z)*.5 + 1., x = (p.x - (uTear.z + uTear.w)*.5)/wide, fall = in_*smoothstep(0., 90.*uRag.z, min(p.x - uTear.z, uTear.w - p.x))*exp(-below/(70.*uRag.z))*.75 + exp(-below/(230.*uRag.z) - max(e - p.y, 0.)/(16.*uRag.z))*exp(-x*x*1.2)*.5;
  float ray = .72 + .5*noise(vec2(p.x/(26.*uRag.z) - below*x*.012/uRag.z, 2.)); vec3 add = uSpill*fall*mix(1., ray, smoothstep(0., 60.*uRag.z, below));
  // The torn edge: white, with the fibres still in it.
  float white = rag(p.x + 400.) *.5 + uRag.z*uRag.y*(1. + .7*noise(vec2(p.x/uRag.z*.21, 30.)) + .45*(noise(vec2(p.x/uRag.z*1.3, 50.))-.5)), f = in_*smoothstep(w, -w, p.y - e - white), fiber = noise(vec2(p.x*.9/uRag.z, p.y*.16/uRag.z))*.5 + noise(vec2(p.x*.24/uRag.z + p.y*.3/uRag.z, 7.))*.5;
  float under = in_*(1. - f)*.42*exp(-max(p.y - e - white, 0.)/(3.2*uRag.z));
  dark = 1. - (1. - dark)*(1. - under); vec3 edge = vec3(1., .985, .95)*(.86 + .2*fiber); edge = mix(edge, edge*vec3(1.08,1.,.84), smoothstep(0., .6, uSpill.r));
  result = vec4(mix(add, edge, f), mix(dark, 1., f))*page;
}`;
/** The part above the tear: a sheet that rolls up towards you. Drawn without a list of corners: 96 by 40 fields. */
const FLAP_V = `#version 300 es
precision highp float;
layout(location=0) in vec2 none;
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
uniform vec4 uTear, uRag, uRoll; uniform vec2 uView; uniform float uFar, uTime; // roll: how far it's rolled up, how wide the roll is, how soft its beginning beside the end of the tear, how much the wind shakes it
out vec2 at, more; out float turn;
void main(){
  int i = gl_VertexID/6, c = gl_VertexID%6; vec2 g = vec2(float(i%96), float(i/96)) + vec2(c == 1 || c == 2 || c == 4 ? 1. : 0., c == 2 || c == 4 || c == 5 ? 1. : 0.);
  float x = mix(-uView.x*.5 - 4., uView.x*.5 + 4., g.x/96.), high = uTear.x + uView.y*.5 + 16.*uRag.z, s = high*pow(g.y/40., .8), in_ = min(x - uTear.z, uTear.w - x), a = uRoll.x*smoothstep(0., uRoll.z, in_)*(.93 + .14*noise(vec2(x*.006/uRag.z, 4.)));
  a += uRoll.w*a*(noise(vec2(x*.011/uRag.z - uTime*3.2, uTime*1.7)) - .5); float start = high*(1. - a), r = uRoll.y*(.8 + .4*noise(vec2(x*.004/uRag.z, 9.))), y = s, z = 0.; turn = 0.;
  if (s > start && a > .001) { float d = s - start, k = d/r; turn = min(k, 3.14159); if (k < 3.14159) { y = start + r*sin(k); z = r*(1. - cos(k)); } else { y = start - (d - 3.14159*r); z = 2.*r + (d - 3.14159*r)*.12; } }
  at = vec2(x, s - uView.y*.5); more = vec2(in_, s - start); gl_Position = vec4(vec2(x, y - uView.y*.5)*2./uView*vec2(1., -1.), 0., 1. - z/uFar);
}`;
const FLAP = `${TOOLS}${TEAR}
in vec2 at, more; in float turn; out vec4 result; uniform sampler2D uInk; uniform vec4 uPhoto, uRoll; uniform vec3 uGlow; uniform float uScale;
void main(){
  float e = uTear.x + rag(at.x), px = .7/uScale; float a = smoothstep(-px, px, e - at.y)*smoothstep(-3., -1.5, more.x)*smoothstep(2., 12., uTear.w - uTear.z); if (a < .003) discard;
  float n = cos(turn), near = at.y - e; vec2 q = (at - uPhoto.xy)/uPhoto.zw; vec4 front = texture(uInk, q); vec3 c = (vec3(.085,.15,.125)*(.9 + .2*noise(at*.7))*(1. - front.a) + front.rgb)*(1. - dusk(at + vec2(0., uTear.y)));
  float fiber = noise(at*vec2(.5,.12)/uRag.z)*.6 + noise(at*vec2(.06,.9)/uRag.z)*.4; vec3 back = vec3(.93,.875,.765)*(.9 + .16*fiber);
  // White where it's torn, on both sides.
  float white = smoothstep(-uRag.y*uRag.z*(1.1 + .8*noise(vec2(at.x*.2/uRag.z, 60.))), -uRag.y*uRag.z*.5, near);
  if (n >= 0.) { c *= .5 + .5*n; c *= 1. - .35*smoothstep(-30.*uRag.z, 0., more.y)*step(more.y, 0.)*smoothstep(0., .1, uRoll.x)*smoothstep(0., uRoll.z*.5, more.x); c = mix(c, vec3(1.,.985,.95), white*.9); }
  else { c = back*(.52 + .5*pow(-n, .7)); c = mix(c, vec3(1.,.985,.95), white*.9); }
  c += c*uGlow*(n >= 0. ? .3*smoothstep(-130.*uRag.z, 0., more.y)*smoothstep(0., uRoll.z*.7, more.x) + .9*(1. - n) : .9 + .7*(1. + n)); result = vec4(c, 1.)*a;
}`;
/** A long silk band with two sides: red outside, cream inside, a fine gold edge. Thin enough it's only a red line. */
const SILK_V = `#version 300 es
layout(location=0) in vec3 iP; layout(location=1) in vec2 iUv; layout(location=2) in vec2 iT; layout(location=3) in vec2 iMore;
uniform vec3 uCam; uniform vec2 uView; uniform float uFar; out vec2 uv, kind, more;
void main(){ uv = iUv; kind = iT; more = iMore; vec2 p = (iP.xy - uCam.xy)*uCam.z; gl_Position = vec4(p*2./uView*vec2(1., -1.), 0., 1. - iP.z*uCam.z/uFar); }`;
const SILK = `${TOOLS}
in vec2 uv, kind, more; out vec4 result; uniform float uScale, uTime, uAlpha; uniform vec4 uLook; // uv: how far along, and across from -1 to 1. kind: which side you see, and how wide it is here. more: how dark, how much of it there is. look: how wide the black line is, how much gold, how bright, how wide the cream edge
void main(){
  float half_ = kind.y*.5, d = half_*(1. - abs(uv.y)), px = .75/uScale, a = smoothstep(0., px*1.6, d)*uAlpha*more.y; if (a < .003) discard;
  float side = kind.x, l = uv.x/max(uLook.x, .01), fine = smoothstep(7.*uLook.x, 14.*uLook.x, kind.y);
  vec3 red = vec3(.60,.118,.095), cream = vec3(.965,.925,.83), c = side > 0. ? red : cream;
  // Folds: long soft ones, and a few strokes of ink where it turns away.
  float wave = sin(l*.055 + uv.y*.8 - uTime*2.) + .6*sin(l*.021 + 2. - uv.y*.5), flat_ = abs(side); c *= mix(.56, 1.06, smoothstep(.05, .75, flat_)) + .075*wave*fine;
  float mark = fine*smoothstep(.62, .2, flat_)*smoothstep(.35, .6, noise(vec2(l*.02, uv.y*5.)))*.6; c = mix(c, side > 0. ? vec3(.2,.03,.03) : vec3(.62,.5,.33), mark*smoothstep(1., .75, abs(uv.y)));
  float line = uLook.x*fine, gold = line + uLook.x*uLook.y*fine; vec3 metal = mix(vec3(.70,.43,.12), vec3(1.25,.93,.45), smoothstep(-.2, 1., sin(l*.05 - uTime*3.) *.6 + wave*.4)); c = mix(metal, c, smoothstep(gold - px, gold + px, d)); c = mix(vec3(.10,.085,.075), c, smoothstep(line - px, line + px, d));
  result = vec4(c*uLook.z*more.x, 1.)*a;
}`;
/** High above: a sky printed in a few inks, bands of gold mist, and light that for once comes from above. */
const HEAVEN = `${TOOLS}
in vec2 uv, loc; in vec3 world; out vec4 result; uniform vec4 uNow, uSun; uniform float uAlpha; uniform vec3 uTint; // now: seconds, how far there's still to go, how bright the light is, how far away the picture's edge is. sun: where it comes from, how wide
float band(vec2 p, float row, float high, float cell, float seed){ // soft long bars with round ends, as on old screens
  float y = floor(p.y/row), best = 0.; for (float j = -1.; j < 2.; j++) { float r = y + j, h = hash(vec2(r, seed)), s = (hash(vec2(r, seed + 4.)) - .5)*2.; vec2 q = vec2(p.x + h*cell*3. + s*uNow.x*1.1, p.y - (r + .5 + (h - .5)*.5)*row); float i = floor(q.x/cell), k = hash(vec2(i, r + seed*3.)); q.x -= (i + .5)*cell; float half_ = cell*(.16 + .3*k); float d = length(vec2(max(abs(q.x) - half_, 0.), q.y)) - high*(.5 + .5*hash(vec2(i + 7., r))); best = max(best, step(.42, k)*smoothstep(.12, -.12, d)); } return best; }
void main(){
  vec2 p = loc; float h = clamp((p.y + uNow.w*.9)/(uNow.w*1.8), 0., 1.), grain = (noise(vec2(p.x*.05 + noise(p*.05)*1.5, p.y*1.1)) - .5) + .6*(noise(vec2(p.x*.16, p.y*3.4)) - .5);
  vec3 top = vec3(.235,.43,.50), mid = vec3(.56,.69,.66), low = vec3(.965,.83,.55), c = mix(top, mid, smoothstep(0., .45, h)); c = mix(c, low, smoothstep(.34, .95, h)); c *= 1. + grain*.085;
  vec2 v = p - uSun.xy; float r = length(v), ang = atan(v.x, v.y);
  float ray = smoothstep(.38, .62, noise(vec2(ang*6.5, uNow.x*.16))) *.6 + smoothstep(.45, .6, noise(vec2(ang*17. + 4., uNow.x*.22)))*.4; c += vec3(.95,.76,.42)*uNow.z*(ray*.24*smoothstep(uSun.z*3.6, uSun.z*.6, r) + .62*exp(-r*r/(uSun.z*uSun.z)));
  vec2 q = vec2(p.x, p.y + uNow.y*.34); float calm = 1. - .92*smoothstep(.5, 3., uSun.w), far_ = calm*band(q, 13., 2.4, 46., 1.); c = mix(c, mix(c, vec3(.985,.92,.74), .6), far_*.75); q = vec2(p.x + 20., p.y + uNow.y*.55); float near_ = calm*band(q, 21., 3.1, 64., 5.); c = mix(c, mix(c, vec3(1.,.95,.8), .75), near_*.8);
  c = mix(c, mix(vec3(.74,.81,.77), vec3(.93,.87,.72), h)*(1. + .05*sin(p.x*.05 + 2.)), .72*smoothstep(.5, 3.4, uSun.w)); // at full speed there's only mist
  result = vec4(c*uTint, 1.)*uAlpha;
}`;
/** Silk that passes so close that there's nothing else for a moment. */
const WIPE = `${TOOLS}
in vec2 uv, loc; in vec3 world; out vec4 result; uniform vec4 uNow; uniform vec3 uTint; // now: where its first and its last edge are, seconds, how large a unit is
void main(){
  vec2 dir = normalize(vec2(-1., -.42)); float u = uNow.w, d = dot(loc, dir)/u, e = dot(loc, vec2(-dir.y, dir.x))/u, t = uNow.z;
  float w1 = sin(e*.085 + t*7.)*4.5 + sin(e*.031 - t*4.)*8., w2 = sin(e*.07 + t*6. + 2.)*5. + sin(e*.027 - t*3. + 1.)*9., a = d - uNow.x - w1, b = d - uNow.y - w2, px = fwidth(d); float show = smoothstep(px, -px, a)*smoothstep(-px, px, b); if (show < .003) discard;
  float q = (d - uNow.y)/max(uNow.x - uNow.y, 1.), s = d - t*150. + sin(e*.06 + t*5.)*5. + noise(vec2(e*.05, d*.04 - t*6.))*9., f = sin(s*.22)*.5 + .5, g = sin(s*.093 + 1.3)*.5 + .5, fold = f*.55 + g*.45;
  vec3 c = vec3(.60,.118,.095)*(.46 + .74*fold*fold) + vec3(.12,.06,.04)*pow(fold, 7.); c *= 1. - .45*smoothstep(.16, .0, f)*smoothstep(.5, .2, g);
  float turned = smoothstep(.5, 0., -a/15. - .15*sin(e*.05 + t*3.)); c = mix(c, vec3(.93,.865,.74)*(.66 + .4*smoothstep(-16., 0., a)), smoothstep(.45, .55, turned)); float crease = smoothstep(.05, 0., abs(turned - .5)); c *= 1. - .75*crease;
  float edge = min(-a, b); vec3 metal = mix(vec3(.66,.40,.11), vec3(1.15,.86,.42), smoothstep(-.4, 1., sin(e*.16 + t*9.))); c = mix(metal, c, smoothstep(2.1 - px, 2.1 + px, edge)); c = mix(vec3(.10,.085,.075), c, smoothstep(.55 - px, .55 + px, edge));
  result = vec4(c*uTint, 1.)*show;
}`;

/** Dark blue metal as large as the window. A few lights go over it, each with a place, a reach and a strength: the first is a warm lamp, the others are cold. `uTide` is how far the night has gone back from the card again. */
const DEEP = `${TOOLS}
in vec2 uv, loc; in vec3 world; out vec4 result;
uniform vec4 uL[8], uTide, uCard; uniform vec3 uWarm, uCold, uNow; // now: how much of it there is, how much far light, and 1 if it's only on the card
float cloud(vec2 p){ float v = 0., a = .5; for (int i=0;i<4;i++) { v += a*noise(p); p = p*2.07 + 11.3; a *= .5; } return v; }
void main(){
  vec2 p = loc; float edge = box(p, uCard, 3.4), a = uNow.x*smoothstep(0., 1., clamp((edge - uTide.x)/uTide.y, 0., 1.))*(1. - uNow.z*smoothstep(-.3, .1, edge)); if (a < .002) discard;
  float brush = noise(vec2(p.x*.16, p.y*5.))*.6 + noise(vec2(p.x*.5 + 9., p.y*13.))*.4, dent = noise(p*.22) - .5;
  vec3 c = vec3(.0062,.0078,.0150)*(.75 + .5*noise(p*.021 + 3.));
  for (int i=0;i<8;i++) { if (uL[i].w < .002) continue; vec2 d = p - uL[i].xy; float r = length(d)/uL[i].z + dent*.16, f = uL[i].w*exp(-r*r*1.5)*(.80 + .40*brush)*(1. + .35*dent); c += (i == 0 ? uWarm : uCold)*f*(.34 + .66*exp(-r*r*3.)); }
  if (uNow.y > 0.) { float far = cloud(p*.017 + vec2(3.1, 7.7)), way = (p.x*.42 + p.y + 24.*(cloud(p*.011) - .5))/58.; c += mix(vec3(.030,.040,.105), vec3(.085,.055,.120), far)*exp(-way*way)*far*far*3.2*uNow.y; }
  result = vec4(c*a, a);
}`;
/** Little dots, pressed into that metal, and each can become a star. iA: place, size, how near. iB: when it lights up, its colour, its own number, its shape: 0 is round, 1 has four points. */
const PRICK_V = `#version 300 es
layout(location=0) in vec2 a; layout(location=1) in vec4 iA; layout(location=2) in vec4 iB;
uniform mat4 uM; uniform vec3 uCam, uEye, uWarm, uCold; uniform vec2 uView; uniform float uFar; uniform vec4 uL[8], uWind, uNow, uTide, uCard; // eye: what it looks at, and how near it is. wind: from where, how far it has come, how hard it blows. now: seconds, how much of the dots and of the stars there is, and how much of it lies beyond the card
out vec2 q, dir; out vec3 warm, cold, star; flat out vec3 form;
float box(vec2 p, vec4 b, float r){ vec2 c = (b.xy+b.zw)*.5, d = abs(p-c) - (b.zw-b.xy)*.5 + r; return length(max(d,0.)) + min(max(d.x,d.y),0.) - r; }
void main(){
  vec2 p = uEye.xy + (iA.xy - uEye.xy)*(1. + (uEye.z - 1.)*iA.w); vec2 off = p - uWind.xy; float l = length(off), far = (l - uWind.z)/26., blow = uWind.w*exp(-far*far)*(.5 + iA.w); p += off/max(l, 1.)*blow;
  float glint = uWind.w*.075*exp(-far*far*2.); dir = -off/max(l, 1.)*glint; warm = vec3(0.); cold = uCold*glint; // as the wind goes by, each of them catches the light once
  for (int i=0;i<8;i++) { if (uL[i].w < .002) continue; vec2 d = uL[i].xy - p; float r = length(d)/(uL[i].z*1.45), f = uL[i].w*exp(-r*r*1.4)*1.25; dir += d/max(length(d), 2.)*f; if (i == 0) warm += uWarm*f; else cold += uCold*f; }
  float d = box(p, uCard, 3.4), here = (d < 0. ? 1. : uNow.w)*smoothstep(0., 1., clamp((d - uTide.x)/uTide.y, 0., 1.)), age = uNow.x - iB.x, on = smoothstep(0., .05, age)*here*uNow.z, flash = exp(-max(age, 0.)*4.5), tw = .86 + .14*sin(uNow.x*(2.2 + iB.z*3.) + iB.z*50.);
  star = mix(mix(vec3(.62,.80,1.22), vec3(.80,.70,1.20), smoothstep(.3,.6,iB.y)), vec3(1.22,.98,.64), smoothstep(.72,.9,iB.y))*on*(smoothstep(.35, 1.25, iA.z)*.9 + .1 + 1.6*flash)*tw; warm *= uNow.y*here; cold *= uNow.y*here; dir /= max(length(dir), .0001);
  float seen = max(warm.r + cold.b, star.b), big = on > .002 ? 5.2 : 1.35; form = vec3(big, iB.w, on); q = (a*2. - 1.)*big; vec4 w = uM*vec4(p + q*iA.z*(1. + on*flash*1.1), 0., 1.); vec2 at = (w.xy - uCam.xy)*uCam.z;
  gl_Position = seen < .004 ? vec4(3., 3., 0., 1.) : vec4(at*2./uView*vec2(1., -1.), 0., 1. - w.z*uCam.z/uFar);
}`;
const PRICK = `#version 300 es
precision highp float; in vec2 q, dir; in vec3 warm, cold, star; flat in vec3 form; out vec4 o;
void main(){
  // Pressed in from the front: the side away from the light is bright, the near one lies in its own shadow.
  float r = length(q), four = sqrt(abs(q.x)) + sqrt(abs(q.y)); four = four*four*.92; float e = mix(r, four, form.y), w = fwidth(e)*1.2 + .02, in_ = 1. - smoothstep(1. - w, 1. + w*.5, e);
  vec2 n = form.y > .5 ? sign(q)*pow(abs(q) + .05, vec2(-.35))*.42 : q/max(r, .001)*smoothstep(.1, .9, r); float side = dot(n, dir);
  float lip = smoothstep(1.26, 1.06, e)*(1. - in_)*max(side, 0.)*.5; vec3 light = (warm + cold)*(in_*(pow(max(-side, 0.), 1.5)*1.7 + .10) + lip); float dark = in_*.75*min(1., (warm.r + cold.b)*2.2);
  vec3 c = light; float cover = dark;
  if (form.z > .002) { float g = r/form.x, edge = 1. - smoothstep(.55, 1., g); vec2 b = abs(q); float body = 1. - smoothstep(1. - w, 1. + w, mix(r*1.25, four*.62, form.y)); c += star*(body*1.5 + (exp(-r*r*.9)*.30 + exp(-b.y*5.)*exp(-b.x*.85)*.5 + exp(-b.x*5.)*exp(-b.y*.85)*.5)*edge); }
  o = vec4(c, cover);
}`;
export const SHADERS = { print: [QUAD, PRINT], cloth: [QUAD, CLOTH], dots: [DOTS_V, DOTS], beam: [QUAD, BEAM], bright: [FULL, BRIGHT], down: [FULL, DOWN], up: [FULL, UP], rays: [FULL, RAYS], lens: [FULL, LENS] };
/** Only some scenes need these. They name them in `needs`. */
export const MORE = { leaf: [LEAF_V, LEAF], fire: [QUAD, FIRE], falls: [QUAD, FALLS], ribbon: [RIBBON_V, RIBBON], stars: [STARS_V, STARS], thread: [THREAD_V, THREAD], drop: [QUAD, DROP], dawn: [QUAD, DAWN], snow: [QUAD, SNOW], gust: [QUAD, GUST], flake: [DOTS_V, FLAKE], rift: [QUAD, RIFT], flap: [FLAP_V, FLAP], silk: [SILK_V, SILK], heaven: [QUAD, HEAVEN], wipe: [QUAD, WIPE], deep: [QUAD, DEEP], prick: [PRICK_V, PRICK] };
