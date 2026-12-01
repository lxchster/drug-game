// Ketamine and psilocybin places.

/* A red desert in a sandstorm. uVar: 0 drifting dunes that scramble like a puzzle cube,
   1 a ledge over a precipice with a black-eyed tornado, 2 rolled along as a ball. */
addRealm('mars', {
  sound: 'storm', step: 'sand', spawn: [0, 5],
  ground: (x, z) => 0.25 * Math.sin(x * 0.21) * Math.sin(z * 0.17),
  blocked: (x, y, z) => Math.abs(x) > 24 || z > 16 || z < -11,
  spots: [{ id: 'eye', p: [0, 5, -48], r: 12, far: 90, label: 'Hold E to look into its black centre', hold: 3, say: ['It is swallowing the stars.', 'Do not panic.', 'I am a needle, pulled straight in.'], advance: true }],
  glsl: `
const vec3 SUN = vec3(0.6,0.35,0.3); const vec3 SUNC = vec3(1.15,0.65,0.38); const vec3 AMB = vec3(0.35,0.15,0.12);
const vec3 FOGC = vec3(0.38,0.13,0.07); const float FOGD = 0.018; const float FAR = 85.0; const float STEP = 0.7;
float dunes(vec2 x){ return 0.25*sin(x.x*0.21)*sin(x.y*0.17) + 0.05*noise(x*1.7) + smoothstep(25.0,50.0,length(x))*3.5*fbm(x*0.07); }
vec2 map(vec3 p){
  if(uVar<0.5 || uVar>1.5){
    // layers of the world twisting like a puzzle cube
    float step_ = floor(uTime*0.22); float ph = smoothstep(0.72,1.0,fract(uTime*0.22));
    float layer = floor((p.y+2.0)/2.6);
    if(layer>0.5 && uVar<0.5) p.xz = rot((hash(vec2(layer,step_))-0.5)*3.14*ph*sin(fract(uTime*0.22)*3.14159))*p.xz;
  }
  float g = dunes(p.xz);
  if(uVar>0.5 && uVar<1.5 && p.z < -12.5 + 1.5*fbm(vec2(p.x*0.4,0.0))) g = -30.0;
  vec2 r = vec2((p.y-g)*0.55, 1.0);
  if(uVar>0.5 && uVar<1.5) U(r, max(p.y+0.2, p.z+12.5-1.5*fbm(vec2(p.x*0.4,p.y*0.3))+max(0.0,-p.y)*0.25)*0.6 + 0.0*p.x, 2.0);
  if(uVar<0.5){
    // pieces of a body floating by
    for(int i=uZero;i<9;i++){ float f=float(i); vec3 o = vec3(sin(f*2.4+uTime*0.15)*5.0, 1.6+sin(f*1.3+uTime*0.4)*1.3, -4.0-mod(f*3.1+uTime*0.7, 22.0));
      vec3 q = p-o; if(length(q)>r.x+0.8) continue; q.xy = rot(uTime*0.3+f)*q.xy; q.yz = rot(f)*q.yz;
      U(r, sdRBox(q, vec3(0.16+0.1*hash(vec2(f,1.0))), 0.09), 3.0); }
  }
  return r;
}
vec3 sky(vec3 d){
  vec3 c = mix(vec3(0.75,0.28,0.1), vec3(0.06,0.012,0.025), clamp(d.y*1.7,0.0,1.0));
  c += vec3(starfield(d,70.0))*smoothstep(0.05,0.4,d.y);
  if(uVar>0.5 && uVar<1.5){
    // the vertical hurricane eye in the distance, dense with stars being drawn in
    vec2 q = vec2(d.x, d.y-0.1)*vec2(1.0,0.75); float r = length(q); float a = atan(q.y,q.x);
    if(d.z<0.0){ float sw = fbm(vec2(a*3.0 + 1.5/(r+0.12) + uTime*0.9, r*9.0));
      c = mix(c, vec3(0.9,0.4,0.2)*sw*1.3, smoothstep(0.55,0.1,r));
      c += vec3(1.0,0.9,0.8)*starfield(vec3(a*1.4+uTime*0.3+1.0/(r+0.1), r*3.0+uTime*0.15, 1.0), 14.0)*smoothstep(0.6,0.15,r);
      c = mix(c, vec3(0.0), smoothstep(0.12,0.075,r)); }
  }
  return c;
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<2.5){ alb = vec3(0.65,0.24,0.08)*(0.7+0.4*fbm(p.xz*0.8))+0.08*noise(vec2(p.x*3.0, p.z*17.0)); if(p.y<-0.8) alb = vec3(0.3,0.1,0.06)*(0.4+fbm(vec2(p.x,p.y*2.5))); }
  else { alb = vec3(0.75,0.5,0.4); emit = vec3(0.14,0.06,0.04); }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  float s = fbm(vec2(atan(rd.x,-rd.z)*5.0 - uTime*1.7, rd.y*14.0 + sin(rd.x*5.0+uTime)));
  return mix(col, vec3(0.78,0.42,0.24), smoothstep(0.45,0.85,s)*smoothstep(0.4,-0.05,rd.y)*clamp(t*0.06,0.0,0.75));
}`
});

