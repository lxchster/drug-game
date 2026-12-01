// Real-world places the reports go to, seen the way the writer saw them.

/* A cliff top at dusk over a swaying sea: purple, green and gold, then moonlight. */
addRealm('clifftop', {
  sound: 'beach', step: 'grass', spawn: [1, -3.4], pitch: -0.2,
  blocked: (x, y, z) => Math.abs(x) > 15 || z > 12 || z < -5.2,
  spots: [
    { id: 'swell', p: [3, -2, -22], r: 7, far: 80, label: 'Watch the moon on the swell', say: ['The light rides each trough.', 'As if all of it were made for my eyes.', 'Another step up.'], sfx: 'swell' },
    { id: 'friend', p: [-2.6, 1.0, -2.6], r: 0.8, far: 4, label: 'Sit and talk', say: ['We talk about what any of it is for.', 'There are things I want to change.'], sfx: 'swell', advance: true }
  ],
  ents: () => [[-2.6, 0, -2.6, 0.5]],
  glsl: `
const vec3 SUN = vec3(0.25,0.28,-0.9); const vec3 SUNC = vec3(0.75,0.65,0.45); const vec3 AMB = vec3(0.2,0.15,0.35);
const vec3 FOGC = vec3(0.18,0.28,0.24); const float FOGD = 0.006; const float FAR = 100.0; const float STEP = 0.6;
vec2 map(vec3 p){
  float edge = -6.0 + 1.6*fbm(vec2(p.x*0.35,1.0));
  float land = p.y - 0.12*fbm(p.xz*0.8);
  float cliff = max(land, edge-p.z - max(0.0,-p.y)*0.25 - 0.6*fbm(vec2(p.x,p.y)*0.8));
  vec2 r = vec2(cliff*0.6, 1.0);
  float wave = 0.28*sin(p.x*0.23+uTime*0.8)*sin(p.z*0.31+uTime*0.6) + 0.07*noise(p.xz*1.4+uTime*0.5);
  U(r, (p.y+9.0-wave)*0.8, 2.0);
  vec3 b = p-vec3(-9.0,-8.6+0.2*sin(uTime*0.8),-20.0); b.xy = rot(0.05*sin(uTime*0.7))*b.xy;
  float hull = max(sdEll(b, vec3(3.0,1.0,1.1)), b.y-0.25);
  hull = min(hull, sdRBox(b-vec3(-0.4,0.75,0), vec3(0.8,0.55,0.6), 0.1));
  U(r, min(hull, sdCap(b, vec3(0.9,0.2,0), vec3(0.9,3.2,0), 0.05)), 3.0);
  // the village behind
  vec3 h = p-vec3(0,0,16.0); h.x = mod(h.x+4.0,8.0)-4.0;
  U(r, min(sdBox(h-vec3(0,1.0,0), vec3(1.4,1.0,1.0)), max(max(abs(h.x)*0.7+h.y-3.1, 2.0-h.y), abs(h.z)-1.1)*0.75), 4.0);
  vec3 m = p-uE[0].xyz;
  if(length(m)<r.x+1.5){ m.y += 0.55; m.xz = rot(uE[0].w)*m.xz; U(r, max(person(m), 0.58-m.y*1.0-0.0), 5.0); }
  vec3 g = p-vec3(0,0,0); vec2 id = floor(g.xz*1.7); vec2 f = fract(g.xz*1.7)-0.5;
  if(p.y<0.6 && p.z>edge+0.5) U(r, max(sdCap(vec3(f.x,p.y,f.y), vec3(0), vec3(0.12*sin(uTime*1.3+id.x),0.14+0.2*hash(id),0), 0.012)*0.55, 0.02-0.0)*1.0, 6.0);
  return r;
}
vec3 sky(vec3 d){
  float y = d.y;
  vec3 c = mix(vec3(1.0,0.66,0.1), vec3(0.2,0.6,0.28), smoothstep(0.0,0.17,y));
  c = mix(c, vec3(0.28,0.05,0.48), smoothstep(0.12,0.45,y));
  c = mix(c, vec3(0.04,0.01,0.12), smoothstep(0.4,0.9,y));
  c += vec3(0.5,0.2,0.5)*pow(fbm(vec2(d.x*3.0+uTime*0.012, y*17.0)),3.0);
  c += vec3(starfield(d,80.0))*smoothstep(0.25,0.5,y);
  float m = length(d-normalize(SUN)); c += vec3(1.0,0.95,0.78)*(smoothstep(0.052,0.046,m)*1.4+exp(-m*8.0)*0.45);
  return c;
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){ alb = n.y>0.7 ? vec3(0.06,0.18,0.06)*(0.6+fbm(p.xz*3.0)) : vec3(0.12,0.08,0.1)*(0.5+fbm(vec2(p.x+p.z,p.y*3.0))); }
  else if(id<2.5){ alb = vec3(0.01,0.05,0.09); vec3 rr = reflect(rd,n); rr.y = abs(rr.y); emit = sky(rr)*0.4;
    float path = exp(-abs(p.x/(-p.z+1.0)-SUN.x/(-SUN.z))*9.0);
    emit += vec3(1.0,0.85,0.45)*path*smoothstep(0.55,0.95,noise(vec2(p.x*1.2, p.z*2.2+uTime*1.1)))*1.3; }
  else if(id<3.5){ alb = vec3(0.1,0.08,0.09); if(abs(p.y+7.85)<0.2) emit = vec3(0.9,0.6,0.2)*step(0.6,fract(p.x*1.4)); }
  else if(id<4.5){ alb = vec3(0.12,0.08,0.12); if(abs(p.y-1.0)<0.35 && fract(p.x*0.7)<0.3) emit = vec3(1.0,0.6,0.2); }
  else if(id<5.5){ alb = vec3(0.14,0.1,0.12); emit = vec3(0.06,0.04,0.02); }
  else { alb = vec3(0.1,0.3,0.1); emit = alb*0.2; }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){ return col; }`
});

