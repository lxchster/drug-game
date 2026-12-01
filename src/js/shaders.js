// GLSL: pass 1 raymarches the apartment, pass 2 applies perceptual effects with feedback.
window.SHADERS = {};

SHADERS.vert = `#version 300 es
void main(){
  vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2);
  gl_Position = vec4(p*2.0-1.0, 0.0, 1.0);
}`;

SHADERS.scene = `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime, uClock, uFov;
uniform vec3 uCamPos;
uniform mat3 uCamRot;
uniform vec4 uBody;      // xyz = mirrored self position, w = face distortion
uniform vec4 uFigure;    // xyz = shadow figure, w = presence
uniform float uLamp, uMusic, uBeat;
uniform float e_warp, e_breathe, e_fractal, e_sat, e_anx, e_bugs, e_faces;
uniform float uHat;      // the figure wears a hat
uniform float uFaceDir;  // which way your reflection faces
uniform vec2 uSpill;     // where the floor spill is
uniform float uBlinds, uPlant;
uniform vec3 uLampColor;
uniform vec4 uProps;     // can on floor, cloth on counter, mug (1 table / 2 counter), tap running
uniform vec2 uStain;     // table, floor
uniform vec4 uTrash[8];  // xyz, kind (0 hidden, 1 can, 2 paper)
uniform vec4 uVisitor;   // someone who is not there
uniform vec4 uHandM;     // your hand as the mirror sees it (head frame), w = 1 cigarette, 2 vape
uniform float uMouth;    // how far your mouth is open

//<common
uniform int uZero;   // always 0: a loop starting here is not unrolled, so compiles quicker
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=uZero;i<4;i++){ s+=a*noise(p); p*=2.03; a*=0.5; } return s; }
vec3 pal(float t){ return 0.5+0.5*cos(6.28318*(t+vec3(0.0,0.33,0.67))); }

float sdBox(vec3 p, vec3 b){ vec3 q = abs(p)-b; return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0); }
float sdRBox(vec3 p, vec3 b, float r){ return sdBox(p, b-r)-r; }
float sdCyl(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xz),p.y))-vec2(r,h); return min(max(d.x,d.y),0.0)+length(max(d,0.0)); }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0); return length(pa-ba*h)-r; }

void U(inout vec2 res, float d, float id){ if(d<res.x) res = vec2(d,id); }

vec3 distortSpace(vec3 p){
  float t = uTime;
  if(e_warp > 0.001){
    p.x += e_warp*0.07*sin(p.y*2.3 + t*0.9)*sin(p.z*1.1+t*0.37);
    p.y += e_warp*0.05*sin(p.z*1.9 + t*0.7);
    p.z += e_warp*0.07*sin(p.x*1.7 - t*0.8 + p.y);
  }
  return p;
}
//common>

//<march
// Every scene is drawn twice: first a coarse pass, one ray to each 4x4 block of pixels,
// which finds how far every ray in the block can safely jump; then the picture itself.
uniform int uPass;        // 1 coarse, 2 picture
uniform sampler2D uStart;
vec4 packDistance(float t){
  float v = clamp(log2(1.0+t)/10.0, 0.0, 1.0)*65535.0, hi = floor(v/256.0);
  return vec4(hi/255.0, floor(v-hi*256.0)/255.0, 0.0, 1.0);
}
float startDistance(){
  if(uPass != 2) return 0.02;
  vec2 s = floor(texelFetch(uStart, ivec2(gl_FragCoord.xy/4.0), 0).rg*255.0 + 0.5);
  return max(0.02, (exp2((s.x*256.0+s.y)/65535.0*10.0)-1.0)*0.996 - 0.012);
}
// how wide a block of the coarse pass is, per unit of distance
float coneWidth(float fov){ return uPass == 1 ? tan(fov*0.5)*1.6/uRes.y : 0.0; }
vec3 corner(int i){ return 0.5773*(2.0*vec3((((i+3)>>1)&1), ((i>>1)&1), (i&1))-1.0); }
//march>

//<puffs
uniform vec4 uPuff[24];    // smoke near your head: centre, and size (whole part, mm) + thickness
uniform vec4 uRing[4];     // rings, facing forward, packed the same way
uniform vec4 uCloud;       // a ball around all of it; radius 0 when the air is clear
uniform vec3 uSmokeLit;
// your own arm in the glass. It is met head-on here, as shapes added to map() are slow to
// compile. Returns true, with the new surface, if it is in front of what the ray found.
bool armInGlass(vec3 ro, vec3 rd, inout float t, inout vec3 p, inout vec3 n, inout float id){
  vec3 side = vec3(uFaceDir, 1.0, uFaceDir), o = (ro-uBody.xyz)*side, d = rd*side;
  vec3 hand = uHandM.xyz, shoulder = vec3(0.0,-0.42,0.22), elbow = mix(shoulder, hand, 0.45) + vec3(0.0,-0.14,0.12);
  bool vape = uHandM.w > 1.5, met = false;
  for(int i=uZero; i<3; i++){
    vec3 a = i == 0 ? shoulder : i == 1 ? elbow : hand + (vape ? vec3(0.0,0.005,-0.012) : vec3(0.0,0.022,-0.012));
    vec3 b = i == 0 ? elbow : i == 1 ? hand : hand + (vape ? vec3(0.0,0.065,-0.008) : vec3(-0.035,0.028,-0.028));
    float r = i == 0 ? 0.055 : i == 1 ? 0.034 : vape ? 0.017 : 0.0075;
    // where a ray first meets a rounded rod
    vec3 ba = b-a, oa = o-a;
    float baba = dot(ba,ba), bard = dot(ba,d), baoa = dot(ba,oa), qa = baba - bard*bard;
    float qb = baba*dot(d,oa) - baoa*bard, qc = baba*dot(oa,oa) - baoa*baoa - r*r*baba, h = qb*qb - qa*qc;
    if(h < 0.0) continue;
    float at = (-qb - sqrt(h))/max(qa, 1e-7), y = baoa + at*bard;
    if(y <= 0.0 || y >= baba){
      vec3 oc = y <= 0.0 ? oa : o-b;
      float half_ = dot(d,oc), rest = half_*half_ - dot(oc,oc) + r*r;
      if(rest < 0.0) continue;
      at = -half_ - sqrt(rest);
    }
    if(at <= 0.0 || at >= t) continue;
    vec3 q = o + d*at - a;
    t = at; p = ro + rd*at; n = normalize(q - ba*clamp(dot(q,ba)/baba, 0.0, 1.0))*side;
    id = i < 2 ? 41.0 : vape ? 43.0 : 42.0; met = true;
  }
  return met;
}
// Lays the smoke over the picture, in two layers made by one piece of code: round your
// reflection, which faces the glass, and then faintly in front of your own eyes (turned
// with your head, not tilted: your mouth stays put when your eyes look down).
vec3 smokeOver(vec3 col, vec3 sight, float sightFar, vec3 ro, vec3 rd, float glassFar, vec3 glassTint){
  if(uCloud.w <= 0.0) return col;
  for(int layer=uZero; layer<2; layer++){
    bool eyes = layer == 1;
    if(!eyes && glassFar <= 0.0) continue;
    vec3 f = normalize(vec3(-uCamRot[2].x, 0.0, -uCamRot[2].z)+vec3(1e-5,0.0,0.0)), side = vec3(uFaceDir, 1.0, uFaceDir);
    vec3 o = eyes ? vec3(0.0) : (ro-uBody.xyz)*side;
    vec3 d = eyes ? vec3(dot(sight,f), sight.y, dot(sight, vec3(-f.z, 0.0, f.x))) : rd*side;
    float far = eyes ? sightFar : glassFar;
    // close: smoke nearer than this is too close to focus on
    float close = eyes ? 0.45 : 0.0;
    vec3 c = uCloud.xyz - o; float near = clamp(dot(c,d), 0.0, far);
    if(length(c - d*near) > uCloud.w) continue;
    float thick = 0.0;
    for(int i=uZero; i<24; i++){
      vec4 s = uPuff[i];
      if(s.w <= 0.0) break;
      float size = floor(s.w)*0.001;
      float t = clamp(dot(s.xyz-o, d), 0.0, far);
      vec3 q = o + d*t - s.xyz;
      float k = dot(q,q)/(size*size);
      if(k < 6.0){
        float curl = noise(q.yz*(1.7/size) + vec2(uTime*0.7, float(i)*3.1)) + noise(q.zx*(3.1/size) - vec2(float(i)*1.7, uTime));
        thick += fract(s.w)*exp(-k*1.5)*(0.25 + 0.75*curl)*smoothstep(close*0.15, close+1e-3, t);
      }
    }
    for(int i=uZero; i<4; i++){
      vec4 s = uRing[i];
      if(s.w <= 0.0) break;
      float size = floor(s.w)*0.001, wide = size*0.2 + 0.003;
      // where the ray crosses the ring's flat plane
      float t = abs(d.x) > 0.15 ? (s.x-o.x)/d.x : dot(s.xyz-o, d);
      t = clamp(t, 0.0, far);
      vec3 q = o + d*t - s.xyz;
      float off = length(vec2(length(q.yz)-size, q.x));
      float curl = noise(vec2(atan(q.y,q.z)*4.0 + uTime*1.5, float(i)*7.0));
      thick += fract(s.w)*exp(-off*off/(wide*wide)*1.3)*(0.7 + 0.8*curl)*1.5*smoothstep(close*0.15, close+1e-3, t);
    }
    col = mix(col, eyes ? uSmokeLit : uSmokeLit*glassTint, (1.0 - exp(-thick*(eyes ? 0.95 : 1.9)))*(eyes ? 0.62 : 0.94));
  }
  return col;
}
//puffs>

//<things
void things(inout vec2 r, vec3 p, bool mirrored){
  for(int i=uZero;i<8;i++){
    vec4 tr = uTrash[i];
    if(tr.w < 0.5) continue;
    vec3 q = p-tr.xyz;
    if(length(q) > r.x+0.15) continue;
    if(tr.w < 1.5) U(r, sdCyl(q.yxz, 0.045, 0.085), 36.0);
    else U(r, (length(q)-0.07 + 0.014*sin(q.x*70.0)*sin(q.y*80.0)*sin(q.z*65.0))*0.7, 37.0);
  }
  if(uVisitor.w > 0.01){
    vec3 f = p - uVisitor.xyz;
    if(length(f-vec3(0,0.5,0)) < r.x+1.2){
      float k = uVisitor.w;
      float d = sdCap(f, vec3(0,0.15,0), vec3(0,0.62,0), 0.19*k);
      vec3 g = f; g.z = abs(g.z)-0.11;
      d = min(d, sdCap(g, vec3(0,0.08,0), vec3(-0.45,0.08,0), 0.08*k));
      d = min(d, sdCap(g, vec3(-0.45,0.08,0), vec3(-0.5,-0.4,0), 0.07*k));
      d = min(d, sdCap(g, vec3(0,0.55,0.1), vec3(-0.25,0.2,0.06), 0.055*k));
      U(r, d, 39.0);
      U(r, length(f-vec3(0.0,0.96,0.0))-0.15*k, 40.0);
    }
  }

  if(mirrored){
    vec3 b = p - uBody.xyz;
    float d = sdCap(b, vec3(0,-0.9,0), vec3(0,-0.35,0), 0.23);
    d = min(d, sdCap(b, vec3(0,-1.5,0.1), vec3(0,-0.95,0.06), 0.09));
    d = min(d, sdCap(b, vec3(0,-1.5,-0.1), vec3(0,-0.95,-0.06), 0.09));
    U(r, d, 24.0);
    float hd = length(b*vec3(1.0, 1.0-0.25*uBody.w*sin(uTime*1.7), 1.0))-0.17;
    hd += uBody.w*0.03*sin(b.y*30.0+uTime*3.0)*sin(b.z*27.0);
    U(r, hd*0.7, 25.0);
  }
  if(uFigure.w > 0.01){
    vec3 f = p - uFigure.xyz;
    f.x += 0.03*sin(f.y*9.0+uTime*4.0);
    float d = sdCap(f, vec3(0,0.2,0), vec3(0,1.45,0), 0.2*uFigure.w);
    d = min(d, length(f-vec3(0,1.9,0))-0.16*uFigure.w);
    if(uHat > 0.5){
      d = min(d, sdCyl(f-vec3(0,2.04,0), 0.36*uFigure.w, 0.014));
      d = min(d, sdCyl(f-vec3(0,2.17,0), 0.15*uFigure.w, 0.13));
    }
    U(r, d, 26.0);
  }
}
//things>

vec2 map(vec3 p, bool mirrored){
  p = distortSpace(p);
  // room shell (breathes)
  float br = e_breathe*0.2*sin(uTime*1.25);
  vec3 q = p - vec3(0.0,1.5,0.0);
  vec2 r = vec2(-sdBox(q, vec3(4.0+br*(0.6+0.4*sin(p.y*1.5)), 1.5+br*0.5, 5.0+br)), 1.0);

  // TV corner
  float bd = sdBox(p-vec3(-3.7,0.9,-1.5), vec3(0.45,1.1,1.1));
  if(bd < r.x){
    U(r, sdRBox(p-vec3(-3.65,0.28,-1.5), vec3(0.32,0.28,0.95), 0.03), 2.0);
    U(r, sdRBox(p-vec3(-3.9,1.3,-1.5), vec3(0.05,0.52,0.88), 0.02), 3.0);
    U(r, sdBox(p-vec3(-3.85,0.67,-1.5), vec3(0.04,0.13,0.1)), 4.0);
  }
  // sofa
  bd = sdBox(p-vec3(-0.85,0.5,-1.5), vec3(0.75,0.65,1.45));
  if(bd < r.x){
    U(r, sdRBox(p-vec3(-0.95,0.25,-1.5), vec3(0.5,0.22,1.15), 0.09), 5.0);
    U(r, sdRBox(p-vec3(-0.45,0.62,-1.5), vec3(0.17,0.42,1.2), 0.12), 5.0);
    vec3 a = p-vec3(-0.9,0.42,-1.5); a.z = abs(a.z)-1.22;
    U(r, sdRBox(a, vec3(0.52,0.28,0.14), 0.1), 5.0);
    vec3 c = p-vec3(-0.68,0.66,-1.5); c.z = abs(c.z)-0.7;
    U(r, sdRBox(c, vec3(0.1,0.2,0.26), 0.09), 6.0);
  } else U(r, bd+0.02, 1.0);
  // coffee table, water, phone
  bd = sdBox(p-vec3(-2.2,0.35,-1.5), vec3(0.45,0.4,0.7));
  if(bd < r.x){
    U(r, sdRBox(p-vec3(-2.2,0.4,-1.5), vec3(0.36,0.035,0.62), 0.015), 7.0);
    vec3 l = p-vec3(-2.2,0.2,-1.5); l.xz = abs(l.xz)-vec2(0.29,0.54);
    U(r, sdBox(l, vec3(0.025,0.2,0.025)), 4.0);
    U(r, sdCyl(p-vec3(-2.2,0.53,-1.2), 0.065, 0.095), 8.0);
    U(r, sdRBox(p-vec3(-2.18,0.447,-1.82), vec3(0.075,0.014,0.14), 0.012), 9.0);
  }
  // floor lamp
  bd = sdBox(p-vec3(3.3,1.05,-4.3), vec3(0.45,1.15,0.45));
  if(bd < r.x){
    U(r, sdCyl(p-vec3(3.3,0.03,-4.3), 0.24, 0.03), 4.0);
    U(r, sdCyl(p-vec3(3.3,0.8,-4.3), 0.022, 0.8), 4.0);
    float rr = 0.34 - (p.y-1.82)*0.35;

    U(r, sdCyl(p-vec3(3.3,1.82,-4.3), rr, 0.25)*0.8, 10.0);
  } else U(r, bd+0.02, 1.0);
  // plant
  bd = sdBox(p-vec3(-3.35,0.85,-4.35), vec3(0.65,0.95,0.65));
  if(bd < r.x){
    U(r, sdCyl(p-vec3(-3.35,0.25,-4.35), 0.24+(p.y-0.25)*0.18, 0.25)*0.9, 11.0);
    float wilt = 1.0-uPlant;
    vec3 l = p-vec3(-3.35,1.05-0.16*wilt,-4.35);
    float sw = sin(uTime*(0.8+e_breathe*2.0)+l.y*3.0)*(0.02+e_warp*0.12);
    l.x += sw*l.y;
    l.y += wilt*dot(l.xz,l.xz)*0.9;
    float s = min(length(l)-0.42+0.07*wilt, min(length(l-vec3(0.15,0.38-0.15*wilt,0.05))-0.27+0.05*wilt, length(l-vec3(-0.2,-0.18,0.2))-0.25));
    s += 0.07*sin(l.x*19.0)*sin(l.y*17.0+1.0)*sin(l.z*21.0);
    U(r, s*0.55, 12.0);
    U(r, sdCap(p, vec3(-3.35,0.4,-4.35), vec3(-3.35,0.9,-4.35), 0.035), 11.0);
  } else U(r, bd+0.02, 1.0);
  // radio table
  bd = sdBox(p-vec3(2.35,0.55,-4.65), vec3(0.55,0.6,0.35));
  if(bd < r.x){
    U(r, sdRBox(p-vec3(2.35,0.33,-4.65), vec3(0.44,0.33,0.28), 0.03), 7.0);
    U(r, sdRBox(p-vec3(2.35,0.84,-4.68), vec3(0.3,0.17,0.13), 0.05), 13.0);
    U(r, sdCap(p, vec3(2.55,1.0,-4.7), vec3(2.75,1.35,-4.75), 0.008), 4.0);
  } else U(r, bd+0.02, 1.0);
  // bed
  bd = sdBox(p-vec3(2.85,0.45,2.9), vec3(1.2,0.7,1.55));
  if(bd < r.x){
    U(r, sdRBox(p-vec3(2.85,0.16,2.9), vec3(1.08,0.16,1.4), 0.04), 2.0);
    float rip = 0.015*sin(p.x*7.0+p.z*3.0)*sin(p.z*6.0);
    U(r, sdRBox(p-vec3(2.85,0.39,2.82), vec3(1.05,0.13,1.28), 0.1)+rip, 14.0);
    U(r, sdRBox(p-vec3(2.85,0.55,3.88), vec3(0.65,0.1,0.28), 0.1), 15.0);
    U(r, sdRBox(p-vec3(2.85,0.55,4.35), vec3(1.1,0.55,0.06), 0.03), 2.0);
  } else U(r, bd+0.02, 1.0);
  // cabinet with the box
  bd = sdBox(p-vec3(-2.5,0.75,4.6), vec3(0.8,0.85,0.45));
  if(bd < r.x){
    U(r, sdRBox(p-vec3(-2.5,0.52,4.62), vec3(0.65,0.52,0.36), 0.03), 7.0);
    U(r, sdRBox(p-vec3(-2.5,1.19,4.6), vec3(0.28,0.15,0.18), 0.03), 16.0);
  } else U(r, bd+0.02, 1.0);
  // wall pieces
  U(r, sdBox(p-vec3(3.98,1.4,-1.0), vec3(0.03,1.08,0.68)), 17.0);   // mirror frame
  U(r, sdBox(p-vec3(3.95,1.4,-1.0), vec3(0.012,1.0,0.6)), 18.0);    // mirror
  vec3 ck = p-vec3(-2.8,2.2,-4.96);
  U(r, sdCyl(ck.xzy, 0.31, 0.035), 19.0);
  U(r, sdBox(p-vec3(-3.97,1.7,2.2), vec3(0.03,0.58,0.82)), 20.0);   // painting
  U(r, sdBox(p-vec3(1.2,1.1,4.99), vec3(0.55,1.1,0.04)), 21.0);     // door
  U(r, length(p-vec3(0.82,1.05,4.9))-0.045, 4.0);
  vec3 wf = p-vec3(0.0,1.7,-4.97);                                    // window frame
  float frame = max(sdBox(wf, vec3(1.9,0.9,0.05)), -sdBox(wf, vec3(1.8,0.8,0.2)));
  frame = min(frame, sdBox(wf, vec3(0.03,0.82,0.035)));
  frame = min(frame, sdBox(wf+vec3(0.0,0.86,-0.07), vec3(1.95,0.04,0.12)));
  U(r, frame, 22.0);
  vec3 cu = p-vec3(0.0,1.65,-4.82); cu.x = abs(cu.x)-2.15;
  U(r, (sdRBox(cu, vec3(0.28,1.15,0.07),0.04) + 0.035*sin(cu.x*34.0 + sin(uTime*0.5+p.y)*e_warp*3.0))*0.7, 23.0);

  // sink counter, cloth, running water
  bd = sdBox(p-vec3(-3.65,0.7,3.6), vec3(0.45,0.8,0.65));
  if(bd < r.x){
    float counter = sdRBox(p-vec3(-3.67,0.45,3.6), vec3(0.34,0.45,0.56), 0.02);
    float basin = sdRBox(p-vec3(-3.62,0.92,3.62), vec3(0.2,0.12,0.28), 0.05);
    U(r, max(counter, -basin), 7.0);
    U(r, max(sdRBox(p-vec3(-3.62,0.84,3.62), vec3(0.22,0.06,0.3), 0.04), -basin), 31.0);
    U(r, min(sdCap(p, vec3(-3.92,0.9,3.62), vec3(-3.9,1.2,3.62), 0.022), sdCap(p, vec3(-3.9,1.2,3.62), vec3(-3.66,1.18,3.62), 0.018)), 31.0);
    if(uProps.w > 0.5) U(r, sdCap(p, vec3(-3.66,1.16,3.62), vec3(-3.66,0.82,3.62), 0.009+0.003*sin(p.y*60.0+uTime*30.0)), 38.0);
    if(uProps.y > 0.5) U(r, sdRBox(p-vec3(-3.55,0.915,3.2), vec3(0.1,0.015,0.09), 0.012)+0.004*sin(p.x*60.0)*sin(p.z*55.0), 34.0);
    if(uProps.z > 1.5) U(r, sdCyl(p-vec3(-3.55,0.975,4.03), 0.055, 0.075), 35.0);
  } else U(r, bd+0.02, 1.0);
  // bin
  bd = sdBox(p-vec3(-3.65,0.3,0.35), vec3(0.3,0.35,0.3));
  if(bd < r.x){
    float bin = sdCyl(p-vec3(-3.65,0.28,0.35), 0.2+(p.y-0.28)*0.12, 0.28);
    U(r, max(bin, -sdCyl(p-vec3(-3.65,0.45,0.35), 0.17, 0.25))*0.9, 32.0);
  }
  // watering can
  if(uProps.x > 0.5){
    vec3 w = p-vec3(-2.62,0.13,-4.55);
    if(length(w) < r.x+0.45){
      U(r, sdCyl(w, 0.12, 0.13), 33.0);
      U(r, sdCap(w, vec3(0.08,-0.03,0.0), vec3(0.3,0.15,0.0), 0.02), 33.0);
      vec3 hq = w-vec3(-0.11,0.07,0.0);
      U(r, length(vec2(length(hq.xy)-0.1, hq.z))-0.014, 33.0);
    }
  }
  if(uProps.z > 0.5 && uProps.z < 1.5){
    vec3 m = p-vec3(-2.38,0.505,-1.5);
    if(length(m) < r.x+0.2){
      U(r, max(sdCyl(m, 0.058, 0.072), -sdCyl(m-vec3(0,0.04,0), 0.045, 0.06)), 35.0);
      vec3 hq = m-vec3(0.0,0.0,0.072);
      U(r, length(vec2(length(hq.yz)-0.032, hq.x))-0.01, 35.0);
    }
  }
  things(r, p, mirrored);
  return r;
}

vec3 skyColor(vec3 d){
  float t = uTime;
  vec3 c = mix(vec3(0.09,0.07,0.16), vec3(0.005,0.01,0.05), clamp(d.y*2.2,0.0,1.0));
  vec2 s = vec2(atan(d.x,-d.z), d.y);
  vec2 g = s*90.0; vec2 id = floor(g);
  float h = hash(id);
  float star = step(0.965,h)*smoothstep(0.45,0.0,length(fract(g)-0.5))*(0.6+0.4*sin(t*2.0+h*50.0));
  c += star*vec3(1.0,0.95,0.9)*step(0.03,d.y)*(1.0+e_fractal*3.0);
  float m = length(s-vec2(0.17,0.2));
  c += vec3(0.95,0.93,0.82)*smoothstep(0.045,0.04,m)*(0.8+0.2*fbm(s*60.0));
  c += vec3(0.3,0.32,0.45)*exp(-m*14.0)*(0.5+e_fractal);
  float au = fbm(vec2(s.x*3.0+t*0.05, s.y*9.0-t*0.12));
  c += pal(au*1.5+t*0.04)*pow(au,3.0)*e_fractal*2.2*smoothstep(0.0,0.2,d.y);
  float bx = floor(s.x*14.0);
  float hgt = -0.06 + hash(vec2(bx,3.0))*0.13 + sin(t*1.3+bx)*e_breathe*0.025;
  if(d.y < hgt){
    c = vec3(0.012,0.012,0.025);
    vec2 w = vec2(s.x*14.0*5.0, d.y*110.0);
    float lit = step(0.72, hash(floor(w)+bx)) * step(0.25,fract(w.x)) * step(0.3,fract(w.y));
    vec3 wc = mix(vec3(1.0,0.72,0.35), pal(hash(floor(w))+t*0.1), clamp(e_fractal*1.5,0.0,1.0));
    c += wc*lit*0.75;
  }
  return c;
}


//<thingmat
void thingMaterial(float id, vec3 dp, vec3 n, inout vec3 alb, inout vec3 emit, inout float spec, inout float ao){
  if(id < 24.5) alb = vec3(0.08,0.09,0.14);
    else if(id < 25.5){
      alb = vec3(0.55,0.36,0.27);
      vec3 b = dp-uBody.xyz;
      vec2 e = vec2(abs(b.z)-0.058, b.y-0.025);
      float eye = length(e*vec2(1.0,1.5-0.7*uBody.w))-0.022-0.015*uBody.w;
      if(b.x*uFaceDir>0.05 && eye<0.0) alb = vec3(0.02);
      if(b.x*uFaceDir>0.1 && uMouth < 0.05 && abs(b.y+0.065 - uBody.w*b.z*b.z*8.0)<0.008 && abs(b.z)<0.055) alb = vec3(0.12,0.04,0.04);
      if(b.x*uFaceDir>0.1 && uMouth >= 0.05 && length(vec2(b.z/(0.026+0.008*uMouth), (b.y+0.068)/(0.007+0.024*uMouth))) < 1.0) alb = vec3(0.05,0.012,0.012);
      if(b.x*uFaceDir>0.12 && length(vec2(abs(b.z)-0.017, (b.y+0.02)*1.5)) < 0.008) alb = vec3(0.09,0.035,0.03);
      if(b.y>0.09) alb = vec3(0.08,0.05,0.03);
      alb = mix(alb, pal(noise(b.zy*22.0+uTime*0.6)), uBody.w*0.5);
    }
    else if(id < 26.5){ alb = vec3(0.0); spec = 0.0; ao = 0.0; }
    else if(id < 31.5){ alb = vec3(0.45,0.47,0.5); spec = 0.9; }
    else if(id < 32.5){ alb = vec3(0.07,0.16,0.11)*(0.8+0.4*step(0.5,fract(atan(dp.z-0.35,dp.x+3.65)*5.0))); spec = 0.3; }
    else if(id < 33.5){ alb = vec3(0.05,0.35,0.38); spec = 0.7; }
    else if(id < 34.5){ alb = vec3(0.75,0.6,0.08)*(0.8+0.3*noise(dp.xz*90.0)); }
    else if(id < 35.5){ alb = vec3(0.75,0.74,0.7); spec = 0.6; if(uProps.z<1.5 && n.y>0.6) alb = vec3(0.2,0.1,0.05); }
    else if(id < 36.5){ alb = mix(vec3(0.65,0.04,0.05), vec3(0.8), step(0.5,fract((dp.x+dp.z)*14.0))*0.6); spec = 0.8; }
    else if(id < 37.5){ alb = vec3(0.72,0.7,0.65); }
    else if(id < 38.5){ alb = vec3(0.2,0.4,0.55); emit = vec3(0.12,0.22,0.3); spec = 1.0; }
    else if(id < 39.5){ alb = vec3(0.3,0.1,0.28)*(0.8+0.3*noise(dp.xy*50.0)); }
    else if(id < 40.5){
      alb = vec3(0.5,0.34,0.26);
      vec3 b = dp-uVisitor.xyz-vec3(0.0,0.96,0.0);
      if(b.x < -0.08 && (length(vec2(abs(b.z)-0.055, b.y-0.02))<0.018 || (abs(b.y+0.065)<0.006+0.008*abs(sin(uTime*7.0)) && abs(b.z)<0.045))) alb = vec3(0.03);
      if(b.y > 0.075 || b.x > 0.07) alb = vec3(0.07,0.04,0.02);
    }
    else if(id < 41.5) alb = vec3(0.52,0.34,0.26);
    else if(id < 42.5){
      vec3 b = dp-uBody.xyz;
      alb = vec3(0.8,0.77,0.7);
      if(b.x*uFaceDir > uHandM.x - 0.006) emit = vec3(1.0,0.35,0.05)*0.8;
    }
    else { alb = vec3(0.06,0.09,0.13); spec = 0.9; }
}
//thingmat>

//<surface
float kaleido(vec3 p){
  vec2 u = vec2(p.x+p.y*0.7, p.z-p.y*0.4)*1.6;
  float v = 0.0;
  for(int i=uZero;i<3;i++){
    u = abs(fract(u*0.9)-0.5);
    float a = 0.7 + uTime*0.06;
    u = mat2(cos(a),-sin(a),sin(a),cos(a))*u*1.7;
    v += sin(length(u)*9.0 - uTime*1.1);
  }
  return v/3.0;
}

vec3 surfaceFx(vec3 c, vec3 dp, vec3 n, float id){
    // things crawling where nothing is
    if(e_bugs > 0.01 && id != 26.0){
      vec2 bu = abs(n.y)>0.6 ? dp.xz : (abs(n.x)>0.6 ? dp.zy : dp.xy);
      bu *= 2.4;
      vec2 cell = floor(bu); float h = hash(cell);
      if(h < e_bugs*0.33){
        float tm = uTime*(0.6+h*3.0);
        vec2 o = vec2(sin(tm+h*40.0), cos(tm*0.77+h*17.0))*0.24 + 0.012*sin(vec2(uTime*23.0, uTime*19.0)+h*9.0);
        vec2 q = fract(bu)-0.5-o;
        float ang = atan(cos(tm*0.77+h*17.0)*-0.77, cos(tm+h*40.0));
        q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang))*q;
        float body = min(length(q*vec2(1.0,1.5))-0.062, length(q-vec2(0.065,0.0))-0.027);
        float legs = max(abs(sin(q.x*55.0+uTime*18.0*step(0.0,q.y)+uTime*2.0))*0.035 - 0.012, max(abs(q.y)-0.15+abs(q.x)*0.35, abs(q.x)-0.085));
        c *= smoothstep(0.0, 0.012, min(body, legs));
      }
    }
    // psychedelic surface patterns
    if(e_fractal > 0.001 && id != 26.0){
      float k = kaleido(dp);
      vec3 pc = pal(k*0.8 + uTime*0.07 + dp.y*0.15);
      float amt = clamp(e_fractal,0.0,1.2)*smoothstep(0.1,0.65,abs(k));
      c = mix(c, c*pc*2.3 + pc*0.05, amt*0.75);
      c += pc*pow(max(0.0,1.0-abs(k)*7.0),3.0)*e_fractal*0.22;
    }
    // faces that surface out of the grain and watch
    if(e_faces > 0.01 && id != 26.0){
      vec2 fu = abs(n.y)>0.6 ? dp.xz : (abs(n.x)>0.6 ? dp.zy : dp.xy);
      fu = fu*1.35 + 0.07*vec2(noise(fu*3.0+uTime*0.2), noise(fu*3.0-uTime*0.17));
      vec2 cell = floor(fu); float h = hash(cell+7.3);
      if(h < 0.6){
        vec2 q = fract(fu)-0.5;
        float show = e_faces*smoothstep(-0.2, 0.7, sin(uTime*0.35+h*30.0));
        float blink = 1.0 + 6.0*step(0.96, sin(uTime*1.3+h*50.0));
        vec2 ey = vec2(abs(q.x)-0.14, q.y-0.09);
        float eye = length(ey*vec2(1.0,1.8*blink))-0.065;
        float mouth = max(abs(length(q-vec2(0.0,0.08))-0.24)-0.012, q.y+0.07);
        c = mix(c, c*0.28, smoothstep(0.012,0.0,min(eye,mouth))*show);
        c += c*1.4*smoothstep(0.012,0.0,length(ey-vec2(0.012*sin(uTime*0.6+h*9.0),0.0))-0.016)*show*step(blink,1.5);
        c *= 1.0 + 0.35*smoothstep(0.42,0.1,length(q*vec2(1.2,1.0)))*show;
      }
    }
    return c;
}
//surface>

vec3 lampPos = vec3(3.3,1.75,-4.3);

void main(){
  vec2 uv = (gl_FragCoord.xy*2.0-uRes)/uRes.y;
  vec3 rd = uCamRot * normalize(vec3(uv*tan(uFov*0.5), -1.0));
  vec3 ro = uCamPos;
  vec3 col = vec3(0.0);
  vec3 throughput = vec3(1.0);
  bool mirrored = false;

  float cone = coneWidth(uFov);
  vec3 sight = rd; float firstFar = 24.0, glassFar = 0.0;
  for(int bounce=uZero; bounce<2; bounce++){
    float t = bounce == 0 ? startDistance() : 0.02;
    float stepK = 1.0 - 0.35*clamp(e_warp,0.0,1.0);
    vec2 h = vec2(0.0, 1.0); vec3 p = ro;
    for(int i=uZero; i<96; i++){
      p = ro + rd*t;
      h = map(p, mirrored);
      float lim = cone*t;
      if(h.x < 0.0016*t + lim || t > 24.0) break;
      t += (h.x - lim)*stepK;
    }
    if(uPass == 1){ outColor = packDistance(t); return; }
    if(bounce == 0) firstFar = t;
    // feel around the surface for its slant and its corners
    vec3 n = vec3(0.0);
    float ao = 0.0, sc = 1.0;
    for(int i=uZero; i<7; i++){
      if(i == 4) n = normalize(n);
      vec3 e = i < 4 ? corner(i) : n;
      float far = i < 4 ? 0.003 : 0.09*float(i-3);
      float d = map(p + e*far, mirrored).x;
      if(i < 4) n += e*d; else { ao += (far - d)*sc; sc *= 0.7; }
    }
    ao = clamp(1.0-1.8*ao, 0.25, 1.0);
    if(mirrored && uHandM.w > 0.5 && armInGlass(ro, rd, t, p, n, h.y)) ao = 1.0;

    float id = h.y;
    vec3 dp = distortSpace(p);
    vec3 alb = vec3(0.5); vec3 emit = vec3(0.0); float spec = 0.08;

    if(id < 1.5){
      if(n.y > 0.7){            // floor
        vec2 f = vec2(dp.x*3.2, dp.z*0.7 + floor(dp.x*3.2)*0.37);
        float pl = hash(floor(f));
        alb = vec3(0.24,0.13,0.07)*(0.7+0.5*pl)*(0.85+0.3*noise(vec2(dp.x*40.0,dp.z*4.0)));
        alb *= 0.7+0.3*smoothstep(0.0,0.06,fract(f.x));
        spec = 0.25;
        vec2 rg = (dp.xz-vec2(-1.9,-1.4))/vec2(1.6,1.9);
        if(max(abs(rg.x),abs(rg.y))<1.0){
          float ring = max(abs(rg.x),abs(rg.y));
          alb = mix(vec3(0.30,0.07,0.08), vec3(0.55,0.42,0.25), step(0.5,fract(ring*4.0 + 0.1*sin(rg.x*20.0)*sin(rg.y*20.0))));
          spec = 0.0;
        }
        if(abs(dp.x-1.2)<0.035 && dp.z>-0.6 && dp.z<2.4) alb = vec3(0.85,0.75,0.2);
        float sp = length((dp.xz-uSpill)*vec2(1.0,1.4)) + 0.16*noise(dp.xz*7.0);
        if(sp < 0.5*uStain.y){ alb = mix(alb, vec3(0.16,0.04,0.05), 0.85); spec = 0.7; }
      } else if(n.y < -0.7){ alb = vec3(0.5,0.48,0.46); }
      else {
        alb = vec3(0.27,0.31,0.36) + 0.03*noise((dp.xy+dp.zy)*30.0);
        if(dp.y<0.09) alb = vec3(0.55,0.52,0.48);
        if(dp.z < -4.6 && abs(dp.x)<1.8 && abs(dp.y-1.7)<0.8){
          alb = vec3(0.0); emit = skyColor(normalize(rd + n*0.0)); spec = 0.0;
          if(dp.y > 2.52 - 1.66*uBlinds){
            float slat = fract((dp.y + e_warp*0.04*sin(dp.x*5.0+uTime))*13.0);
            float gap = step(0.9, slat)*(1.0-smoothstep(0.9,1.0,uBlinds)*0.85);
            emit *= gap;
            alb = vec3(0.55,0.5,0.42)*(0.55+0.45*sin(slat*3.14159))*(1.0-gap);
          }
        }
      }
    }
    else if(id < 2.5) alb = vec3(0.12,0.08,0.06);
    else if(id < 3.5){
      alb = vec3(0.01); spec = 0.5;
      vec2 s = vec2((dp.z+1.5)/0.82, (dp.y-1.3)/0.46);
      if(n.x>0.7 && max(abs(s.x),abs(s.y))<1.0){
        float w = fbm(s*2.5 + vec2(uTime*0.35, sin(uTime*0.2)*2.0));
        vec3 tv = pal(w*1.4+uTime*0.05)*w*1.3;
        tv = mix(vec3(dot(tv,vec3(0.33)))*vec3(0.7,0.85,1.1), tv, clamp(0.3+e_sat+e_fractal,0.0,1.0));
        tv *= 0.85+0.15*sin(s.y*160.0);
        float face = e_fractal*smoothstep(0.06,0.0,min(length(abs(s)-vec2(0.3,0.2))-0.1, abs(length(s*vec2(0.7,1.0)-vec2(0,0.1))-0.55)));
        emit = tv + face*pal(uTime*0.3);
      }
    }
    else if(id < 4.5){ alb = vec3(0.06); spec = 0.5; }
    else if(id < 5.5){ alb = vec3(0.08,0.2,0.23)*(0.85+0.3*noise((dp.xz+dp.yy)*45.0)); }
    else if(id < 6.5) alb = vec3(0.6,0.3,0.1);
    else if(id < 7.5){
      alb = vec3(0.28,0.16,0.08)*(0.8+0.4*noise(vec2(dp.x*6.0+dp.y*40.0, dp.z*6.0))); spec=0.2;
      if(n.y > 0.7 && abs(dp.x+2.2)<0.4 && abs(dp.z+1.5)<0.65 && uStain.x > 0.01){
        float a1 = length(dp.xz-vec2(-2.12,-1.55)), a2 = length(dp.xz-vec2(-2.35,-1.08));
        float blot = min(abs(a1-0.085)-0.014, a2-0.1) + 0.05*(noise(dp.xz*26.0)-0.5);
        if(blot < 0.04*uStain.x - 0.025) { alb = mix(alb, vec3(0.5,0.35,0.22), 0.75*uStain.x); spec = 0.8; }
      }
    }
    else if(id < 8.5){ alb = vec3(0.35,0.55,0.65); emit = vec3(0.02,0.07,0.1); spec = 0.9; }
    else if(id < 9.5){ alb = vec3(0.02); spec=0.6; if(n.y>0.8) emit = vec3(0.1,0.22,0.4)*(0.6+0.4*sin(uTime*2.0)); }
    else if(id < 10.5){ alb = vec3(0.7,0.65,0.55); emit = uLampColor*0.85*min(uLamp,1.35)*(0.9+0.1*noise(dp.xy*20.0)); }
    else if(id < 11.5) alb = vec3(0.35,0.14,0.08);
    else if(id < 12.5){ alb = mix(vec3(0.03,0.14,0.04), vec3(0.16,0.36,0.08), noise(dp.xy*14.0+dp.zz*9.0)); alb = mix(vec3(0.24,0.18,0.05)*(0.6+noise(dp.xz*20.0)), alb, uPlant); emit = pal(noise(dp.xy*8.0+uTime*0.2))*e_fractal*0.12; }
    else if(id < 13.5){
      alb = vec3(0.45,0.12,0.1); spec=0.4;
      if(n.z>0.7){
        float sp = length(vec2(abs(dp.x-2.35)-0.15, dp.y-0.83));
        if(sp<0.095) alb = vec3(0.05)+0.1*step(0.5,fract(sp*55.0 - uTime*3.0*uMusic));
        if(abs(dp.x-2.35)<0.04 && abs(dp.y-0.94)<0.02) emit = vec3(0.2,1.0,0.4)*uMusic*(0.5+0.5*uBeat);
      }
    }
    else if(id < 14.5){ alb = vec3(0.16,0.14,0.34)*(0.9+0.2*step(0.5,fract(dp.x*2.5))); }
    else if(id < 15.5) alb = vec3(0.7,0.68,0.64);
    else if(id < 16.5){ alb = vec3(0.07,0.05,0.09); spec=0.5; emit = pal(uTime*0.08)*smoothstep(0.035,0.0,abs(dp.y-1.22))*0.9; }
    else if(id < 17.5){ alb = vec3(0.45,0.3,0.1); spec=0.7; }
    else if(id < 18.5){
      if(bounce==0 && n.x < -0.6){
        ro = p + n*0.04; vec3 nn = n;
        nn.yz += e_warp*0.05*vec2(sin(dp.z*9.0+uTime), sin(dp.y*8.0-uTime*1.3));
        rd = reflect(rd, normalize(nn));
        throughput *= vec3(0.82,0.88,0.9); mirrored = true; continue;
      }
      alb = vec3(0.2);
    }
    else if(id < 19.5){
      alb = vec3(0.85,0.83,0.76);
      vec2 c = dp.xy - vec2(-2.8,2.2);
      float rr = length(c);
      if(rr>0.27) alb = vec3(0.08);
      float a = atan(c.x,c.y);
      if(rr>0.21 && rr<0.25 && abs(fract(a/6.28318*12.0+0.5)-0.5)<0.07) alb=vec3(0.05);
      float tm = uClock;
      for(int i=uZero;i<2;i++){
        float ha = (i==0 ? tm/60.0 : tm/720.0)*6.28318 + e_warp*sin(uTime+float(i))*0.5;
        vec2 dir = vec2(sin(ha),cos(ha));
        float len = i==0 ? 0.22 : 0.14;
        float dl = length(c - dir*clamp(dot(c,dir),0.0,len));
        if(dl < (i==0?0.008:0.013)) alb = vec3(0.05);
      }
    }
    else if(id < 20.5){
      alb = vec3(0.1,0.07,0.04);
      vec2 s = vec2((dp.z-2.2)/0.72, (dp.y-1.7)/0.48);
      if(max(abs(s.x),abs(s.y))<1.0){
        float tt = uTime*e_fractal*0.35;
        float w = fbm(s*2.2 + fbm(s*3.0+tt)*1.8);
        alb = pal(w*1.3+0.55+tt*0.3)*0.65;
        alb = mix(alb, vec3(0.9,0.6,0.2), smoothstep(0.3,0.28,length(s-vec2(0.35,0.3))));
        emit = alb*e_fractal*0.4;
      }
    }
    else if(id < 21.5){ alb = vec3(0.2,0.13,0.09)*(0.85+0.2*step(0.06,abs(abs(dp.x-1.2)-0.28))); }
    else if(id < 22.5) alb = vec3(0.62,0.6,0.56);
    else if(id < 23.5) alb = vec3(0.32,0.09,0.11);
    else thingMaterial(id, dp, n, alb, emit, spec, ao);

    // lighting
    vec3 lit = vec3(0.0);
    vec3 L = lampPos - p; float ld = length(L); L /= ld;
    float flick = 1.0 - e_anx*0.12*step(0.7, noise(vec2(uTime*9.0, 0.0)));
    lit += uLampColor*(max(dot(n,L),0.0)*0.85+0.15)*7.0/(1.0+ld*ld*0.32)*uLamp*flick;
    vec3 M = normalize(vec3(0.0,2.3,-4.4)-p); float md = length(vec3(0.0,2.3,-4.4)-p);
    lit += vec3(0.28,0.4,0.75)*max(dot(n,M),0.0)*2.4/(1.0+md*md*0.18)*(1.0-0.88*uBlinds);
    vec3 TV = vec3(-3.5,1.3,-1.5)-p; float td = length(TV);
    lit += pal(uTime*0.05+0.3)*max(dot(n,TV/td),0.0)*0.7/(1.0+td*td);
    lit += (vec3(0.1,0.1,0.15)*(1.0-0.35*uBlinds) + uLampColor*0.025*uLamp)*(0.7+0.3*n.y);
    vec3 c = alb*lit*ao;
    c += uLampColor*pow(max(dot(reflect(rd,n),L),0.0),24.0)*spec*uLamp;
    c += emit;
    // halo around the lamp
    float tl = clamp(dot(lampPos-ro, rd), 0.0, t);
    c += uLampColor*uLamp*0.022/(0.05+dot(ro+rd*tl-lampPos, ro+rd*tl-lampPos)*2.0);
    c = surfaceFx(c, dp, n, id);
    if(mirrored) glassFar = t;
    col = c*throughput;
    break;
  }
  col = smokeOver(col, sight, firstFar, ro, rd, glassFar, throughput);
  col = col/(1.0+col*0.28);
  col = pow(col, vec3(0.4545));
  outColor = vec4(col,1.0);
}`;

