// Places from the salvia reports.

/* A red plateau, a cliff path, a plain, creatures overhead and a small white hut. */
addRealm('plateau', {
  sound: 'wind', step: 'sand', spawn: [0, 3],
  ground: (x, z) => z > -5 ? 0 : z < -14 ? -6 : -6 * ((-5 - z) / 9),
  blocked: (x, y, z) => Math.abs(x) > 16 || z > 7 || z < -40 || (Math.hypot(x, z + 34) < 3.5 && !(Math.abs(x) < 1.1 && z > -34)),
  ents: t => [0, 1, 2, 3, 4].map(i => {
    const a = t * (0.07 + i * 0.012) + i * 1.9;
    return [Math.sin(a) * (9 + i * 2.5), 3.5 + i * 0.7 + Math.sin(t * 0.5 + i) * 0.6 - 2, -18 + Math.cos(a) * (8 + i * 2), a];
  }),
  spots: [{ id: 'creature', ent: 0, dy: 0, r: 2.5, far: 60, label: 'Watch the creature', say: ['I know these. I have seen them before.', 'It has noticed me. Respect it.'] }],
  glsl: `
const vec3 SUN = vec3(0.5,0.35,-0.6); const vec3 SUNC = vec3(1.25,0.75,0.45); const vec3 AMB = vec3(0.42,0.2,0.16);
const vec3 FOGC = vec3(0.62,0.24,0.12); const float FOGD = 0.012; const float FAR = 90.0; const float STEP = 0.75;
float land(float z){ return z>-5.0 ? 0.0 : (z<-14.0 ? -6.0 : -6.0*((-5.0-z)/9.0)); }
float manta(vec3 q){
  float flap = sin(uTime*1.6+q.z)*0.28;
  vec3 w = q; w.y -= abs(w.x)*abs(w.x)*flap*0.45; w.z += w.x*w.x*0.22;
  float body = sdEll(w, vec3(2.1, 0.17+0.12*exp(-w.x*w.x*3.0), 0.75));
  float tail = sdCap(q, vec3(0,0,0.4), vec3(sin(uTime+q.z)*0.35, -0.2, 4.2), 0.07*clamp(1.2-q.z*0.22,0.15,1.0));
  return smin(body, tail, 0.2) + 0.018*sin(q.x*14.0)*sin(q.z*15.0);
}
vec2 map(vec3 p){
  float cliff = (p.z<-5.0 && p.z>-14.0) ? 0.35*fbm(p.xz*0.9)*smoothstep(1.5,5.0,abs(p.x)) : 0.0;
  float gy = land(p.z) + 0.05*fbm(p.xz*2.0) + cliff + smoothstep(18.0,40.0,abs(p.x))*5.0*fbm(p.xz*0.09);
  vec2 r = vec2((p.y-gy)*0.7, 1.0);
  vec3 q = p - vec3(0,-6.0,-34.0);
  float bd = length(q)-6.0;
  if(bd < r.x){
    float dome = abs(sdEll(q-vec3(0,0.9,0), vec3(2.9,2.5,2.9)))-0.14;
    dome = max(dome, -sdRBox(q-vec3(0,0.9,3.0), vec3(0.95,1.35,1.2), 0.8));
    float cap = abs(sdEll(q-vec3(0,2.75,0), vec3(4.0,1.15,4.0)))-0.16;
    cap = max(cap, -(q.y-2.55));
    U(r, min(dome,cap)*0.8, 2.0);
    U(r, sdEll(q-vec3(0,1.3,-0.6), vec3(0.8,1.4,0.3)), 3.0);
  } else U(r, bd+0.2, 2.0);
  for(int i=uZero;i<5;i++){
    vec3 m = p-uE[i].xyz;
    if(length(m) > r.x+4.5) continue;
    m.xz = rot(uE[i].w+1.5708)*m.xz;
    U(r, manta(m)*0.7, 4.0);
  }
  return r;
}
vec3 sky(vec3 d){
  vec3 c = mix(vec3(0.95,0.45,0.17), vec3(0.4,0.07,0.07), clamp(d.y*1.7,0.0,1.0));
  c = mix(c, vec3(1.0,0.85,0.75), smoothstep(0.55,0.85,fbm(vec2(d.x*2.0/(d.y+0.35), d.z*7.0/(d.y+0.35))+uTime*0.012))*0.5*step(0.02,d.y));
  float s = length(d-normalize(SUN)); c += vec3(1.0,0.8,0.5)*(smoothstep(0.05,0.035,s)+exp(-s*5.0)*0.5);
  return c;
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){
    alb = vec3(0.62,0.22,0.08)*(0.7+0.5*fbm(p.xz*1.3))+0.08*noise(p.xz*30.0);
    if(p.z<-14.0){ vec2 g = p.xz*0.8+fbm(p.xz*0.7)*1.4; vec2 e = abs(fract(g)-0.5); alb *= 1.0-0.45*smoothstep(0.46,0.5,max(e.x,e.y)); }
    if(n.y<0.8) alb *= 0.65+0.5*fbm(vec2(p.x+p.z, p.y*3.0));
  }
  else if(id<2.5){ alb = vec3(0.92,0.9,0.85); emit = vec3(0.16,0.13,0.1); }
  else if(id<3.5){ alb = vec3(0.9); emit = vec3(0.85,0.85,0.9); }
  else { alb = mix(vec3(0.07,0.04,0.2), vec3(0.03,0.09,0.3), noise(p.xz*7.0)); emit = vec3(0.02,0.0,0.06)+vec3(0.12,0.05,0.25)*pow(1.0-abs(dot(n,rd)),3.0); }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  float dust = fbm(vec2(atan(rd.x,rd.z)*6.0 - uTime*0.25, rd.y*30.0));
  return col + vec3(0.3,0.12,0.05)*smoothstep(0.55,0.95,dust)*smoothstep(0.25,0.0,abs(rd.y))*0.5;
}`
});