/* The tiny cluttered wheelhouse: candles, a watery LED, three seats, one of them the dog's. */
addRealm('wheelhouse', {
  sound: 'cabin', step: 'wood', spawn: [0, 0.45], eye: 1.25, pitch: -0.18,
  blocked: (x, y, z) => Math.abs(x) > 0.55 || z > 0.75 || z < -0.35,
  spots: [
    { id: 'dog', p: [0.62, 0.78, -0.7], r: 0.28, far: 2.4, label: 'Pat the dog', say: ['The dog allows it.', 'Its seat. I am the guest.'], sfx: 'paper' },
    { id: 'candle', p: [-0.55, 0.98, -0.8], r: 0.2, far: 2.4, label: 'Watch the candle', say: ['The whole cabin is breathing with the flame.', 'We sway together, the boat and me.'] },
    { id: 'door', p: [0, 1.1, 1.0], r: 0.5, far: 2.5, label: 'Step out into the night', say: ['Wind. The moon.'], advance: true }
  ],
  glsl: `
const vec3 SUN = vec3(-0.4,0.8,0.4); const vec3 SUNC = vec3(0.28,0.45,0.65); const vec3 AMB = vec3(0.2,0.15,0.13);
const vec3 FOGC = vec3(0.02); const float FOGD = 0.03; const float FAR = 9.0; const float STEP = 0.75;
vec2 map(vec3 p){
  float roll = 0.05*sin(uTime*0.75);
  p.xy = rot(roll*smoothstep(0.0,1.5,p.y))*p.xy;
  vec2 r = vec2(-sdRBox(p-vec3(0,1.0,0), vec3(1.05,1.02,1.15), 0.12), 1.0);
  r.x = max(r.x, -1.0);
  U(r, sdRBox(p-vec3(0,0.62,-0.95), vec3(1.0,0.07,0.28), 0.03), 2.0);
  vec3 d = p-vec3(0.62,0.5,-0.68);
  U(r, sdRBox(d-vec3(0,-0.2,0), vec3(0.26,0.07,0.26), 0.05), 3.0);
  float dog = sdEll(d-vec3(0,0.02,0), vec3(0.2,0.16,0.19));
  vec3 h = d-vec3(-0.14,0.2,0.13);
  dog = smin(dog, length(h)-0.11, 0.07);
  dog = smin(dog, sdEll(h-vec3(-0.05,-0.03,0.09), vec3(0.055,0.05,0.09)), 0.04);
  vec3 e = vec3(abs(h.x)-0.085, h.y-0.04, h.z); dog = smin(dog, sdEll(e, vec3(0.035,0.085,0.05)), 0.02);
  U(r, dog, 4.0);
  vec3 s = p; s.x = abs(s.x)-0.72; U(r, sdRBox(s-vec3(0,0.28,0.25), vec3(0.24,0.08,0.28), 0.05), 3.0);
  vec3 c = p-vec3(-0.55,0.76,-0.82);
  U(r, sdCyl(c, 0.035, 0.09), 5.0);
  U(r, sdEll(c-vec3(0.004*sin(uTime*13.0),0.15,0), vec3(0.018,0.05,0.018)), 6.0);
  // tools and instruments on every surface
  for(int i=uZero;i<12;i++){ float f=float(i); vec3 o = vec3(-0.9+mod(f,6.0)*0.36, i<6 ? 0.76 : 1.55, -1.04+0.05*hash(vec2(f,1.0)));
    vec3 q = p-o; if(length(q)>r.x+0.3) continue; q.xy = rot(hash(vec2(f,7.0))*2.0-1.0)*q.xy;
    float tool = mod(f,3.0)<0.5 ? sdCyl(q,0.05,0.07) : (mod(f,3.0)<1.5 ? sdCap(q,vec3(-0.09,0,0),vec3(0.09,0.03,0),0.018) : sdRBox(q,vec3(0.07,0.06,0.04),0.012));
    U(r, tool, 7.0+f*0.05); }
  U(r, sdRBox(p-vec3(0,1.38,-1.05), vec3(0.98,0.025,0.1), 0.01), 2.0);
  U(r, sdBox(p-vec3(0,1.99,-0.1), vec3(0.12,0.02,0.08)), 8.0);
  return r;
}
vec3 sky(vec3 d){ return FOGC; }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){ alb = vec3(0.3,0.17,0.08)*(0.7+0.5*noise(vec2((p.x+p.z)*4.0,p.y*30.0)));
    vec2 w = vec2(p.x, p.y-1.12); if(p.z<-0.95 && abs(abs(w.x)-0.42)<0.34 && abs(w.y)<0.17){ alb = vec3(0.0); float m = length(w-vec2(0.4,0.05));
      emit = vec3(0.02,0.05,0.12) + vec3(0.9,0.92,0.8)*smoothstep(0.045,0.038,m) + vec3(0.5,0.6,0.7)*smoothstep(0.7,0.95,noise(vec2(w.x*14.0,w.y*45.0+uTime*1.5)))*step(w.y,-0.03)*0.6; } }
  else if(id<2.5) alb = vec3(0.22,0.12,0.05);
  else if(id<3.5) alb = vec3(0.1,0.14,0.2);
  else if(id<4.5){ alb = vec3(0.38,0.22,0.1)*(0.75+0.5*noise(p.xy*60.0)); vec3 h = p-vec3(0.48,0.7,-0.55);
    if(length(vec2(abs(h.x)-0.04,h.y-0.015))<0.016 && h.z>0.04) alb = vec3(0.01); if(length(h-vec3(-0.05,-0.025,0.17))<0.027) alb = vec3(0.02); }
  else if(id<5.5) alb = vec3(0.85,0.8,0.65);
  else if(id<6.5){ alb = vec3(0.0); emit = vec3(2.0,1.2,0.35); }
  else if(id<7.9){ alb = pal(fract(id*3.7))*0.28+0.14; }
  else { alb = vec3(0.1); emit = vec3(0.5,0.75,1.0); }
  // candle light on everything
  vec3 L = vec3(-0.55,0.95,-0.75)-p; float d = length(L);
  emit += alb*vec3(1.0,0.55,0.2)*max(dot(n,L/d),0.0)*0.55*(0.85+0.2*noise(vec2(uTime*9.0,0.0)))/(0.35+d*d);
  emit += alb*vec3(0.25,0.4,0.6)*0.12*(0.7+0.6*noise(p.xz*5.0+uTime*0.6));
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){ return col + vec3(1.0,0.55,0.15)*0.0006/(halo(ro,rd,t,vec3(-0.55,0.92,-0.82))+0.004); }`
});

/* A supermarket where shoppers look feline, they stare, and no product makes sense. */
addRealm('market', {
  sound: 'market', step: 'stone', spawn: [0, 9], coarse: false,      // jumping ahead frays the shelves
  blocked: (x, y, z) => {
    if (z > 11 || z < -13) return true;
    const m = ((x + 2.2) % 4.4 + 4.4) % 4.4;
    return Math.abs(m - 2.2) > 1.45 && Math.abs(m - 2.2) <= 2.2 && z < 6 && z > -10;
  },
  ents: (t, c) => {
    const out = [];
    for (let i = 0; i < 6; i++) {
      const x = [-4.4, 0, 4.4, 0, -4.4, 4.4][i] + (i % 2 ? 0.4 : -0.4);
      const z = -8 + ((t * (0.25 + i * 0.05) + i * 5) % 15);
      out.push([x, 0, z, Math.atan2(c.pos[0] - x, c.pos[2] - z)]);
    }
    return out;
  },
  spots: [
    { id: 'juice', p: [0.9, 1.1, -11.9], r: 0.7, far: 4, label: 'Hold E to take the cranberry juice', hold: 2, say: ['Juice. This one is juice.', 'I know what juice is.', 'Pay. Act normal. Go home.'], sfx: 'pick', advance: true },
    { id: 'shelf', p: [-1.55, 1.2, 1], r: 1, far: 4, label: 'Try to read a label', say: ['What are any of these for?', 'All of this is pretend.'] },
    { id: 'shopper', ent: 1, dy: 1.55, r: 0.7, far: 7, label: 'Look at their face', say: ['Whiskers. Slit eyes.', 'They are all staring.'] }
  ],
  glsl: `
const vec3 SUN = vec3(0.2,0.95,0.2); const vec3 SUNC = vec3(0.4); const vec3 AMB = vec3(0.7,0.74,0.76);
const vec3 FOGC = vec3(0.7,0.75,0.78); const float FOGD = 0.038; const float FAR = 55.0; const float STEP = 0.75;
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  U(r, min(13.5+p.z, min(12.0-p.z, 4.2-p.y)), 2.0);
  vec3 s = p; float aisle = floor((s.x+2.2)/4.4); s.x = mod(s.x+2.2,4.4)-2.2; s.x = abs(s.x)-1.9;
  float zc = clamp(p.z,-10.0,6.0);
  float frame = sdBox(vec3(s.x, p.y-1.1, p.z-zc), vec3(0.28,1.1,0.02));
  if(p.z<6.2 && p.z>-10.2){
    float shelf = sdBox(vec3(s.x, mod(p.y,0.55)-0.03, 0.0), vec3(0.34,0.03,1.0));
    shelf = max(shelf, p.y-2.25); U(r, shelf*0.8, 3.0);
    float k = floor(p.z/0.3); float row = floor(p.y/0.55);
    float h = hash(vec2(k+aisle*31.0, row));
    vec3 q = vec3(s.x+0.06, mod(p.y,0.55)-0.07-0.15*(0.5+h*0.5), mod(p.z,0.3)-0.15);
    float item = h<0.5 ? sdCyl(q, 0.09, 0.14*(0.6+h)) : sdRBox(q, vec3(0.12,0.14*(0.5+h*0.6),0.11), 0.02);
    item = max(item, p.y-2.2);
    U(r, item*0.6, 4.0);
  } else U(r, frame, 3.0);
  vec3 f = p-vec3(0,0,-12.5);
  U(r, sdBox(f-vec3(0,1.3,0), vec3(4.0,1.3,0.45)), 5.0);
  U(r, sdCyl(p-vec3(0.9,1.18,-11.9), 0.13, 0.28), 6.0);
  for(int i=uZero;i<6;i++){
    vec3 q = p-uE[i].xyz; if(length(q.xz)>r.x+0.9) continue; q.xz = rot(uE[i].w)*q.xz;
    float d = person(q);
    vec3 e = vec3(abs(q.x)-0.11, q.y-1.84, q.z);
    d = min(d, max(max(abs(e.x)*1.8+e.y-0.11, -e.y-0.02), abs(e.z)-0.035)*0.6);
    U(r, d, 10.0+float(i));
  }
  return r;
}
vec3 sky(vec3 d){ return FOGC; }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){ vec2 g = abs(fract(p.xz*0.9)-0.5); alb = vec3(0.7,0.7,0.66)*(step(max(g.x,g.y),0.485)*0.2+0.8); emit = vec3(0.25)*smoothstep(0.35,0.0,abs(mod(p.x+2.2,4.4)-2.2))*0.4; }
  else if(id<2.5){ alb = vec3(0.7); if(p.y>4.0){ vec2 g = vec2(abs(mod(p.x+2.2,4.4)-2.2), fract(p.z*0.35)); if(g.x<0.2 && g.y<0.75) emit = vec3(1.2,1.25,1.3)*(0.95+0.05*sin(uTime*90.0)); else alb = vec3(0.45); } }
  else if(id<3.5) alb = vec3(0.45,0.48,0.52);
  else if(id<4.5){
    float k = floor(p.z/0.3), row = floor(p.y/0.55), aisle = floor((p.x+2.2)/4.4); float h = hash(vec2(k+aisle*31.0,row));
    alb = pal(h*1.7 + 0.08*sin(uTime*0.4+k))*0.7;
    // writing that will not hold still
    vec2 g = vec2(p.z*38.0+sin(uTime*2.0+p.y*20.0)*1.2, p.y*34.0);
    if(abs(mod(p.y,0.55)-0.22)<0.07) alb = mix(vec3(0.95), vec3(0.08), step(0.55,hash(floor(g)+floor(uTime*1.5+h*7.0))));
  }
  else if(id<5.5){ alb = vec3(0.2,0.35,0.4); vec2 g = fract(vec2(p.x*2.2,p.y*1.9)); emit = vec3(0.25,0.45,0.5)*step(g.x,0.06)+vec3(0.12,0.2,0.24); }
  else if(id<6.5){ alb = vec3(0.45,0.0,0.06); emit = vec3(0.3,0.02,0.04); if(abs(p.y-1.18)<0.09) alb = vec3(0.9,0.85,0.8); }
  else {
    float f = id-10.0; int i = int(f+0.5); vec3 q = p-uE[i].xyz; q.xz = rot(uE[i].w)*q.xz;
    alb = q.y>1.52 ? pal(f*0.07+0.05)*0.25+vec3(0.45,0.28,0.15) : (q.y>0.9 ? pal(f*0.29)*0.45 : vec3(0.1,0.1,0.16));
    if(q.y>1.52 && q.z>0.07){
      vec2 e = vec2(abs(q.x)-0.055, q.y-1.72);
      if(length(e*vec2(1.0,1.4))<0.035){ alb = vec3(0.02); emit = vec3(0.7,0.85,0.1)*step(0.006,abs(e.x)); }
      if(length(vec2(q.x, q.y-1.655))<0.016) alb = vec3(0.25,0.05,0.07);
      if(abs(q.y-1.64 - (abs(q.x)-0.05)*0.25*sin((q.y)*120.0))<0.0035 && abs(q.x)>0.03) alb = vec3(0.95);
    }
  }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){ return col; }`
});

