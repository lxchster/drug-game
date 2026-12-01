// The second location: a log hut in a forest clearing, at night. It shares the
// people, objects and perception effects of the apartment shader.
(() => {
  const part = name => {
    const src = SHADERS.scene, a = src.indexOf('//<' + name), b = src.indexOf('//' + name + '>');
    if (a < 0 || b < 0) throw new Error('missing shader part ' + name);
    return src.slice(a, b);
  };

  SHADERS.forest = `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime, uClock, uFov;
uniform vec3 uCamPos;
uniform mat3 uCamRot;
uniform vec4 uBody, uFigure, uVisitor, uHandM;
uniform float uMouth;
uniform float uLamp, uMusic, uBeat, uHat, uFaceDir, uFire;
uniform float e_warp, e_breathe, e_fractal, e_sat, e_anx, e_bugs, e_faces;
uniform float uBlinds, uPlant;
uniform vec3 uLampColor;
uniform vec4 uProps;
uniform vec2 uStain, uSpill;
uniform vec4 uTrash[8];

${part('common')}
${part('march')}
${part('puffs')}
${part('things')}

const vec3 LANTERN = vec3(0.0,2.18,0.0);
const vec3 HEARTH = vec3(-2.48,0.3,-0.5);
const vec3 CAMP = vec3(-2.8,0.3,6.3);

float roofLine(float x){ return 3.55 - abs(x)*0.34; }
bool insideHut(vec3 p){ return abs(p.x)<3.0 && abs(p.z)<3.0 && p.y < roofLine(p.x) && p.y > -0.1; }

float flame(vec3 f, float size, float seed){
  float h = clamp(f.y/(0.75*size), 0.0, 1.0);
  float wob = noise(vec2(f.x*9.0+seed, f.y*7.0-uTime*3.4)) + noise(vec2(f.z*11.0-seed, f.y*9.0-uTime*4.3)) - 1.0;
  f.xz += wob*0.13*h;
  // separate licking tongues
  float tongue = noise(vec2(atan(f.z, f.x)*2.6+seed, uTime*3.1 - f.y*3.0));
  f.y /= 0.65 + 0.8*tongue;
  return (length(f*vec3(1.0+h*2.4, 0.6, 1.0+h*2.4)) - 0.18*size*(1.0-h*0.55) - wob*0.05)*0.35;
}

void trees(inout vec2 r, vec3 p){
  float rad = length(p.xz-vec2(0.0,1.5));
  if(rad < 8.5){ U(r, 10.0-rad, 63.0); return; }
  const float S = 3.0;
  vec2 cell = floor(p.xz/S);
  float h = hash(cell+3.1);
  vec2 center = (cell+0.5)*S + (vec2(hash(cell), hash(cell+9.7))-0.5)*0.6;
  vec2 local = p.xz-(cell+0.5)*S;
  float edge = S*0.5 - max(abs(local.x), abs(local.y));
  float d = edge + 0.3;
  bool water = abs(center.x-7.7) < 1.6 && center.y < 14.0 && center.y > -12.0;
  if(length(center-vec2(0.0,1.5)) > 10.4 && !water){
    vec3 q = p - vec3(center.x, 0.0, center.y);
    float top = 4.2 + h*3.8;
    float sway = sin(uTime*0.7 + h*30.0)*0.012*q.y*(1.0+e_breathe*3.0+e_warp*3.0);
    q.x += sway;
    float trunk = sdCyl(q-vec3(0,1.3,0), 0.13+h*0.08, 1.4);
    float tier = fract(q.y*1.25 + h);
    float width = clamp((top-q.y)*0.24, 0.0, 0.9)*(0.62+0.5*(1.0-tier));
    float leaves = max(length(q.xz)-width, max(1.25+h*0.5-q.y, q.y-top))*0.55;
    leaves += 0.05*sin(q.x*13.0+q.y*7.0)*sin(q.z*12.0-q.y*5.0);
    if(trunk < d) U(r, trunk, 63.0);
    U(r, min(d, leaves*0.8), 64.0);
  } else U(r, d, 64.0);
}

vec2 map(vec3 p, bool mirrored){
  p = distortSpace(p);
  float gh = smoothstep(9.0, 17.0, length(p.xz-vec2(0.0,1.5)))*noise(p.xz*0.3)*0.9;
  vec2 r = vec2((p.y-gh)*0.9, 50.0);

  // the hearth and the campfire are one shape, drawn at whichever is near
  vec3 fireAt = vec3(0.0); float fireSize = 0.0, fireSeed = 0.0;

  float hb = sdBox(p-vec3(0,2.0,0), vec3(3.8,2.4,3.8));
  if(hb < r.x){
    float br = e_breathe*0.13*sin(uTime*1.25);
    float roofY = roofLine(p.x) + br*0.6;
    float outer = max(max(abs(p.x)-3.1-br, abs(p.z)-3.1-br), (p.y-roofY)*0.947);
    float inner = max(max(abs(p.x)-2.92-br, abs(p.z)-2.92-br), (p.y-roofY+0.14)*0.947);
    float shell = max(outer - 0.028*abs(sin(p.y*15.0)), -(inner + 0.028*abs(sin(p.y*15.0))));
    shell = max(shell, -sdBox(p-vec3(0.0,1.0,3.0), vec3(0.62,1.14,0.45)));
    shell = max(shell, -sdBox(p-vec3(0.0,1.45,-3.0), vec3(1.1,0.5,0.45)));
    shell = max(shell, -sdBox(p-vec3(3.0,1.45,-0.2), vec3(0.45,0.45,0.6)));
    U(r, shell*0.85, 52.0);
    U(r, max(abs((p.y-roofY-0.07)*0.947)-0.075, max(abs(p.x)-3.6, abs(p.z)-3.5))*0.9, 53.0);
    vec2 rf = abs(vec2(p.y-roofY+0.21, mod(p.z, 1.45)-0.72))-vec2(0.07,0.065);
    U(r, max(max(rf.x, rf.y), max(abs(p.x)-2.95, abs(p.z)-2.95))*0.9, 54.0);
    // frames and shutters
    vec3 w1 = p-vec3(0.0,1.45,-3.0);
    float fr = max(sdBox(w1, vec3(1.17,0.57,0.14)), -sdBox(w1, vec3(1.08,0.48,0.5)));
    fr = min(fr, sdBox(w1, vec3(0.025,0.49,0.03)));
    vec3 w2 = p-vec3(3.0,1.45,-0.2);
    fr = min(fr, max(sdBox(w2, vec3(0.14,0.52,0.67)), -sdBox(w2, vec3(0.5,0.43,0.58))));
    fr = min(fr, sdBox(w2, vec3(0.03,0.44,0.025)));
    U(r, fr, 54.0);
    vec3 s1 = vec3(abs(p.x) - (0.55 + 1.15*(1.0-uBlinds)), p.y-1.45, p.z+3.17);
    U(r, sdBox(s1, vec3(0.545,0.52,0.025)), 57.0);
    vec3 s2 = vec3(p.x-3.17, p.y-1.45, abs(p.z+0.2) - (0.3 + 0.65*(1.0-uBlinds)));
    U(r, sdBox(s2, vec3(0.025,0.47,0.297)), 57.0);
    // open door leaf
    U(r, sdBox(p-vec3(-0.68,1.02,3.72), vec3(0.04,1.05,0.57)), 54.0);

    float bd = sdBox(p-vec3(-2.65,1.4,-0.5), vec3(0.6,1.7,1.1));
    if(bd < r.x){
      float stone = sdRBox(p-vec3(-2.72,0.65,-0.5), vec3(0.34,0.66,0.86), 0.04);
      stone = max(stone, -sdBox(p-vec3(-2.48,0.38,-0.5), vec3(0.42,0.38,0.46)));
      stone = min(stone, sdRBox(p-vec3(-2.82,2.25,-0.5), vec3(0.2,1.0,0.42), 0.03));
      U(r, stone - 0.012*sin(p.y*19.0)*sin(p.z*17.0), 55.0);
      U(r, sdRBox(p-vec3(-2.45,1.35,-0.5), vec3(0.22,0.05,0.96), 0.02), 54.0);
      U(r, sdCap(p, vec3(-2.56,0.07,-0.76), vec3(-2.4,0.09,-0.22), 0.06), 57.0);
      U(r, sdCap(p, vec3(-2.38,0.07,-0.72), vec3(-2.6,0.1,-0.3), 0.055), 57.0);
      if(uFire > 0.02){ fireAt = p-vec3(-2.48,0.16,-0.5); fireSize = 0.4+0.75*uFire; fireSeed = 1.0; }
    } else U(r, bd+0.02, 55.0);
    // wood pile
    bd = sdBox(p-vec3(-2.62,0.3,0.95), vec3(0.45,0.4,0.45));
    if(bd < r.x){
      for(int i=uZero;i<5;i++){
        float fi = float(i);
        vec3 o = i<3 ? vec3(-2.62,0.11,0.68+fi*0.25) : vec3(-2.62,0.31,0.8+(fi-3.0)*0.26);
        vec3 q = p-o;
        U(r, sdCyl(q.yxz, 0.11, 0.3), 57.0);
      }
    } else U(r, bd+0.02, 57.0);
    // armchair
    bd = sdBox(p-vec3(-1.2,0.65,-0.5), vec3(0.62,0.75,0.65));
    if(bd < r.x){
      U(r, sdRBox(p-vec3(-1.22,0.4,-0.5), vec3(0.4,0.1,0.42), 0.06), 58.0);
      U(r, sdRBox(p-vec3(-0.82,0.82,-0.5), vec3(0.1,0.46,0.42), 0.08), 58.0);
      vec3 a = p-vec3(-1.2,0.58,-0.5); a.z = abs(a.z)-0.47;
      U(r, sdRBox(a, vec3(0.38,0.045,0.07), 0.035), 54.0);
      vec3 l = p-vec3(-1.2,0.18,-0.5); l.xz = abs(l.xz)-vec2(0.32,0.37);
      U(r, sdBox(l, vec3(0.035,0.19,0.035)), 54.0);
    } else U(r, bd+0.02, 58.0);
    // table and what is on it
    bd = sdBox(p-vec3(1.75,0.6,-1.75), vec3(0.7,0.65,0.6));
    if(bd < r.x){
      U(r, sdRBox(p-vec3(1.75,0.74,-1.75), vec3(0.56,0.04,0.46), 0.015), 65.0);
      vec3 l = p-vec3(1.75,0.36,-1.75); l.xz = abs(l.xz)-vec2(0.48,0.38);
      U(r, sdBox(l, vec3(0.035,0.36,0.035)), 54.0);
      U(r, sdCyl(p-vec3(1.45,0.9,-1.55), 0.072-0.02*smoothstep(0.92,1.0,p.y), 0.125), 75.0);
      U(r, sdRBox(p-vec3(1.85,0.793,-1.55), vec3(0.075,0.013,0.14), 0.011), 73.0);
      U(r, sdRBox(p-vec3(2.05,0.805,-1.97), vec3(0.13,0.025,0.085), 0.018), 74.0);
      if(uProps.z > 0.5 && uProps.z < 1.5){
        vec3 m = p-vec3(1.5,0.853,-2.0);
        U(r, max(sdCyl(m, 0.058, 0.072), -sdCyl(m-vec3(0,0.04,0), 0.045, 0.06)), 35.0);
      }
    } else U(r, bd+0.02, 65.0);
    // cabinet with the box
    bd = sdBox(p-vec3(2.45,0.65,-2.6), vec3(0.5,0.75,0.45));
    if(bd < r.x){
      U(r, sdRBox(p-vec3(2.45,0.45,-2.62), vec3(0.42,0.45,0.28), 0.03), 54.0);
      U(r, sdRBox(p-vec3(2.45,1.02,-2.62), vec3(0.25,0.12,0.17), 0.03), 66.0);
    } else U(r, bd+0.02, 54.0);
    // cot
    bd = sdBox(p-vec3(2.35,0.4,1.65), vec3(0.7,0.55,1.3));
    if(bd < r.x){
      U(r, sdRBox(p-vec3(2.35,0.2,1.65), vec3(0.56,0.12,1.17), 0.03), 54.0);
      float rip = 0.013*sin(p.x*9.0+p.z*4.0)*sin(p.z*7.0);
      U(r, sdRBox(p-vec3(2.35,0.38,1.58), vec3(0.54,0.1,1.07), 0.08)+rip, 67.0);
      U(r, sdRBox(p-vec3(2.35,0.51,2.5), vec3(0.36,0.075,0.2), 0.07), 68.0);
    } else U(r, bd+0.02, 67.0);
    // shelf, radio, cloth
    bd = sdBox(p-vec3(-1.95,1.2,-2.75), vec3(0.65,0.45,0.3));
    if(bd < r.x){
      U(r, sdBox(p-vec3(-1.95,0.98,-2.74), vec3(0.58,0.028,0.19)), 54.0);
      U(r, sdRBox(p-vec3(-2.15,1.15,-2.77), vec3(0.25,0.14,0.11), 0.045), 72.0);
      U(r, sdCap(p, vec3(-1.98,1.28,-2.8), vec3(-1.82,1.6,-2.84), 0.007), 31.0);
      if(uProps.y > 0.5) U(r, sdRBox(p-vec3(-1.6,1.025,-2.72), vec3(0.1,0.018,0.09), 0.012), 34.0);
    } else U(r, bd+0.02, 54.0);
    // herbs on a stool under the window
    bd = sdBox(p-vec3(0.0,0.7,-2.62), vec3(0.4,0.75,0.35));
    if(bd < r.x){
      U(r, sdCyl(p-vec3(0,0.62,-2.62), 0.2, 0.03), 54.0);
      vec3 l = p-vec3(0,0.31,-2.62); l.xz = abs(l.xz)-vec2(0.12);
      U(r, sdBox(l, vec3(0.022,0.31,0.022)), 54.0);
      U(r, sdCyl(p-vec3(0,0.76,-2.62), 0.11+(p.y-0.76)*0.2, 0.11)*0.9, 77.0);
      float wilt = 1.0-uPlant;
      vec3 h = p-vec3(0.0,1.01-0.1*wilt,-2.62);
      h.y += wilt*dot(h.xz,h.xz)*3.0;
      float leaves = length(h*vec3(1.0,1.15,1.0))-0.17+0.045*sin(h.x*48.0)*sin(h.y*43.0+uTime*e_breathe)*sin(h.z*51.0);
      U(r, leaves*0.55, 76.0);
    } else U(r, bd+0.02, 54.0);
    vec3 ck = p-vec3(1.7,1.92,-2.86);
    U(r, sdCyl(ck.xzy, 0.27, 0.035), 69.0);
    U(r, sdBox(p-vec3(-2.9,1.45,1.9), vec3(0.03,0.64,0.4)), 54.0);
    U(r, sdBox(p-vec3(-2.87,1.45,1.9), vec3(0.014,0.57,0.33)), 70.0);
    U(r, sdBox(p-vec3(2.89,1.55,-1.75), vec3(0.025,0.34,0.48)), 71.0);
    // lantern
    U(r, sdCap(p, vec3(0,2.38,0), vec3(0,3.4,0), 0.008), 31.0);
    U(r, sdCyl(p-LANTERN, 0.085, 0.12), 59.0);
    U(r, min(sdCyl(p-LANTERN-vec3(0,0.15,0), 0.12, 0.025), sdCyl(p-LANTERN+vec3(0,0.14,0), 0.1, 0.022)), 31.0);
    // bin and backpack by the door
    float basket = sdCyl(p-vec3(1.35,0.23,2.55), 0.19+(p.y-0.23)*0.14, 0.23);
    U(r, max(basket, -sdCyl(p-vec3(1.35,0.38,2.55), 0.16, 0.22))*0.9, 60.0);
    U(r, sdRBox(p-vec3(-1.28,0.36,2.72), vec3(0.23,0.34,0.15), 0.12), 61.0);
    U(r, sdRBox(p-vec3(-1.28,0.3,2.56), vec3(0.16,0.17,0.07), 0.05), 61.0);
  } else U(r, hb+0.02, 52.0);

  // rain barrel and watering can by the door
  float bd = sdBox(p-vec3(-1.55,0.5,3.68), vec3(0.45,0.65,0.45));
  if(bd < r.x){
    float barrel = sdCyl(p-vec3(-1.55,0.46,3.68), 0.32+0.05*sin(clamp(p.y,0.0,0.92)*3.4), 0.46);
    U(r, max(barrel, -sdCyl(p-vec3(-1.55,0.95,3.68), 0.28, 0.12))*0.9, 54.0);
    float ripple = uProps.w > 0.5 ? 0.012*sin(length(p.xz-vec2(-1.55,3.68))*60.0-uTime*14.0) : 0.002*sin(p.x*20.0+uTime);
    U(r, sdCyl(p-vec3(-1.55,0.82+ripple,3.68), 0.285, 0.008)*0.8, 62.0);
  }
  if(uProps.x > 0.5){
    vec3 w = p-vec3(1.4,0.13,3.55);
    if(length(w) < r.x+0.45){
      U(r, sdCyl(w, 0.12, 0.13), 33.0);
      U(r, sdCap(w, vec3(-0.08,-0.03,0.0), vec3(-0.3,0.15,0.0), 0.02), 33.0);
      vec3 hq = w-vec3(0.11,0.07,0.0);
      U(r, length(vec2(length(hq.xy)-0.1, hq.z))-0.014, 33.0);
    }
  }
  // campfire and its seat
  bd = sdBox(p-vec3(-2.8,0.5,6.3), vec3(0.8,0.7,0.8));
  if(bd < r.x){
    vec3 q = p-vec3(-2.8,0.06,6.3);
    float seg = 6.28318/9.0;
    float a = mod(atan(q.z,q.x), seg)-seg*0.5;
    vec2 ring = vec2(cos(a), sin(a))*length(q.xz) - vec2(0.55,0.0);
    U(r, (length(vec3(ring.x, q.y, ring.y))-0.12)*0.9, 55.0);
    U(r, sdCap(p, vec3(-3.1,0.06,6.1), vec3(-2.55,0.28,6.42), 0.055), 57.0);
    U(r, sdCap(p, vec3(-2.5,0.06,6.12), vec3(-3.02,0.26,6.45), 0.055), 57.0);
    vec3 f = p-vec3(-2.8,0.18,6.3);
    if(fireSize == 0.0 || dot(f,f) < dot(fireAt,fireAt)){ fireAt = f; fireSize = 1.15; fireSeed = 7.0; }
  } else U(r, bd+0.02, 55.0);
  if(fireSize > 0.0) U(r, flame(fireAt, fireSize, fireSeed), 56.0);
  U(r, sdCap(p, vec3(-3.5,0.22,7.55), vec3(-2.1,0.22,7.55), 0.2), 57.0);
  U(r, sdCap(p, vec3(2.4,0.12,4.3), vec3(2.4,0.12,6.9), 0.17), 57.0);
  // rocks and ferns
  vec3 b1 = p-vec3(5.6,0.2,5.5), b2 = p-vec3(-5.8,0.25,2.2), b3 = p-vec3(4.8,0.15,-3.6), b4 = p-vec3(-4.2,0.2,-4.4);
  float rock = min(length(b1*vec3(1.0,1.6,1.2))-0.55, length(b3*vec3(1.2,1.5,1.0))-0.45);
  U(r, (rock + 0.05*sin(p.x*11.0)*sin(p.z*13.0))*0.6, 55.0);
  float fern = min(length(b2)-0.55, length(b4)-0.5);
  if(fern < 0.5) fern += 0.09*sin(p.x*21.0+uTime*0.6)*sin(p.y*19.0)*sin(p.z*23.0);
  U(r, fern*0.5, 64.0);

  trees(r, p);
  things(r, p, mirrored);
  return r;
}

vec3 skyColor(vec3 d){
  float t = uTime;
  vec3 c = mix(vec3(0.05,0.1,0.15), vec3(0.004,0.008,0.03), clamp(d.y*1.8,0.0,1.0));
  vec2 s = vec2(atan(d.x,-d.z), d.y);
  vec2 g = s*vec2(70.0,90.0); vec2 id = floor(g);
  float h = hash(id);
  c += step(0.95,h)*smoothstep(0.42,0.0,length(fract(g)-0.5))*(0.6+0.4*sin(t*2.0+h*50.0))*vec3(0.9,0.95,1.0)*(1.0+e_fractal*3.0);
  c += vec3(0.07,0.08,0.13)*pow(fbm(vec2(s.x*2.0+s.y*3.0, s.y*6.0-s.x)),3.0)*smoothstep(0.05,0.5,d.y)*2.0;
  float m = length(s-vec2(-0.45,0.55));
  c += vec3(0.95,0.95,0.86)*smoothstep(0.045,0.04,m)*(0.8+0.25*fbm(s*55.0));
  c += vec3(0.25,0.33,0.5)*exp(-m*9.0)*(0.5+e_fractal);
  float au = fbm(vec2(s.x*3.0+t*0.05, s.y*7.0-t*0.12));
  c += pal(au*1.5+t*0.04)*pow(au,3.0)*e_fractal*2.0*smoothstep(0.0,0.2,d.y);
  return c;
}

${part('thingmat')}
${part('surface')}

void main(){
  vec2 uv = (gl_FragCoord.xy*2.0-uRes)/uRes.y;
  vec3 rd = uCamRot * normalize(vec3(uv*tan(uFov*0.5), -1.0));
  vec3 ro = uCamPos;
  vec3 col = vec3(0.0);
  vec3 throughput = vec3(1.0);
  bool mirrored = false;
  float flick = 0.82 + 0.18*noise(vec2(uTime*7.0, 1.0)) + 0.1*noise(vec2(uTime*17.0, 5.0));

  float cone = coneWidth(uFov);
  vec3 sight = rd; float firstFar = 38.0, glassFar = 0.0;
  for(int bounce=uZero; bounce<2; bounce++){
    float t = bounce == 0 ? startDistance() : 0.02;
    float stepK = 0.95 - 0.35*clamp(e_warp,0.0,1.0);
    vec2 h = vec2(1.0, 50.0); vec3 p = ro;
    bool hit = false, gone = t > 38.0;
    for(int i=uZero; i<150; i++){
      if(gone) break;
      p = ro + rd*t;
      h = map(p, mirrored);
      float lim = cone*t;
      if(h.x < 0.0016*t + lim){ hit = true; break; }
      t += (h.x - lim)*stepK;
      gone = t > 38.0 || (rd.y > 0.0 && p.y > 9.0);
    }
    if(!hit && !gone) hit = h.x < 0.05*t;
    if(uPass == 1){ outColor = packDistance(!hit && gone ? 1000.0 : t); return; }
    if(bounce == 0) firstFar = t;
    // feel around the surface for its slant and its corners
    vec3 n = vec3(0.0);
    float ao = 0.0, sc = 1.0;
    if(hit) for(int i=uZero; i<7; i++){
      if(i == 4) n = normalize(n);
      vec3 e = i < 4 ? corner(i) : n;
      float far = i < 4 ? 0.003 : 0.09*float(i-3);
      float d = map(p + e*far, mirrored).x;
      if(i < 4) n += e*d; else { ao += (far - d)*sc; sc *= 0.7; }
    }
    if(mirrored && uHandM.w > 0.5 && armInGlass(ro, rd, t, p, n, h.y)){ ao = 0.0; hit = true; }
    vec3 c = vec3(0.0);
    // the sky is looked up once, whether seen directly or in water
    vec3 skyDir = rd; float skyAmt = hit ? 0.0 : 1.0;
    vec3 alb = vec3(0.4); vec3 emit = vec3(0.0); float spec = 0.06; bool inside = false;
    if(hit){
      ao = clamp(1.0-1.7*ao, 0.25, 1.0);

      float id = h.y;
      vec3 dp = distortSpace(p);
      inside = insideHut(p + n*0.02);

      if(id < 49.0) thingMaterial(id, dp, n, alb, emit, spec, ao);
      else if(id < 50.5){
        if(abs(dp.x)<3.0 && abs(dp.z)<3.05){
          vec2 f = vec2(dp.x*3.0, dp.z*0.75 + floor(dp.x*3.0)*0.41);
          alb = vec3(0.2,0.115,0.06)*(0.7+0.55*hash(floor(f)))*(0.82+0.35*noise(vec2(dp.x*36.0, dp.z*3.0)));
          alb *= 0.65+0.35*smoothstep(0.0,0.06,fract(f.x));
          vec2 rg = (dp.xz-vec2(-0.5,0.0))/vec2(1.15,1.45);
          float e = length(rg);
          if(e<1.0) alb = mix(vec3(0.22,0.07,0.04), vec3(0.36,0.27,0.13), step(0.5,fract(e*4.5)))*(0.85+0.3*noise(dp.xz*40.0));
          float sp = length((dp.xz-uSpill)*vec2(1.0,1.4)) + 0.16*noise(dp.xz*7.0);
          if(sp < 0.5*uStain.y){ alb = mix(alb, vec3(0.12,0.04,0.04), 0.85); spec = 0.6; }
        } else {
          float g = noise(dp.xz*2.6), f = noise(dp.xz*21.0);
          alb = mix(vec3(0.045,0.085,0.03), vec3(0.11,0.15,0.045), g)*(0.55+0.9*f);
          float path = abs(dp.x + 0.5*sin(dp.z*0.7)*smoothstep(4.0,6.0,dp.z)) - 0.55;
          if(dp.z>3.0) alb = mix(vec3(0.13,0.09,0.055)*(0.7+0.6*f), alb, smoothstep(-0.1,0.35,path+0.3*(g-0.5)));
          float leaf = step(0.82, hash(floor(dp.xz*14.0)));
          alb = mix(alb, vec3(0.17,0.09,0.025), leaf*0.55);
          float bank = abs(dp.x-7.7-0.35*sin(dp.z*0.6));
          if(bank < 1.15) alb = vec3(0.1,0.09,0.075)*(0.6+0.8*f);
          if(bank < 0.8){
            vec3 wn = normalize(vec3(0.25*sin(dp.z*9.0-uTime*3.0+noise(dp.xz*3.0)*5.0), 1.0, 0.18*sin(dp.x*13.0+dp.z*4.0-uTime*2.2)));
            vec3 rr = reflect(rd, wn); rr.y = abs(rr.y);
            alb = vec3(0.005,0.015,0.02);
            skyDir = rr; skyAmt = 0.9;
            emit = vec3(0.5,0.6,0.75)*pow(max(0.0, sin(dp.z*17.0-uTime*5.0+noise(dp.xz*7.0)*8.0)),12.0)*0.09;
            spec = 0.5;
          }
        }
      }
      else if(id < 52.5){ float ring = floor(dp.y*15.0/3.14159); alb = vec3(0.23,0.125,0.065)*(0.65+0.5*hash(vec2(ring, 3.0)))*(0.75+0.5*noise(vec2((dp.x+dp.z)*3.0, dp.y*55.0))); alb *= 0.55+0.45*abs(sin(dp.y*15.0)); }
      else if(id < 53.5){ vec2 sh = vec2(dp.z*4.0 + step(0.5,fract(dp.x*2.2))*0.5, dp.x*4.4); alb = (inside ? vec3(0.17,0.095,0.05) : vec3(0.075,0.06,0.055))*(0.6+0.7*hash(floor(sh))); }
      else if(id < 54.5){ alb = vec3(0.15,0.08,0.04)*(0.75+0.5*noise(vec2(dp.x*7.0+dp.y*33.0, dp.z*7.0))); spec = 0.15; }
      else if(id < 55.5){ vec2 st = vec2((dp.x+dp.z)*4.2, dp.y*6.0); st.x += floor(st.y)*0.5; vec2 e = abs(fract(st)-0.5); alb = vec3(0.17,0.16,0.15)*(0.55+0.7*hash(floor(st)))*(0.8+0.4*noise(dp.xy*30.0+dp.zz*17.0)); alb *= 0.6+0.4*smoothstep(0.5,0.42,max(e.x,e.y)); }
      else if(id < 56.5){ float hh = clamp((dp.y-0.14)/0.6, 0.0, 1.0); alb = vec3(0.0); ao = 1.0; float lick = noise(dp.xy*17.0+dp.zz*11.0-vec2(0.0,uTime*6.0)); emit = mix(vec3(1.9,0.9,0.13), vec3(0.85,0.1,0.005), smoothstep(-0.12,0.55,hh+0.7*(lick-0.5)))*(0.55+0.8*lick); emit = mix(emit, pal(uTime*0.2+hh)*2.0, clamp(e_fractal*0.8,0.0,0.7)); }
      else if(id < 57.5){ alb = vec3(0.2,0.105,0.05)*(0.6+0.7*noise(vec2(dp.x*30.0+dp.z*6.0, dp.y*30.0))); if(abs(dp.x+2.62)>0.285 && abs(dp.x+2.62)<0.34 && dp.z>0.4) alb = vec3(0.4,0.27,0.13)*(0.7+0.3*step(0.5,fract(length(dp.yz*vec2(1.0,1.0)-floor(dp.yz*4.0)/4.0)*60.0))); }
      else if(id < 58.5) alb = vec3(0.2,0.06,0.045)*(0.75+0.5*noise((dp.xz+dp.yy)*55.0));
      else if(id < 59.5){ alb = vec3(0.5); emit = uLampColor*1.15*min(uLamp,1.35)*(0.85+0.2*flick); }
      else if(id < 60.5) alb = vec3(0.3,0.2,0.08)*(0.6+0.6*step(0.5,fract(dp.y*24.0))*step(0.3,fract(atan(dp.z-2.55,dp.x-1.35)*6.0)));
      else if(id < 61.5) alb = vec3(0.06,0.14,0.08)*(0.8+0.3*noise(dp.xy*60.0));
      else if(id < 62.5){ alb = vec3(0.01,0.025,0.035); spec = 1.0; skyDir = reflect(rd,n); skyAmt = 0.8; }
      else if(id < 63.5) alb = vec3(0.09,0.055,0.035)*(0.5+noise(vec2(atan(dp.z,dp.x)*40.0, dp.y*5.0)));
      else if(id < 64.5){ alb = mix(vec3(0.012,0.04,0.022), vec3(0.05,0.12,0.045), noise(dp.xy*7.0+dp.zz*6.0)); emit = pal(noise(dp.xy*1.5+dp.zz+uTime*0.2))*e_fractal*0.06; }
      else if(id < 65.5){
        alb = vec3(0.26,0.15,0.075)*(0.8+0.4*noise(vec2(dp.x*5.0+dp.y*30.0, dp.z*22.0))); spec = 0.2;
        if(n.y > 0.7 && uStain.x > 0.01){
          float a1 = length(dp.xz-vec2(1.65,-1.8)), a2 = length(dp.xz-vec2(2.0,-1.65));
          float blot = min(abs(a1-0.085)-0.014, a2-0.08) + 0.05*(noise(dp.xz*26.0)-0.5);
          if(blot < 0.04*uStain.x - 0.025){ alb = mix(alb, vec3(0.55,0.4,0.25), 0.75*uStain.x); spec = 0.8; }
        }
      }
      else if(id < 66.5){ alb = vec3(0.07,0.05,0.09); spec=0.5; emit = pal(uTime*0.08)*smoothstep(0.03,0.0,abs(dp.y-1.05))*0.8; }
      else if(id < 67.5) alb = vec3(0.07,0.1,0.14)*(0.7+0.6*step(0.5,fract(dp.x*5.0))+0.4*step(0.6,fract(dp.z*5.0)));
      else if(id < 68.5) alb = vec3(0.6,0.55,0.46);
      else if(id < 69.5){
        alb = vec3(0.75,0.68,0.5);
        vec2 cc = dp.xy - vec2(1.7,1.92); float rr = length(cc);
        if(rr>0.23) alb = vec3(0.14,0.07,0.03);
        float a = atan(cc.x,cc.y);
        if(rr>0.18 && rr<0.215 && abs(fract(a/6.28318*12.0+0.5)-0.5)<0.07) alb=vec3(0.04);
        for(int i=uZero;i<2;i++){
          float ha = (i==0 ? uClock/60.0 : uClock/720.0)*6.28318 + e_warp*sin(uTime+float(i))*0.5;
          vec2 dir = vec2(sin(ha),cos(ha));
          float dl = length(cc - dir*clamp(dot(cc,dir),0.0,i==0?0.19:0.12));
          if(dl < (i==0?0.007:0.012)) alb = vec3(0.04);
        }
      }
      else if(id < 70.5){
        if(bounce==0 && n.x > 0.6){
          ro = p + n*0.04; vec3 nn = n;
          nn.yz += e_warp*0.05*vec2(sin(dp.z*9.0+uTime), sin(dp.y*8.0-uTime*1.3));
          rd = reflect(rd, normalize(nn));
          throughput *= vec3(0.82,0.86,0.86); mirrored = true; continue;
        }
        alb = vec3(0.2);
      }
      else if(id < 71.5){
        vec2 s = vec2((dp.z+1.75)/0.44, (dp.y-1.55)/0.3);
        float tt = uTime*e_fractal*0.3;
        float w = fbm(s*2.0 + 4.0 + fbm(s*3.0+tt)*e_fractal*2.0);
        alb = mix(vec3(0.5,0.39,0.2), vec3(0.2,0.25,0.12), step(0.5,w)) * (0.7+0.5*step(0.06,fract(w*11.0)));
        alb = mix(alb, pal(w*2.0+tt)*0.6, clamp(e_fractal,0.0,0.8));
        if(max(abs(s.x),abs(s.y))>1.0) alb = vec3(0.12,0.06,0.03);
      }
      else if(id < 72.5){
        alb = vec3(0.12,0.22,0.16); spec = 0.4;
        if(n.z>0.7){
          float sp = length(vec2(dp.x+2.24, dp.y-1.15));
          if(sp<0.085) alb = vec3(0.04)+0.1*step(0.5,fract(sp*55.0-uTime*3.0*uMusic));
          if(abs(dp.x+2.02)<0.05 && abs(dp.y-1.2)<0.025) emit = vec3(1.0,0.65,0.2)*uMusic*(0.5+0.5*uBeat);
        }
      }
      else if(id < 73.5){ alb = vec3(0.02); spec=0.6; if(n.y>0.8) emit = vec3(0.08,0.18,0.34)*(0.6+0.4*sin(uTime*2.0)); }
      else if(id < 74.5){ alb = vec3(0.35,0.04,0.06); spec=0.5; if(n.y>0.8 && abs(dp.x-2.05)<0.065 && abs(dp.z+1.97)<0.05) emit = vec3(0.1,0.35,0.12)*(0.7+0.3*step(0.5,fract(dp.x*40.0+uTime))); }
      else if(id < 75.5){ alb = vec3(0.35,0.55,0.65); emit = vec3(0.015,0.05,0.08); spec = 0.9; }
      else if(id < 76.5){ alb = mix(vec3(0.04,0.16,0.04), vec3(0.18,0.38,0.09), noise(dp.xy*38.0+dp.zz*21.0)); alb = mix(vec3(0.22,0.17,0.05), alb, uPlant); }
      else alb = vec3(0.34,0.13,0.07);

    }
    vec3 heavens = skyAmt > 0.0 ? skyColor(skyDir)*skyAmt : vec3(0.0);
    if(!hit) c = heavens;
    else {
      float id = h.y;
      vec3 dp = distortSpace(p);
      emit += heavens;
      // light: lantern and hearth indoors, moon and campfire outside
      vec3 lit = vec3(0.0);
      vec3 L = LANTERN - p; float ld = length(L); L /= ld;
      float reach = 1.0;
      if(!inside){
        float door = step(3.0,p.z)*exp(-abs(p.x)*1.3)*smoothstep(7.0,3.1,p.z);
        float win = step(p.z,-3.0)*exp(-abs(p.x)*0.9)*smoothstep(-7.0,-3.1,p.z);
        reach = (door + win*(1.0-uBlinds))*0.4;
      }
      lit += uLampColor*(max(dot(n,L),0.0)*0.82+0.18)*4.6/(1.0+ld*ld*0.42)*uLamp*reach;
      vec3 F = HEARTH + vec3(0.2,0.2,0.0) - p; float fd = length(F);
      lit += vec3(1.0,0.43,0.11)*(max(dot(n,F/fd),0.0)*0.85+0.15)*3.6/(1.0+fd*fd*0.85)*uFire*flick*(inside?1.0:0.0);
      vec3 K = CAMP + vec3(0.0,0.35,0.0) - p; float kd = length(K);
      lit += vec3(1.0,0.45,0.12)*(max(dot(n,K/kd),0.0)*0.85+0.15)*4.2/(1.0+kd*kd*0.5)*flick*(inside?0.0:1.0);
      vec3 moonDir = normalize(vec3(-0.45,0.65,-0.35));
      lit += inside ? vec3(0.03,0.026,0.03) : vec3(0.2,0.32,0.55)*(max(dot(n,moonDir),0.0)*0.9) + vec3(0.07,0.11,0.17)*(0.6+0.4*n.y);
      c = alb*lit*ao;
      c += uLampColor*pow(max(dot(reflect(rd,n),L),0.0),24.0)*spec*uLamp*reach;
      c += emit;
      c = surfaceFx(c, dp, n, id);
      if(!inside){
        vec3 fog = vec3(0.018,0.036,0.052);
        c = mix(c, fog, (1.0-exp(-max(t-6.0,0.0)*0.065))*0.95);
      }
    }
    // glow around flames and the lantern
    float tl; vec3 g;
    tl = clamp(dot(LANTERN-ro, rd), 0.0, t); g = ro+rd*tl-LANTERN;
    c += uLampColor*uLamp*0.012/(0.05+dot(g,g)*3.0);
    tl = clamp(dot(HEARTH-ro, rd), 0.0, t); g = ro+rd*tl-HEARTH-vec3(0.0,0.1,0.0);
    c += vec3(1.0,0.4,0.08)*uFire*flick*0.016/(0.05+dot(g,g)*2.2);
    tl = clamp(dot(CAMP-ro, rd), 0.0, t); g = ro+rd*tl-CAMP-vec3(0.0,0.15,0.0);
    c += vec3(1.0,0.4,0.08)*flick*0.02/(0.05+dot(g,g)*1.6);
    // sparks and fireflies
    for(int i=uZero;i<22;i++){
      float fi = float(i);
      float h1 = hash(vec2(fi, 1.3)), h2 = hash(vec2(fi, 7.9));
      vec3 fp;
      vec3 tint = vec3(0.65,1.0,0.25);
      float on;
      if(i < 16){
        float a = h1*6.28318 + uTime*0.04*(h2-0.5);
        float rr = 4.6 + h2*4.8;
        fp = vec3(cos(a)*rr, 0.5+1.5*hash(vec2(fi,3.0)) + 0.25*sin(uTime*0.9+fi), 1.5+sin(a)*rr);
        fp.xz += 0.35*vec2(sin(uTime*0.6+fi*2.0), cos(uTime*0.45+fi*3.0));
        on = smoothstep(0.25,0.9,sin(uTime*(0.7+h1)+fi*4.0));
        tint = mix(tint, pal(uTime*0.1+fi*0.13), clamp(e_fractal,0.0,1.0));
      } else {
        float life = fract(uTime*(0.35+0.2*h1)+h2);
        fp = CAMP + vec3(sin(uTime*2.0+fi*5.0)*0.25*life, life*2.2, cos(uTime*1.7+fi*3.0)*0.25*life);
        on = (1.0-life)*0.8; tint = vec3(1.0,0.45,0.1);
      }
      tl = clamp(dot(fp-ro, rd), 0.0, t); g = ro+rd*tl-fp;
      c += tint*on*0.00009*(1.0+e_fractal*2.0)/(dot(g,g)+0.00012);
    }
    if(mirrored) glassFar = t;
    col = c*throughput;
    break;
  }
  col = smokeOver(col, sight, firstFar, ro, rd, glassFar, throughput);
  col = col/(1.0+col*0.28);
  col = pow(col, vec3(0.4545));
  outColor = vec4(col,1.0);
}`;
})();