/* Inside the hut: no door any more, a counter, and a tall figure who asks a question. */
addRealm('whitehut', {
  sound: 'hush', spawn: [0, 2.6],
  blocked: (x, y, z) => Math.abs(x) > 3.6 || z > 3.6 || z < -0.9,
  ents: (t, c) => [[0, 0, -2.9, c.near(0, -2.9, 3.4) ? 1 : 0]],
  spots: [{ id: 'figure', p: [0, 1.9, -2.9], r: 1.1, far: 8, label: 'Hold E to answer it', hold: 3.5, say: ['Your mouth is behind a wall.', 'Push at the corners of your mouth.', 'NO!'], advance: true }],
  glsl: `
const vec3 SUN = vec3(0.2,0.9,0.4); const vec3 SUNC = vec3(0.35); const vec3 AMB = vec3(0.72,0.72,0.76);
const vec3 FOGC = vec3(0.93,0.93,0.95); const float FOGD = 0.02; const float FAR = 30.0; const float STEP = 0.8;
vec2 map(vec3 p){
  vec2 r = vec2(-sdRBox(p-vec3(0,2.4,0), vec3(4.2,2.45,4.2), 1.6), 1.0);
  U(r, sdRBox(p-vec3(0,0.55,-1.9), vec3(1.9,0.56,0.35), 0.03), 2.0);
  vec3 f = p-vec3(0,0,-2.9);
  float sway = 0.05*sin(uTime*0.5)*f.y/2.5; f.x -= sway;
  float rad = 0.26 + 0.34*clamp(1.0-f.y/2.2,0.0,1.0) + 0.02*sin(atan(f.z,f.x)*11.0)*clamp(1.5-f.y,0.0,1.0);
  float cloak = max(length(f.xz)-rad, f.y-2.35)*0.8;
  float hood = sdEll(f-vec3(0,2.55,0), vec3(0.34,0.42,0.34));
  hood = max(hood, -sdEll(f-vec3(0,2.5,0.3), vec3(0.2,0.27,0.22)));
  U(r, smin(cloak, hood, 0.15), 3.0);
  U(r, sdEll(f-vec3(0,2.5,0.06), vec3(0.2,0.27,0.18)), 4.0);
  return r;
}
vec3 sky(vec3 d){ return FOGC; }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5) alb = vec3(0.9,0.9,0.92) - 0.03*noise(p.xz*3.0+p.y);
  else if(id<2.5) alb = vec3(0.82,0.82,0.86);
  else if(id<3.5) alb = vec3(0.72,0.72,0.76);
  else {
    alb = vec3(0.02);
    // nothing to see but two points that widen
    vec2 e = vec2(abs(p.x)-0.07, p.y-2.55);
    float wide = uE[0].w;
    emit = vec3(0.5,0.55,0.7)*smoothstep(0.012+0.03*wide, 0.0, length(e*vec2(1.0,1.8-wide)))*(0.25+0.75*wide);
  }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){ return col; }`
});