/* A street. uVar 0: bright day walk to the shop. 1: a dark suburb after midnight, where
   a pale face jerks behind a fence and shapes peek out from behind the trees. */
addRealm('suburb', {
  sound: 'street', step: 'stone', spawn: [0, 12],
  blocked: (x) => Math.abs(x) > 4.6,
  ents: (t, c) => {
    // shapes peek out from the trees and duck back when approached
    const out = [];
    for (let i = 0; i < 5; i++) {
      const x = (i % 2 ? 1 : -1) * 6.3, z = 2 - i * 8;
      const d = Math.hypot(c.pos[0] - x, c.pos[2] - z);
      const peek = c.v > 0.5 && d > 7 && Math.sin(t * 0.7 + i * 2) > -0.2 ? 1 : 0;
      c.state['p' + i] = (c.state['p' + i] || 0) + (peek - (c.state['p' + i] || 0)) * 0.08;
      out.push([x, 0, z, c.state['p' + i]]);
    }
    const jerk = Math.floor(t * 2.6);
    out.push([-6.4, 1.75 + ((jerk * 7919) % 13) / 30, -14.5, c.v > 0.5 ? 1 : 0]);
    return out;
  },
  spots: [
    { id: 'shop', p: [5.4, 1.4, -19], r: 1.4, far: 8, label: 'Order a bagel', say: ['That went fine. Words came out.', 'Eating it is another matter.', 'A wall in my throat.'], sfx: 'paper', advance: true, onlyVar: 0 },
    { id: 'clock', p: [-5.5, 6.6, -28], r: 1.6, far: 60, label: 'Look at the clock tower', say: ['It has never been that colour.', 'Those corners are enormous.'], onlyVar: 0 },
    { id: 'window', p: [-5.0, 1.6, -6], r: 1.1, far: 6, label: 'Look in the window', say: ['My reflection is smiling.', 'I did not tell it to.'], onlyVar: 0 },
    { id: 'face', ent: 5, dy: 0, r: 0.9, far: 16, label: 'Look through the fence', say: ['A white face, jerking up and down.', 'Waving at me.', 'Walk. Do not look back.'], sfx: 'whisper', advance: true, onlyVar: 1 },
    { id: 'bush', p: [4.4, 0.7, -30], r: 1.2, far: 9, label: 'Check the rustling bush', say: ['An animal. Probably.', 'Or not anything.'], sfx: 'scratch', onlyVar: 1 },
    { id: 'door', p: [5.6, 1.2, 9], r: 1.1, far: 5, label: 'Rush inside', say: ['Faces above the fence. In. IN.'], sfx: 'thud', advance: true, onlyVar: 1 }
  ],
  glsl: `
const vec3 SUN = vec3(0.5,0.7,0.35); const vec3 SUNC = vec3(0.0); const vec3 AMB = vec3(0.0);
const vec3 FOGC = vec3(0.0); const float FOGD = 0.0; const float FAR = 80.0; const float STEP = 0.7;
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  vec3 h = p; float side = sign(h.x); h.x = abs(h.x)-10.5; float cell = floor((p.z+5.0)/10.0); h.z = mod(p.z+5.0,10.0)-5.0;
  float house = sdBox(h-vec3(0,1.7,0), vec3(2.6,1.7,3.0));
  house = min(house, max(max(abs(h.x)*0.62+h.y-5.1+0.0, 3.3-h.y), abs(h.z)-3.2)*0.75);
  U(r, house, 2.0);
  float fx = abs(p.x)-5.1; float slat = abs(mod(p.z,0.32)-0.16)-0.11;
  float gap = side<0.0 ? 1.1-abs(p.z+14.5) : 0.9-abs(p.z-9.0)*step(0.0,side);
  float fence = max(max(abs(fx)-0.035, p.y-1.35+0.06*sin(p.z*20.0)), slat);
  fence = max(fence, -sdBox(vec3(fx,p.y-1.2,p.z+14.5), vec3(0.4,0.55,0.55)));
  if(side>0.0) fence = max(fence, -(abs(p.z-9.0)-0.8));
  U(r, fence*0.75, 3.0);
  vec3 t = p; t.x = abs(t.x)-6.3; t.z = mod(p.z+2.0,8.0)-4.0+0.0;
  float tree = sdCap(t, vec3(0), vec3(0,2.6,0), 0.24);
  U(r, tree, 4.0);
  vec3 cr = t-vec3(0,3.6,0);
  U(r, (length(cr)-1.35+0.22*sin(cr.x*7.0+uTime*0.5)*sin(cr.y*8.0)*sin(cr.z*6.0))*0.6, 5.0);
  vec3 l = vec3(abs(p.x)-4.75, p.y, mod(p.z,16.0)-8.0);
  U(r, sdCap(l, vec3(0), vec3(0,3.4,0), 0.06), 6.0);
  U(r, sdEll(l-vec3(-0.3,3.42,0), vec3(0.4,0.12,0.18)), 7.0);
  vec3 tw = p-vec3(-5.8,0,-28.0);
  if(uVar<0.5){ U(r, sdBox(tw-vec3(-1.2,3.4,0), vec3(1.1,3.4,1.1)), 8.0);
    U(r, sdCyl((tw-vec3(0.0,6.6,0)).xyz.yxz, 0.9, 0.12), 9.0);
    vec3 sh = p-vec3(7.2,1.6,-19.0); U(r, sdBox(sh, vec3(1.4,1.6,2.4)), 10.0); U(r, sdBox(sh-vec3(-1.75,0.75,0), vec3(0.4,0.05,2.3)), 11.0); }
  vec3 b = p-vec3(4.5,0.55,-30.0);
  U(r, (length(b)-0.75+0.14*sin(b.x*13.0+uTime*5.0*uVar)*sin(b.y*15.0)*sin(b.z*11.0))*0.6, 5.0);
  for(int i=uZero;i<5;i++){
    float k = uE[i].w; if(k<0.05 || uVar<0.5) continue;
    vec3 q = p-uE[i].xyz; float s = sign(uE[i].x);
    q.x += s*0.55*k; q.z += 0.15*s;
    if(length(q.xz)<r.x+0.9) U(r, person(q.zyx), 12.0);
  }
  if(uE[5].w>0.5){ vec3 f = p-uE[5].xyz; U(r, sdEll(f, vec3(0.14,0.25,0.21)), 13.0);
    vec3 a = vec3(f.x, f.y+0.05*sin(uTime*9.0), abs(f.z)-0.42-0.08*sin(uTime*7.0)); float hd = sdEll(a, vec3(0.04,0.1,0.08));
    for(int j=uZero;j<4;j++){ float an = -0.6+float(j)*0.4; hd = min(hd, sdCap(a, vec3(0), vec3(0,cos(an)*0.24,sin(an)*0.2), 0.018)); } U(r, hd, 14.0); }
  return r;
}
vec3 sky(vec3 d){
  if(uVar<0.5){ vec3 c = mix(vec3(0.75,0.88,1.0), vec3(0.12,0.4,0.9), clamp(d.y*1.8,0.0,1.0));
    c = mix(c, vec3(1.0,0.97,1.0), smoothstep(0.5,0.8,fbm(d.xz/(d.y+0.2)*1.2+uTime*0.015))*step(0.02,d.y));
    // faint webbed geometry across the sky
    vec2 g = d.xz/(d.y+0.3)*5.0; float web = line(fract(length(g)*1.3-uTime*0.1)-0.5,0.03)+line(fract(atan(g.y,g.x)*5.0)-0.5,0.025);
    return c + pal(length(g)*0.2+uTime*0.05)*web*0.12; }
  return vec3(0.006,0.008,0.02) + vec3(starfield(d,70.0))*0.5*step(0.05,d.y) + vec3(0.06,0.035,0.02)*smoothstep(0.2,0.0,d.y);
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){ float ax = abs(p.x); alb = ax<3.2 ? vec3(0.09)+0.03*noise(p.xz*12.0) : (ax<4.9 ? vec3(0.32)*(0.85+0.2*step(0.04,fract(p.z*0.7))) : vec3(0.07,0.22,0.05)*(0.5+noise(p.xz*11.0))); if(ax<0.08 && fract(p.z*0.3)<0.5) alb = vec3(0.6); }
  else if(id<2.5){ float k = floor((p.z+5.0)/10.0)+sign(p.x)*11.0; alb = pal(hash(vec2(k,3.0)))*0.25+0.3; if(p.y>3.35) alb = vec3(0.2,0.08,0.06);
    if(abs(n.x)>0.7 && abs(fract(p.z*0.42)-0.5)<0.17 && abs(p.y-1.8)<0.5){ alb = vec3(0.05,0.09,0.14); if(uVar>0.5) emit = vec3(0.7,0.5,0.2)*step(0.86,hash(vec2(floor(p.z*0.42),k))); } }
  else if(id<3.5) alb = vec3(0.3,0.2,0.13);
  else if(id<4.5) alb = vec3(0.14,0.08,0.05);
  else if(id<5.5) alb = vec3(0.04,0.17,0.05)*(0.6+noise(p.xy*9.0+p.zz*7.0));
  else if(id<6.5) alb = vec3(0.12);
  else if(id<7.5) alb = vec3(0.5);
  else if(id<8.5) alb = vec3(0.55,0.35,0.28)*(0.85+0.25*step(0.07,fract(p.y*2.5)));
  else if(id<9.5){ vec2 c = vec2(p.z+28.0, p.y-6.6); alb = pal(0.55+uTime*0.07)*0.4+0.55; float a = atan(c.x,c.y);
    if(length(c)>0.78) alb = pal(uTime*0.07); if(abs(fract(a/6.2831*12.0+0.5)-0.5)<0.07 && length(c)>0.6) alb = vec3(0.02);
    if(abs(c.x)<0.04 && c.y>0.0 && c.y<0.6) alb = vec3(0.02); if(abs(c.y)<0.05 && c.x>0.0 && c.x<0.42) alb = vec3(0.02); emit = alb*0.2; }
  else if(id<10.5){ alb = vec3(0.75,0.6,0.4); if(abs(n.x)>0.7 && p.y<1.9 && abs(p.z+19.0)<1.8){ alb = vec3(0.08,0.14,0.18); emit = vec3(0.25,0.18,0.08); } }
  else if(id<11.5) alb = step(0.5,fract(p.z*1.8))>0.5 ? vec3(0.85,0.1,0.1) : vec3(0.9);
  else if(id<12.5){ alb = vec3(0.006); }
  else { alb = vec3(0.75,0.8,0.76); emit = alb*0.28; vec3 f = p-uE[5].xyz;
    if(length(vec2(abs(f.z)-0.07, (f.y-0.06)*0.75))<0.042 || length(vec2(f.z*1.4,(f.y+0.11)*0.9))<0.05) { alb = vec3(0.0); emit = vec3(0.0); } }
  // lighting is by hand: sun by day; by night a few lamps, and none on the way home
  vec3 lit;
  if(uVar<0.5) lit = vec3(1.0,0.95,0.85)*max(dot(n,normalize(SUN)),0.0)*0.8 + vec3(0.4,0.5,0.7)*(0.7+0.3*n.y);
  else {
    lit = vec3(0.14,0.18,0.32)*(0.7+0.3*n.y);
    vec3 l = vec3((p.x<0.0?-4.45:4.45)-p.x, 3.35-p.y, 8.0-mod(p.z,16.0));
    float d = length(l); float on = p.z>-8.0 ? 0.0 : 1.0;
    lit += vec3(1.0,0.65,0.3)*max(dot(n,l/d),0.0)*3.2/(1.0+d*d*0.35)*on;
  }
  emit += alb*lit; alb = vec3(0.0);
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  if(uVar>0.5){ col = mix(col, vec3(0.012,0.015,0.032), 1.0-exp(-t*0.025));
    for(int i=uZero;i<4;i++){ vec3 o = vec3((mod(float(i),2.0)*2.0-1.0)*4.45, 3.35, -8.0-16.0*floor(float(i)/2.0)-0.0);
      col += vec3(1.0,0.65,0.3)*0.008/(halo(ro,rd,t,o)+0.04); }
  } else col = mix(col, vec3(0.75,0.85,0.95), 1.0-exp(-t*0.006));
  return col;
}`
});

