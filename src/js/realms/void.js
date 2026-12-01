// Voids and boxes from the dissociative reports; the DMT places.

/* Floating somewhere vast. uVar: 0 colour clouds, 1 dim with slashing light,
   2 obelisks and hexagons, 3 an inner geometry where someone introduces herself. */
addRealm('voidspace', {
  sound: 'void', move: 'float', spawn: [0, 2], height: 1.6,
  blocked: (x, y, z) => Math.abs(x) > 14 || Math.abs(z) > 14 || y < -2 || y > 9,
  ents: (t, c) => [[0, 0.9 + Math.sin(t * 0.5) * 0.12, -4.2, c.beat.being ? 1 : 0]],
  spots: [],
  glsl: `
const vec3 SUN = vec3(0.3,0.8,0.5); const vec3 SUNC = vec3(0.55,0.6,0.7); const vec3 AMB = vec3(0.35,0.37,0.45);
const vec3 FOGC = vec3(0.01,0.008,0.025); const float FOGD = 0.022; const float FAR = 50.0; const float STEP = 0.65;
float elf(vec3 q){
  vec3 m = vec3(abs(q.x), q.y, q.z);
  float d = sdEll(q-vec3(0,0.45,0), vec3(0.3,0.48,0.22));
  d = smin(d, sdCap(m, vec3(0.1,0.1,0.05), vec3(0.62,0.0,0.15), 0.11), 0.08);
  d = smin(d, sdCap(m, vec3(0.62,0.0,0.15), vec3(0.08,-0.02,0.35), 0.09), 0.06);
  d = smin(d, sdCap(m, vec3(0.26,0.65,0.0), vec3(0.44,0.28,0.2), 0.065), 0.05);
  d = smin(d, sdCap(m, vec3(0.44,0.28,0.2), vec3(0.06,0.22,0.3), 0.055), 0.05);
  d = smin(d, sdEll(q-vec3(0,1.1,0.03), vec3(0.24,0.27,0.22)), 0.08);
  d = smin(d, sdCap(m, vec3(0.17,1.2,0), vec3(0.62,1.5,-0.05), 0.03), 0.07);
  return d + 0.008*sin(q.x*46.0)*sin(q.y*46.0)*sin(q.z*46.0);
}
float lady(vec3 q){
  float gown = max(length(q.xz) - (0.2+0.5*pow(clamp(1.0-q.y/1.0,0.0,1.0),1.5)) - 0.03*sin(atan(q.z,q.x)*12.0+uTime)*(1.0-q.y), max(-q.y, q.y-1.05))*0.7;
  float d = smin(gown, sdCap(q, vec3(0,1.0,0), vec3(0,1.38,0), 0.14), 0.08);
  d = smin(d, length(q-vec3(0,1.66,0))-0.15, 0.05);
  d = smin(d, sdEll(q-vec3(0,1.68,-0.08), vec3(0.24,0.28,0.17)), 0.04);
  vec3 m = vec3(abs(q.x), q.y, q.z);
  d = smin(d, sdCap(m, vec3(0.15,1.3,0), vec3(0.48,1.05+0.12*sin(uTime*1.3),0.22), 0.045), 0.04);
  return d;
}
vec2 map(vec3 p){
  vec2 r = vec2(1e3, 1.0);
  if(uVar < 0.5){ r = vec2(FAR, 1.0); }
  else if(uVar < 1.5){
    if(uE[0].w > 0.5) U(r, elf(p-uE[0].xyz)*0.85, 2.0);
  } else if(uVar < 2.5){
    U(r, p.y+1.0, 4.0);
    vec3 q = p; vec2 id = floor((q.xz+3.0)/6.0); q.xz = mod(q.xz+3.0, 6.0)-3.0;
    if(length(id)>0.5){ float tall = 2.0+5.0*hash(id); float w = 0.5 - max(0.0, q.y-tall+1.0)*0.4; U(r, sdBox(q-vec3(0,tall*0.5-1.0,0), vec3(w, tall*0.5, w))*0.7, 3.0); }
    else U(r, 2.4, 3.0);
  } else {
    if(uE[0].w > 0.5) U(r, lady(p-vec3(0.0,0.1,-3.4)), 5.0);
  }
  return r;
}
vec3 sky(vec3 d){
  float t = uTime;
  if(uVar < 0.5){
    vec3 w = d*2.2 + 0.7*vec3(fbm(d.yz*2.0+t*0.05), fbm(d.zx*2.0-t*0.04), fbm(d.xy*2.0+t*0.03));
    float f = fbm(w.xy+w.z*0.7);
    return pal(f*1.9+w.x*0.3+t*0.02)*pow(f,2.2)*2.3 + vec3(0.01,0.0,0.03) + vec3(starfield(d,60.0))*0.4;
  }
  if(uVar < 1.5) return vec3(0.004,0.006,0.014) + vec3(0.03,0.035,0.07)*pow(fbm(d.xy*2.0+d.z+t*0.02),2.0) + vec3(starfield(d,45.0))*0.18;
  if(uVar < 2.5) return mix(vec3(0.03,0.0,0.05), vec3(0.0), clamp(d.y,0.0,1.0));
  // layered geometry with figures forming in it
  vec2 q = vec2(atan(d.x,-d.z)*2.5, d.y*4.0);
  vec3 c = vec3(0.0);
  for(int i=uZero;i<4;i++){ q = abs(fract(q*0.62+0.19)-0.5)*2.0; q = rot(0.7+t*0.03)*(q-0.5)+0.5; c += pal(float(i)*0.2+t*0.05+d.y)*0.022/(abs(length(q-0.5)-0.38)+0.03); }
  return c*0.8;
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<2.5){
    vec3 q = p-uE[0].xyz;
    float a = abs(mod(atan(q.y-0.55,q.x), 1.0472)-0.5236); float rr = length(q.xy-vec2(0,0.55));
    float flake = line(sin(a*14.0+rr*8.0),0.35)*line(fract(rr*7.0)-0.5,0.3);
    alb = mix(vec3(0.03,0.2,0.14), vec3(0.2,0.6,0.5), noise(q.xy*16.0));
    emit = vec3(0.35,0.75,0.85)*flake*0.5 + vec3(0.1,0.3,0.35)*pow(1.0-abs(dot(n,rd)),2.0);
    vec2 e = vec2(abs(q.x)-0.09, q.y-1.12);
    if(q.z>0.12 && length(e*vec2(1.0,2.0))<0.065){ alb = vec3(0.0); emit = vec3(0.9,0.75,0.1)*step(0.012,abs(e.x)); }
  } else if(id<3.5){ alb = vec3(0.06,0.04,0.09); emit = vec3(0.35,0.1,0.6)*pow(1.0-abs(dot(n,rd)),3.0); }
  else if(id<4.5){
    vec2 g = p.xz*0.8; vec2 s = vec2(1.0,1.732); vec2 a = mod(g,s)-s*0.5, b = mod(g-s*0.5,s)-s*0.5; vec2 hx = dot(a,a)<dot(b,b)?a:b; hx = abs(hx);
    float edge = 0.5-max(dot(hx, normalize(s)), hx.x);
    alb = vec3(0.02); emit = vec3(0.45,0.12,0.8)*smoothstep(0.05,0.0,edge)*(0.5+0.5*sin(uTime*1.5-length(p.xz)));
  } else {
    vec3 q = p-vec3(0.0,0.1,-3.4);
    alb = q.y<1.38 ? vec3(0.02,0.45,0.2)*(0.7+0.6*noise(q.xy*24.0)) : vec3(0.75,0.52,0.4);
    if(q.y>1.74 || q.z<0.0 && q.y>1.5) alb = vec3(0.12,0.05,0.02);
    if(q.z>0.1 && (length(vec2(abs(q.x)-0.055,q.y-1.69))<0.018)) alb = vec3(0.02);
    if(q.z>0.1 && abs(q.y-1.6+q.x*q.x*3.0)<0.009 && abs(q.x)<0.05) alb = vec3(0.5,0.02,0.05);
    emit = alb*0.25 + vec3(0.1,0.5,0.25)*pow(1.0-abs(dot(n,rd)),2.5);
  }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  float tm = uTime;
  for(int i=uZero;i<18;i++){ float f=float(i);
    vec3 o = vec3(sin(f*3.7)*9.0, 1.6+sin(f*1.9+tm*0.1)*4.0, cos(f*2.3)*9.0);
    col += pal(f*0.13)*0.0012/(halo(ro,rd,t,o)+0.004); }
  if(uVar > 0.5 && uVar < 1.5){
    // streaks of light slashing through the dark
    vec2 s = vec2(atan(rd.x,-rd.z), rd.y);
    for(int i=uZero;i<3;i++){ float f=float(i); float ph = fract(tm*0.37+f*0.33); float k = floor(tm*0.37+f*0.33);
      vec2 o = vec2((hash(vec2(k,f))-0.5)*2.2, (hash(vec2(f,k))-0.5)*0.9); vec2 q = rot(hash(vec2(k,f+4.0))*6.28)*(s-o);
      col += vec3(0.75,0.85,1.0)*smoothstep(0.012,0.0,abs(q.y))*smoothstep(0.7,0.0,abs(q.x-(ph-0.5)*2.0))*(1.0-ph)*0.8; }
  }
  return col;
}`
});