/* Drifting away from a planet made of keyboard-like word blocks. */
addRealm('words', {
  sound: 'void', move: 'float', spawn: [0, 0], height: 1.6,
  blocked: (x, y, z) => Math.hypot(x, y - 1.6, z) > 5,
  spots: [
    { id: 'no', p: [0.55, 1.35, -2.2], r: 0.45, label: 'Shout "NO!"', say: ['NO.', 'NO NO NO.', 'Every no pushes it further away.'], sfx: 'swell', push: true },
    { id: 'answer', p: [0, 1.9, -14], r: 5, far: 80, label: 'Hold E to shout your answer', hold: 3, say: ['If the wrong word pushes it away...', 'The answer, out loud. I cannot hear it.', 'Gravity. Something is pulling me back.'], advance: true }
  ],
  glsl: `
const vec3 SUN = vec3(-0.5,0.4,0.6); const vec3 SUNC = vec3(0.95,0.92,0.85); const vec3 AMB = vec3(0.16,0.16,0.22);
const vec3 FOGC = vec3(0.0); const float FOGD = 0.002; const float FAR = 120.0; const float STEP = 0.6;
vec2 map(vec3 p){
  float D = 9.0 + 34.0*uK + uE[0].w*7.0;
  vec3 c = p-vec3(0,1.2-D*0.05,-D);
  vec2 r = vec2(1e3, 1.0);
  float sh = length(c)-6.6;
  if(sh < 0.6){
    // blocks standing proud of a sphere
    vec3 a = abs(c); vec3 q = c/max(a.x,max(a.y,a.z));
    vec2 g = (a.x>a.y && a.x>a.z ? q.yz : (a.y>a.z ? q.xz : q.xy))*9.0;
    vec2 id = floor(g), f = abs(fract(g)-0.5);
    float lift = 0.12+0.35*hash(id);
    float key = max(max(f.x,f.y)-0.42, 0.0);
    U(r, max(length(c)-(5.8+lift*(1.0-step(0.001,key))), -1.0)*0.5 + key*0.25, 1.0);
  } else U(r, sh+0.3, 1.0);
  vec3 b = p-vec3(0.55,1.35,-2.2); b.xz = rot(0.18*sin(uTime*0.4))*b.xz; b.y += 0.05*sin(uTime*0.7);
  U(r, sdRBox(b, vec3(0.34,0.24,0.14), 0.04), 2.0);
  for(int i=uZero;i<7;i++){
    float f = float(i);
    vec3 o = vec3(sin(f*4.1)*4.0, 1.4+cos(f*2.7)*2.4, -3.5-f*0.9-uK*6.0);
    vec3 q = p-o; q.xy = rot(uTime*0.12+f)*q.xy; q.xz = rot(f)*q.xz;
    U(r, sdRBox(q, vec3(0.28,0.2,0.12), 0.03), 3.0);
  }
  return r;
}
vec3 sky(vec3 d){ return vec3(0.004,0.004,0.012) + vec3(starfield(d, 90.0)); }
float stroke(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0)); }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  vec2 g = (abs(n.z)>0.6 ? p.xy : (abs(n.x)>0.6 ? p.zy : p.xz));
  float glyph = step(0.62, hash(floor(g*13.0))) * step(0.5, hash(floor(g*2.6)+3.0));
  alb = mix(vec3(0.74,0.72,0.66), vec3(0.08), glyph*0.85);
  if(id>1.5 && id<2.5){
    vec2 q = p.xy - vec2(0.55,1.35+0.0);
    q.y += 0.05*sin(uTime*0.7);
    float w = min(stroke(q, vec2(-0.2,-0.1), vec2(-0.2,0.1)), min(stroke(q, vec2(-0.2,0.1), vec2(-0.06,-0.1)), stroke(q, vec2(-0.06,-0.1), vec2(-0.06,0.1))));
    w = min(w, abs(length((q-vec2(0.11,0.0))*vec2(1.25,1.0))-0.095));
    alb = mix(vec3(0.85,0.82,0.74), vec3(0.04), smoothstep(0.022,0.014,w)*step(0.2,n.z));
    emit = alb*0.18;
  }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){ return col; }`
});