/* Foggy rainbow mist, then head-first into water; the self splits into cubes. */
addRealm('underwater', {
  sound: 'underwater', move: 'float', spawn: [0, 3], height: 1.6,
  blocked: (x, y, z) => Math.hypot(x, z) > 11 || y < -3 || y > 6.5,
  ents: (t, c) => [0, 1, 2, 3].map(i => {
    if (i === 3) { const k = (t % 9) / 9, s = Math.max(0, 1 - k * 1.6); return [c.pos[0] + 6 * s, 1.6 + 2 * s, c.pos[2] - 1.2 - 9 * s, t]; }
    const a = t * 0.25 + i * 2.1; return [Math.cos(a) * 2.6, 1.5 + Math.sin(a * 1.3) * 0.9, -2 + Math.sin(a) * 2, t + i];
  }),
  spots: [],
  glsl: `
const vec3 SUN = vec3(0.1,1.0,0.2); const vec3 SUNC = vec3(0.35,0.75,0.85); const vec3 AMB = vec3(0.1,0.25,0.32);
const vec3 FOGC = vec3(0.01,0.12,0.2); const float FOGD = 0.055; const float FAR = 40.0; const float STEP = 0.75;
vec2 map(vec3 p){
  vec2 r = vec2(7.5 + 0.35*sin(p.x*1.1+uTime*1.4)*sin(p.z*0.9+uTime) - p.y, 1.0);
  U(r, p.y+4.5-1.2*fbm(p.xz*0.3), 2.0);
  for(int i=uZero;i<4;i++){ vec3 q = p-uE[i].xyz; if(length(q)>r.x+1.0) continue; q.xy = rot(uE[i].w*0.7)*q.xy; q.xz = rot(uE[i].w*0.43)*q.xz; U(r, sdRBox(q, vec3(0.38), 0.07), 3.0+float(i)); }
  return r;
}
vec3 sky(vec3 d){
  vec3 c = mix(vec3(0.005,0.05,0.1), vec3(0.08,0.45,0.55), clamp(d.y*0.8+0.4,0.0,1.0));
  // the surface above, seen upside down, with a rainbow mist
  c += pal(atan(d.x,d.z)*0.5+d.y+uTime*0.03)*0.18*pow(fbm(d.xz*3.0+d.y*2.0+uTime*0.1),2.0);
  return c;
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  float caus = pow(abs(sin(fbm(p.xz*1.3+vec2(uTime*0.25,-uTime*0.2))*15.0)), 7.0);
  if(id<1.5){ alb = vec3(0.1,0.45,0.55); emit = vec3(0.35,0.75,0.8)*caus; }
  else if(id<2.5){ alb = vec3(0.12,0.2,0.18); emit = vec3(0.1,0.3,0.3)*caus; }
  else { alb = pal(id*0.17)*0.7; emit = alb*0.35 + vec3(0.4)*pow(1.0-abs(dot(n,rd)),3.0); }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  for(int i=uZero;i<24;i++){ float f=float(i); float h=hash(vec2(f,3.0));
    vec3 o = vec3((h-0.5)*14.0, 7.0-mod(uTime*(0.5+h)+f*1.7, 11.0), (hash(vec2(f,8.0))-0.5)*14.0);
    float d = sqrt(halo(ro,rd,t,o)), R = 0.04+0.09*hash(vec2(f,5.0));
    col += vec3(0.7,0.95,1.0)*(line(d-R,0.012)*0.5); }
  float shaft = pow(max(0.0, noise(vec2(rd.x/(abs(rd.y)+0.3)*7.0+uTime*0.25, 0.5))),3.0)*smoothstep(-0.2,0.9,rd.y);
  return col+vec3(0.15,0.35,0.35)*shaft;
}`
});