/* Woods in daylight where distances cannot be judged. */
addRealm('woods', {
  sound: 'woods', step: 'grass', spawn: [0, 8],
  spots: [
    { id: 'discard', p: [0, 0.4, -7], r: 0.8, far: 4, label: 'Leave the thing here', say: ['It had to go into the woods.', 'Now turn around.'], sfx: 'paper' },
    { id: 'path', p: [0, 1.3, 13], r: 1.2, far: 8, label: 'Walk back, phone held up like a lantern', say: ['Change the song.', 'Better. Follow the light home.'], sfx: 'step-grass', advance: true }
  ],
  glsl: `
const vec3 SUN = vec3(0.4,0.75,0.3); const vec3 SUNC = vec3(0.85,0.75,0.5); const vec3 AMB = vec3(0.25,0.32,0.28);
const vec3 FOGC = vec3(0.25,0.38,0.3); const float FOGD = 0.035; const float FAR = 45.0; const float STEP = 0.6;
vec2 map(vec3 p){
  vec2 r = vec2((p.y-0.15*fbm(p.xz*0.4))*0.8, 1.0);
  // depth that will not settle
  vec3 q = p; q.xz *= 1.0+0.07*sin(uTime*0.45+length(p.xz)*0.35);
  vec2 id = floor((q.xz+2.0)/4.0); vec2 f = mod(q.xz+2.0,4.0)-2.0 - (vec2(hash(id),hash(id+7.0))-0.5)*1.6;
  float keep = step(0.5, abs(id.x)) ;
  if(keep>0.5){
    float trunk = length(f)-0.16-0.14*hash(id+3.0)-0.06*max(0.0,1.0-q.y);
    U(r, trunk*0.7, 2.0);
    vec3 c = vec3(f.x, q.y-4.6-hash(id)*1.5, f.y);
    U(r, (length(c*vec3(1.0,1.2,1.0))-1.5+0.25*sin(c.x*6.0)*sin(c.y*7.0+uTime*0.6)*sin(c.z*5.0))*0.5, 3.0);
  } else U(r, 1.3, 2.0);
  vec3 b = p; vec2 bid = floor(b.xz/2.3); b.xz = mod(b.xz,2.3)-1.15;
  if(hash(bid+11.0)>0.55 && abs(p.x)>1.4) U(r, (length(b-vec3(0,0.2,0))-0.45+0.1*sin(b.x*17.0)*sin(b.y*19.0+uTime)*sin(b.z*15.0))*0.55, 3.0);
  U(r, sdRBox(p-vec3(0,0.28,-7.0), vec3(0.14,0.04,0.09), 0.02), 4.0);
  return r;
}
vec3 sky(vec3 d){ vec3 c = mix(vec3(0.45,0.65,0.45), vec3(0.75,0.9,1.0), clamp(d.y*1.5,0.0,1.0)); return c + vec3(0.4,0.35,0.2)*pow(max(dot(d,normalize(SUN)),0.0),6.0); }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){ alb = mix(vec3(0.07,0.2,0.04), vec3(0.2,0.14,0.07), smoothstep(1.4,0.8,abs(p.x+0.4*sin(p.z*0.3))))*(0.6+0.9*noise(p.xz*9.0)); }
  else if(id<2.5) alb = vec3(0.15,0.09,0.05)*(0.5+noise(vec2(atan(p.x,p.z)*60.0, p.y*7.0)));
  else if(id<3.5){ alb = mix(vec3(0.03,0.18,0.03), vec3(0.2,0.45,0.08), noise(p.xy*7.0+p.zz*5.0)); emit = alb*0.12; }
  else { alb = vec3(0.7,0.2,0.2); emit = alb*0.3; }
  // sun through the canopy
  emit += alb*vec3(1.0,0.85,0.5)*smoothstep(0.55,0.85,fbm(p.xz*0.9+uTime*0.05))*0.55*max(n.y,0.2);
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){ return col; }`
});