/* One tooth of a gear hundreds of metres tall, turning down into the dark. */
addRealm('gear', {
  sound: 'machine', step: 'metal', spawn: [-2.6, 0.2], yaw: -1.25, pitch: 0.06,
  blocked: (x, y, z) => Math.abs(x) > 3.2 || Math.abs(z) > 1.9,
  spots: [{ id: 'name', p: [0, 3.0, -9], r: 3, far: 30, label: 'Hold E to remember your name', hold: 3, say: ['It begins with...', 'It was here a second ago.', 'I smoked something. Did I?'] }],
  glsl: `
const vec3 SUN = vec3(0.45,0.75,0.4); const vec3 SUNC = vec3(1.35,1.05,0.72); const vec3 AMB = vec3(0.24,0.21,0.25);
const vec3 FOGC = vec3(0.012,0.012,0.022); const float FOGD = 0.007; const float FAR = 190.0; const float STEP = 0.55;
const float R = 42.0;
float wheel(vec3 p, float x, float turn, float lift){
  vec3 q = p - vec3(x, -R-0.35+lift, 0.0);
  float rad = length(q.yz), a = atan(q.z, q.y) + turn;
  // teeth as tapered blocks round the rim, so the rays meet them cleanly
  float arc = abs(fract(a*22.0)-0.5)/22.0*rad;
  float tooth = max(arc - mix(0.58, 0.34, clamp((rad-R+4.0)/4.0, 0.0, 1.0)), rad-R);
  float body = max(min(rad-(R-4.0), tooth), abs(q.x)-4.6);
  float rim = max(body, -max(rad-(R-14.0), -(abs(q.x)-3.0)));
  float spoke = max(max(rad-(R-13.0), abs(q.x)-1.2), abs(sin(a*3.0))*rad/3.0-1.07);
  return min(rim, spoke);
}
vec2 map(vec3 p){
  // your own tooth stays under your feet
  vec2 r = vec2(sdRBox(p-vec3(0,-0.45,0), vec3(3.6,0.45,2.2), 0.18), 1.0);
  float turn = uTime*0.028;
  for(int i=uZero;i<4;i++){
    float x = (float(i)-1.0)*15.5;
    float lift = i==1 ? 0.0 : (i==2 ? 7.0 : (i==3 ? 15.0 : 9.0));
    float d = wheel(p, x, turn*(mod(float(i),2.0)*0.4+0.8) + float(i)*0.07, lift);
    if(i==1) d = max(d, -sdBox(p-vec3(0,-0.4,0), vec3(4.8,1.6,3.4)));
    U(r, d*0.85, 2.0);
  }
  U(r, sdBox(p-vec3(0,-3.2,0), vec3(2.9,2.6,1.6)), 2.0);
  U(r, 70.0+uK*60.0 - p.y, 3.0);
  return r;
}
vec3 sky(vec3 d){ return FOGC*(1.0-0.7*clamp(-d.y,0.0,1.0)); }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<2.5){ float w = fbm(p.zy*0.18+p.x*0.07); alb = mix(vec3(0.2,0.17,0.13), vec3(0.5,0.35,0.18), w);
    float band = length(p.yz-vec2(-R-0.35,0.0)); alb *= 0.7+0.45*smoothstep(0.35,0.5,abs(fract(band*0.16)-0.5));
    if(id<1.5) alb *= 0.8+0.4*step(0.04,fract(p.x*1.4))*step(0.04,fract(p.z*1.4)); }
  else {
    // the ceiling is the carpet
    vec2 g = p.xz*0.09; float ring = max(abs(fract(g.x)-0.5), abs(fract(g.y)-0.5));
    alb = vec3(0.0); emit = mix(vec3(0.2,0.04,0.05), vec3(0.34,0.25,0.14), step(0.5,fract(ring*5.0+0.2*sin(g.x*9.0))))*(0.65+0.5*noise(p.xz*1.5))*2.2;
  }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){ return col; }`
});