/* An all-white space busy as a high street, full of relatives who have died. */
addRealm('crowd', {
  sound: 'crowd', step: 'stone', spawn: [0, 7],
  blocked: (x, y, z) => Math.abs(x) > 9 || z > 10 || z < -12,
  ents: t => {
    const out = [[-2.4, 0, -1.5, 0], [2.1, 0, -2.5, 0], [-0.6, 0, -5.5, 0], [3.4, 0, 1.2, 0]];
    for (let i = 4; i < 12; i++) { const dir = i % 2 ? 1 : -1; out.push([((t * (0.5 + (i % 3) * 0.2) * dir + i * 5.3 + 90) % 20) - 10, 0, -9 + (i - 4) * 2.3, dir * 1.5708]); }
    return out;
  },
  spots: [
    { id: 'rel0', ent: 0, r: 0.7, far: 4, label: 'Embrace them', say: ['Grandma. Your face is exactly right.', 'I did not get to say it before.'], sfx: 'swell' },
    { id: 'rel1', ent: 1, r: 0.7, far: 4, label: 'Embrace them', say: ['Grandad.', 'Warm. Completely real.'], sfx: 'swell' },
    { id: 'rel2', ent: 2, r: 0.7, far: 4, label: 'Meet them', say: ['A great-grandfather I never met.', 'I know him anyway.'], sfx: 'swell' },
    { id: 'rel3', ent: 3, r: 0.7, far: 4, label: 'Embrace them', say: ['Nan.', 'Something that has been tight for years lets go.'], sfx: 'swell' }
  ],
  glsl: `
const vec3 SUN = vec3(0.3,0.85,0.45); const vec3 SUNC = vec3(0.35); const vec3 AMB = vec3(0.7,0.7,0.73);
const vec3 FOGC = vec3(0.95,0.95,0.97); const float FOGD = 0.045; const float FAR = 40.0; const float STEP = 0.8;
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  for(int i=uZero;i<12;i++){
    vec3 q = p-uE[i].xyz;
    if(length(q.xz) > r.x+0.8) continue;
    vec3 to = uCamPos-uE[i].xyz; float a = i<4 ? atan(to.x,to.z) : uE[i].w;
    q.xz = rot(a)*q.xz;
    if(i>=4) q.y -= abs(sin(uTime*4.0+float(i)))*0.04;
    float d = person(q);
    if(i==0||i==3) d = min(d, max(length(q.xz)-0.2-0.2*clamp(1.0-q.y,0.0,1.0), max(0.3-q.y, q.y-1.0))*0.8);
    U(r, d, 10.0+float(i));
  }
  // a block falling out of nowhere
  float fall = fract(uK*1.05);
  if(uK>0.85) U(r, sdRBox(p-vec3(uCamPos.x, 3.0+(1.0-uK)*60.0, uCamPos.z-2.5), vec3(1.4), 0.1), 2.0);
  return r;
}
vec3 sky(vec3 d){ return FOGC; }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){ alb = vec3(0.88); vec2 g = abs(fract(p.xz*0.4)-0.5); alb -= 0.05*step(0.48,max(g.x,g.y)); }
  else if(id<2.5) alb = vec3(0.75);
  else {
    float f = id-10.0; int i = int(f+0.5); vec3 q = p-uE[i].xyz; vec3 to = uCamPos-uE[i].xyz; q.xz = rot(f<4.0?atan(to.x,to.z):uE[i].w)*q.xz;
    if(f<3.5){
      alb = q.y>1.54 ? mix(vec3(0.72,0.5,0.38), vec3(0.62,0.42,0.33), noise(q.xy*50.0)) : (q.y>0.85 ? pal(f*0.23+0.1)*0.42+0.08 : vec3(0.18,0.15,0.17));
      if((q.y>1.76 || (q.z<-0.02&&q.y>1.6))) alb = f>0.5&&f<2.5 ? vec3(0.5) : vec3(0.75,0.72,0.68);
      if(q.z>0.1){ if(length(vec2(abs(q.x)-0.055,q.y-1.71))<0.017) alb = vec3(0.05,0.03,0.02);
        if(abs(q.y-1.62-q.x*q.x*4.0)<0.008 && abs(q.x)<0.055) alb = vec3(0.3,0.08,0.07);
        if(abs(q.y-1.75)<0.006 && abs(abs(q.x)-0.055)<0.035) alb = vec3(0.35,0.3,0.28); }
      emit = alb*0.12 + vec3(0.18,0.12,0.04);
    } else alb = vec3(0.62,0.63,0.68);
  }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){ return col; }`
});

/* A moonlit snow field, invisible stairs into the sky, and a blossom tree on a hill.
   uVar 1: the snowy deck beside a house, with icicles. */