/* The room has shrunk to a cardboard box and it feels like forever. */
addRealm('box', {
  sound: 'hush', step: 'sand', spawn: [0, 0.6], eye: 1.15, pitch: -0.15,
  blocked: (x, y, z) => Math.abs(x) > 0.75 || Math.abs(z) > 0.75,
  spots: [
    { id: 'wall', p: [0, 0.8, -1.2], r: 0.8, label: 'Hold E to push the wall', hold: 2.5, say: ['It does not move.', 'The box is exactly as big as me.', 'Forever. In here.'], sfx: 'thud' },
    { id: 'top', p: [0, 1.9, 0], r: 0.8, label: 'Look for a lid', say: ['Taped shut.', 'Where is here?'] }
  ],
  glsl: `
const vec3 SUN = vec3(0.15,0.9,0.35); const vec3 SUNC = vec3(0.75,0.55,0.35); const vec3 AMB = vec3(0.2,0.14,0.09);
const vec3 FOGC = vec3(0.02,0.012,0.006); const float FOGD = 0.12; const float FAR = 12.0; const float STEP = 0.8;
vec2 map(vec3 p){
  float s = 1.0 + 0.12*sin(uTime*0.6) + 0.4*(1.0-smoothstep(0.0,0.35,uK));
  vec3 q = p; q.x += 0.05*sin(p.y*2.0+uTime*0.7);
  float bow = 0.05*sin(uTime*1.1)*cos(q.y*1.7);
  vec2 r = vec2(-sdBox(q-vec3(0,0.95,0), vec3(1.15*s-bow, 0.98*s, 1.15*s-bow)), 1.0);
  return r;
}
vec3 sky(vec3 d){ return FOGC; }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  vec2 g = abs(n.y)>0.6 ? p.xz : (abs(n.x)>0.6 ? p.zy : p.xy);
  alb = vec3(0.5,0.34,0.18)*(0.7+0.35*fbm(g*3.0)) * (0.9+0.18*sin(g.x*55.0));
  if(abs(n.y)>0.6 && abs(p.x)<0.09) alb = vec3(0.55,0.45,0.26)+0.1*noise(g*40.0);
  float seam = min(abs(abs(p.x)-1.12), abs(abs(p.z)-1.12));
  alb *= 0.6+0.4*smoothstep(0.0,0.12,seam);
  if(n.y<-0.6) emit = vec3(0.5,0.33,0.15)*smoothstep(0.02,0.0,abs(p.z))*0.6;
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){ return col; }`
});