/* A cartoon country: everything has a face and bounces; arms push through a rubber wall. */
addRealm('cartoon', {
  sound: 'cartoon', step: 'rubber', spawn: [0, 5],
  blocked: (x, y, z) => Math.abs(x) > 9 || z > 8 || z < -7,
  spots: [
    { id: 'stack', p: [-3, 0.6, 0.5], r: 0.9, label: 'Hold E to stack them neatly', hold: 2.5, say: ['They must be stacked.', 'Why am I doing this?', 'Ha. Ha ha.'], sfx: 'giggle' },
    { id: 'arms', p: [0, 1.6, -8], r: 3, far: 18, label: 'Look at the arms', say: ['They come through the wall like it is rubber.', 'They stay even when I look away.'] },
    { id: 'lion', p: [6.2, 1.4, -3], r: 1.4, far: 14, label: 'Meet its eyes', say: ['Menacing and enormous.', 'It will not hurt me. Like a lion lying in the sun.'] }
  ],
  glsl: `
const vec3 SUN = vec3(0.4,0.8,0.45); const vec3 SUNC = vec3(0.75); const vec3 AMB = vec3(0.6);
const vec3 FOGC = vec3(0.55,0.82,1.0); const float FOGD = 0.006; const float FAR = 70.0; const float STEP = 0.6;
float bounce(float f){ return abs(sin(uTime*2.7+f*1.9)); }
vec2 map(vec3 p){
  vec2 r = vec2(p.y - 0.05*sin(p.x*1.4+uTime*2.0)*sin(p.z*1.2), 1.0);
  for(int i=uZero;i<7;i++){
    float f = float(i);
    vec3 o = vec3((fract(f*0.371+0.13)-0.5)*15.0, 0.0, (fract(f*0.618+0.4)-0.5)*9.0-1.0);
    float s = 0.4+0.25*fract(f*0.73); float hop = bounce(f);
    vec3 q = p-o-vec3(0, s+hop*0.55, 0);
    if(length(q) > r.x+1.4) continue;
    q.y *= 1.0+0.35*(1.0-hop)*step(hop,0.35);
    float d = mod(f,2.0)<0.5 ? length(q)-s : sdRBox(q, vec3(s*0.85), 0.18);
    U(r, d*0.6, 10.0+f);
  }
  // blocks waiting to be stacked
  for(int i=uZero;i<3;i++){ float f=float(i); vec3 q = p-vec3(-3.0+0.12*sin(uTime*3.0+f*2.0)*f, 0.25+f*0.5+0.1*bounce(f)*f, 0.5); U(r, sdRBox(q, vec3(0.34-f*0.05,0.22,0.34-f*0.05), 0.08), 20.0+f); }
  // a rubber wall with arms coming through it
  float bulge = 0.0;
  for(int i=uZero;i<6;i++){
    float f = float(i); vec2 at = vec2((f-2.5)*2.3+sin(f*5.0), 1.4+1.1*sin(f*2.3));
    float reach = 0.7+1.5*(0.5+0.5*sin(uTime*1.1+f*1.7));
    bulge += exp(-dot(p.xy-at,p.xy-at)*2.2)*reach*0.45;
    vec3 a = vec3(at,-8.0), b = a+vec3(0.35*sin(uTime*1.6+f), 0.3*cos(uTime+f), reach);
    if(length(p-b) < r.x+2.6){
      float d = sdCap(p, a, b, 0.17-0.03*smoothstep(0.0,reach,p.z+8.0));
      vec3 h = p-b;
      d = smin(d, sdEll(h, vec3(0.24,0.2,0.14)), 0.1);
      for(int k=uZero;k<4;k++){ float an = 0.5+float(k)*0.7; d = smin(d, sdCap(h, vec3(0), vec3(cos(an)*0.38, sin(an)*0.38, 0.22), 0.055), 0.05); }
      U(r, d*0.8, 3.0);
    }
  }
  U(r, (p.z+8.0-bulge)*0.55, 2.0);
  // the watcher
  vec3 l = p-vec3(6.2,1.2+0.06*sin(uTime*0.6),-3.0);
  float mane = length(l)-1.15-0.16*abs(sin(atan(l.y,l.x)*9.0));
  U(r, min(max(mane, l.z-0.15), sdEll(l-vec3(0,0,0.1), vec3(0.82,0.78,0.6)))*0.7, 4.0);
  return r;
}
vec3 sky(vec3 d){
  vec3 c = mix(vec3(0.75,0.92,1.0), vec3(0.2,0.55,0.95), clamp(d.y*2.0,0.0,1.0));
  c = mix(c, vec3(1.0), step(0.6, fbm(d.xz/(d.y+0.25)*1.6+uTime*0.03))*step(0.04,d.y));
  vec2 s = vec2(d.x+0.45, d.y-0.45)*vec2(1.0,1.0); if(d.z<0.0){ float r = length(s);
    c = mix(c, vec3(1.0,0.85,0.1), smoothstep(0.17,0.165,r));
    vec2 e = vec2(abs(s.x)-0.055, s.y-0.035); c = mix(c, vec3(0.0), smoothstep(0.024,0.02,length(e)));
    c = mix(c, vec3(0.0), step(abs(length(s-vec2(0,0.02))-0.1),0.008)*step(s.y,-0.025)); }
  return c;
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){ vec2 g = floor(p.xz*0.8); alb = mod(g.x+g.y,2.0)<0.5 ? vec3(0.35,0.85,0.3) : vec3(1.0,0.85,0.2); }
  else if(id<2.5) alb = mix(vec3(0.9,0.3,0.55), vec3(0.65,0.2,0.75), step(0.5,fract(p.x*0.7+0.2*sin(p.y*3.0+uTime))));
  else if(id<3.5) alb = vec3(1.0,0.72,0.5);
  else if(id<4.5){
    vec3 l = p-vec3(6.2,1.2+0.06*sin(uTime*0.6),-3.0);
    alb = length(l.xy)>0.82 ? vec3(0.75,0.35,0.05) : vec3(0.98,0.68,0.18);
    vec2 e = vec2(abs(l.x)-0.28, l.y-0.17);
    if(l.z>0.3){ if(length(e*vec2(1.0,2.2))<0.15) alb = vec3(1.0,0.95,0.4); if(length(e*vec2(2.6,1.0))<0.07) alb = vec3(0.0);
      if(length((l.xy-vec2(0,-0.1))*vec2(1.0,1.5))<0.12) alb = vec3(0.3,0.1,0.05); if(abs(l.y+0.38-l.x*l.x*0.3)<0.025 && abs(l.x)<0.38) alb = vec3(0.15,0.0,0.0); }
  }
  else if(id<19.5){
    float f = id-10.0; alb = pal(f*0.17+0.05);
    vec3 o = vec3((fract(f*0.371+0.13)-0.5)*15.0, 0.0, (fract(f*0.618+0.4)-0.5)*9.0-1.0);
    float s = 0.4+0.25*fract(f*0.73);
    vec3 q = p-o-vec3(0, s+bounce(f)*0.55, 0);
    vec2 to = normalize(uCamPos.xz-o.xz); vec2 u = vec2(dot(q.xz, vec2(-to.y,to.x)), q.y)/s;
    if(dot(q.xz,to)>0.2*s){
      vec2 e = vec2(abs(u.x)-0.32, u.y-0.2);
      if(length(e)<0.24) alb = vec3(1.0); if(length(e-vec2(0.05*sin(uTime+f),0.0))<0.1) alb = vec3(0.02);
      if(length((u-vec2(0,-0.15))*vec2(0.85,1.0))<0.4 && u.y<-0.2) alb = vec3(0.35,0.0,0.05);
    }
  } else alb = pal((id-20.0)*0.31+0.6);
  // inked edges
  alb *= step(0.22, abs(dot(n,rd))) * 0.85 + 0.15;
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){ return col; }`
});