SHADERS.post = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uScene, uPrev;
uniform vec2 uRes;
uniform float uTime, uPulse, uThrob, uCalm, uBlink;
uniform float e_warp, e_breathe, e_hue, e_sat, e_bright, e_warm, e_chroma, e_trails, e_double, e_blur,
  e_tunnel, e_pattern, e_grain, e_glow, e_sharp, e_nod, e_hole, e_anx, e_spin, e_fold, e_hyper;
uniform float e_melt, e_nyst, e_white, e_syn, e_stretch, e_slice, e_flat, e_sick;
uniform float uBeat, uSmoke, uLiminal, uStep;
uniform vec3 uSmokeColor;


float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
vec3 pal(float t){ return 0.5+0.5*cos(6.28318*(t+vec3(0.0,0.33,0.67))); }
vec3 hueRot(vec3 c, float a){
  const vec3 k = vec3(0.57735);
  return c*cos(a) + cross(k,c)*sin(a) + k*dot(k,c)*(1.0-cos(a));
}
vec3 tex(vec2 u){ return texture(uScene, u).rgb; }

mat2 rot(float a){ return mat2(cos(a), sin(a), -sin(a), cos(a)); }

// the "somewhere else": nested folding geometry with watching shapes
vec3 hyperspace(vec2 c, float t){
  float r = length(c) + 1e-4, a = atan(c.y, c.x);
  vec3 acc = vec3(0.0);
  vec2 q = vec2(log(r)*1.6 - t*0.35, a*1.22427 + sin(t*0.21)*0.6);   // wraps cleanly around the circle
  for(int i=0;i<5;i++){
    float fi = float(i);
    q = abs(fract(q*0.78 + vec2(0.13*sin(t*0.3+fi), t*0.04))-0.5)*2.0;
    q = rot(0.5 + t*0.05 + fi*0.7)*(q-0.5) + 0.5;
    float d = min(abs(length(q-0.5)-0.42), abs(q.x-q.y)*0.7);
    acc += pal(fi*0.17 + r*0.8 - t*0.12)*0.018/(d+0.022);
  }
  acc *= 0.36 + 0.4*smoothstep(0.0, 0.8, r);
  // presences: paired eyes in a symmetrical frame
  for(int i=0;i<3;i++){
    float fi = float(i);
    float ang = fi*2.0944 + t*0.17;
    vec2 center = vec2(cos(ang), sin(ang))*(0.27+0.06*sin(t*0.7+fi*2.0));
    vec2 e = rot(-ang-1.5708)*(c-center);
    e.x = abs(e.x);
    float blink = 1.0 + 4.0*step(0.97, sin(t*0.9+fi*4.0));
    float eye = length((e-vec2(0.036,0.012))*vec2(1.0,2.1*blink));
    vec2 fc = e*vec2(1.25,0.9);
    float head = length(fc) - 0.095 - 0.012*sin(atan(e.y,e.x)*9.0 - t*2.0);
    vec3 tint = pal(t*0.1+fi*0.33+0.5);
    acc = mix(acc, acc*0.25 + tint*0.1, smoothstep(0.02,-0.02,head)*0.85);
    // layered, shifting mask lines
    acc += tint*smoothstep(0.006,0.0,abs(head))*0.9;
    acc += pal(t*0.2+fi*0.3)*smoothstep(0.1,-0.01,head)*pow(0.5+0.5*sin(length(fc-vec2(0.0,0.05*sin(t+fi)))*190.0 - t*5.0), 6.0)*0.6;
    acc += vec3(0.9,0.95,1.0)*smoothstep(0.004,0.0,abs(e.x - 0.006 - 0.01*sin(e.y*60.0+t*3.0)))*step(abs(e.y+0.025),0.028);
    acc = mix(acc, vec3(0.02,0.0,0.05), smoothstep(0.036,0.028,eye));
    acc += vec3(1.0,0.95,0.8)*(smoothstep(0.011,0.005,eye) + 0.7*smoothstep(0.004,0.0,abs(eye-0.028)));
    acc += tint*0.003/(abs(length(c-center)-0.15-0.018*sin(a*14.0+t*3.0))+0.008);
  }
  return acc;
}