/* DMT: hauled up a recursive tunnel toward a white light with guardians in front of it. */
addRealm('ascent', {
  sound: 'choir', move: 'ride', spawn: [0, 0], height: 0, rideSpeed: 7,
  blocked: (x, y) => Math.hypot(x, y) > 1.6,
  spots: [{ id: 'light', p: [0, 0, 'ahead'], r: 6, far: 80, label: 'Hold E to surrender to it', hold: 2.5, say: ['Stop holding on.', 'Love. All of it.'], advance: true }],
  glsl: `
const vec3 SUN = vec3(0.0,0.2,-1.0); const vec3 SUNC = vec3(0.5); const vec3 AMB = vec3(0.4);
const vec3 FOGC = vec3(0.9,0.85,0.75); const float FOGD = 0.014; const float FAR = 70.0; const float STEP = 0.5;
vec2 map(vec3 p){
  float z = p.z; vec2 q = rot(z*0.07 + sin(z*0.21)*0.5)*p.xy;
  float seg = 6.2831/8.0; float a = mod(atan(q.y,q.x), seg)-seg*0.5; q = vec2(cos(a),sin(a))*length(q);
  float cz = mod(z, 3.0)-1.5;
  float wall = 3.6 - q.x + 0.45*sin(z*0.9);
  // pyramids stacked inside pyramids
  float pyr = (abs(q.x-3.2)+abs(q.y)+abs(cz) - 1.0)*0.57;
  vec3 s = vec3(q.x-2.7, mod(q.y+0.4,0.8)-0.4, mod(z,1.0)-0.5);
  pyr = min(pyr, (abs(s.x)+abs(s.y)+abs(s.z)-0.24)*0.57);
  vec2 r = vec2(smin(wall, pyr, 0.3), 1.0);
  if(uVar>0.5){
    // guardians made of fractals, either side of the way
    for(int i=uZero;i<2;i++){ float side = float(i)*2.0-1.0;
      vec3 g = p-uCamPos; g.z += 13.0; g.x -= side*3.1; g.y -= 0.3*sin(uTime*0.8+side);
      if(length(g)>4.5) continue;
      float d = sdEll(g, vec3(0.9,2.3,0.7)); vec3 f = g; float sc = 1.0;
      for(int k=uZero;k<3;k++){ f = abs(f)-vec3(0.5,0.75,0.2)*sc; f.xy = rot(0.7+0.2*sin(uTime*0.5))*f.xy; sc *= 0.6; d = smin(d, sdRBox(f, vec3(0.34,0.1,0.1)*sc*1.8, 0.04), 0.12); }
      U(r, d*0.7, 2.0);
    }
  }
  return r;
}
vec3 sky(vec3 d){ return vec3(1.2,1.15,1.0); }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  float a = atan(p.y,p.x);
  if(id<1.5){
    float k = sin(a*16.0+p.z*2.0)*sin(p.z*5.0-a*8.0);
    alb = pal(p.z*0.045 + a*0.32 + uTime*0.06)*0.5; emit = pal(p.z*0.09 - a*0.64 + uTime*0.11)*pow(abs(k),3.0)*(0.7+0.6*uBeat) + alb*0.2;
  } else {
    float k = sin(p.x*17.0)*sin(p.y*17.0+uTime*3.0)*sin(p.z*17.0);
    alb = vec3(0.9,0.65,0.25); emit = pal(p.y*0.5+uTime*0.15)*pow(abs(k),1.5)*0.9 + vec3(0.2,0.12,0.02);
  }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  float ahead = pow(max(0.0, -rd.z), 18.0);
  return col + vec3(1.0,0.93,0.8)*ahead*(0.45+0.25*uBeat+0.5*uK);
}`
});