/* A suburban street where an orange rectangle in a holiday shirt stomps, many times over. */
addRealm('parade', {
  sound: 'stomp', step: 'stone', spawn: [0, 6],
  blocked: (x, y, z) => Math.abs(x) > 6 || z > 12 || z < -50,
  ents: (t, c) => {
    const count = Math.min(11, 1 + Math.floor((c.K || 0) * 7) + (c.state.turned || 0));
    return [[0, 0, 0, count], [-5.2, 2.0 + Math.sin(t * 0.8) * 0.15, -9, 0]];
  },
  spots: [
    { id: 'rect', p: [0, 1.3, 0], r: 1.4, far: 14, label: 'Turn away from it', say: ['Now there are more.', 'All the way down the street.', 'It is mocking something from when I was small.'], turn: true, sfx: 'thud' },
    { id: 'shirt', p: [-5.2, 2.0, -9], r: 1.1, far: 18, label: 'Look into its lights', say: ['A shirt hanging in the air, two little beacons for eyes.', 'My face feels like cement being pushed down.'] }
  ],
  glsl: `
const vec3 SUN = vec3(0.5,0.45,0.3); const vec3 SUNC = vec3(0.8,0.55,0.45); const vec3 AMB = vec3(0.32,0.28,0.45);
const vec3 FOGC = vec3(0.3,0.18,0.34); const float FOGD = 0.014; const float FAR = 90.0; const float STEP = 0.7;
float stomp(float i){ return abs(sin(uTime*5.0 + i*0.5))*0.28*step(0.0,sin(uTime*2.5+i*0.25)+0.6); }
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  vec3 h = p; float side = sign(h.x); h.x = abs(h.x)-11.0; h.z = mod(h.z+4.5, 9.0)-4.5;
  float house = sdBox(h-vec3(0,1.6,0), vec3(2.4,1.6,2.8));
  vec3 roof = h-vec3(0,3.2,0);
  house = min(house, max(max(abs(roof.x)*0.6+roof.y-1.6, -roof.y), abs(roof.z)-3.0)*0.8);
  U(r, house, 2.0);
  float n = uE[0].w;
  for(int i=uZero;i<11;i++){
    if(float(i) >= n) break;
    float f = float(i);
    vec3 q = p-vec3(0.0, stomp(f), -f*4.2);
    if(sdBox(q-vec3(0,1.2,0), vec3(1.2,1.4,0.7)) > r.x) continue;
    q.xy = rot(0.07*sin(uTime*5.0+f))*q.xy;
    float d = sdRBox(q-vec3(0,1.45,0), vec3(0.62,0.9,0.28), 0.06);
    vec3 m = vec3(abs(q.x), q.y, q.z);
    d = min(d, sdCap(m, vec3(0.3,0.62,0), vec3(0.34,0.1,0.05), 0.11));
    d = min(d, sdCap(m, vec3(0.66,1.75,0), vec3(1.0,1.25+0.3*sin(uTime*5.0+f),0.1), 0.08));
    U(r, d, 3.0);
  }
  vec3 s = p-uE[1].xyz;
  if(length(s)<r.x+1.5){
    float tee = min(sdRBox(s, vec3(0.45,0.55,0.06), 0.05), sdRBox(s-vec3(0,0.33,0), vec3(0.85,0.17,0.05), 0.05));
    tee = max(tee, -(length(s-vec3(0,0.58,0))-0.17));
    U(r, tee+0.015*sin(s.y*12.0+uTime*2.0), 4.0);
    vec3 e = s-vec3(0,0.82,0); e.x = abs(e.x)-0.16;
    U(r, length(e)-0.07, 5.0);
  }
  return r;
}
vec3 sky(vec3 d){
  vec3 c = mix(vec3(0.85,0.4,0.35), vec3(0.08,0.04,0.2), clamp(d.y*2.2,0.0,1.0));
  // alien shapes along every horizon
  float a = atan(d.x,d.z);
  float h = 0.07*abs(sin(a*7.0+sin(a*3.0)*3.0+uTime*0.1)) + 0.05*step(0.5,fract(a*5.0))*fbm(vec2(a*9.0,uTime*0.06));
  if(d.y<h) c = pal(a*0.8+uTime*0.03)*0.14+vec3(0.03,0.0,0.06);
  return c;
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){ float ax = abs(p.x); alb = ax<4.0 ? vec3(0.1)+0.03*noise(p.xz*9.0) : (ax<5.0 ? vec3(0.35) : vec3(0.08,0.25,0.07)*(0.6+noise(p.xz*14.0)));
    if(abs(p.x)<0.08 && fract(p.z*0.35)<0.5) alb = vec3(0.7,0.65,0.3); }
  else if(id<2.5){ float k = floor((p.z+4.5)/9.0)+sign(p.x)*7.0; alb = pal(hash(vec2(k,2.0)))*0.35+0.12; if(p.y>3.2) alb = vec3(0.16,0.07,0.06);
    vec2 w = vec2(fract(p.z*0.8)-0.5, p.y-1.5); if(abs(w.x)<0.22 && abs(w.y)<0.45 && abs(n.x)>0.7){ alb = vec3(0.02); emit = vec3(0.9,0.65,0.25)*step(0.5,hash(vec2(floor(p.z*0.8),k))); } }
  else if(id<3.5){
    alb = vec3(0.95,0.4,0.02);
    float i = floor(-p.z/4.2+0.5); vec2 u = vec2(p.x, p.y-stomp(i)-1.45);
    if(abs(u.x)<0.66 && u.y<0.25 && u.y>-0.75){ alb = vec3(0.04,0.35,0.55);
      vec2 g = fract(u*3.2+vec2(i*0.3,0.0))-0.5; float fl = length(g)-0.2-0.1*abs(sin(atan(g.y,g.x)*2.5));
      if(fl<0.0) alb = mix(vec3(1.0,0.85,0.2), vec3(0.95,0.2,0.4), step(0.5,hash(floor(u*3.2)))); }
    if(abs(abs(u.y-0.62)-0.0)<0.035 || abs(u.y-0.4)<0.025) alb = vec3(0.03);
    if(length(vec2(abs(u.x)-0.22, u.y-0.52))<0.08) alb = vec3(0.02);
    emit = alb*0.12;
  }
  else if(id<4.5) alb = vec3(0.75,0.72,0.78);
  else { alb = vec3(0.0); emit = vec3(1.4,1.1,0.4)*(0.7+0.3*sin(uTime*3.0)); }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  vec3 e = uE[1].xyz+vec3(0,0.82,0);
  return col + vec3(1.0,0.75,0.2)*0.004/(0.01+halo(ro,rd,t,e));
}`
});

