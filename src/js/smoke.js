// Smoke and vapour as it leaves you: soft puffs and rings that move around your own head.
// Positions are in the head's frame, in metres: x forward, y up, z to the right. The room
// shaders draw it from your eyes (faintly: it is under your nose) and in the mirror.
window.createSmoke = () => {
  const MOUTH = [0.188, -0.068, 0], NOSTRIL = side => [0.192, -0.02, side * 0.018];
  const clamp = v => Math.max(0, Math.min(1, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  let puffs = [], rings = [], queue = [], tint = [0.7, 0.69, 0.68], pool = [];

  function puff(p, v, o = {}) {
    const one = { p: p.slice(), v: v.slice(), r: 0.025, grow: 0.03, d: 0.6, life: 2.4, age: 0, drag: 1.2, rise: 0.02, turb: 0.04, goal: null, pull: 0, ...o };
    puffs.push(one);
    if (puffs.length > 90) puffs.shift();
    return one;
  }
  const later = (secs, fn) => queue.push({ t: secs, fn });
  // spread n happenings over some seconds
  const stream = (secs, n, fn) => { for (let i = 0; i < n; i++) later(secs * i / n, () => fn(i / n, i)); };

  const acts = {
    // an ordinary breath out
    exhale(strength = 1) {
      stream(1.1, 22, k => puff(MOUTH, [rand(0.32, 0.5), rand(-0.05, 0.03), rand(-0.04, 0.04)],
        { r: 0.018, grow: 0.075, d: (0.55 - k * 0.3) * strength, life: rand(2, 3), drag: 1.5, turb: 0.1 }));
    },
    steam() { stream(0.8, 6, () => puff([0.22, -0.11, rand(-0.02, 0.02)], [0.12, 0.08, 0], { d: 0.25, life: 1.4, grow: 0.05 })); },

    // French inhale, first half: smoke eased out of an open mouth, hanging under the nose
    pool(a) {
      pool = [];
      const loose = 1 - a;
      stream(0.45, 9, () => pool.push(puff([MOUTH[0] + 0.006, MOUTH[1] - 0.004, rand(-0.014, 0.014)],
        [0.035 + loose * rand(0, 0.2), rand(-0.015, 0.01) + loose * rand(-0.05, 0.05), loose * rand(-0.07, 0.07)],
        { r: 0.016 + loose * 0.008, grow: 0.006 + loose * 0.05, d: 0.85, life: 6, drag: 2.6, rise: 0.004, turb: 0.015 + loose * 0.08 })));
    },
    // second half: two threads drawn up from the mouth into the nostrils
    french(first, a) {
      const q = (first + a) / 2, loose = 1 - q, count = Math.round(20 + 22 * first);
      for (const p of pool) { p.life = p.age + (a > 0.5 ? 0.9 : 2); p.goal = NOSTRIL(p.p[2] < 0 ? -1 : 1); p.pull = 3 * a; }
      stream(1.9, count, (k, i) => {
        const side = i % 2 ? 1 : -1, strays = Math.random() < loose * 0.7;
        puff([MOUTH[0] + 0.006, MOUTH[1], side * 0.011], [0.05, 0.015, side * 0.025 + loose * rand(-0.06, 0.06)], {
          r: 0.0105 + loose * 0.009, grow: strays ? 0.05 : 0.002, d: 0.92 - loose * 0.25, life: strays ? 2.2 : 1.5, drag: 3.2,
          rise: 0.05, turb: 0.006 + loose * 0.1, goal: strays ? null : [0.2, -0.018, side * 0.019], pull: 9 + 8 * q });
      });
      pool = [];
    },

    // ghost inhale: a ball pushed out whole...
    ghostOut(a) {
      pool = [];
      const loose = 1 - a;
      for (let i = 0; i < 9; i++) {
        const ring = i / 8 * 6.283, out = i ? 0.022 : 0;
        pool.push(puff([MOUTH[0] + 0.012, MOUTH[1] + Math.sin(ring) * out * 0.5, Math.cos(ring) * out * 0.5],
          [rand(0.3, 0.32) + loose * rand(-0.1, 0.12), Math.sin(ring) * out * 0.9 + loose * rand(-0.09, 0.09), Math.cos(ring) * out * 0.9 + loose * rand(-0.09, 0.09)],
          { r: 0.026 + loose * 0.008, grow: 0.012 + loose * 0.05, d: 0.9 - loose * 0.2, life: 8, drag: 2.1, rise: 0.006, turb: 0.008 + loose * 0.07 }));
      }
    },
    // ...and snapped back in
    ghostIn(first, a) {
      pool.forEach((p, i) => {
        const caught = i / pool.length < 0.15 + a * 0.87;
        p.life = p.age + (caught ? 1.4 : 2);
        if (caught) { p.goal = [MOUTH[0] - 0.012, MOUTH[1], 0]; p.pull = 55 + 60 * a; p.drag = 6.5; p.grow = -0.012; p.turb *= 0.3; }
        else { p.grow = 0.07; p.turb = 0.12; p.v = [rand(0.02, 0.12), rand(-0.02, 0.1), rand(-0.1, 0.1)]; }
      });
      pool = [];
    },

    ring(a) {
      if (a < 0.28) return acts.exhale(0.6);          // no ring at all, just a cough of smoke
      rings.push({ p: [MOUTH[0] + 0.018, MOUTH[1], 0], v: [0.17 + 0.05 * a, rand(-0.008, 0.012), rand(-0.01, 0.01) * (2 - a)],
        r: 0.022 + 0.008 * a, grow: 0.018 + (1 - a) * 0.05, d: 0.5 + 0.49 * a, life: 1.4 + 2 * a, age: 0, ragged: 1 - a });
      if (rings.length > 4) rings.shift();
    },

    // both nostrils at once, down and out
    dragon(a) {
      stream(1.4, 30, (k, i) => {
        const side = i % 2 ? 1 : -1, weak = side > 0 ? 1 : 0.35 + 0.65 * a;     // a poor one comes out lopsided
        puff(NOSTRIL(side), [0.22 * weak, -0.28 * weak, side * (0.075 + (1 - a) * rand(-0.07, 0.07))],
          { r: 0.011, grow: 0.06 + (1 - a) * 0.05, d: 0.85 * (0.4 + 0.6 * weak) * (1 - k * 0.4), life: rand(1.3, 2), drag: 1.4, rise: 0.02, turb: 0.02 + (1 - a) * 0.14 });
      });
    },
    // vapour poured over the lip so that it falls
    waterfall(a) {
      stream(2.1, 40, () => puff([MOUTH[0] + 0.014, MOUTH[1] - 0.008, rand(-0.024, 0.024)], [0.2 + (1 - a) * rand(0, 0.25), -0.04, (1 - a) * rand(-0.05, 0.05)],
        { r: 0.017, grow: 0.02 + (1 - a) * 0.06, d: 0.75, life: rand(1.2, 1.7), drag: 1.7, rise: -0.4 - 0.3 * a, turb: 0.006 + (1 - a) * 0.12 }));
    }
  };

  return {
    ...acts,
    colour(vape) { tint = vape ? [0.94, 0.96, 1] : [0.7, 0.68, 0.66]; },
    clear() { puffs = []; rings = []; queue = []; pool = []; },
    get count() { return puffs.length + rings.length; },

    update(dt) {
      for (const q of queue) q.t -= dt;
      const ready = queue.filter(q => q.t <= 0);
      queue = queue.filter(q => q.t > 0);
      ready.forEach(q => q.fn());
      // random drifting spreads with the square root of time, so any frame rate looks alike
      const stir = 0.1 * Math.sqrt(dt * 60);
      for (const s of puffs) {
        s.age += dt;
        const slow = Math.exp(-s.drag * dt);
        for (let i = 0; i < 3; i++) {
          if (s.goal) s.v[i] += (s.goal[i] - s.p[i]) * s.pull * dt;
          s.v[i] = s.v[i] * slow + (Math.random() - 0.5) * s.turb * stir;
        }
        s.v[1] += s.rise * dt;
        for (let i = 0; i < 3; i++) s.p[i] += s.v[i] * dt;
        s.r = Math.max(0.006, s.r + s.grow * dt);
        // reaching the lips or nostrils, it disappears inside
        if (s.goal && Math.hypot(s.p[0] - s.goal[0], s.p[1] - s.goal[1], s.p[2] - s.goal[2]) < 0.017) s.d *= Math.exp(-dt * 11);
      }
      for (const s of rings) {
        s.age += dt;
        for (let i = 0; i < 3; i++) { s.p[i] += s.v[i] * dt; s.v[i] *= Math.exp(-0.45 * dt); }
        s.r += s.grow * dt;
      }
      puffs = puffs.filter(s => s.age < s.life && s.d > 0.03);
      rings = rings.filter(s => s.age < s.life);
    },

    // light: how brightly the room lights it
    uniforms(v, light) {
      const fade = s => s.d * Math.min(1, s.age / 0.1) * clamp((s.life - s.age) / (s.life * 0.4));
      const shown = puffs.map(s => ({ s, d: fade(s) })).filter(x => x.d > 0.02).sort((a, b) => b.d - a.d).slice(0, 24);
      const loops = rings.map(s => ({ s, d: fade(s) })).filter(x => x.d > 0.02).slice(-4);
      const pack = (list, size) => {
        const out = new Float32Array(size * 4);
        list.forEach(({ s, d }, i) => out.set([...s.p, Math.round(s.r * 1000) + Math.min(0.99, d)], i * 4));
        return out;
      };
      v['uPuff[0]'] = pack(shown, 24);
      v['uRing[0]'] = pack(loops, 4);
      // one ball around all of it, so rays that miss need not look further
      const all = [...shown, ...loops];
      let cloud = [0, 0, 0, 0];
      if (all.length) {
        const mid = [0, 1, 2].map(i => all.reduce((n, x) => n + x.s.p[i], 0) / all.length);
        cloud = [...mid, Math.max(...all.map(x => Math.hypot(...mid.map((m, i) => x.s.p[i] - m)) + x.s.r * (x.s.ragged === undefined ? 2.5 : 1.5)))];
      }
      v.uCloud = cloud;
      v.uSmokeLit = tint.map(c => c * light);
    }
  };
};