/* A garden: soft grass, a fence full of faces, rainbow clouds. uVar 1: a park of families,
   seen while flying over it. */
addRealm('garden', {
  sound: 'garden', step: 'grass', spawn: [0, 6],
  blocked: (x, y, z) => Math.abs(x) > 9.3 || z > 10 || z < -8.2,
  ents: (t, c) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => {
    const a = i * 0.9 + t * 0.06 * (i % 2 ? 1 : -1), r = 3 + (i % 4) * 1.4;
    return [Math.cos(a) * r, 0, Math.sin(a) * r - 1, c.v > 0.5 ? (i % 3 === 2 ? 0.62 : 1) : 0];
  }),
  spots: [
    { id: 'fence', p: [0, 1.2, -9], r: 3.5, far: 14, label: 'Greet the faces in the fence', say: ['Every board has someone in it.', 'They seem glad to see me.'], sfx: 'giggle', onlyVar: 0 },
    { id: 'grass', p: [0, 0.2, 2], r: 1.2, far: 4, label: 'Lie on the grass', say: ['Softest thing that has ever existed.', 'The music echoes off the clouds.'], lie: true, onlyVar: 0 },
    { id: 'family', ent: 0, r: 0.8, far: 8, label: 'Listen to them', say: ['Whole conversations, perfectly ordinary.', 'I am really here. Am I really here?'], sfx: 'whisper', onlyVar: 1 }
  ],
  glsl: `
const vec3 SUN = vec3(0.4,0.75,0.45); const vec3 SUNC = vec3(0.85,0.8,0.65); const vec3 AMB = vec3(0.42,0.5,0.62);
const vec3 FOGC = vec3(0.7,0.82,0.95); const float FOGD = 0.008; const float FAR = 70.0; const float STEP = 0.65;
vec2 map(vec3 p){
  vec2 r = vec2(p.y-0.05*sin(p.x*0.8+uTime*0.7)*sin(p.z*0.7+uTime*0.5), 1.0);
  if(uVar<0.5){
    vec2 e = vec2(abs(p.x)-9.8, -8.8-p.z);
    float wall = min(max(abs(p.x+0.0)-9.9, abs(p.z+8.8)-0.07), max(abs(abs(p.x)-9.8)-0.07, abs(p.z-1.0)-10.0));
    float board = abs(mod(p.x+p.z,0.7)-0.35)-0.31;
    U(r, max(max(wall, p.y-2.1-0.12*cos(mod(p.x+p.z,0.7)*9.0-3.15)), board*0.6)*0.8, 2.0);
    vec3 f = p; vec2 id = floor(p.xz/0.9); f.xz = mod(p.xz,0.9)-0.45;
    if(hash(id)>0.55){ vec3 o = f-vec3((hash(id+2.0)-0.5)*0.4, 0.22+0.2*hash(id+5.0), 0); o.x += 0.03*sin(uTime+id.x);
      U(r, sdEll(o, vec3(0.08,0.035,0.08)), 3.0); U(r, sdCap(f, vec3((hash(id+2.0)-0.5)*0.4,0,0), vec3((hash(id+2.0)-0.5)*0.4,0.22+0.2*hash(id+5.0),0), 0.008), 4.0); }
  } else {
    for(int i=uZero;i<8;i++){ float s = uE[i].w; vec3 q = p-uE[i].xyz; if(length(q.xz)>r.x+0.8) continue; vec3 to = uE[(i+1)%8].xyz-uE[i].xyz; q.xz = rot(atan(to.x,to.z))*q.xz; U(r, person(q/s)*s, 10.0+float(i)); }
  }
  vec3 t = p-vec3(-5.5,0,-4.0); if(uVar>0.5) t = vec3(mod(p.x+5.0,10.0)-5.0, p.y, mod(p.z+3.0,9.0)-4.5);
  U(r, sdCap(t, vec3(0), vec3(0,2.2,0), 0.2), 5.0);
  vec3 c = t-vec3(0,3.0,0); U(r, (length(c)-1.2+0.2*sin(c.x*7.0+uTime*0.4)*sin(c.y*6.0)*sin(c.z*8.0))*0.55, 6.0);
  return r;
}
vec3 sky(vec3 d){
  vec3 c = mix(vec3(0.78,0.9,1.0), vec3(0.2,0.45,0.9), clamp(d.y*1.5,0.0,1.0));
  float cl = fbm(d.xz/(d.y+0.22)*1.3 + uTime*0.025);
  c = mix(c, pal(cl*2.4 + d.x*0.4 + uTime*0.03)*0.5+0.5, smoothstep(0.42,0.72,cl)*step(0.0,d.y)*(uVar<0.5?1.0:0.35));
  return c;
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){ alb = mix(vec3(0.09,0.35,0.05), vec3(0.25,0.55,0.1), noise(p.xz*14.0))*(0.75+0.4*noise(p.xz*1.3)); }
  else if(id<2.5){
    float u = abs(p.x)>9.6 ? p.z : p.x; float k = floor(u/0.7*1.0+0.0); vec2 q = vec2(fract(u/0.7)-0.5, (p.y-1.2-0.3*hash(vec2(k,2.0)))/0.7);
    alb = vec3(0.42,0.27,0.14)*(0.65+0.6*noise(vec2(u*3.0,p.y*24.0)));
    if(hash(vec2(k,9.0))>0.3){ float blink = 1.0+6.0*step(0.96,sin(uTime*1.2+k));
      float eye = length(vec2(abs(q.x)-0.17, (q.y-0.08)*1.5*blink))-0.075; float mouth = abs(length(q-vec2(0,0.06))-0.24)-0.022;
      if(eye<0.0 || (mouth<0.0 && q.y<-0.07)) alb = vec3(0.05,0.02,0.01); if(length(vec2(abs(q.x)-0.15,q.y-0.09))<0.02 && blink<1.5) emit = vec3(0.7); } }
  else if(id<3.5){ alb = pal(hash(floor(p.xz/0.9))+uTime*0.02); emit = alb*0.2; }
  else if(id<4.5) alb = vec3(0.1,0.3,0.05);
  else if(id<5.5) alb = vec3(0.22,0.13,0.07);
  else if(id<6.5) alb = mix(vec3(0.05,0.28,0.05), vec3(0.3,0.55,0.12), noise(p.xy*6.0));
  else { float f = id-10.0; vec3 q = (p-uE[int(f+0.5)].xyz)/uE[int(f+0.5)].w; alb = q.y>1.54?vec3(0.68,0.45,0.32):(q.y>0.9?pal(f*0.23)*0.6+0.1:vec3(0.12,0.16,0.35)); if(q.y>1.77) alb = pal(f*0.09)*0.2; }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){ return col; }`
});

