// "Places": the other worlds described in trip reports, as walkable 3D scenes.
// Each realm is a small signed-distance shader plus the rules for being inside it.
//
// A realm's GLSL must define the constants SUN, SUNC, AMB, FOGC, FOGD, FAR, STEP and
//   vec2 map(vec3 p)                       distance and material id
//   vec3 sky(vec3 rd)
//   void shade(float id, vec3 p, vec3 n, vec3 rd, inout vec3 alb, inout vec3 emit)
//   vec3 extra(vec3 ro, vec3 rd, float t, vec3 col)   glows and particles
(() => {
  const part = name => {
    const src = SHADERS.scene, a = src.indexOf('//<' + name), b = src.indexOf('//' + name + '>');
    if (a < 0 || b < 0) throw new Error('missing shader part ' + name);
    return src.slice(a, b);
  };

  const head = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uRes;
uniform float uTime, uFov, uBeat, uVar, uK;
uniform vec3 uCamPos;
uniform mat3 uCamRot;
uniform vec4 uE[12];     // beings and moving things: xyz, w = state
uniform float e_warp, e_breathe, e_fractal, e_bugs, e_faces, e_anx;
${part('common')}
${part('march')}
mat2 rot(float a){ return mat2(cos(a), sin(a), -sin(a), cos(a)); }
float smin(float a, float b, float k){ float h = clamp(0.5+0.5*(b-a)/k, 0.0, 1.0); return mix(b,a,h)-k*h*(1.0-h); }
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0-1.0)/max(k1,1e-4); }
float line(float d, float w){ return smoothstep(w, 0.0, abs(d)); }
float luma(vec3 c){ return dot(c, vec3(0.3,0.59,0.11)); }
// a standing figure, feet at the origin, facing +z
float person(vec3 q){
  float d = sdBox(q-vec3(0,0.95,0), vec3(0.45,1.05,0.35));
  if(d > 0.4) return d;
  vec3 m = vec3(abs(q.x), q.y, q.z);
  d = sdCap(m, vec3(0.1,0.06,0), vec3(0.12,0.86,0), 0.085);
  d = smin(d, sdCap(q, vec3(0,0.92,0), vec3(0,1.38,0), 0.19), 0.08);
  d = smin(d, sdCap(m, vec3(0.2,1.36,0), vec3(0.34,0.82,0.03), 0.06), 0.05);
  d = smin(d, length(q-vec3(0,1.69,0))-0.155, 0.04);
  return d;
}
// light from a single point without a surface
float halo(vec3 ro, vec3 rd, float t, vec3 c){ float tl = clamp(dot(c-ro,rd), 0.0, t); vec3 g = ro+rd*tl-c; return dot(g,g); }
float starfield(vec3 d, float dens){ vec3 g = d*dens; vec3 id = floor(g); float h = hash(id.xy + id.z*17.31);
  return step(0.9,h)*smoothstep(0.42,0.0,length(fract(g)-0.5))*(0.6+0.4*sin(uTime*2.0+h*60.0)); }
${part('surface')}
`;

  const main = `