addRealm('snow', {
  sound: 'night', step: 'snow', spawn: [0, 4],
  // the stairs only exist under your feet
  ground: (x, z) => {
    const hill = 3.2 * Math.exp(-((x + 9) ** 2 + (z + 24) ** 2) / 70);
    if (Math.abs(x - 3) < 1.3 && z < -2 && z > -12) return Math.max(hill, Math.floor((-2 - z) / 0.7) * 0.34);
    if (Math.abs(x - 3) < 1.5 && z <= -12 && z > -14) return 4.76;
    return hill;
  },
  blocked: (x, y, z) => Math.abs(x) > 22 || z > 10 || z < -34,
  spots: [
    { id: 'tree', p: [-9, 4.4, -24], r: 2, far: 8, label: 'Lie down under the blossom', say: ['Snow, and not cold at all.', 'White flowers all around, lit by the moon.', 'I am laughing. My chest is warm.'], lie: true, advance: true },
    { id: 'icicle', p: [4.2, 1.9, -3.3], r: 0.7, far: 3.5, label: 'Snap off an icicle', say: ['A wand.', 'Obviously a wand.', 'I shall build an icicle castle.'], sfx: 'crunch', onlyVar: 1 }
  ],
  glsl: `
const vec3 SUN = vec3(-0.4,0.55,-0.6); const vec3 SUNC = vec3(0.5,0.62,0.9); const vec3 AMB = vec3(0.17,0.22,0.38);
const vec3 FOGC = vec3(0.035,0.055,0.13); const float FOGD = 0.012; const float FAR = 75.0; const float STEP = 0.7;
float hill(vec2 x){ return 3.2*exp(-(pow(x.x+9.0,2.0)+pow(x.y+24.0,2.0))/70.0); }
vec2 map(vec3 p){
  vec2 r = vec2((p.y - hill(p.xz) - 0.045*fbm(p.xz*1.3))*0.8, 1.0);
  vec3 q = p-vec3(-9.0,3.2,-24.0);
  if(length(q-vec3(0,2,0))<r.x+4.5){
    float trunk = sdCap(q, vec3(0), vec3(0.2,2.2,0), 0.27);
    trunk = min(trunk, sdCap(q, vec3(0.1,1.5,0), vec3(-1.4,2.9,0.5), 0.12));
    trunk = min(trunk, sdCap(q, vec3(0.2,2.0,0), vec3(1.5,3.1,-0.4), 0.12));
    U(r, trunk, 2.0);
    float crown = 1e3;
    for(int i=uZero;i<7;i++){ float f=float(i); vec3 o = vec3(sin(f*2.5)*1.6, 3.2+cos(f*1.7)*0.55, cos(f*3.1)*1.1); crown = min(crown, length(q-o)-0.75); }
    crown += 0.22*sin(q.x*9.0+uTime*0.4)*sin(q.y*10.0)*sin(q.z*8.0);
    U(r, crown*0.55, 3.0);
  } else U(r, length(q-vec3(0,2,0))-4.0, 2.0);
  // the weekend house
  vec3 h = p-vec3(12.0,0.0,-22.0);
  float house = sdBox(h-vec3(0,1.5,0), vec3(2.6,1.5,2.0));
  house = min(house, max(max(abs(h.x)*0.65+h.y-4.8+1.6*0.0, 3.0-h.y), abs(h.z)-2.3)*0.75);
  U(r, house, 4.0);
  if(uVar>0.5){
    U(r, sdBox(p-vec3(4.8,1.4,-4.4), vec3(1.8,1.4,0.9)), 4.0);
    U(r, sdBox(p-vec3(4.8,2.75,-3.35), vec3(1.9,0.07,0.25)), 6.0);
    for(int i=uZero;i<9;i++){ float f=float(i); float len = 0.25+0.35*hash(vec2(f,1.0));
      vec3 c = p-vec3(3.3+f*0.36, 2.7, -3.15); U(r, sdCap(c, vec3(0), vec3(0,-len,0), 0.045*clamp(1.0+c.y/len,0.05,1.0))*0.8, 5.0); }
  }
  // the stairs: only faintly there
  if(uVar<0.5 && p.x>1.4 && p.x<4.6 && p.z<-1.5 && p.z>-14.5){
    float k = clamp(floor((-2.0-p.z)/0.7), 0.0, 13.0);
    vec3 s = vec3(p.x-3.0, p.y-(k*0.34-0.02), p.z-(-2.0-(k+0.5)*0.7));
    float d = sdBox(s, vec3(1.2,0.015,0.3));
    if(k>0.5) U(r, d*0.5, 7.0);
  }
  return r;
}
vec3 sky(vec3 d){
  vec3 c = mix(vec3(0.07,0.12,0.26), vec3(0.004,0.008,0.04), clamp(d.y*1.5,0.0,1.0)) + vec3(starfield(d,85.0))*step(0.02,d.y);
  float m = length(d-normalize(SUN));
  c += vec3(0.95,0.96,1.0)*(smoothstep(0.07,0.063,m)*(0.8+0.3*fbm(d.xy*40.0))) + vec3(0.3,0.4,0.65)*exp(-m*6.0);
  return c;
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){ alb = vec3(0.75,0.8,0.92); emit = vec3(0.7,0.8,1.0)*step(0.985,noise(p.xz*28.0))*0.5;
    // small white flowers on the hill
    if(hill(p.xz)>0.5 && step(0.82,hash(floor(p.xz*4.0)))>0.5 && length(fract(p.xz*4.0)-0.5)<0.22) emit += vec3(0.45,0.45,0.4); }
  else if(id<2.5) alb = vec3(0.12,0.06,0.05);
  else if(id<3.5){ alb = mix(vec3(0.95,0.55,0.72), vec3(1.0,0.9,0.94), noise(p.xy*7.0+p.zz*5.0)); emit = alb*0.2; }
  else if(id<4.5){ alb = vec3(0.15,0.1,0.09); if(abs(p.y-1.5)<0.5 && fract(p.x*0.55)<0.4 && n.z>0.7) emit = vec3(1.0,0.65,0.22); if(n.y>0.3) alb = vec3(0.7,0.75,0.85); }
  else if(id<5.5){ alb = vec3(0.5,0.75,0.9); emit = vec3(0.15,0.3,0.45)+vec3(0.7)*pow(1.0-abs(dot(n,rd)),3.0); }
  else if(id<6.5) alb = vec3(0.13,0.08,0.05);
  else { alb = vec3(0.1); emit = vec3(0.25,0.35,0.55)*(0.35+0.25*sin(uTime*2.0+p.z*3.0)); }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  vec3 petals = vec3(-9.0,5.0,-24.0);
  for(int i=uZero;i<14;i++){ float f=float(i); vec3 o = petals + vec3(sin(f*2.1+uTime*0.3)*3.0, 1.0-mod(uTime*0.25+f*0.4,4.5), cos(f*1.4+uTime*0.2)*2.5);
    col += vec3(1.0,0.7,0.82)*0.00025/(halo(ro,rd,t,o)+0.0006); }
  return col;
}`
});