void main(){
  vec2 uv = gl_FragCoord.xy/uRes;
  float asp = uRes.x/uRes.y;
  vec2 c = (uv-0.5)*vec2(asp,1.0);
  float r = length(c), a = atan(c.y,c.x);
  float t = uTime;

  vec2 s = uv;
  float zoom = 1.0 - uPulse*(e_anx*0.014 + e_breathe*0.006) - uThrob*0.024;
  s = (s-0.5)*zoom+0.5;
  s += e_warp*0.008*vec2(sin(uv.y*14.0+t*1.4)+sin(uv.y*5.0-t*0.8), cos(uv.x*11.0+t*1.1));
  s += (uv-0.5)*e_breathe*0.025*sin(r*9.0 - t*1.7);

  // folding: the view splits into pages that slide, repeat and get dragged sideways
  float seam = 0.0;
  if(e_fold > 0.001){
    float f = clamp(e_fold,0.0,1.3);
    vec2 q = rot(0.28 + 0.3*sin(t*0.17))*c;
    q.x += f*0.09*q.y*q.y*sin(t*0.6)*4.0;
    float x = q.x*(7.0+4.0*f) - t*1.5*f;
    float band = floor(x), fr = fract(x);
    float leaf = smoothstep(0.15, 0.9, f);
    vec2 off = vec2((fr-0.5)*0.07, sin(band*1.7 + t*1.3)*0.09 + fr*fr*0.06);
    s += off*leaf;
    // every other page holds another, smaller copy of the room
    vec2 copy = abs(fract((s-0.5)*(1.0+f*1.1) + vec2(band*0.21 - t*0.07, 0.5 + 0.04*sin(t+band)))*2.0-1.0);
    s = mix(s, copy, smoothstep(0.55,1.0,f)*step(0.5, fract(band*0.5))*0.85);
    seam = leaf*(smoothstep(0.07,0.0,fr) + 0.3*smoothstep(0.65,1.0,fr));
  }

  // queasiness: the floor of your stomach rolls
  s += e_sick*0.006*vec2(sin(t*1.3 + uv.y*4.0), cos(t*1.05 + uv.x*3.0))*smoothstep(0.1,0.7,r);

  // eyes that will not hold still
  s.x += e_nyst*0.011*sin(t*34.0)*(0.6+0.4*sin(t*2.3));
  // surfaces running downward like wax
  if(e_melt > 0.001){
    float drip = noise(vec2(uv.x*11.0, t*0.23)) + 0.5*noise(vec2(uv.x*31.0, t*0.41));
    s.y += e_melt*0.085*drip*drip*(0.5+0.5*sin(t*0.45 + uv.x*4.0))*smoothstep(0.0,0.35,uv.y);
    s.x += e_melt*0.012*sin(uv.y*23.0+t*1.1);
  }
  // limbs and rooms pulled long
  if(e_stretch > 0.001){
    float k = e_stretch*(0.7+0.3*sin(t*0.8));
    s.x = 0.5 + (s.x-0.5)*(1.0 - 0.55*k*(1.0-abs(uv.x-0.5)));
    s.y = 0.5 + (s.y-0.5)*(1.0 + 0.3*k);
  }
  // the view cut into blocks that no longer line up
  float cut = 0.0;
  if(e_slice > 0.001){
    vec2 g = uv*vec2(9.0*asp, 9.0);
    g.x += floor(g.y)*0.37;
    vec2 id = floor(g);
    float h = hash(id+floor(t*0.55 + hash(id)));
    s += (vec2(hash(id+1.7), hash(id+4.1))-0.5)*e_slice*0.09*step(0.35,h);
    vec2 f = abs(fract(g)-0.5);
    cut = smoothstep(0.45,0.5,max(f.x,f.y))*e_slice*step(0.35,h);
  }

  // chromatic aberration
  vec2 ca = (uv-0.5)*e_chroma*0.028 + vec2(sin(t*0.9),cos(t*0.7))*e_chroma*0.003;
  ca += (uv-0.5)*uThrob*0.011;
  vec3 col = vec3(tex(s+ca).r, tex(s).g, tex(s-ca).b);
  // a pounding heart: the edges of sight surge outward on each beat
  if(uThrob > 0.001) col = mix(col, tex(0.5+(s-0.5)*(1.0-0.04*uThrob)), 0.4*uThrob*smoothstep(0.1,0.6,length(uv-0.5)));

  // blur (peripheral and whole-field)
  float bl = e_blur*(0.55+0.7*r) + e_tunnel*max(r-0.35,0.0)*0.5;
  if(bl > 0.01){
    vec3 acc = col;
    for(int i=0;i<12;i++){
      float fi = float(i);
      float ang = fi*2.39996, rad = sqrt((fi+0.5)/12.0)*bl*0.018;
      acc += tex(s + vec2(cos(ang)/asp, sin(ang))*rad);
    }
    col = acc/13.0;
  }
  // double vision
  if(e_double > 0.01){
    vec2 off = vec2(0.045*sin(t*0.63)+0.02, 0.014*sin(t*0.97))*e_double;
    vec3 g = tex(s+off);
    col = mix(col, g, clamp(e_double*0.75,0.0,0.5));
  }
  // sharpening
  if(e_sharp > 0.01){
    vec2 px = 1.5/uRes;
    vec3 avg = (tex(s+vec2(px.x,0))+tex(s-vec2(px.x,0))+tex(s+vec2(0,px.y))+tex(s-vec2(0,px.y)))*0.25;
    col += (tex(s)-avg)*e_sharp*1.6;
  }
  // bloom
  if(e_glow > 0.01){
    vec3 b = vec3(0.0);
    for(int i=0;i<16;i++){
      float fi = float(i);
      float ang = fi*2.39996, rad = sqrt((fi+1.0)/16.0)*0.06;
      b += max(tex(s+vec2(cos(ang)/asp,sin(ang))*rad)-0.55, 0.0);
    }
    col += b/16.0*e_glow*1.5*(1.0 - col*0.6);
  }

  // colour
  float lum = dot(col, vec3(0.299,0.587,0.114));
  col = mix(vec3(lum), col, clamp(1.0+e_sat, 0.0, 2.2));
  if(e_hue > 0.001){
    float ang = e_hue*(sin(t*0.31 + r*3.5 + lum*4.0)*1.5 + sin(t*0.13)*0.8)*(1.0-0.5*uCalm);
    col = hueRot(col, ang);
  }
  col *= mix(vec3(1.0), vec3(1.18,1.0,0.78), clamp(e_warm,0.0,1.0));
  col *= 1.0 + e_bright*0.7;
  col += max(e_bright,0.0)*0.05;
  col = max(col, 0.0);

  // geometric overlay
  if(e_pattern > 0.001){
    float seg = 6.28318/8.0;
    float ka = abs(mod(a + t*0.05, seg) - seg*0.5);
    vec2 k = vec2(cos(ka),sin(ka))*r;
    float g = 0.0;
    vec2 q = k*5.0;
    for(int i=0;i<3;i++){
      q = abs(fract(q + vec2(t*0.045, -t*0.03))-0.5)*2.0;
      g += 0.012/(abs(length(q)-0.7+0.12*sin(t*0.5+float(i)))+0.03);
      q *= 1.35;
    }
    float mask = smoothstep(0.08,0.75,r)*0.8+0.2*lum;
    col += pal(g*0.8 + r - t*0.08)*g*e_pattern*mask*(0.42+0.35*uBeat);
  }
  // the music gets into the light
  col *= 1.0 + uBeat*0.16*clamp(e_glow + e_pattern + e_sat, 0.0, 1.0);

  if(e_fold > 0.001){
    col *= 1.0 - clamp(seam,0.0,1.0)*0.65;
    col += vec3(0.5,0.9,0.45)*smoothstep(0.3,1.0,seam)*0.18*e_fold;
  }
  if(e_hyper > 0.001){
    float h = clamp(e_hyper,0.0,1.0);
    vec3 other = hyperspace(c*(1.0+0.08*sin(t*0.5)) , t + uBeat*0.15);
    float reach = smoothstep(1.35 - h*1.7, 1.55 - h*1.25, r + (1.0-lum)*0.35);
    col = mix(col, other + col*0.12, clamp(max(reach*h*1.2, smoothstep(0.55,0.95,h)), 0.0, 0.96));
  }

  col *= 1.0 - clamp(cut,0.0,1.0)*0.42;
  // one flat sheet with drawn edges
  if(e_flat > 0.001){
    float k = clamp(e_flat,0.0,1.0);
    vec2 px = 2.0/uRes;
    float edge = length(tex(s+vec2(px.x,0.0))-tex(s-vec2(px.x,0.0))) + length(tex(s+vec2(0.0,px.y))-tex(s-vec2(0.0,px.y)));
    vec3 poster = floor(col*4.0+0.5)/4.0;
    poster = mix(vec3(dot(poster,vec3(0.33))), poster, 1.5);
    col = mix(col, poster*(1.0-smoothstep(0.08,0.3,edge)), k);
  }
  // sound made visible, riding the beat
  if(e_syn > 0.001){
    float wave = sin(r*34.0 - t*7.0 + 2.0*noise(c*3.0+t*0.3));
    float ring = pow(0.5+0.5*wave, 5.0)*(0.1 + 0.55*uBeat);
    col += pal(r*1.7 - t*0.23 + lum)*ring*e_syn*smoothstep(0.05,0.4,r);
    col += pal(t*0.11 + a/6.2831)*uBeat*e_syn*0.1;
  }

  // dissociative void
  if(e_hole > 0.001){
    float depth = 0.35/(r+0.04) + t*0.55;
    float tw = a*3.0 + depth*0.9 + sin(t*0.3)*2.0;
    float bands = smoothstep(0.1,0.9, 0.5+0.5*sin(depth*5.0)*sin(tw*2.0));
    float n = noise(vec2(sin(tw)*3.0 + depth, cos(tw)*3.0 + depth*2.0));   // seamless around the circle
    vec3 v = mix(vec3(0.01,0.0,0.04), vec3(0.18,0.22,0.55), bands*n*1.5);
    v += pal(depth*0.12)*pow(bands,5.0)*0.35;
    v *= smoothstep(0.0,0.35,r);
    v += vec3(0.7,0.75,1.0)*exp(-r*18.0)*0.7;
    float h = clamp(e_hole,0.0,1.0);
    float edge = smoothstep(0.95-h*1.25, 1.15-h*0.9, r + 0.12*noise(c*3.0+t*0.4));
    float whole = smoothstep(0.55,1.0,h)*(0.75+0.25*sin(t*0.21));
    col = mix(col, v, clamp(max(edge*h*1.3, whole),0.0,0.97));
  }

  // feedback trails
  if(e_trails > 0.001){
    // uStep: how long since the last picture, in sixtieths of a second
    vec2 pu = (uv-0.5)*(1.0-(0.006*e_trails*sin(t*0.4)+0.002*e_trails)*uStep)+0.5;
    vec3 prev = texture(uPrev, pu).rgb;
    float k = clamp(e_trails,0.0,1.0)*0.88;
    col = mix(col, max(col, prev*pow(0.985, uStep)), 1.0-pow(1.0-k*0.45, uStep));
    col = mix(col, prev, 1.0-pow(1.0-k*0.62, uStep));
  }

  // somewhere else is seen differently: light bleeds, the edges swim, nothing is quite sharp
  if(uLiminal > 0.001){
    vec3 glow = vec3(0.0), soft = vec3(0.0);
    for(int i=0;i<16;i++){
      float a = float(i)*2.39996, d = sqrt((float(i)+0.5)/16.0);
      vec2 o = vec2(cos(a), sin(a))*d*vec2(uRes.y/uRes.x, 1.0);
      vec3 far_ = texture(uScene, uv+o*0.045).rgb;
      glow += max(far_-0.62, 0.0)*(1.0-d*0.5);
      soft += texture(uScene, uv+o*0.006).rgb;
    }
    float rim = smoothstep(0.16, 0.62, length(uv-0.5));
    col = mix(col, soft/16.0, rim*0.75*uLiminal);
    col += glow/16.0*1.3*uLiminal*clamp(1.0-col*0.85, 0.0, 1.0);
    col = mix(col, col*0.955 + vec3(0.016,0.017,0.022), uLiminal);
    col *= 1.0 - 0.42*uLiminal*smoothstep(0.3, 0.85, length(uv-0.5));
    col += (hash(gl_FragCoord.xy + fract(uTime*7.0)*131.0)-0.5)*0.035*uLiminal;
  }

  // visual snow
  if(e_grain > 0.001){
    float n = hash(gl_FragCoord.xy*0.7 + fract(t*13.0)*97.0)-0.5;
    col += n*e_grain*0.28;
  }
  // tunnel vision and anxiety pulse
  float vg = smoothstep(1.15 - clamp(e_tunnel,0.0,1.2)*0.75, 0.25-0.12*e_tunnel, r);
  col *= mix(1.0, vg, clamp(0.25 + e_tunnel,0.0,1.0));
  col = mix(col, col*vec3(1.0,0.72,0.72), clamp(e_anx-0.45,0.0,0.6)*smoothstep(0.2,0.9,r)*(0.6+0.4*uPulse));

  // and darken, reddening, as the blood presses behind the eyes
  if(uThrob > 0.001){
    float edge = smoothstep(0.17, 0.7, length(uv-0.5));
    col = mix(col, col*vec3(1.06,0.66,0.64) + vec3(0.035,0.0,0.0), edge*uThrob*0.8);
    col *= 1.0 - uThrob*(0.035 + 0.36*edge);
  }

  // feeling sick: a bilious yellow-green creeping in from the edges, in slow waves
  if(e_sick > 0.001){
    float k = clamp(e_sick,0.0,1.0)*(0.82 + 0.18*sin(t*1.5));
    float d = length((uv-0.5)*vec2(1.0,1.12)) + 0.09*(noise(c*3.5 + vec2(t*0.25, -t*0.18))-0.5);
    float edge = smoothstep(0.58 - 0.27*k, 0.77 - 0.07*k, d);
    float grey = dot(col, vec3(0.3,0.59,0.11));
    vec3 bile = vec3(0.52,0.66,0.05)*(0.37 + grey) + vec3(0.027,0.036,0.0);
    col = mix(col, bile, edge*min(1.0, k*1.25)*0.82);
    col *= mix(vec3(1.0), vec3(0.95,1.0,0.76), k*0.7);
  }

  // self dissolving into light (slow fades only)
  if(e_white > 0.001){
    float k = clamp(e_white,0.0,1.0);
    vec3 light = mix(vec3(0.94,0.93,1.0), pal(r*0.9 - t*0.05)*0.4+0.65, smoothstep(0.1,0.9,r));
    float reach = smoothstep(-0.25, 0.65, k*1.15 - r*0.75 + 0.18*noise(c*2.2+t*0.25) - 0.1);
    col = mix(col, light*(0.88+0.12*lum), reach*k*0.92);
  }

  // exhaled smoke or vapour
  if(uSmoke > 0.001){
    float age = 1.0-uSmoke;
    vec2 q = c*vec2(1.0,1.2) - vec2(0.0, -0.42 + age*0.55);
    float n = noise(q*4.0 + vec2(0.0,-t*0.7))*0.6 + noise(q*11.0 - vec2(t*0.4, t*0.9))*0.4;
    float cloud = smoothstep(0.55+age*0.5, 0.0, length(q)) * smoothstep(0.2,0.85,n);
    col = mix(col, uSmokeColor, clamp(cloud*uSmoke*1.5, 0.0, 0.85));
  }

  // eyelids
  float lid = clamp(max(e_nod, uBlink),0.0,1.0);
  if(lid > 0.001){
    float curve = 0.18*(uv.x-0.5)*(uv.x-0.5)*4.0;
    float open = (1.0-lid)*0.72 - curve*lid;
    float m = smoothstep(open+0.14, open-0.04, abs(uv.y-0.5));
    col *= mix(m, 1.0, step(lid,0.0));
  }
  outColor = vec4(clamp(col,0.0,1.0),1.0);
}`;

// First-person hand and whatever it is holding, drawn over the scene so that
// every perceptual effect applies to it too.
SHADERS.hands = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uRes;
uniform float uTime, uFov, uLamp, uHeld, uFill, uEmber, uFlame, uTilt, uPour;
uniform vec3 uHand, uItemColor, uLampColor;
uniform float e_warp, e_fractal;

float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
vec3 pal(float t){ return 0.5+0.5*cos(6.28318*(t+vec3(0.0,0.33,0.67))); }
float sdBox(vec3 p, vec3 b, float r){ vec3 q = abs(p)-b+r; return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0)-r; }
float sdCyl(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xz),p.y))-vec2(r,h); return min(max(d.x,d.y),0.0)+length(max(d,0.0)); }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0); return length(pa-ba*h)-r; }
float smin(float a, float b, float k){ float h = clamp(0.5+0.5*(b-a)/k, 0.0, 1.0); return mix(b,a,h)-k*h*(1.0-h); }
void U(inout vec2 r, float d, float id){ if(d<r.x) r = vec2(d,id); }

vec2 map(vec3 p){
  vec3 q = p - uHand;
  if(e_warp > 0.001){
    q.x += e_warp*0.012*sin(q.y*28.0+uTime*1.7);
    q.y += e_warp*0.01*sin(q.x*24.0-uTime*1.3);
  }
  vec2 r = vec2(1e3, 0.0);
  float c = cos(uTilt), s = sin(uTilt);
  vec3 t = q; t.yz = mat2(c,-s,s,c)*t.yz;      // tipping toward the mouth

  int k = int(uHeld+0.5);
  float grip = 0.036;    // how wide the fingers sit
  if(k==1){            // glass or bottle
    float shell = max(sdCyl(t, 0.034, 0.058), -sdCyl(t-vec3(0,0.012,0), 0.03, 0.06));
    U(r, shell, 2.0);
    U(r, max(sdCyl(t, 0.0305, 0.057), t.y - (-0.05+0.095*uFill)), 3.0);
  } else if(k==2){     // pill or capsule
    U(r, sdCap(t, vec3(-0.006,0.012,0), vec3(0.006,0.012,0), 0.0075), 3.0); grip = 0.006;
  } else if(k==4){     // cigarette or joint
    U(r, sdCap(t, vec3(-0.012,0.012,0.045), vec3(0.012,0.016,-0.055), 0.0055), 3.0);
    U(r, length(t-vec3(0.0125,0.016,-0.058))-0.0062, 4.0); grip = 0.008;
  } else if(k==5){     // pipe
    U(r, sdCap(t, vec3(0.0,0.0,0.06), vec3(0.0,0.004,-0.03), 0.007), 3.0);
    vec3 b = t-vec3(0.0,0.012,-0.046);
    U(r, max(sdCyl(b, 0.018, 0.018), -sdCyl(b-vec3(0,0.012,0), 0.012, 0.014)), 3.0);
    U(r, sdCyl(b-vec3(0,0.004,0), 0.012, 0.003), 4.0); grip = 0.012;
  } else if(k==6){     // vape
    U(r, sdBox(t-vec3(0,0.005,0.0), vec3(0.014,0.02,0.05), 0.01), 3.0);
    U(r, sdCap(t, vec3(0,0.008,0.05), vec3(0,0.008,0.075), 0.006), 5.0); grip = 0.018;
  } else if(k==7){     // paper tab
    U(r, sdBox(t-vec3(0,0.014,0), vec3(0.01,0.0012,0.01), 0.001), 6.0); grip = 0.006;
  } else if(k==8){     // powder
    U(r, sdBox(t-vec3(0,0.006,0), vec3(0.016,0.004,0.016), 0.004), 5.0);
    U(r, length((t-vec3(0,0.013,0))*vec3(1.0,2.2,1.0))-0.011, 3.0); grip = 0.014;
  } else if(k==9){     // balloon
    float sc = 0.55+0.45*uFill;
    U(r, (length((t-vec3(0,0.09*sc,-0.02))*vec3(1.0,0.85,1.0))-0.07*sc)*0.85, 3.0);
    U(r, sdCap(t, vec3(0,0.0,0.0), vec3(0,0.025,-0.008), 0.008), 3.0); grip = 0.01;
  } else if(k==10){    // something to eat
    vec3 b = t-vec3(0,0.016,0);
    U(r, (length(b*vec3(1.0,1.5,1.2))-0.022*(0.35+0.65*uFill) + 0.003*sin(b.x*380.0)*sin(b.y*340.0)*sin(b.z*360.0))*0.6, 3.0); grip = 0.014;
  } else if(k==11){    // mug
    U(r, max(sdCyl(t, 0.036, 0.045), -sdCyl(t-vec3(0,0.012,0), 0.03, 0.048)), 5.0);
    U(r, max(sdCyl(t, 0.0305, 0.044), t.y - (-0.035+0.07*uFill)), 3.0);
    vec3 h = t-vec3(0.042,0.0,0.0); U(r, length(vec2(length(h.xy)-0.022, h.z))-0.006, 5.0);
  } else if(k==13){    // watering can
    U(r, sdCyl(t, 0.065, 0.065), 3.0);
    U(r, sdCap(t, vec3(-0.04,-0.01,-0.02), vec3(-0.15,0.07,-0.08), 0.01), 3.0);
    vec3 h = t-vec3(0.055,0.045,0.0); U(r, length(vec2(length(h.xy)-0.05, h.z))-0.008, 3.0); grip = 0.07;
    if(uPour > 0.5) U(r, sdCap(q+vec3(0,0,0), vec3(-0.15,0.05,-0.1), vec3(-0.2,-0.2,-0.14), 0.004+0.002*sin(q.y*220.0+uTime*40.0)), 7.0);
  } else if(k==14){    // cloth
    U(r, sdBox(t-vec3(0,-0.012,-0.02), vec3(0.07,0.012,0.06), 0.01)+0.004*sin(t.x*130.0)*sin(t.z*110.0), 3.0); grip = 0.03;
  } else if(k==15){    // drinks can
    U(r, sdCyl(t, 0.028, 0.048), 3.0); grip = 0.03;
  } else if(k==16){    // crumpled paper
    U(r, (length(t)-0.036+0.006*sin(t.x*150.0)*sin(t.y*170.0)*sin(t.z*140.0))*0.7, 5.0); grip = 0.03;
  } else if(k==17){    // a split log
    vec3 g = t; g.xz = mat2(0.9,-0.43,0.43,0.9)*g.xz;
    U(r, sdCyl(g.yxz, 0.042+0.004*sin(atan(g.z,g.y)*9.0+g.x*40.0), 0.12), 3.0); grip = 0.045;
  }

  // lighter held below the thing being lit
  if(uFlame > 0.01){
    vec3 l = q-vec3(-0.06,-0.045,-0.05);
    U(r, sdBox(l-vec3(0,-0.02,0), vec3(0.01,0.026,0.007), 0.004), 8.0);
    vec3 f = l-vec3(0,0.022,0); f.x += 0.004*sin(uTime*31.0+f.y*90.0);
    U(r, (length(f*vec3(1.9,0.75,1.9))-0.013*uFlame)*0.6, 9.0);
    float lf = smin(length(l-vec3(-0.012,-0.04,0.0))-0.022, sdCap(l, vec3(-0.02,-0.05,0.0), vec3(-0.16,-0.24,0.12), 0.026), 0.02);
    U(r, lf, 1.0);
  }

  // right hand: palm, curled fingers, thumb, forearm
  vec3 h = q - vec3(0.012, -0.045, 0.018);
  float palm = length((h-vec3(grip*0.5+0.008,-0.008,0.012))*vec3(1.0,0.85,1.15))-0.028;
  float d = palm;
  for(int i=0;i<4;i++){
    float fi = float(i);
    float y = 0.022 - fi*0.0145;
    vec3 a = vec3(grip*0.6+0.016, y-0.004, 0.004);
    vec3 m = vec3(grip*0.35, y+0.008, -0.034 + fi*0.003);
    vec3 e = vec3(-grip*0.75-0.002, y+0.014-fi*0.002, -0.016);
    d = smin(d, min(sdCap(h,a,m,0.0082), sdCap(h,m,e,0.0072)), 0.006);
  }
  vec3 tb = vec3(-grip-0.004, 0.02, 0.018);
  d = smin(d, min(sdCap(h, vec3(grip*0.4,-0.03,0.028), tb+vec3(-0.004,-0.016,0.008), 0.011), sdCap(h, tb+vec3(-0.004,-0.016,0.008), tb+vec3(0.0,0.012,-0.006), 0.0085)), 0.01);
  d = smin(d, sdCap(h, vec3(grip*0.5+0.02,-0.03,0.025), vec3(0.2,-0.22,0.16), 0.027), 0.018);
  U(r, d, 1.0);
  return r;
}

void main(){
  vec2 uv = (gl_FragCoord.xy*2.0-uRes)/uRes.y;
  vec3 rd = normalize(vec3(uv*tan(uFov*0.5), -1.0));
  float t = 0.05; vec2 h = vec2(1.0);
  for(int i=0;i<72;i++){
    h = map(rd*t);
    if(h.x < 0.0006 || t > 1.4) break;
    t += h.x*0.85;
  }
  if(h.x > 0.0025 || t > 1.4) discard;
  vec3 p = rd*t, n = vec3(0.0);
  for(int i=0;i<4;i++){
    vec3 k = 0.5773*(2.0*vec3((((i+3)>>1)&1), ((i>>1)&1), (i&1))-1.0);
    n += k*map(p+k*0.0008).x;
  }
  n = normalize(n);
  float id = h.y;
  vec3 alb = uItemColor, emit = vec3(0.0); float spec = 0.15;
  vec3 q = p-uHand;
  if(id < 1.5){ alb = vec3(0.5,0.31,0.23)*(0.92+0.12*hash(floor(q.xy*900.0))); spec = 0.08; alb = mix(alb, alb*pal(q.y*9.0+q.x*7.0+uTime*0.15)*2.1, clamp(e_fractal,0.0,0.8)); }
  else if(id < 2.5){ alb = vec3(0.5,0.65,0.72); spec = 1.0; if(fract(atan(q.z,q.x)*1.9)<0.12) alb = vec3(0.85); }
  else if(id < 3.5){ spec = 0.35; }
  else if(id < 4.5){ alb = vec3(0.08); emit = vec3(1.0,0.32,0.04)*uEmber*(0.7+0.5*hash(floor(q.xz*700.0)+floor(uTime*12.0))); }
  else if(id < 5.5){ alb = vec3(0.72,0.73,0.76); spec = 0.7; }
  else if(id < 6.5){ vec2 g = floor((q.xz)*420.0); alb = mix(uItemColor, pal(hash(g)), 0.65); }
  else if(id < 7.5){ alb = vec3(0.3,0.55,0.7); emit = vec3(0.1,0.18,0.25); }
  else if(id < 8.5){ alb = vec3(0.08,0.2,0.5); spec = 0.8; }
  else { alb = vec3(0.0); emit = mix(vec3(0.2,0.35,1.0), vec3(1.0,0.75,0.2), smoothstep(-0.02,0.012,q.y+0.022))*1.4; }
  vec3 L = normalize(vec3(0.4,0.6,0.5));
  vec3 lit = uLampColor*uLamp*(0.25+0.75*max(dot(n,L),0.0))*0.85 + vec3(0.16,0.17,0.25)*(0.7+0.3*n.y);
  lit += vec3(1.0,0.55,0.15)*uFlame*max(dot(n, normalize(vec3(-0.06,-0.02,-0.05)+uHand-p)),0.0)*0.8;
  vec3 col = alb*lit + uLampColor*pow(max(dot(reflect(rd,n),L),0.0),30.0)*spec*(0.2+uLamp*0.6) + emit;
  col = col/(1.0+col*0.2);
  outColor = vec4(pow(col, vec3(0.4545)), 1.0);
}`;