/* A small indoor room. uVar 0: a windowless white basement with two monitors of paintings.
   1: a hotel room with two bird pictures that rearrange into faces, and a shower. */
addRealm('lounge', {
  sound: 'hush', step: 'wood', spawn: [0, 1.4], pitch: -0.1,
  blocked: (x, y, z) => Math.abs(x) > 2.7 || z > 2.5 || z < -1.6 || (x > 1.35 && z < -0.2) || (x < -1.1 && z > 0.4),
  spots: [
    { id: 'screens', p: [-0.2, 1.35, -2.8], r: 1.0, far: 6, label: 'Watch the paintings', say: ['The grey one is pulsing with colour.', 'It is so bright I have to look away.'], sfx: 'swell', onlyVar: 0 },
    { id: 'carpet', p: [0, 0.05, 0.2], r: 0.8, far: 4, label: 'Watch the carpet', say: ['It is undulating.', 'I feel like fabric.'], onlyVar: 0 },
    { id: 'pictures', p: [-0.2, 1.7, -2.85], r: 1.1, far: 6, label: 'Look at the bird pictures', say: ['Two birds on a branch.', 'Now a skull. Two dogs. An old scientist.', 'Look away and there are four.'], sfx: 'swell', onlyVar: 1 },
    { id: 'shower', p: [2.2, 1.3, -1.9], r: 0.8, far: 4.5, label: 'Step into the shower', say: ['The water is as heavy as melted chocolate.', 'Patterns bloom across the tiles.'], sfx: 'water', onlyVar: 1 }
  ],
  glsl: `
const vec3 SUN = vec3(0.1,0.95,0.3); const vec3 SUNC = vec3(0.12); const vec3 AMB = vec3(0.2,0.2,0.23);
const vec3 FOGC = vec3(0.02); const float FOGD = 0.015; const float FAR = 14.0; const float STEP = 0.75;
vec2 map(vec3 p){
  vec2 r = vec2(-sdBox(p-vec3(0,1.45,0), vec3(3.0,1.45,3.0)), 1.0);
  float ripple = 0.015*sin(p.x*5.0+uTime*1.3)*sin(p.z*6.0-uTime);
  U(r, sdBox(p-vec3(0,0.006+ripple,0.2), vec3(1.4,0.008,1.2))*0.8, 2.0);
  vec3 s = p-vec3(-2.0,0.0,1.4);
  float sofa = sdRBox(s-vec3(0,0.32,0), vec3(0.6,0.22,1.1), 0.12); sofa = smin(sofa, sdRBox(s-vec3(-0.55,0.7,0), vec3(0.18,0.45,1.1), 0.14), 0.08);
  U(r, sofa, 3.0);
  if(uVar<0.5){
    U(r, sdRBox(p-vec3(-0.2,0.72,-2.5), vec3(1.4,0.04,0.45), 0.02), 4.0);
    vec3 l = p-vec3(-0.2,0.36,-2.5); l.x = abs(l.x)-1.3; U(r, sdBox(l, vec3(0.04,0.36,0.38)), 4.0);
    vec3 m = p-vec3(-0.2,1.35,-2.65); m.x = abs(m.x)-0.62; U(r, sdRBox(m, vec3(0.55,0.36,0.03), 0.015), 5.0);
    U(r, sdBox(vec3(m.x,m.y+0.47,m.z), vec3(0.04,0.12,0.03)), 6.0);
  } else {
    U(r, sdRBox(p-vec3(-0.4,0.35,-2.0), vec3(1.15,0.2,0.85), 0.12) + 0.012*sin(p.x*9.0)*sin(p.z*8.0), 7.0);
    U(r, sdRBox(p-vec3(-0.4,0.66,-2.55), vec3(0.7,0.12,0.22), 0.1), 8.0);
    vec3 m = p-vec3(-0.2,1.75,-2.97); m.x = abs(m.x)-0.55; U(r, sdBox(m, vec3(0.42,0.5,0.025)), 9.0);
    vec3 b = p-vec3(2.35,0,-1.9);
    U(r, sdCap(b, vec3(0.55,0,0), vec3(0.55,2.25,0), 0.025), 6.0); U(r, sdCap(b, vec3(0.55,2.25,0), vec3(0.15,2.2,0), 0.022), 6.0);
    U(r, sdCyl(b-vec3(0.08,2.17,0), 0.13, 0.025), 6.0);
    U(r, sdBox(b-vec3(0,0.06,0), vec3(0.62,0.07,0.9)), 6.0);
  }
  return r;
}
vec3 sky(vec3 d){ return FOGC; }
vec3 painting(vec2 u, float k){
  float t = floor(uTime/12.0)+k;
  float mono = step(0.5, hash(vec2(t,1.0)));
  vec2 w = u*2.5 + vec2(fbm(u*3.0+t), fbm(u*3.0-t))*1.6;
  float f = fbm(w+t*3.0);
  vec3 c = mix(pal(f*1.7+hash(vec2(t,2.0)))*f*1.5, vec3(f), mono);
  // the grey one will not stay grey
  c = mix(c, pal(f*3.0-uTime*0.35)*f*1.6, mono*(0.5+0.5*sin(uTime*1.8+u.x*6.0)));
  return c;
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  vec3 lightpos = uVar<0.5 ? vec3(-0.2,1.4,-2.2) : vec3(0.6,2.6,0.2);
  if(id<1.5){
    alb = uVar<0.5 ? vec3(0.78) : vec3(0.7,0.62,0.52);
    if(n.y>0.7) alb = vec3(0.24,0.16,0.1)*(0.75+0.4*noise(p.xz*vec2(22.0,2.0)));
    if(uVar>0.5 && p.x>1.6 && p.z<-0.9 && n.y<0.7){ vec2 g = vec2(p.x+p.z, p.y)*5.0; vec2 f = fract(g)-0.5; alb = vec3(0.6,0.78,0.8)*(0.75+0.25*step(max(abs(f.x),abs(f.y)),0.45));
      float sym = line(sin(abs(f.x)*13.0+uTime)*sin(abs(f.y)*13.0-uTime)-0.3, 0.15); emit = pal(length(f)+uTime*0.1)*sym*0.55; }
    if(uVar>0.5 && abs(p.x+2.99)<0.02){ vec2 w = vec2(p.z+0.9, p.y-1.7); if(abs(w.x)<0.45 && abs(w.y)<0.65){ alb = vec3(0.1,0.14,0.2); emit = vec3(0.08,0.1,0.15); } }
  } else if(id<2.5){ vec2 g = vec2(p.x, p.z-0.2); float e = max(abs(g.x)/1.4, abs(g.y)/1.2); alb = mix(vec3(0.25,0.06,0.08), vec3(0.5,0.4,0.25), step(0.5,fract(e*4.0+0.25*sin(g.x*7.0+uTime*0.8)*sin(g.y*7.0)))); }
  else if(id<3.5) alb = vec3(0.12,0.16,0.28)*(0.8+0.35*noise(p.xz*40.0+p.y*40.0));
  else if(id<4.5) alb = vec3(0.2,0.12,0.06);
  else if(id<5.5){ alb = vec3(0.015); if(n.z>0.7){ vec2 u = vec2(abs(p.x+0.2)-0.62, p.y-1.35); if(max(abs(u.x)/0.52, abs(u.y)/0.33)<1.0) emit = painting(u*vec2(1.0,1.4), step(0.0,p.x+0.2)*5.0); } }
  else if(id<6.5){ alb = vec3(0.5,0.52,0.55); emit = vec3(0.05); }
  else if(id<7.5) alb = vec3(0.85,0.83,0.8);
  else if(id<8.5) alb = vec3(0.9);
  else {
    alb = vec3(0.06,0.25,0.12);
    vec2 u = vec2(abs(p.x+0.2)-0.55, p.y-1.75);
    float k = smoothstep(-0.2,0.6,sin(uTime*0.45 + step(0.0,p.x+0.2)*2.5));
    u += 0.02*sin(u.yx*19.0+uTime*1.4)*k;
    if(max(abs(u.x)/0.36, abs(u.y)/0.44)<1.0){
      alb = vec3(0.28,0.45,0.2)*(0.8+0.5*fbm(u*7.0));
      vec3 bird = vec3(0.0); float branch = abs(u.y+0.12-u.x*0.15)-0.015;
      float b1 = length((u-vec2(-0.12,0.0))*vec2(1.0,1.3))-0.1, b2 = length((u-vec2(0.13,0.02))*vec2(1.0,1.3))-0.09;
      float birds = min(min(b1,b2), min(length(u-vec2(-0.17,0.12))-0.055, length(u-vec2(0.18,0.13))-0.05));
      float skull = length(u*vec2(1.0,0.85)-vec2(0,0.03))-0.21;
      vec3 pic = alb;
      if(branch<0.0) pic = vec3(0.18,0.1,0.05); if(birds<0.0) pic = vec3(0.75,0.45,0.2);
      vec3 face = alb; if(skull<0.0 || (abs(u.x)<0.11 && u.y<-0.1 && u.y>-0.27)) face = vec3(0.82,0.8,0.68);
      if(length(vec2(abs(u.x)-0.08,u.y-0.04))<0.055 || length(vec2(u.x,u.y+0.06))<0.028) face = vec3(0.04);
      if(u.y<-0.15 && abs(u.x)<0.1 && fract(u.x*30.0)<0.15) face = vec3(0.1);
      alb = mix(pic, face, k); emit = alb*0.25;
    } else alb = vec3(0.4,0.28,0.1);
  }
  vec3 L = lightpos-p; float d = length(L);
  vec3 lc = uVar<0.5 ? pal(floor(uTime/12.0)*0.23)*0.5+vec3(0.35,0.4,0.5) : vec3(1.0,0.8,0.55);
  emit += alb*lc*max(dot(n,L/d),0.0)*(uVar<0.5?1.5:2.4)/(0.8+d*d*0.35);
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  if(uVar>0.5){ for(int i=uZero;i<16;i++){ float f=float(i); vec3 o = vec3(2.43+(hash(vec2(f,1.0))-0.5)*0.35, 2.1-mod(uTime*1.1+hash(vec2(f,2.0))*2.0, 2.0), -1.9+(hash(vec2(f,3.0))-0.5)*0.35); col += vec3(0.5,0.7,0.8)*0.00006/(halo(ro,rd,t,o)+0.0002); } }
  return col;
}`
});