/* DMT: an immense dome of moving rainbow eyes around a monolithic man-beast. */
addRealm('dome', {
  sound: 'choir', spawn: [0, 17], pitch: 0.2,
  blocked: (x, y, z) => Math.hypot(x, z) > 23 || Math.hypot(x, z) < 4.2,
  spots: [
    { id: 'being', p: [0, 7.2, 0], r: 3.2, far: 30, label: 'Hold E to open yourself to it', hold: 3, say: ['Arms out. Palms up.', 'Two streams winding out of its third eye.', 'There is no "I" left to feel this.', 'Love. It is only love.'], sfx: 'swell' },
    { id: 'eyes', p: [-18, 12, -14], r: 7, far: 50, label: 'Look into the eyes', say: ['Trillions of them, sliding back and forth.', 'Written like a language.'] }
  ],
  glsl: `
const vec3 SUN = vec3(0.2,0.7,0.65); const vec3 SUNC = vec3(0.6,0.45,0.35); const vec3 AMB = vec3(0.24,0.2,0.32);
const vec3 FOGC = vec3(0.02,0.0,0.05); const float FOGD = 0.006; const float FAR = 90.0; const float STEP = 0.75;
vec2 map(vec3 p){
  float rib = 0.5*smoothstep(0.35,0.5,abs(fract(atan(p.z,p.x)*24.0/6.2831)-0.5)) + 0.4*smoothstep(0.38,0.5,abs(fract(p.y*0.22)-0.5));
  vec2 r = vec2(26.0 - rib - length(p), 1.0);
  U(r, p.y, 2.0);
  if(length(p.xz)<14.0){
    vec3 q = p; vec3 m = vec3(abs(q.x),q.y,q.z);
    float d = max(length(q.xz*vec2(0.8,1.15)) - (2.3 - q.y*0.17), max(-q.y, q.y-6.0))*0.8;
    d = smin(d, sdEll(q-vec3(0,6.6,0), vec3(2.0,1.8,1.1)), 0.8);
    d = smin(d, sdEll(q-vec3(0,9.2,0.1), vec3(1.05,1.25,0.95)), 0.35);
    d = smin(d, sdCap(m, vec3(0.7,9.9,0), vec3(2.2,11.8,-0.2), 0.17), 0.3);
    d = smin(d, sdEll(q-vec3(0,8.75,0.85), vec3(0.55,0.45,0.5)), 0.2);
    d = smin(d, sdCap(m, vec3(1.6,7.2,0), vec3(4.4,6.0,0.6), 0.5), 0.5);
    d = smin(d, sdCap(m, vec3(4.4,6.0,0.6), vec3(6.4,6.8,1.6), 0.36), 0.3);
    d = smin(d, sdEll(m-vec3(6.8,6.95,1.8), vec3(0.75,0.2,0.6)), 0.2);
    U(r, d*0.85, 3.0);
  } else U(r, length(p.xz)-12.5, 3.0);
  return r;
}
vec3 sky(vec3 d){ return FOGC; }
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id<1.5){
    vec2 g = vec2(atan(p.z,p.x)*9.0, asin(clamp(p.y/26.0,-1.0,1.0))*17.0);
    float row = floor(g.y); g.x += uTime*0.35*(mod(row,2.0)*2.0-1.0)+row*0.37;
    vec2 id2 = floor(g), f = fract(g)-0.5;
    float w = 0.42; float alm = abs(f.y) - 0.3*max(0.0,1.0-f.x*f.x/(w*w)); float in_ = step(abs(f.x),w);
    float iris = length(f - vec2(0.05*sin(uTime+hash(id2)*9.0),0.0));
    vec3 c = pal(hash(id2)+row*0.07+uTime*0.05);
    alb = vec3(0.03,0.01,0.07);
    emit = c*(line(alm,0.05)*in_ + (line(iris-0.14,0.04) + step(iris,0.06))*step(alm,0.0)*in_)*(0.8+0.5*uBeat);
    // glyph strokes between them
    emit += c*step(0.75,hash(floor(g*6.0)))*step(0.34,abs(f.y))*0.2;
  } else if(id<2.5){ alb = vec3(0.02); vec3 rr = reflect(rd,n); emit = pal(atan(p.z,p.x)*0.7+length(p.xz)*0.1-uTime*0.2)*line(fract(length(p.xz)*0.35-uTime*0.15)-0.5,0.06)*0.35; }
  else {
    float vein = line(sin(p.x*3.0+sin(p.y*2.3))+sin(p.y*4.0-uTime), 0.18);
    alb = vec3(0.22,0.15,0.18); emit = pal(p.y*0.07-uTime*0.1)*vein*0.5 + vec3(0.25,0.1,0.35)*pow(1.0-abs(dot(n,rd)),3.0);
    vec2 e = vec2(abs(p.x)-0.45, p.y-9.35);
    if(p.z>0.6){ if(length(e*vec2(1.0,2.0))<0.26) emit = vec3(1.2,0.9,0.4); if(length(vec2(p.x, (p.y-10.0)*0.7))<0.2) emit = vec3(1.8,1.6,1.2); }
  }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  vec3 eye = vec3(0,10.0,1.0);
  col += vec3(1.0,0.85,0.55)*0.05/(halo(ro,rd,t,eye)+0.08);
  // two pulses wrapped around each other, running out to the dome
  for(int i=uZero;i<36;i++){ float f = float(i)/36.0; float side = mod(float(i),2.0);
    float s = fract(f + uTime*0.09);
    float a = s*22.0 + side*3.14159 + uTime*1.5;
    vec3 o = eye + vec3(cos(a)*0.9*(0.3+s), s*15.0 + sin(a)*0.9*(0.3+s), s*5.0);
    col += pal(side*0.5+0.05+s*0.3)*0.012*(1.0-s*0.6)/(halo(ro,rd,t,o)+0.03); }
  return col;
}`
});