/* One reality giving way to another (see js/transitions.js). uFrom is what is being
   left, uScene where you are arriving; uMix runs 0..1. */
SHADERS.mix = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uRes;
uniform sampler2D uFrom, uScene;
uniform float uTime, uMix, uRaw, uPulse;
uniform int uStyle;

float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for(int i=0;i<4;i++){ v += a*noise(p); p = p*2.03+vec2(11.7,3.1); a *= 0.5; } return v; }
vec3 hueShift(vec3 c, float a){ const vec3 k = vec3(0.57735); return c*cos(a) + cross(k,c)*sin(a) + k*dot(k,c)*(1.0-cos(a)); }
float lum(vec3 c){ return dot(c, vec3(0.3,0.59,0.11)); }

void main(){
  vec2 uv = gl_FragCoord.xy/uRes;
  float aspect = uRes.x/uRes.y;
  vec2 c = (uv-0.5)*vec2(aspect,1.0);
  float r = length(c), ang = atan(c.y, c.x);
  float p = uMix, hump = sin(clamp(p,0.0,1.0)*3.14159);
  vec3 col;

  if(uStyle == 0){
    // melt: surfaces run, and the other place grows through them from the edges and the light
    vec2 flow = vec2(fbm(c*2.2 + vec2(uTime*0.07, 0.0)), fbm(c*2.2 + vec2(5.2, uTime*0.09))) - 0.5;
    vec2 ua = uv + flow*0.11*hump + vec2(0.0, 0.09*p*p*fbm(vec2(uv.x*7.0, uTime*0.1)));
    vec2 ub = uv - flow*0.09*(1.0-p) ;
    vec3 a = texture(uFrom, ua).rgb, b = texture(uScene, ub).rgb;
    float field = 0.62*fbm(c*2.6 + flow*2.0) + 0.24*(1.0-clamp(r*1.1,0.0,1.0)) + 0.16*(1.0-lum(a));
    float edge = p*1.5 - 0.25;
    float open = smoothstep(field-0.2, field+0.2, edge);
    // before it opens, the new place shows faintly inside the old surfaces
    a = mix(a, a*(0.6+1.1*b), 0.55*smoothstep(0.0,0.5,p)*(1.0-open));
    col = mix(a, b, open);
    float rim = open*(1.0-open)*4.0;
    col = mix(col, hueShift(col, 2.0*sin(field*18.0 - uTime*1.3))*1.25, rim*0.7);
  } else if(uStyle == 1){
    // fold: the picture splits into leaves that are pulled away sideways, one after another
    float n = 11.0;
    float lean = (uv.y-0.5)*0.22*hump;
    float s = (uv.x + lean)*n;
    float id = floor(s);
    float start = 0.05 + 0.45*fract(id*0.381 + 0.17) ;
    float k = smoothstep(start, start+0.42, p);
    float gone = k*k*1.35;
    vec2 ua = uv + vec2(gone, 0.05*gone*sin(id*2.3));
    ua.x += (fract(s)-0.5)*(k*0.9)/n*3.0;
    float cover = step(0.5*k, fract(s)) * step(fract(s), 1.0-0.5*k) * step(ua.x, 1.0);
    vec3 b = texture(uScene, uv - vec2(0.07*(1.0-p)*(1.0-p), 0.0)).rgb;
    vec3 a = texture(uFrom, ua).rgb * (1.0-0.55*k);
    col = mix(b*(0.45+0.55*smoothstep(0.0,0.9,p)), a, cover*(1.0-smoothstep(0.86,1.0,p)));
    col += vec3(0.9,0.8,0.6)*cover*smoothstep(0.07,0.0,min(fract(s)-0.5*k, 1.0-0.5*k-fract(s)))*k*(1.0-k)*1.6;
    col = mix(col, b, smoothstep(0.82,1.0,p));
  } else if(uStyle == 2){
    // tunnel: rushing forward through rings of pattern, the other side opening at the centre
    float z = p*p;
    vec2 ua = 0.5 + (uv-0.5)*(1.0 - 0.85*z);
    float twist = 0.6*hump*(1.0-r);
    ua = 0.5 + mat2(cos(twist), sin(twist), -sin(twist), cos(twist))*(ua-0.5);
    vec3 a = texture(uFrom, ua).rgb;
    float hole = smoothstep(0.12,1.0,p)*1.35;
    vec3 b = texture(uScene, 0.5 + (uv-0.5)*(1.0 + 0.8*(1.0-p)*(1.0-p))).rgb;
    float k = abs(fract(ang*12.0/6.2831 + 0.5) - 0.5);
    float rings = sin(log(r+0.03)*22.0 + uTime*9.0 - p*30.0 + k*9.0);
    float band = exp(-pow((r-hole)*5.0, 2.0));
    vec3 pat = 0.5+0.5*cos(vec3(0.0,2.1,4.2) + k*11.0 + log(r+0.05)*7.0 - uTime*3.0);
    col = mix(a, b, smoothstep(hole+0.06, hole-0.06, r + 0.035*rings*hump));
    col = mix(col, pat*(0.55+0.75*step(0.15,rings)), clamp(band*hump*1.1 + 0.3*hump*step(0.55,rings)*smoothstep(0.15,0.9,r), 0.0, 0.92));
  } else if(uStyle == 3){
    // sink: the room draws away to a small far window, darkness, and something far off arrives
    float away = smoothstep(0.0, 0.68, p);
    float back = smoothstep(0.3, 1.0, p);
    vec2 sway = vec2(sin(uTime*0.43), cos(uTime*0.31))*0.03*hump;
    float sa = mix(1.0, 5.5, away*away), sb = mix(3.6, 1.0, 1.0-pow(1.0-back,2.0));
    vec2 ua = 0.5 + (uv-0.5+sway)*sa, ub = 0.5 + (uv-0.5-sway)*sb;
    float wa = smoothstep(0.62, 0.34, length((ua-0.5)*vec2(1.15,1.0))) , wb = smoothstep(0.66, 0.3, length((ub-0.5)*vec2(1.15,1.0)));
    wa = mix(1.0, wa, smoothstep(0.0,0.18,p)); wb = mix(wb, 1.0, smoothstep(0.82,1.0,p));
    vec3 a = texture(uFrom, ua).rgb, b = texture(uScene, ub).rgb;
    a = mix(a, vec3(lum(a))*vec3(0.75,0.85,1.1), away*0.7);
    col = a*wa*(1.0-away*away) + b*wb*back*back;
    col += vec3(0.02,0.025,0.05)*hump*fbm(c*3.0 - uTime*0.12);
  } else {
    // blink: the lids come down on one place and open on another
    float shut = smoothstep(0.04, 0.42, uRaw)*(1.0 - smoothstep(0.58, 0.94, uRaw));
    shut += 0.22*smoothstep(0.62,0.72,uRaw)*(1.0-smoothstep(0.72,0.84,uRaw));
    float lid = (1.0 - clamp(shut,0.0,1.0))*0.86 - 0.12;
    float d = abs(uv.y-0.5) - lid*(1.0 - 0.55*pow(abs(uv.x-0.5)*1.6, 2.0));
    vec3 s = uRaw < 0.5 ? texture(uFrom, uv).rgb : texture(uScene, uv).rgb;
    col = s*smoothstep(0.1, -0.1, d)*(1.0 - smoothstep(0.75,1.0,shut));
  }
  outColor = vec4(col, 1.0);
}`;