/* A golden hall: giant drummers, a feast table whose grain moves, a bearded host. */
addRealm('goldhall', {
  sound: 'drums', step: 'stone', spawn: [0, 6], pitch: 0.02,
  blocked: (x, y, z) => Math.abs(x) > 5.3 || z < -11 || (Math.abs(x) < 1.7 && z < 3.4 && z > -7.6),
  spots: [
    { id: 'host', p: [0, 3.1, -9.8], r: 1.8, far: 14, label: 'Hold E to kneel before him', hold: 2.5, say: ['Welcome. He says it without moving his mouth.', 'His beard is fire.', 'He touches my forehead. The room is glowing.'], sfx: 'swell', advance: true },
    { id: 'feast', p: [0, 1.2, -1], r: 1.5, far: 5, label: 'Watch the grain of the table', say: ['It is moving, slowly, like water.'] },
    { id: 'drum', p: [-6.4, 2.8, -3], r: 2, far: 12, label: 'Listen to the drums', say: ['Each drummer is taller than a house.'], sfx: 'thud' }
  ],
  glsl: `
const vec3 SUN = vec3(0.2,0.75,0.6); const vec3 SUNC = vec3(0.75,0.55,0.25); const vec3 AMB = vec3(0.34,0.22,0.08);
const vec3 FOGC = vec3(0.2,0.1,0.01); const float FOGD = 0.022; const float FAR = 50.0; const float STEP = 0.75;
float beat_(){ return pow(abs(sin(uTime*3.4)), 8.0); }
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  U(r, min(9.0-abs(p.x), p.z+13.0), 2.0);
  U(r, 8.5-p.y-0.7*cos(p.x*0.35), 2.0);
  vec3 c = p; c.z = mod(c.z+2.5,5.0)-2.5; c.x = abs(c.x)-7.6;
  U(r, length(c.xz)-0.55-0.07*abs(sin(atan(c.z,c.x)*8.0)), 3.0);
  U(r, sdRBox(p-vec3(0,1.0,-2.1), vec3(1.3,0.09,5.2), 0.03), 4.0);
  vec3 l = p-vec3(0,0.5,-2.1); l.x = abs(l.x)-1.05; l.z = abs(l.z)-4.8; U(r, sdBox(l, vec3(0.14,0.5,0.14)), 4.0);
  vec3 g = p-vec3(0,1.18,-2.1); float k = floor(g.z/0.9+0.5); g.z -= clamp(k,-5.0,5.0)*0.9; g.x = abs(g.x)-0.65;
  float cup = max(length(g.xz)-0.12-g.y*0.25, abs(g.y)-0.16);
  float dish = length(vec3(g.x+0.45,g.y+0.02,g.z))-0.2;
  U(r, min(cup,dish)*0.8, 5.0);
  // the drummers
  vec3 d = p; d.x = abs(d.x)-6.5; d.z = mod(d.z+4.0,7.0)-3.5+0.0;
  if(p.z<4.0 && p.z>-10.0){
    float body = person(vec3(d.z, d.y, -d.x)/2.1)*2.1;
    float drum = max(length(vec2(d.x+1.0, d.z))-0.75, abs(d.y-1.15)-0.7);
    float side = d.z>0.0?1.0:-1.0;
    float swing = abs(sin(uTime*3.4+side*1.57));
    float arm = sdCap(vec3(d.x,d.y,abs(d.z)), vec3(-0.2,2.9,0.6), vec3(-1.0,1.95+1.1*swing,0.45), 0.13);
    U(r, min(body,arm)*0.8, 6.0); U(r, drum, 7.0);
  }
  // the host
  vec3 h = p-vec3(0,0,-9.9);
  if(length(h-vec3(0,3,0))<r.x+3.5){
    float seat = sdRBox(h-vec3(0,2.4,-0.7), vec3(1.5,2.4,0.2), 0.1);
    U(r, seat, 4.0);
    float body = sdEll(h-vec3(0,1.9,-0.1), vec3(1.2,1.5,0.7));
    body = smin(body, sdCap(vec3(abs(h.x),h.yz), vec3(0.9,2.6,0), vec3(1.55,1.35,0.7), 0.25), 0.2);
    U(r, body, 8.0);
    U(r, length(h-vec3(0,3.75,0.05))-0.62, 9.0);
    float beard = sdEll(h-vec3(0,3.0,0.45), vec3(0.78,1.05,0.42)) + 0.07*sin(h.x*19.0)*sin(h.y*9.0-uTime*2.0);
    beard = smin(beard, sdEll(h-vec3(0,4.1,-0.2), vec3(0.8,0.55,0.55)), 0.2);
    U(r, beard*0.7, 10.0);
  }
  return r;
}
vec3 sky(vec3 d){ return FOGC; }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){ vec2 g = abs(fract(p.xz*0.5)-0.5); alb = vec3(0.45,0.28,0.05)*(0.7+0.4*fbm(p.xz*1.5)); alb *= 0.75+0.25*step(max(g.x,g.y),0.47); }
  else if(id<2.5){ alb = vec3(0.55,0.35,0.06); float o = line(sin(p.z*3.0+sin(p.y*4.0))*sin(p.y*3.0), 0.12); emit = vec3(0.5,0.3,0.03)*o*0.6; }
  else if(id<3.5){ alb = vec3(0.75,0.5,0.12); }
  else if(id<4.5){ float g = fbm(vec2(p.x*3.0+sin(p.z*1.3+uTime*0.6)*0.8, p.z*0.7+fbm(vec2(p.x*2.0,uTime*0.12))*2.5));
    alb = mix(vec3(0.22,0.08,0.02), vec3(0.65,0.35,0.08), 0.5+0.5*sin(g*28.0)); emit = alb*0.12; }
  else if(id<5.5){ alb = vec3(0.9,0.65,0.15); emit = vec3(0.35,0.22,0.03)+vec3(0.6)*pow(1.0-abs(dot(n,rd)),4.0); }
  else if(id<6.5){ alb = vec3(0.32,0.18,0.07); emit = vec3(0.1,0.05,0.0); }
  else if(id<7.5){ alb = vec3(0.45,0.1,0.04); if(n.y>0.6){ alb = vec3(0.85,0.7,0.45); emit = vec3(0.6,0.4,0.1)*beat_(); } emit += vec3(0.5,0.3,0.05)*step(0.62,abs(p.y-1.15)); }
  else if(id<8.5){ alb = vec3(0.3,0.05,0.04); emit = vec3(0.35,0.2,0.02)*line(sin(p.x*9.0)*sin(p.y*9.0),0.1)*0.5; }
  else if(id<9.5){ alb = vec3(0.7,0.45,0.28); vec2 e = vec2(abs(p.x)-0.22, p.y-3.85); if(p.z>-9.5){ if(length(e*vec2(1.0,1.6))<0.1){ alb = vec3(0.05); emit = vec3(0.9,0.55,0.1)*smoothstep(0.04,0.0,length(e)); } } }
  else { float f = fbm(vec2(p.x*9.0, p.y*2.5-uTime*0.9)); alb = mix(vec3(0.65,0.08,0.0), vec3(1.0,0.5,0.03), f); emit = alb*0.45; }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  for(int i=uZero;i<12;i++){ float f=float(i); vec3 o = vec3((mod(f,2.0)*2.0-1.0)*4.2, 4.6+0.2*sin(uTime+f), 6.0-floor(f/2.0)*3.2);
    col += vec3(1.0,0.65,0.2)*0.006*(0.8+0.2*noise(vec2(uTime*8.0,f)))/(halo(ro,rd,t,o)+0.03); }
  return col;
}`
});