void main(){
  vec2 uv = (gl_FragCoord.xy*2.0-uRes)/uRes.y;
  vec3 rd = uCamRot*normalize(vec3(uv*tan(uFov*0.5), -1.0));
  vec3 ro = uCamPos;
  float k = STEP*(1.0-0.3*clamp(e_warp,0.0,1.0)), cone = coneWidth(uFov);
  float t = startDistance();
  // march to the surface
  vec2 h = vec2(1.0, 0.0); bool hit = false;
  for(int i=uZero; i<130; i++){
    if(t > FAR) break;
    h = map(distortSpace(ro+rd*t));
    float lim = cone*t;
    if(h.x < 0.0014*t + 0.0004 + lim){ hit = true; break; }
    t += (h.x - lim)*k;
  }
  if(!hit && t <= FAR) hit = h.x < 0.03*t;
  if(uPass == 1){ outColor = packDistance(t > FAR ? 1000.0 : t); return; }
  // one more loop feels around the surface, so map() is only compiled twice: its slant
  // (stage 1), its corners (2) and whether it can see the sun (3)
  vec3 p = vec3(0.0), n = vec3(0.0), sl = normalize(SUN);
  float ao = 0.0, sc = 1.0, lit = 1.0, facing = 0.0;
  if(hit){
    p = distortSpace(ro+rd*t);
    vec3 from = p, along = corner(0); float far = 0.003;
    int stage = 1, j = 0;
    for(int i=uZero; i<19 && stage<4; i++){
      float d = map(from + along*far).x;
      if(stage == 1){
        n += along*d;
        if(++j < 4) along = corner(j);
        else { n = normalize(n); stage = 2; j = 0; along = n; far = 0.11; }
      }
      else if(stage == 2){
        ao += (far - d)*sc; sc *= 0.7; far += 0.11;
        if(++j == 3){
          facing = max(dot(n, sl), 0.0); stage = facing > 0.0 && max(SUNC.r, SUNC.g) > 0.2 ? 3 : 4; j = 0;
          from = p + n*0.012; along = sl; far = 0.06;
        }
      }
      else { lit = min(lit, 7.0*d/far); far += clamp(d, 0.14, 1.5); if(++j == 12 || lit < 0.02 || far > 10.0) stage = 4; }
    }
  }
  vec3 col;
  if(hit){
    ao = clamp(1.0-1.5*ao, 0.3, 1.0);
    vec3 alb = vec3(0.5), emit = vec3(0.0);
    shade(h.y, p, n, rd, alb, emit);
    // soft shadows, so things sit in the place and cast into it
    lit = clamp(lit, 0.0, 1.0);
    col = alb*(AMB*(0.65+0.35*n.y) + SUNC*facing*(0.42+0.58*lit))*ao + emit;
    col = surfaceFx(col, p, n, h.y);
    // uneven drifting air: colour drains out of the distance before it disappears
    float drift = noise(p.xz*0.09 + vec2(uTime*0.045, -uTime*0.02)) - 0.45;
    float low = 1.0 + 0.5*exp(-max(p.y, 0.0)*0.8);
    float fog = 1.0-exp(-t*FOGD*max(0.2, low + drift*1.1));
    col = mix(col, vec3(luma(col)), fog*0.45);
    col = mix(col, FOGC, fog);
  } else { col = sky(rd); t = FAR; }
  col = extra(ro, rd, t, col);
  // motes hanging in the air, close enough to walk through
  for(int i=uZero;i<5;i++){
    float d = 0.7+float(i)*0.85; if(d > t) break;
    vec3 shift = vec3(sin(uTime*0.07)*0.6, -uTime*0.045, uTime*0.028);
    vec3 q = (ro+rd*d)*2.1 + shift, cell = floor(q);
    float seed = hash(cell.xy + cell.z*31.7);
    if(seed > 0.8){
      vec3 rel = cell + 0.3 + 0.4*vec3(hash(cell.yz), hash(cell.zx+3.0), fract(seed*7.0)) - (ro*2.1 + shift);
      float off = length(rel - rd*dot(rel, rd)) / (2.1*d);
      col += (FOGC*0.6+0.3)*smoothstep(0.0042, 0.0, off)*(0.22 - 0.03*float(i))*(0.6+0.4*sin(uTime*1.3+seed*40.0));
    }
  }
  col = col/(1.0+col*0.22);
  outColor = vec4(pow(max(col,0.0), vec3(0.4545)),1.0);
}`;

  const base = {
    move: 'walk', eye: 1.6, spawn: [0, 0], yaw: 0, pitch: -0.05, height: 0, speed: 1,
    ground: () => 0, blocked: () => false, ents: () => [], spots: [], sound: 'void', step: 'stone'
  };

  window.REALMS = {};
  window.addRealm = (name, def) => {
    REALMS[name] = { ...base, ...def, name };
    // the full shader is assembled only when the place is first needed
    Object.defineProperty(SHADERS, 'r:' + name, { configurable: true, enumerable: false, get: () => head + def.glsl + main });
  };
  // helpers for placing people
  window.circle = (i, n, r, t, y = 0) => { const a = i / n * 6.2831 + t; return [Math.cos(a) * r, y, Math.sin(a) * r, a]; };
})();