/* DMT: a maze of ever-changing light, with a blocky wave that has cartoon eyes. */
addRealm('maze', {
  sound: 'digital', spawn: [2, 2], yaw: 0, coarse: false,          // jumping ahead frays the walls
  blocked: (x, y, z) => {
    if (Math.abs(x) > 30 || Math.abs(z) > 30) return true;
    const wall = (a, b) => (((a * 7 + b * 13) % 5) + 5) % 5 < 2;
    const cx = Math.floor(x / 4), cz = Math.floor(z / 4), fx = x - cx * 4, fz = z - cz * 4;
    // walls run along the low-x and low-z edges of some cells
    if (fx < 0.45 && wall(cx, cz)) return true;
    if (fz < 0.45 && wall(cz + 2, cx + 1)) return true;
    return (fx > 3.8 && wall(cx + 1, cz)) || (fz > 3.8 && wall(cz + 3, cx + 1));
  },
  ents: t => [[((t * 2.2) % 40) - 20, 0, -7, 0]],
  spots: [{ id: 'wave', ent: 0, dy: 1.6, r: 2.4, far: 30, label: 'Watch the wave', say: ['A wall of blocks rolling past.', 'It has cartoon eyes!'], sfx: 'giggle' }],
  glsl: `
const vec3 SUN = vec3(0.4,0.8,0.3); const vec3 SUNC = vec3(0.25); const vec3 AMB = vec3(0.35);
const vec3 FOGC = vec3(0.04,0.0,0.09); const float FOGD = 0.02; const float FAR = 60.0; const float STEP = 0.8;
bool wallAt(float a, float b){ return mod(a*7.0+b*13.0, 5.0) < 2.0; }
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  vec2 c = floor(p.xz/4.0), f = p.xz-c*4.0;
  float d = 1.2;
  for(int i=uZero;i<2;i++){
    float k = float(i);
    if(wallAt(c.x+k, c.y)) d = min(d, sdBox(vec3(f.x-k*4.0-0.12, p.y-1.4, f.y-2.0), vec3(0.18,1.4,2.05)));
    if(wallAt(c.y+k*1.0+2.0, c.x+1.0) && k<0.5) d = min(d, sdBox(vec3(f.x-2.0, p.y-1.4, f.y-0.12), vec3(2.05,1.4,0.18)));
    if(wallAt(c.y+3.0, c.x+1.0) && k>0.5) d = min(d, sdBox(vec3(f.x-2.0, p.y-1.4, f.y-4.12), vec3(2.05,1.4,0.18)));
  }
  U(r, d, 2.0);
  vec3 w = p-uE[0].xyz;
  if(abs(w.x)<5.0){
    vec3 g = floor(w/0.4)*0.4+0.2;
    float h = 3.4 - g.x*g.x*0.28 + 0.3*sin(g.x*3.0+uTime*4.0);
    U(r, sdBox(w-vec3(0,h*0.5,0), vec3(3.0, h*0.5, 0.45))*0.5, 3.0);
  } else U(r, abs(w.x)-4.0, 3.0);
  return r;
}
vec3 sky(vec3 d){
  vec2 g = floor(d.xz/(abs(d.y)+0.12)*7.0 + vec2(0.0, uTime*0.8));
  return pal(hash(g)*0.8+uTime*0.08)*(0.06+0.55*step(0.82,hash(g+floor(uTime*2.0))));
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  vec3 g = floor(p*2.5+0.001*n);
  float h = hash(g.xy+g.z*13.1);
  vec3 c = pal(h*0.35 + (p.x+p.z)*0.035 + p.y*0.12 + uTime*0.16);
  vec3 f = fract(p*2.5); float edge = step(0.06,min(f.x,0.99))*step(0.06, abs(n.y)>0.5?f.z:f.y);
  alb = c*0.25; emit = c*(0.25+0.75*step(0.5,fract(h*7.0+uTime*0.35)))*edge*(0.8+0.5*uBeat);
  if(id<1.5) emit *= 0.5;
  if(id>2.5){
    vec3 w = p-uE[0].xyz;
    vec2 e = vec2(abs(w.x)-0.75, w.y-2.3);
    if(w.z>0.3 || w.z<-0.3){ if(length(e*vec2(1.0,0.8))<0.55){ alb = vec3(0.9); emit = vec3(0.8); }
      if(length(e-vec2(0.15*sin(uTime*2.0), -0.08))<0.22){ alb = vec3(0.0); emit = vec3(0.0); } }
  }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){ return col; }`
});

/* Out in space. uVar: 0 slow spinning planets, 1 an orange globe, 2 inside a watermelon,
   3 an army of light marching on the globe, 4 every universe at once. */