/* A classroom still high from the night before: drifting desk grain, floating words, a cobweb. */
addRealm('classroom', {
  sound: 'classroom', step: 'stone', spawn: [0, 5.2], eye: 1.35, pitch: -0.1,
  blocked: (x, y, z) => Math.abs(x) > 4.4 || z < -4.2,
  ents: t => [[((t * 0.5) % 10) - 5, 1.6 + Math.sin(t * 0.7) * 0.2, 5 - ((t * 0.55) % 9), 0]],
  spots: [
    { id: 'desk', p: [0, 0.78, 3.6], r: 0.55, far: 3.5, label: 'Try to write on the lines', say: ['The grain of the desk is drifting.', 'The lines will not stay where they are.', 'I cannot make a sentence.'], sfx: 'scribble' },
    { id: 'board', p: [0, 1.9, -5], r: 2.2, far: 14, label: 'Read the whiteboard', say: ['The words are floating off it.'] },
    { id: 'web', ent: 0, dy: 0, r: 0.5, far: 9, label: 'Watch the cobweb', say: ['A cobweb covered in dew, drifting at me.', 'It dissolved. It was never there.'], advance: true }
  ],
  glsl: `
const vec3 SUN = vec3(0.8,0.55,0.25); const vec3 SUNC = vec3(0.65,0.6,0.5); const vec3 AMB = vec3(0.45,0.46,0.5);
const vec3 FOGC = vec3(0.5); const float FOGD = 0.034; const float FAR = 55.0; const float STEP = 0.8;
vec2 map(vec3 p){
  vec2 r = vec2(-sdBox(p-vec3(0,1.6,1995.0), vec3(4.8,1.6,2000.0)), 1.0);
  vec3 q = p; vec2 id = vec2(floor((p.x+1.15)/2.3), floor((p.z+0.2)/1.8)); q.x = mod(p.x+1.15,2.3)-1.15; q.z = mod(p.z+0.2,1.8)-0.9+0.0;
  if(p.z>-2.2){
    U(r, sdRBox(q-vec3(0,0.74,-0.15), vec3(0.55,0.025,0.32), 0.012), 2.0);
    vec3 l = q-vec3(0,0.37,-0.15); l.x = abs(l.x)-0.48; l.z = abs(l.z)-0.25; U(r, sdBox(l, vec3(0.02,0.37,0.02)), 3.0);
    U(r, sdRBox(q-vec3(0,0.45,0.42), vec3(0.24,0.025,0.2), 0.012), 4.0);
    if(hash(id+4.0)>0.62 && !(abs(id.x)<0.5 && p.z>2.4)){ vec3 s = q-vec3(0,-0.38,0.45); U(r, max(person(s*vec3(-1.0,1.0,-1.0)), 0.5-p.y), 6.0); }
  } else U(r, 1.0, 1.0);
  U(r, sdBox(p-vec3(0,1.85,-4.97), vec3(2.6,0.85,0.03)), 5.0);
  return r;
}
vec3 sky(vec3 d){ return FOGC; }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){ alb = vec3(0.72,0.7,0.6); if(n.y>0.7) alb = vec3(0.3,0.32,0.34); if(n.y<-0.7){ alb = vec3(0.8); emit = vec3(0.7)*step(abs(mod(p.x,2.4)-1.2),0.18); }
    if(n.x<-0.7 && abs(mod(p.z,2.6)-1.3)<0.9 && abs(p.y-1.9)<0.65){ alb = vec3(0.1); emit = vec3(0.75,0.85,0.95); } }
  else if(id<2.5){ float g = fbm(vec2(p.x*7.0+sin(p.z*5.0+uTime*0.9)*1.2+uTime*0.5, p.z*26.0+fbm(p.xz*3.0+uTime*0.2)*5.0));
    alb = mix(vec3(0.4,0.24,0.12), vec3(0.75,0.55,0.32), 0.5+0.5*sin(g*22.0)); if(abs(p.x)<0.22 && abs(p.z-3.55)<0.2){ alb = vec3(0.92); if(abs(fract((p.z+0.01*sin(p.x*30.0+uTime*3.0))*20.0)-0.5)<0.08) alb = vec3(0.3,0.4,0.7); } }
  else if(id<3.5) alb = vec3(0.25);
  else if(id<4.5) alb = vec3(0.12,0.2,0.4);
  else if(id<5.5){ alb = vec3(0.93,0.94,0.95); vec2 u = vec2(p.x, p.y-1.85);
    u.x += 0.06*sin(u.y*9.0+uTime*1.3); u.y += 0.05*sin(u.x*5.0+uTime*0.9);
    float row = floor(u.y*7.0); vec2 g = floor(u*vec2(22.0,34.0));
    if(abs(fract(u.y*7.0)-0.5)<0.24 && abs(u.x)<2.2-hash(vec2(row,1.0))*1.4 && hash(g)>0.5 && hash(vec2(floor(u.x*5.0),row))>0.25) alb = vec3(0.08,0.1,0.2);
    emit = alb*0.12; }
  else { alb = p.y>1.2 ? vec3(0.18,0.1,0.05) : pal(floor(p.x*0.43)*0.31+floor(p.z*0.55)*0.17)*0.35+0.1; }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  vec3 o = uE[0].xyz; float tl = dot(o-ro,rd);
  if(tl>0.0 && tl<t){ vec3 g = ro+rd*tl-o; float r = length(g); float a = atan(g.y, g.x+g.z);
    float web = max(line(fract(a*1.9)-0.5,0.035), line(fract(r*15.0+0.1*sin(a*12.0))-0.5,0.09))*step(r,0.36);
    float dew = step(0.9,hash(floor(g.xy*38.0)))*step(r,0.36);
    col = mix(col, vec3(0.95,0.98,1.0), web*0.75) + dew*0.5; }
  return col;
}`
});

