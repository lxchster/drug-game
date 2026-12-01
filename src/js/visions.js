// The "places" and apparitions that turn up in trip reports, drawn procedurally.
// Each returns a colour and how strongly it covers the real room (alpha), so some
// replace the world completely and others only intrude on it.
(() => {
  const NAMES = ['panels', 'cartoon', 'tear', 'clouds', 'dimvoid', 'cubist', 'chrysanthemum', 'ascent', 'greyland', 'space', 'mandala', 'greengrid', 'pinktunnel', 'paperdog', 'threads', 'twoselves'];
  window.VISIONS = Object.fromEntries(NAMES.map((n, i) => [n, i]));

  SHADERS.vision = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uScene;
uniform vec2 uRes;
uniform float uTime, uBeat, uVision, uWeight, uK;

float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*noise(p); p*=2.03; a*=0.5; } return s; }
vec3 pal(float t){ return 0.5+0.5*cos(6.28318*(t+vec3(0.0,0.33,0.67))); }
mat2 rot(float a){ return mat2(cos(a), sin(a), -sin(a), cos(a)); }
float box(vec2 p, vec2 b){ vec2 q = abs(p)-b; return length(max(q,0.0))+min(max(q.x,q.y),0.0); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0)); }
float fill(float d){ return smoothstep(0.004, -0.004, d); }
float line(float d, float w){ return smoothstep(w, 0.0, abs(d)); }
float asp;
vec3 room(vec2 u){ return texture(uScene, u).rgb; }
float stars(vec2 p, float dens){ vec2 g = p*dens, id = floor(g); float h = hash(id);
  return step(0.93,h)*smoothstep(0.4,0.0,length(fract(g)-0.5))*(0.6+0.4*sin(uTime*2.0+h*60.0)); }
vec3 planet(vec2 p, float r, float hue, float spin){
  float d = length(p); if(d > r) return vec3(-1.0);
  vec3 n = vec3(p/r, sqrt(max(0.0,1.0-d*d/(r*r))));
  float bands = fbm(vec2(atan(n.x,n.z)*2.0+spin, n.y*6.0));
  return pal(hue + bands*0.35)*(0.15+0.85*max(0.0, dot(n, normalize(vec3(-0.6,0.4,0.6)))));
}