addRealm('orbit', {
  sound: 'void', move: 'float', spawn: [0, 8], height: 1.6,
  blocked: (x, y, z) => Math.hypot(x, y - 1.6, z - 4) > 13,
  ents: t => [0, 1, 2, 3, 4].map(i => { const a = t * (0.03 + i * 0.008) + i * 2.2; return [Math.sin(a) * (7 + i * 3), 1.6 + Math.cos(i * 1.7) * 3.5, -9 - i * 3.5 + Math.cos(a) * 3, 0.7 + (i % 3) * 0.55]; }),
  spots: [],
  glsl: `
const vec3 SUN = vec3(-0.55,0.45,0.7); const vec3 SUNC = vec3(1.1,1.0,0.9); const vec3 AMB = vec3(0.16,0.14,0.22);
const vec3 FOGC = vec3(0.0); const float FOGD = 0.001; const float FAR = 110.0; const float STEP = 0.6;
const vec3 GLOBE = vec3(0.0,0.0,-14.0);
vec2 map(vec3 p){
  vec2 r = vec2(1e3, 1.0);
  if(uVar < 0.5){
    for(int i=uZero;i<5;i++){ vec3 q = p-uE[i].xyz; float R = uE[i].w;
      float d = length(q)-R; U(r, d, 10.0+float(i));
      if(i==2){ vec3 k = q; k.yz = rot(0.45)*k.yz; U(r, max(abs(length(k.xz)-R*1.75)-R*0.3, abs(k.y)-0.02), 2.0); } }
  } else if(uVar < 3.5){
    vec3 q = p-GLOBE; U(r, length(q)-6.0, 3.0);
    if(uVar>1.5 && uVar<2.5){
      float shell = abs(length(q)-30.0)-0.8; U(r, shell, 4.0);
      for(int i=uZero;i<4;i++){ float f=float(i); vec3 v = q; v.xy = rot(f*0.8)*v.xy; v.yz = rot(f*1.3+uTime*0.02)*v.yz;
        U(r, (length(vec2(length(v.xz)-(8.5+f*1.7), v.y + 0.5*sin(atan(v.z,v.x)*9.0+uTime*0.5)))-0.16)*0.7, 5.0); }
    }
    if(uVar>2.5){
      // ranks of little figures made of light, walking toward the globe
      vec3 m = p-vec3(0.0,-3.4,-5.0);
      float zz = mod(m.z + uTime*0.9, 1.6)-0.8; float xx = mod(m.x+0.6,1.2)-0.6;
      vec3 f = vec3(xx, m.y - abs(sin(uTime*4.0+floor(m.x/1.2)+floor((m.z+uTime*0.9)/1.6)))*0.12, zz);
      float bound = max(abs(m.x)-6.0, max(abs(m.z)-4.5, abs(m.y-0.7)-1.2));
      U(r, bound<0.3 ? person(f*1.6)/1.6*0.7 : bound, 6.0);
      vec3 b = p-vec3(0.0,0.2+0.1*sin(uTime),-7.5);
      U(r, sdBox(b+vec3(0,0,0.15*sin(b.x*2.0+uTime*3.0)), vec3(2.2,0.45,0.04))*0.6, 6.0);
    }
  } else {
    vec3 q = p; q = mod(q+4.0, 8.0)-4.0; q.xy = rot(uTime*0.07)*q.xy; q.yz = rot(uTime*0.05)*q.yz;
    float d = min(length(q.xy), min(length(q.yz), length(q.zx)))-0.04;
    d = min(d, abs(length(q)-1.1+0.1*sin(uTime+p.x))-0.015);
    U(r, max(d, 3.0-length(p-uCamPos))*0.7, 7.0);
  }
  return r;
}
vec3 sky(vec3 d){
  vec3 c = vec3(0.002,0.003,0.012) + vec3(starfield(d,95.0)) + vec3(starfield(d,41.0))*0.6;
  c += vec3(0.18,0.05,0.3)*pow(fbm(d.xy*1.7+d.z*2.0+uTime*0.008),3.0)*1.4 + vec3(0.02,0.14,0.2)*pow(fbm(d.zy*2.1-d.x+4.0),3.0)*1.4;
  if(uVar>3.5) c += pal(fbm(d.xy*3.0+uTime*0.1)*2.0+d.z)*pow(fbm(d.zx*4.0-uTime*0.07),3.0)*1.5;
  return c;
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  if(id>9.5){ float f = id-10.0; vec3 q = p-uE[int(f+0.5)].xyz; q.xz = rot(uTime*(0.25+f*0.06))*q.xz;
    alb = pal(f*0.19+0.03+0.3*fbm(vec2(atan(q.z,q.x)*2.0, q.y*4.0/uE[int(f+0.5)].w))); }
  else if(id<2.5){ alb = vec3(0.75,0.62,0.45)*(0.5+0.7*step(0.4,fract(length(p-uE[2].xyz)*3.0))); }
  else if(id<3.5){ vec3 q = p-GLOBE; q.xz = rot(uTime*0.07)*q.xz; float f = fbm(vec2(atan(q.z,q.x)*3.0, q.y*0.7));
    alb = mix(vec3(0.75,0.12,0.0), vec3(1.0,0.45,0.01), f); emit = alb*0.18; }
  else if(id<4.5){ vec3 q = p-GLOBE; vec2 s = vec2(atan(q.z,q.x)*14.0, asin(clamp(q.y/30.0,-1.0,1.0))*20.0);
    alb = mix(vec3(0.85,0.07,0.1), vec3(1.0,0.45,0.45), fbm(s*0.6)); vec2 e = fract(s*0.6)-0.5;
    if(length(e*vec2(1.7,1.0))<0.16 && hash(floor(s*0.6))>0.4) alb = vec3(0.03,0.012,0.005);
    emit = alb*0.5; if(abs(q.y)>24.0) { alb = vec3(0.03,0.25,0.05); emit = alb*0.5; } }
  else if(id<5.5){ alb = vec3(0.07,0.45,0.08); emit = vec3(0.03,0.2,0.02)+vec3(0.2,0.5,0.1)*step(0.6,noise(p.xy*2.0)); }
  else if(id<6.5){ alb = vec3(0.2); emit = pal(p.x*0.14+p.z*0.1+p.y*0.3-uTime*0.35)*1.15; }
  else { alb = vec3(0.1); emit = pal(p.x*0.05+p.y*0.07+p.z*0.04+uTime*0.12)*(0.8+0.8*uBeat); }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  if(uVar>0.5 && uVar<3.5){ float tl = max(0.0,dot(GLOBE-ro,rd)); float d = length(ro+rd*min(tl,t)-GLOBE); col += vec3(1.0,0.45,0.08)*exp(-max(d-6.0,0.0)*0.8)*0.35; }
  return col;
}`
});