/* Grey static, and two figures made of it who say terrible things. */
addRealm('staticland', {
  sound: 'static', move: 'float', spawn: [0, 3], height: 1.6,
  blocked: (x, y, z) => Math.abs(x) > 4 || z > 7 || z < -1.5 || y < 0.6 || y > 4,
  spots: [
    { id: 'wizard', p: [-1.3, 1.8, -4], r: 1.1, far: 14, label: 'Listen', say: ['"You will ruin everything."', '"And take your friends with you."'], sfx: 'whisper' },
    { id: 'eyes', p: [0, 4.2, -2], r: 1.6, far: 12, label: 'Hold E to open your eyes', hold: 3, say: ['Open them.', 'Stand up. Walk away from it.'], advance: true }
  ],
  glsl: `
const vec3 SUN = vec3(0.2,0.7,0.6); const vec3 SUNC = vec3(0.5); const vec3 AMB = vec3(0.42);
const vec3 FOGC = vec3(0.17); const float FOGD = 0.03; const float FAR = 36.0; const float STEP = 0.5;
float fuzz(vec3 p){ return hash(floor(p.xy*55.0)+floor(p.z*55.0)+floor(uTime*18.0)*7.1); }
float conjurer(vec3 q, float witch){
  float d = max(length(q.xz) - (0.7-q.y*0.27) - 0.06*sin(atan(q.z,q.x)*7.0+uTime*2.0), max(-q.y, q.y-1.7));
  d = smin(d*0.8, length(q-vec3(0,1.95,0))-0.27, 0.1);
  vec3 h = q-vec3(0,2.17,0); if(witch>0.5) h.x -= h.y*h.y*0.3;
  d = min(d, max(length(h.xz)-(0.32-h.y*0.34), max(-h.y, h.y-0.95))*0.8);
  d = min(d, sdCyl(h, 0.48+0.16*witch, 0.02));
  d = smin(d, sdCap(q, vec3(0.2,1.5,0), vec3(0.85*(1.0-2.0*witch), 1.9+0.2*sin(uTime*1.4+witch*2.0), 0.55), 0.07), 0.1);
  return d;
}
vec2 map(vec3 p){
  vec2 r = vec2(1e3, 1.0);
  p.x += 0.06*sin(p.y*9.0+uTime*7.0)*step(0.7,noise(vec2(floor(p.y*5.0), floor(uTime*6.0))));
  U(r, conjurer(p-vec3(-1.3,0.0,-4.0), 0.0), 1.0);
  U(r, conjurer(p-vec3(1.5,0.1,-4.3), 1.0), 2.0);
  U(r, p.y+1.2+0.4*fbm(p.xz*0.7+uTime*0.2), 3.0);
  return r;
}
vec3 sky(vec3 d){ float n = hash(floor(d.xy*260.0)+floor(d.z*260.0)+floor(uTime*16.0)*3.3); return vec3(0.07+0.22*n*(0.5+fbm(d.xy*3.0+uTime*0.2))); }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  float f = fuzz(p);
  alb = vec3(id<2.5 ? 0.05+0.85*f : 0.1+0.25*f);
  if(id<2.5){
    emit = vec3(0.35)*pow(1.0-abs(dot(n,rd)),2.0)*f;
    vec3 c = p - (id<1.5 ? vec3(-1.3,1.99,-4.0) : vec3(1.5,2.09,-4.3));
    if(c.z>0.12 && (length(vec2(abs(c.x)-0.09, c.y))<0.035 || (abs(c.y+0.11+0.02*sin(uTime*9.0))<0.018+0.015*abs(sin(uTime*8.0)) && abs(c.x)<0.11))){ alb = vec3(0.0); emit = vec3(0.0); }
  }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  vec2 g = floor(gl_FragCoord.xy/2.0);
  return col*(0.85+0.3*hash(g+floor(uTime*20.0)*13.7));
}`
});