/* The carpet tiles split open onto a beach: Technicolor waves, a sun, a road. */
addRealm('beach', {
  sound: 'beach', step: 'sand', spawn: [0, 8],
  blocked: (x, y, z) => Math.abs(x) > 30 || z > 14 || z < -60,
  spots: [
    { id: 'board', p: [-3.5, 0.5, 0.5], r: 0.9, far: 4, label: 'Take the surfboard out', say: ['Up! First try!', 'Waves in colours that do not exist.', 'Straight toward the sun.'], ride: 'surf', sfx: 'water' },
    { id: 'car', p: [7, 0.9, 6], r: 1.7, far: 7, label: 'Get in the sports car', say: ['Engine on. A rival pulls alongside.', 'The road along the beach never ends.'], ride: 'drive', sfx: 'swell' },
    { id: 'barbecue', p: [-8, 1.0, 6], r: 1.1, far: 5, label: 'Join the barbecue', say: ['Someone I love puts their arms round me.', 'Pure, plain joy.'], sfx: 'swell' }
  ],
  ents: t => [[-9.3, 0, 5.2, 1.2], [-7.1, 0, 4.6, -0.6]],
  glsl: `
const vec3 SUN = vec3(0.0,0.2,-1.0); const vec3 SUNC = vec3(1.25,1.0,0.65); const vec3 AMB = vec3(0.45,0.55,0.75);
const vec3 FOGC = vec3(1.0,0.82,0.6); const float FOGD = 0.006; const float FAR = 90.0; const float STEP = 0.65;
float sea(vec2 x){
  float swell = sin(x.y*0.55+uTime*1.8+sin(x.x*0.12)*2.0);
  return -0.35 + smoothstep(2.0,-8.0,x.y)*(0.25*swell + pow(max(0.0,sin(x.y*0.17+uTime*0.85+x.x*0.03)),6.0)*2.2*smoothstep(-6.0,-22.0,x.y)) + 0.03*noise(x*3.0+uTime);
}
vec2 map(vec3 p){
  float sand = 0.06*fbm(p.xz*0.6) - smoothstep(3.0,-5.0,p.z)*1.2;
  vec2 r = vec2((p.y-sand)*0.6, 1.0);
  U(r, (p.y-sea(p.xz))*0.45, 2.0);
  vec3 b = p-vec3(-3.5,0.45,0.5); b.xy = rot(0.1)*b.xy; U(r, sdEll(b, vec3(0.42,0.07,1.35)), 3.0);
  vec3 c = p-vec3(7.0,0.0,6.0);
  float car = sdRBox(c-vec3(0,0.62,0), vec3(2.1,0.32,0.95), 0.25);
  car = smin(car, sdRBox(c-vec3(-0.2,1.05,0), vec3(0.95,0.3,0.82), 0.28), 0.15);
  vec3 w = vec3(abs(c.x)-1.35, c.y-0.36, abs(c.z)-0.95);
  U(r, car, 4.0); U(r, sdCyl(w.xzy, 0.36, 0.14), 5.0);
  vec3 q = p-vec3(-8.0,0.0,6.0);
  U(r, min(sdRBox(q-vec3(0,0.9,0), vec3(0.7,0.22,0.4), 0.1), sdBox(vec3(abs(q.x)-0.55,q.y-0.35,q.z), vec3(0.04,0.35,0.3))), 5.0);
  for(int i=uZero;i<2;i++){ vec3 m = p-uE[i].xyz; if(length(m.xz)>r.x+0.8) continue; m.xz = rot(uE[i].w)*m.xz; U(r, person(m), 6.0+float(i)); }
  // palms
  vec3 t = p; t.x = mod(t.x+6.5,13.0)-6.5; t.z -= 11.5;
  float lean = t.y*t.y*0.025;
  U(r, sdCap(t-vec3(lean,0,0), vec3(0), vec3(0,4.2,0), 0.17)*0.8, 8.0);
  vec3 l = t-vec3(0.45,4.25,0); float a = atan(l.z,l.x); float fr = length(l.xz);
  U(r, max(abs(l.y+fr*fr*0.18-0.05*sin(uTime+a*3.0)*fr)-0.035, fr-1.9*(0.45+0.55*abs(sin(a*3.0))))*0.6, 9.0);
  return r;
}
vec3 sky(vec3 d){
  vec3 c = mix(vec3(1.0,0.68,0.42), vec3(0.08,0.4,0.95), clamp(d.y*2.2,0.0,1.0));
  float s = length(d-normalize(SUN)); c += vec3(1.0,0.9,0.55)*(smoothstep(0.1,0.085,s)*2.0+exp(-s*4.0)*0.7);
  if(uVar>0.5){ float m = length(d-normalize(vec3(0.55,0.55,-0.6))); c = mix(c, vec3(0.9,0.93,1.0)*(0.75+0.35*fbm(d.xy*17.0)), smoothstep(0.22,0.21,m)); }
  return c;
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){ alb = vec3(0.85,0.66,0.38)*(0.85+0.25*noise(p.xz*7.0)); if(p.z>9.0 && p.z<10.6) alb = abs(p.z-9.8)<0.06 && fract(p.x*0.4)<0.5 ? vec3(0.9,0.8,0.2) : vec3(0.12); }
  else if(id<2.5){ float f = smoothstep(-2.0,1.5,p.y); alb = mix(vec3(0.01,0.22,0.5), pal(p.x*0.025+p.z*0.012+uTime*0.07)*0.65, 0.35+0.4*f);
    emit = sky(reflect(rd,n))*0.28 + vec3(0.9)*smoothstep(0.55,0.9,noise(p.xz*2.5+uTime*0.7))*(smoothstep(0.35,1.2,p.y)+smoothstep(1.2,0.0,abs(p.z+0.5))); }
  else if(id<3.5){ alb = abs(p.x+3.5)<0.05 ? vec3(1.0,0.95,0.8) : vec3(0.95,0.2,0.08); emit = alb*0.1; }
  else if(id<4.5){ alb = vec3(0.85,0.02,0.04); if(p.y>1.0 && abs(n.y)<0.7) alb = vec3(0.05,0.1,0.15); emit = vec3(0.6)*pow(1.0-abs(dot(n,rd)),4.0); }
  else if(id<5.5) alb = vec3(0.04);
  else if(id<7.5){ int i = int(id-5.5); vec3 m = p-uE[i].xyz; alb = m.y>1.54?vec3(0.65,0.42,0.3):(m.y>0.9?pal(id*0.31)*0.7:vec3(0.1,0.15,0.35)); if(m.y>1.76) alb = vec3(0.15,0.07,0.03); }
  else if(id<8.5) alb = vec3(0.32,0.18,0.08)*(0.6+0.8*step(0.5,fract(p.y*5.0)));
  else { alb = vec3(0.03,0.4,0.1); emit = alb*0.2; }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  vec3 g = vec3(-8.0,1.2,6.0); return col + vec3(1.0,0.35,0.05)*0.004/(halo(ro,rd,t,g)+0.02);
}`
});