/* DMT: a furious dragon-like face in flowing fire, and the next, and the next. */
addRealm('demons', {
  sound: 'fire', move: 'thrown', spawn: [0, 4], height: 1.6,
  anchors: [[0, 4], [-11, -3], [9, -9], [-5, -17], [12, 6]],
  faces: [[0, -2], [-11, -9], [9, -15], [-5, -23], [12, 0]],
  ents(t) { return this.faces.map((f, i) => [f[0] + Math.sin(t * 9 + i) * 0.12, 1.9 + Math.sin(t * 2 + i * 2) * 0.2, f[1], i]); },
  spots: [],
  glsl: `
const vec3 SUN = vec3(0.1,0.35,0.9); const vec3 SUNC = vec3(0.9,0.55,0.3); const vec3 AMB = vec3(0.35,0.13,0.07);
const vec3 FOGC = vec3(0.15,0.02,0.0); const float FOGD = 0.025; const float FAR = 45.0; const float STEP = 0.65;
float face(vec3 q, float f){
  vec3 m = vec3(abs(q.x), q.y, q.z);
  float d = sdEll(q, vec3(1.7,1.55,0.8));
  d = smin(d, sdCap(m, vec3(0.15,0.55,0.62), vec3(1.5,1.25+0.25*sin(f*2.0),0.45), 0.17), 0.18);
  vec3 e = m-vec3(0.6,0.28,0.66);
  d = smin(d, sdEll(e, vec3(0.4,0.3,0.25)), 0.06);
  d = smin(d, length(m-vec3(0.17,-0.15,0.85))-0.2, 0.2);
  float mouth = sdEll(q-vec3(0,-0.72,0.75), vec3(0.95,0.34+0.12*sin(uTime*5.0+f),0.45));
  d = max(d, -mouth);
  // long fangs curving outward
  d = min(d, sdCap(m, vec3(0.65,-0.45,0.65), vec3(0.88,-1.05,0.95), 0.07*clamp((q.y+1.2)*1.5,0.1,1.0)));
  d = min(d, sdCap(m, vec3(0.4,-0.98,0.6), vec3(0.5,-0.55,0.95), 0.055));
  d = smin(d, sdCap(m, vec3(0.3,-0.38,0.82), vec3(1.9,-0.75+0.2*sin(uTime*3.0+m.x*3.0),0.75), 0.045), 0.05);
  d = min(d, sdCap(m, vec3(0.9,1.2,0), vec3(1.7,2.35,-0.3), 0.14*clamp(2.5-q.y,0.2,1.0)));
  return d;
}
vec2 map(vec3 p){
  vec2 r = vec2(1e3, 1.0);
  for(int i=uZero;i<5;i++){
    vec3 q = (p-uE[i].xyz)/1.25;
    if(length(q)>3.4){ U(r, length(q)-2.9, 10.0+float(i)); continue; }
    vec3 to = uCamPos-uE[i].xyz; float a = atan(to.x,to.z); q.xz = rot(a)*q.xz;
    U(r, face(q, float(i))*1.25*0.75, 10.0+float(i));
  }
  return r;
}
vec3 sky(vec3 d){
  // flames that move in solid, regular curls
  vec2 g = vec2(atan(d.x,-d.z)*3.0, d.y*4.0 - uTime*0.7);
  float w = fbm(g + vec2(sin(g.y*1.7+uTime), 0.0));
  float curl = 0.5+0.5*sin(w*17.0);
  return mix(vec3(0.16,0.0,0.0), vec3(1.0,0.42,0.02), pow(w,2.0)*1.6)*(0.65+0.5*curl);
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  float f = id-10.0; vec3 q = (p-uE[int(f+0.5)].xyz)/1.25;
  vec3 to = uCamPos-uE[int(f+0.5)].xyz; float a = atan(to.x,to.z); q.xz = rot(a)*q.xz;
  vec3 skin = mix(vec3(0.7,0.04,0.02), pal(f*0.23+0.02), 0.38);
  alb = skin*(0.55+0.7*fbm(q.xy*6.0+q.z*3.0));
  vec2 e = vec2(abs(q.x)-0.6, q.y-0.28);
  if(q.z>0.55 && length(e*vec2(1.0,1.35))<0.36){ alb = vec3(1.0,0.92,0.5); emit = alb*0.4; if(length(e+vec2(0.1,0.0))<0.12){ alb = vec3(0.05,0.0,0.0); emit = vec3(0.0); } }
  float brow = abs(q.y-0.55-(abs(q.x)-0.15)*0.52);
  if(q.z>0.4 && brow<0.19 && abs(q.x)<1.6 && abs(q.x)>0.12) alb = vec3(0.08,0.01,0.0);
  if(q.y<-0.45 && abs(q.x)<0.95 && abs(abs(q.x)-0.65)<0.22) alb = vec3(0.95,0.9,0.75);
  if(q.y<-0.4 && q.y>-1.0 && abs(q.x)<0.8 && q.z<0.7){ alb = vec3(0.12,0.0,0.0); }
  if(q.y>1.35 || (q.y<-0.35 && abs(q.x)>1.0)) alb = vec3(0.9,0.65,0.2);
  emit += skin*pow(1.0-abs(dot(n,rd)),2.0)*0.6;
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){ return col; }`
});