/* A station platform where a friend stands at the edge of your eye and is gone when looked at. */
addRealm('station', {
  sound: 'station', step: 'stone', spawn: [0, 6],
  blocked: (x) => x > 1.6 || x < -3.6,
  ents: (t, c) => {
    // only there while you are not looking
    const fx = -3.0, fz = -2.0;
    const dx = fx - c.pos[0], dz = fz - c.pos[2], d = Math.hypot(dx, dz) || 1;
    const facing = (-Math.sin(c.yaw) * dx - Math.cos(c.yaw) * dz) / d;
    c.state.friend = facing > 0.86 ? Math.max(0, (c.state.friend ?? 1) - 0.12) : facing < 0.7 ? 1 : (c.state.friend ?? 1);
    if (facing > 0.9) c.state.looked = true;
    return [[fx, 0, fz, c.state.friend]];
  },
  spots: [
    { id: 'friend', p: [-3.0, 1.4, -2.0], r: 0.9, far: 10, label: 'Look straight at them', say: ['My friend was right there.', 'Nobody. Just the wall.', 'Real people move. Real people talk.'], advance: true },
    { id: 'board', p: [0, 2.9, -6], r: 1.0, far: 12, label: 'Check the departures', say: ['The numbers slide about.'] }
  ],
  glsl: `
const vec3 SUN = vec3(0.7,0.6,0.35); const vec3 SUNC = vec3(0.7,0.65,0.55); const vec3 AMB = vec3(0.4,0.45,0.55);
const vec3 FOGC = vec3(0.62,0.68,0.75); const float FOGD = 0.03; const float FAR = 60.0; const float STEP = 0.75;
vec2 map(vec3 p){
  float drag = step(0.6,noise(vec2(floor(p.y*3.0), floor(uTime*1.7))))*0.12*step(2.6,abs(p.x));
  p.z += drag;
  vec2 r = vec2(sdBox(p-vec3(-1.0,-1.0,0.0), vec3(3.2,1.0,4000.0)), 1.0);
  U(r, p.y+1.2, 2.0);
  vec3 rl = vec3(abs(p.x-4.2)-0.7, p.y+1.12, mod(p.z,0.7)-0.35);
  U(r, min(sdBox(vec3(rl.x,rl.y,0.0), vec3(0.04,0.06,1.0)), sdBox(vec3(p.x-4.2,rl.y+0.05,rl.z), vec3(1.2,0.03,0.12))), 3.0);
  U(r, sdBox(p-vec3(-4.4,1.6,0), vec3(0.2,1.6,4000.0)), 4.0);
  U(r, sdBox(p-vec3(10.0,2.0,0), vec3(0.3,3.0,4000.0)), 4.0);
  vec3 c = vec3(p.x-1.5, p.y, mod(p.z,6.0)-3.0);
  U(r, sdCyl(c-vec3(0,1.7,0), 0.09, 1.7), 5.0);
  U(r, sdBox(p-vec3(-1.6,3.5,0), vec3(3.3,0.08,4000.0)), 6.0);
  vec3 b = vec3(p.x+3.7, p.y, mod(p.z+4.0,9.0)-4.5);
  U(r, min(sdRBox(b-vec3(0,0.45,0), vec3(0.3,0.04,1.1), 0.02), sdBox(vec3(b.x,b.y-0.22,abs(b.z)-0.9), vec3(0.25,0.22,0.03))), 5.0);
  U(r, sdRBox(p-vec3(0,2.9,-6.0), vec3(0.9,0.32,0.07), 0.03), 7.0);
  if(uE[0].w>0.03){ vec3 q = p-uE[0].xyz; vec3 to = uCamPos-uE[0].xyz; q.xz = rot(atan(to.x,to.z))*q.xz; float d = person(q); U(r, d + (1.0-uE[0].w)*0.2*(0.5+noise(q.xy*18.0+uTime*3.0)), 8.0); }
  return r;
}
vec3 sky(vec3 d){ return mix(vec3(0.75,0.8,0.85), vec3(0.3,0.5,0.8), clamp(d.y*2.0,0.0,1.0)); }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){ alb = vec3(0.38)+0.06*noise(p.xz*9.0); if(p.x>1.75 && n.y>0.7) alb = vec3(0.9,0.75,0.08); if(abs(n.x)>0.7) alb = vec3(0.18); }
  else if(id<2.5) alb = vec3(0.12,0.1,0.09)*(0.7+noise(p.xz*14.0));
  else if(id<3.5) alb = vec3(0.22,0.16,0.12);
  else if(id<4.5){ vec2 g = vec2(p.z*1.4+step(0.5,fract(p.y*3.0))*0.5, p.y*3.0); alb = vec3(0.45,0.2,0.14)*(0.7+0.5*hash(floor(g))); alb *= 0.75+0.25*step(0.08,fract(g.x))*step(0.1,fract(g.y));
    if(p.x<0.0 && abs(mod(p.z+1.0,8.0)-4.0)<0.8 && abs(p.y-1.7)<0.6) alb = pal(floor((p.z+1.0)/8.0)*0.3)*0.55+0.2; }
  else if(id<5.5) alb = vec3(0.08,0.22,0.16);
  else if(id<6.5) alb = vec3(0.3,0.3,0.32);
  else if(id<7.5){ alb = vec3(0.02); if(n.z>0.7){ vec2 g = floor(vec2(p.x*26.0+sin(uTime*1.5+p.y*30.0), p.y*26.0)); emit = vec3(1.0,0.6,0.05)*step(0.55,hash(g+floor(uTime*0.8)))*step(abs(fract(p.y*5.4)-0.5),0.28)*step(abs(p.x),0.8); } }
  else { vec3 q = p-uE[0].xyz; alb = q.y>1.54?vec3(0.62,0.4,0.3):(q.y>0.9?vec3(0.1,0.3,0.4):vec3(0.08,0.08,0.12)); if(q.y>1.75) alb = vec3(0.12,0.06,0.03); }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){ return col; }`
});