/* A grid of green lines spanning a void. */
addRealm('greengrid', {
  sound: 'void', move: 'float', spawn: [0, 2], height: 1.6,
  blocked: (x, y) => y < 0 || y > 7,
  spots: [{ id: 'self', p: [0, 2.2, -5], r: 1.4, far: 14, label: 'Hold E to listen to the one underneath', hold: 3, say: ['There are several levels of me.', 'One is judging the others.', 'This is a game. I am playing it.'], sfx: 'swell' }],
  glsl: `
const vec3 SUN = vec3(0.0,1.0,0.3); const vec3 SUNC = vec3(0.1); const vec3 AMB = vec3(0.15);
const vec3 FOGC = vec3(0.0,0.008,0.003); const float FOGD = 0.03; const float FAR = 40.0; const float STEP = 0.7;
vec2 map(vec3 p){
  vec3 q = p; q.y += 0.25*sin(p.x*0.4+uTime*0.7)*sin(p.z*0.35+uTime*0.5);
  float floor_ = q.y+0.4, ceil_ = 8.5-q.y;
  vec2 r = vec2(min(floor_, ceil_)*0.8, 1.0);
  // the presence that speaks from underneath
  vec3 o = p-vec3(0,2.2,-5.0);
  float knot = length(vec2(length(o.xy)-0.6-0.1*sin(uTime), o.z+0.2*sin(atan(o.y,o.x)*3.0+uTime*1.6)))-0.025;
  U(r, knot*0.7, 2.0);
  return r;
}
vec3 sky(vec3 d){ return FOGC; }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  alb = vec3(0.0);
  if(id<1.5){ vec2 g = abs(fract(p.xz*0.55 + 0.1*sin(p.zx*0.5+uTime*0.4))-0.5); float l = smoothstep(0.455,0.495,max(g.x,g.y));
    float wave = 0.65+0.7*pow(0.5+0.5*sin(length(p.xz)*1.4-uTime*2.4),5.0);
    emit = vec3(0.12,1.0,0.32)*l*wave*(1.0+uBeat*0.5); }
  else emit = vec3(0.6,1.4,0.7);
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  for(int i=uZero;i<7;i++){ float f=float(i); vec2 at = vec2(sin(f*2.3)*9.0, cos(f*1.7)*9.0-3.0);
    vec2 d2 = vec2(0.0); float tl = clamp(dot(vec3(at.x,0,at.y)-ro, rd)/max(0.001,1.0), 0.0, t);
    vec3 pp = ro+rd*tl; col += vec3(0.08,0.8,0.25)*0.002/(dot(pp.xz-at,pp.xz-at)+0.01); }
  return col;
}`
});