/* DMT: a jagged grey and dark-green land where something unseen is displeased. */
addRealm('jagged', {
  sound: 'hush', step: 'stone', spawn: [0, 6],
  blocked: (x, y, z) => Math.hypot(x, z) > 11 || z < -3.4,
  spots: [{ id: 'wall', p: [0, 1.4, -4.2], r: 1.2, far: 5, label: 'Hold E to touch the wall', hold: 2, say: ['A wall. Good.', 'My wall. That means I am in my room.', '"Your wall can\'t save you."'], sfx: 'thud', advance: true }],
  glsl: `
const vec3 SUN = vec3(-0.5,0.6,0.5); const vec3 SUNC = vec3(0.6,0.65,0.62); const vec3 AMB = vec3(0.13,0.16,0.15);
const vec3 FOGC = vec3(0.025,0.035,0.032); const float FOGD = 0.05; const float FAR = 36.0; const float STEP = 0.55;
vec2 map(vec3 p){
  vec2 r = vec2(p.y - 0.18*abs(fract(p.x*0.9+sin(p.z))-0.5), 1.0);
  vec3 q = p; vec2 id = floor((q.xz+1.6)/3.2); q.xz = mod(q.xz+1.6,3.2)-1.6;
  float h = hash(id);
  float clear = step(1.6, abs(id.x)+max(0.0,-id.y)*0.0 + step(0.5,abs(id.x))*0.0 + abs(id.x)*0.0 + (abs(id.x)<0.5 && id.y>-2.0 && id.y<3.0 ? 0.0 : 2.0));
  if(clear>0.5){
    q.xy = rot((h-0.5)*0.9+0.08*sin(uTime*0.6+h*20.0))*q.xy; q.xz = rot(h*6.0)*q.xz;
    float tall = 1.0+3.5*h;
    float d = (abs(q.x)+abs(q.z)*1.6 - 0.75*(1.0-q.y/tall))*0.45;
    d = max(d, max(-q.y, q.y-tall));
    U(r, d, 2.0);
  } else U(r, 1.5, 2.0);
  U(r, sdBox(p-vec3(0,1.6,-4.6), vec3(2.2,1.6,0.12)), 3.0);
  return r;
}
vec3 sky(vec3 d){
  vec2 g = vec2(atan(d.x,-d.z)*4.0, d.y*7.0) + fbm(d.xy*3.0+uTime*0.08)*2.0;
  vec2 f = abs(fract(g)-0.5); float tri = step(f.x+f.y, 0.5);
  return mix(vec3(0.015,0.04,0.025), vec3(0.09,0.1,0.1), tri*hash(floor(g)))*(1.0+line(f.x+f.y-0.5,0.04));
}
void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit){
  float h = hash(floor((p.xz+1.6)/3.2)+floor(p.y*1.4));
  alb = h>0.6 ? vec3(0.03,0.16,0.08) : vec3(0.1+0.45*h*h);
  vec3 f = abs(fract(p*1.7)-0.5); alb *= 0.65+0.5*step(0.42,max(f.x,max(f.y,f.z)));
  if(id>2.5){ alb = vec3(0.2,0.22,0.23)*(0.8+0.3*noise(p.xy*5.0)); emit = vec3(0.04,0.1,0.06)*line(sin(p.x*5.0+sin(p.y*4.0+uTime))*sin(p.y*6.0), 0.12); }
}
vec3 extra(vec3 ro, vec3 rd, float t, vec3 col){
  // the presence: a dimness that stays at the edge of the eye
  vec3 o = vec3(sin(uTime*0.23)*6.0, 2.6, -2.0+cos(uTime*0.31)*4.0);
  return col*(1.0-0.65*exp(-halo(ro,rd,t,o)*0.7));
}`
});