vec4 vision(int v, vec2 c, vec2 uv){
  float t = uTime, r = length(c), a = atan(c.y, c.x), k = uK, bt = uBeat;
  vec3 col = vec3(0.0); float al = 1.0;

  if(v==0){ // the view split into panels, the real room showing between them
    float x = (c.x + 0.12*sin(t*0.5+c.y*2.5))*4.2; float id = floor(x), f = fract(x);
    vec2 u = (uv-0.5)*(1.0+0.25*sin(id*2.3+t*0.8)) + 0.5 + vec2(0.13*sin(id*3.1+t*0.6), 0.12*cos(id*1.7+t*0.4));
    col = room(u)*(0.75+0.35*sin(id*5.0+t)) + vec3(0.05,0.1,0.07)*line(f-0.15,0.08);
    al = smoothstep(0.06,0.14,f)*smoothstep(0.98,0.9,f);
  } else if(v==1){ // everything has a face and bounces like an old cartoon; arms push through walls
    vec2 u = uv;
    for(int i=0;i<3;i++){ float f=float(i); vec2 m = vec2(0.18+0.32*f+0.08*sin(t*0.7+f*2.0), 0.5+0.22*sin(t*0.5+f*4.0));
      vec2 q=(uv-m)*vec2(asp,1.0); u -= (uv-m)*0.55*exp(-dot(q,q)*60.0)*(0.6+0.4*sin(t*3.0+f)); }
    u.y += 0.025*abs(sin(t*3.0+uv.x*9.0)) - 0.012;
    col = floor(room(u)*5.0+0.6)/5.0; col = mix(vec3(dot(col,vec3(0.33))), col, 1.9)*1.08;
    for(int i=0;i<9;i++){ float f=float(i);
      vec2 m = vec2((fract(f*0.372+0.1)-0.5)*asp*0.95, (fract(f*0.618+0.3)-0.5)*0.85);
      float hop = abs(sin(t*2.6+f*1.7)); m.y += hop*0.05;
      vec2 q = (c-m)*vec2(1.0+0.2*(1.0-hop), 1.0-0.2*(1.0-hop)); float s=0.055+0.02*fract(f*0.71); q/=s;
      vec2 e = vec2(abs(q.x)-0.42, q.y-0.25);
      float eye = length(e*vec2(1.3,1.0))-0.34;
      col = mix(col, vec3(1.0), fill(eye*s));
      col = mix(col, vec3(0.0), max(line(eye*s,0.004), fill((length(e-vec2(0.08*sin(t+f),-0.04))-0.14)*s)));
      float mouth = max(length(q-vec2(0.0,-0.2))-0.62, q.y+0.45);
      col = mix(col, vec3(0.25,0.0,0.03), fill(mouth*s)); col = mix(col, vec3(0.0), line(mouth*s,0.004));
    }
    al = 0.93;
  } else if(v==2){ // the room tearing apart onto white
    float zig = 0.07*sin(c.y*7.0)+0.1*(fbm(vec2(c.y*6.0,1.0))-0.5);
    float open = k*k*0.85 + 0.015;
    float dx = c.x-zig;
    if(abs(dx) < open*(0.6+0.8*fbm(vec2(c.y*3.0, t*0.2)))) col = vec3(0.97,0.97,1.0);
    else { vec2 u = uv - vec2(sign(dx)*open/asp, 0.06*sign(dx)*open); col = room(u) + vec3(0.8)*exp(-(abs(dx)-open)*30.0); }
  } else if(v==3){ // bright shapeless clouds behind closed eyes
    vec2 p = c*1.6; vec2 w = vec2(fbm(p+t*0.07), fbm(p+4.0-t*0.05));
    float f = fbm(p+w*2.2);
    col = pal(f*1.6+w.x+t*0.025)*pow(f,1.3)*2.5; col += pal(w.y+0.4)*pow(w.y,3.0)*0.8;
    col *= smoothstep(1.1,0.2,r); al = 0.97;
  } else if(v==4){ // floating in an enormous dim nowhere
    col = vec3(0.012,0.015,0.035) + vec3(0.05,0.06,0.12)*pow(fbm(c*1.4+vec2(t*0.02,-t*0.015)),2.0);
    for(int i=0;i<3;i++){ float f=float(i); col += vec3(0.4,0.45,0.65)*stars(c*(1.0+f*0.4)+vec2(0.0,t*0.012*(f+1.0)), 18.0+f*14.0)*0.35; }
    col += vec3(0.12,0.12,0.2)*exp(-length((c-vec2(0.0,-0.55))*vec2(0.7,2.5))*3.0);
    al = 0.96;
  } else if(v==5){ // everything chopped up and reassembled wrong
    vec2 g = rot(0.5)*c*4.5; vec2 id = floor(g), f = fract(g); float tri = step(f.x, f.y); id += tri*0.37;
    float h = hash(id + floor(t*0.35+hash(id)));
    vec2 u = (uv-0.5)*rot((h-0.5)*1.4) + 0.5 + (vec2(hash(id+2.0),hash(id+5.0))-0.5)*0.22;
    col = room(u)*(0.75+0.5*hash(id+9.0));
    col *= 1.0-0.75*max(line(f.x-f.y,0.03), max(line(f.x,0.025), line(f.y,0.025)));
    al = 0.95;
  } else if(v==6){ // an opening chrysanthemum of geometry
    col = vec3(0.02,0.0,0.03);
    for(int i=0;i<9;i++){ float f=float(i); float R = (0.07+f*0.085)*(0.35+0.65*smoothstep(0.0,0.5,k))+0.012*sin(t*2.0+f);
      float pet = R*(0.78+0.34*pow(abs(sin(a*(7.0+f*2.0)*0.5 + t*(mod(f,2.0)*2.0-1.0)*0.45)),0.6));
      float d = r-pet; col = mix(col, pal(f*0.11+t*0.06)*(0.25+0.6*smoothstep(-0.08,0.0,d)), smoothstep(0.004,-0.004,d)*step(r,pet)*0.0);
      col += pal(f*0.12 - t*0.07 + 0.2*sin(a*3.0))*(line(d,0.008)+0.25*line(d,0.035)+0.4*line(r-pet*0.86,0.003));
    }
    col += vec3(1.0,0.95,0.9)*exp(-r*22.0);
  } else if(v==7){ // pulled upward through a recursion of kaleidoscopes toward white light
    float l = log(r+1e-4); vec2 q = vec2(l*2.2 - t*0.9, a*3.81972 + sin(l*2.0+t*0.4));
    for(int i=0;i<4;i++){ q = abs(fract(q*0.5+0.25)-0.5)*2.0; q = rot(0.62+t*0.04)*(q-0.5)+0.5;
      col += pal(float(i)*0.19 + l*0.35 - t*0.1)*0.03/(abs(length(q-0.5)-0.35)+0.045); }
    col *= smoothstep(0.02,0.3,r); col += vec3(1.0,0.97,0.9)*exp(-r*9.0);
  } else if(v==8){ // jagged grey and dark green; colour gone
    vec2 g = c*3.2 + vec2(fbm(c*2.0+t*0.1), fbm(c*2.0-t*0.08))*1.4;
    float d = 10.0, d2 = 10.0; vec2 id = floor(g), f = fract(g); float who = 0.0;
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)); vec2 p = o+0.5+0.45*sin(t*0.35+6.28*vec2(hash(id+o),hash(id+o+3.0)))-f;
      float m = abs(p.x)+abs(p.y); if(m<d){ d2=d; d=m; who=hash(id+o+8.0);} else if(m<d2) d2=m; }
    col = mix(vec3(0.06), vec3(0.45), who) ; col = mix(col, vec3(0.02,0.14,0.07), step(0.72,who));
    col *= 0.35+0.65*smoothstep(0.0,0.25,d2-d); col += vec3(0.35)*line(d2-d-0.05,0.02);
    al = 0.92;
  } else if(v==9){ // deep space: stars and separate spinning planets
    col = vec3(0.003,0.004,0.015) + vec3(0.16,0.05,0.28)*pow(fbm(c*1.6+t*0.012),3.0)*2.0 + vec3(0.02,0.14,0.2)*pow(fbm(c*2.3-t*0.01+5.0),3.0)*2.0;
    for(int i=0;i<3;i++){ float f=float(i); col += stars(c*(1.0+0.25*f) - c*fract(t*0.015+f*0.33)*0.2, 28.0+f*20.0)*(0.9-f*0.2); }
    for(int i=0;i<5;i++){ float f=float(i); float z = fract(f*0.2 + t*0.025);
      vec2 o = vec2(sin(f*4.7), cos(f*2.9)*0.55)*(0.12+z*0.9); float R = 0.015+z*z*0.19;
      vec3 pl = planet(c-o, R, f*0.19+0.05, t*(0.5+f*0.2)); if(pl.x>=0.0) col = pl*smoothstep(1.0,0.85,z);
      if(i==2){ vec2 q = rot(0.35)*(c-o); col += vec3(0.7,0.6,0.45)*line(length(q*vec2(1.0,3.4))-R*1.8,0.008)*step(R,length(c-o)); }
    }
  } else if(v==10){ // pure intricate pulsing geometry, no self left to see it
    vec2 q = c*(1.35 - 0.12*bt - 0.05*sin(t*0.8));
    for(int i=0;i<5;i++){ float f=float(i); float sg = 6.28318/(6.0+mod(f,3.0)*2.0); float aa = abs(mod(atan(q.y,q.x)+t*0.07*(mod(f,2.0)*2.0-1.0), sg)-sg*0.5);
      q = vec2(cos(aa),sin(aa))*length(q); q = abs(q*1.55 - vec2(0.62+0.07*sin(t*0.31+f), 0.18));
      col += pal(f*0.21 + length(c)*1.3 - t*0.09)*0.011/(abs(length(q)-0.34)+0.014) ; }
    col *= 0.75+0.45*bt; al = 0.98;
  } else if(v==11){ // a grid of green lines in a void
    col = vec3(0.0,0.006,0.002);
    float d = 0.3/(abs(c.y)+0.02);
    float g = max(line(fract(c.x*d*2.0)-0.5,0.02+d*0.004), line(fract(d+t*0.35)-0.5,0.025));
    col += vec3(0.15,1.0,0.35)*g*smoothstep(13.0,0.8,d);
    vec2 w = c*5.0 + vec2(sin(c.y*3.0+t*0.4), cos(c.x*3.0-t*0.3))*0.5;
    col += vec3(0.05,0.5,0.2)*max(line(fract(w.x)-0.5,0.012), line(fract(w.y)-0.5,0.012))*exp(-abs(c.y)*7.0)*0.8; al = 0.93;
  } else if(v==12){ // tunnelled vision with a pink glow and spirals at its edge
    col = room(uv);
    float sp = sin(a*3.0 + log(r+0.02)*14.0 - t*2.0);
    col = mix(col, vec3(1.0,0.35,0.7), smoothstep(0.18,0.62,r)*0.75);
    col += vec3(1.0,0.75,0.95)*smoothstep(0.7,1.0,sp)*smoothstep(0.22,0.55,r)*0.55;
    col *= 1.0-0.65*smoothstep(0.45,0.85,r);
  } else if(v==13){ // a sheet of paper that waves, then becomes a barking dog
    float m = smoothstep(0.4,0.55,k);
    vec2 p = c - vec2(0.0,-0.04);
    vec2 w = p + vec2(0.012*sin(p.y*34.0+t*3.0), 0.016*sin(p.x*29.0-t*3.6))*(0.5+k);
    float paper = box(rot(-0.06)*w, vec2(0.17,0.22));
    col = vec3(0.9,0.89,0.84) - 0.25*line(fract(w.y*22.0)-0.5,0.08)*step(box(w,vec2(0.13,0.18)),0.0);
    al = fill(paper)*(1.0-m);
    float bark = step(0.7, fract(t*1.1))*step(0.1,fract(t*2.2));
    vec2 q = (p-vec2(0.0,0.01))/(1.0+0.12*bark); vec2 mm = vec2(abs(q.x),q.y);
    float head = length(q*vec2(1.0,1.05))-0.16;
    head = min(head, seg(mm, vec2(0.1,0.1), vec2(0.2,-0.02))-0.045);
    float snout = length((q-vec2(0.0,-0.07))*vec2(1.0,1.3))-0.09; head = min(head, snout);
    if(m>0.0 && head<0.004){ vec3 fur = vec3(0.45,0.34,0.22)*(0.65+0.7*fbm(q*vec2(60.0,22.0)));
      fur = mix(fur, vec3(0.7,0.6,0.45), fill(snout));
      fur = mix(fur, vec3(0.03), fill(length((mm-vec2(0.06,0.045))*vec2(1.0,1.2))-0.022));
      fur = mix(fur, vec3(0.02), fill(length((q-vec2(0.0,-0.045))*vec2(1.0,1.5))-0.032));
      float mouth = box(q-vec2(0.0,-0.115), vec2(0.045, 0.006+0.032*bark))-0.008;
      fur = mix(fur, vec3(0.12,0.01,0.01), fill(mouth));
      fur = mix(fur, vec3(0.95,0.93,0.85), fill(max(mouth, -abs(q.y+0.115)+0.004+0.026*bark+0.02*abs(fract(q.x*30.0)-0.5)))*bark);
      col = mix(col, fur, m); al = mix(al, 1.0, m*fill(head)); }
  } else if(v==14){ // a thread hanging from the ceiling that darts off; a zipper that will not stop
    float dart = floor(t*0.5); float ph = fract(t*0.5);
    float x = (hash(vec2(dart,4.0))-0.5)*asp*0.7 + smoothstep(0.82,1.0,ph)*(step(0.5,hash(vec2(dart,8.0)))*2.0-1.0)*0.7;
    float end = 0.08+0.1*sin(t*0.7);
    float th = abs(c.x - x - 0.025*sin(c.y*9.0+t*2.5)*(0.5-c.y));
    col = vec3(0.85,0.9,0.95); al = smoothstep(0.0035,0.0,th)*step(end,c.y);
    vec2 z = rot(t*2.3)*(c-vec2(0.34,-0.24));
    float body = box(z, vec2(0.016,0.075))-0.008; float teeth = box(vec2(abs(z.x)-0.036-0.012*sign(z.x)*0.0, fract(z.y*38.0)-0.5), vec2(0.012,0.25));
    float zm = max(fill(body), fill(teeth*0.02)*step(abs(z.y),0.16));
    col = mix(col, vec3(0.65,0.6,0.45), zm); al = max(al, zm*0.9);
  } else if(v==15){ // two streams of thought joining into one being
    col = vec3(0.01,0.008,0.03) + stars(c,44.0)*0.5;
    float join = 0.5+0.5*sin(t*0.45-1.5);
    for(int i=0;i<2;i++){ float s = float(i)*2.0-1.0; vec2 o = vec2(s*mix(0.34,0.025,join), 0.0); vec2 p = c-o;
      float fig = length((p-vec2(0.0,0.13))*vec2(1.1,1.0))-0.075; fig = min(fig, length((p-vec2(0.0,-0.13))*vec2(0.85,0.7))-0.115);
      vec3 hue = i==0 ? vec3(1.0,0.55,0.25) : vec3(0.3,0.65,1.0);
      col += hue*(smoothstep(0.015,-0.05,fig)*(0.25+0.4*fbm(p*9.0-t*0.4*s)) + line(fig,0.007) + exp(-max(fig,0.0)*14.0)*0.18); }
    for(int i=0;i<7;i++){ float f=float(i); float y = 0.13 + 0.09*sin(c.x*(7.0+f)+t*(1.0+f*0.22))*(1.0-join*0.7)*sin(f*2.0+t*0.3);
      col += pal(f*0.13+t*0.06)*line(c.y-y+(f-3.0)*0.012, 0.004)*smoothstep(0.42,0.1,abs(c.x))*0.8; }
    col += vec3(1.0,0.95,0.9)*exp(-length(c-vec2(0.0,0.13))*12.0)*join*join; al = 0.96;
  }
  return vec4(col, al);
}

void main(){
  vec2 uv = gl_FragCoord.xy/uRes;
  asp = uRes.x/uRes.y;
  vec2 c = (uv-0.5)*vec2(asp,1.0);
  vec4 v = vision(int(uVision+0.5), c, uv);
  // arrives from the edges inward, so the room is never just switched off
  float w = clamp(uWeight,0.0,1.0);
  float reveal = smoothstep(0.0, 0.35, w*1.4 - 0.45*(1.0-smoothstep(0.1,0.8,length(c))) - 0.1*fbm(c*3.0+uTime*0.2));
  float cover = clamp(v.a*min(w*1.05, mix(w, 1.0, reveal*w)), 0.0, 1.0);
  outColor = vec4(mix(texture(uScene, uv).rgb, clamp(v.rgb,0.0,1.0), cover), 1.0);
}`;
})();
