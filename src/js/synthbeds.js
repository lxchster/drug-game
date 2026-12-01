// Ambient layers made in code rather than recorded. Each is written round a circle, so
// it loops without a seam. A recording of the same name in src/sounds replaces it.
(() => {
  const TAU = Math.PI * 2;

  // a stereo canvas that wraps: add(start, length, pan, sample(i, seconds))
  function canvas(make, rate, seconds) {
    const n = Math.round(seconds * rate), buffer = make(2, n);
    const l = buffer.getChannelData(0), r = buffer.getChannelData(1);
    return {
      buffer, n, rate,
      add(at, secs, pan, sample) {
        const from = Math.round(at * rate), len = Math.round(secs * rate);
        const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
        for (let i = 0; i < len; i++) {
          const v = sample(i, i / rate), k = ((from + i) % n + n) % n;
          l[k] += v * gl; r[k] += v * gr;
        }
      }
    };
  }
  // the same numbers every time
  function dice(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

  window.MADE_SOUNDS = {
    // glass bowls: long overlapping tones that swell and die
    armonica(make, rate) {
      const c = canvas(make, rate, 36), rnd = dice(7), notes = [220, 261.6, 293.7, 329.6, 392, 440, 523.3];
      for (let k = 0; k < 18; k++) {
        const f = notes[Math.floor(rnd() * notes.length)], wob = 3 + rnd() * 3, secs = 8 + rnd() * 4;
        c.add(k * 2 + rnd(), secs, rnd() * 1.6 - 0.8, (i, t) => {
          const env = Math.min(1, t / 2.6) ** 2 * Math.exp(-t * 0.28) * Math.min(1, (secs - t) / 2);
          const v = 1 + 0.18 * Math.sin(TAU * wob * t);
          return env * v * (Math.sin(TAU * f * t) + 0.16 * Math.sin(TAU * f * 2.003 * t) + 0.06 * Math.sin(TAU * f * 3.01 * t));
        });
      }
      return c.buffer;
    },
    // a few voices holding vowels, breathing in their own time
    chant(make, rate) {
      const secs = 32, c = canvas(make, rate, secs), rnd = dice(19);
      const vowel = f => [[570, 80, 1], [840, 110, 0.55], [2400, 200, 0.14]].reduce((a, [at, wide, g]) => a + g * Math.exp(-(((f - at) / (wide * 1.7)) ** 2)), 0.04);
      for (const [f0, pan] of [[98, -0.5], [110, 0.4], [146.8, -0.15], [164.8, 0.65], [196, 0.1]]) {
        const size = 2048, table = new Float32Array(size);
        for (let h = 1; h <= 28; h++) {
          const amp = vowel(h * f0) / h ** 0.6, phase = rnd() * TAU;
          for (let i = 0; i < size; i++) table[i] += amp * Math.sin(TAU * h * i / size + phase);
        }
        // whole numbers of cycles over the loop, so nothing jumps at the join
        const pitch = Math.round(f0 * secs) / secs, breaths = 2 + Math.floor(rnd() * 3), start = rnd(), vib = Math.round((4.4 + rnd()) * secs) / secs;
        c.add(0, secs, pan, (i, t) => {
          const phase = (pitch * t + 0.0022 * pitch / vib * Math.sin(TAU * vib * t)) % 1;
          const x = phase * size, k = Math.floor(x), a = table[k % size], b = table[(k + 1) % size];
          return (a + (b - a) * (x - k)) * (0.35 + 0.65 * Math.sin(Math.PI * ((t * breaths / secs + start) % 1)) ** 2);
        });
      }
      return c.buffer;
    },
    // large skin drums and a shaker
    drums(make, rate) {
      const beat = 60 / 104, c = canvas(make, rate, beat * 16), rnd = dice(5);
      const hit = (at, f, secs, vol, pan, slap) => c.add(at, secs, pan, (i, t) => vol * (
        Math.sin(TAU * (f * t + f * 0.9 * (1 - Math.exp(-t * 30)) / 30)) * Math.exp(-t * 7 / secs)
        + slap * (rnd() * 2 - 1) * Math.exp(-t * 90)));
      for (let b = 0; b < 16; b++) {
        const at = b * beat;
        if (b % 4 === 0) hit(at, 52, 1.1, 1, 0, 0.25);
        if (b % 4 === 2) hit(at, 66, 0.8, 0.7, -0.3, 0.35);
        hit(at + beat * 0.5, 104, 0.35, 0.32, 0.5, 0.5);
        if (b % 8 === 7) { hit(at + beat * 0.25, 128, 0.25, 0.3, -0.6, 0.5); hit(at + beat * 0.75, 116, 0.25, 0.36, -0.6, 0.5); }
        for (let s = 0; s < 4; s++) c.add(at + s * beat / 4, 0.05, 0.3, (i, t) => (s % 2 ? 0.05 : 0.1) * (rnd() * 2 - 1) * Math.sin(Math.PI * t / 0.05));
      }
      return c.buffer;
    },
    // wind chimes, now and then
    chimes(make, rate) {
      const c = canvas(make, rate, 28), rnd = dice(31), notes = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093];
      for (let g = 0; g < 11; g++) {
        let at = g * 2.5 + rnd() * 1.5;
        for (let k = 0; k < 1 + Math.floor(rnd() * 4); k++) {
          const f = notes[Math.floor(rnd() * notes.length)], vol = 0.3 + rnd() * 0.7;
          c.add(at, 3.5, rnd() * 1.6 - 0.8, (i, t) => vol * Math.min(1, t / 0.004) * (Math.sin(TAU * f * t) * Math.exp(-t * 1.7) + 0.4 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 4)));
          at += 0.12 + rnd() * 0.4;
        }
      }
      return c.buffer;
    },
    clock(make, rate) {
      const c = canvas(make, rate, 4), rnd = dice(3);
      for (let s = 0; s < 4; s++) c.add(s + 0.1, 0.09, 0, (i, t) => ((rnd() * 2 - 1) * 0.5 + Math.sin(TAU * (s % 2 ? 1900 : 2500) * t)) * Math.exp(-t * 130));
      return c.buffer;
    },
    // something huge turning: a rumble, and metal meeting metal once a second
    machine(make, rate) {
      const secs = 12, c = canvas(make, rate, secs), rnd = dice(23);
      let low = 0;
      c.add(0, secs + 1, 0, (i, t) => {
        low = (low + 0.025 * (rnd() * 2 - 1)) / 1.025;
        const edge = Math.min(1, t, secs + 1 - t);      // the extra second folds over the start
        return low * 2.4 * edge * (0.75 + 0.25 * Math.sin(TAU * t / 2));
      });
      for (let s = 0; s < secs; s++) {
        const f = 90 + rnd() * 70, pan = s % 2 ? 0.45 : -0.45;
        c.add(s + (s % 4 === 3 ? 0.5 : 0), 1.4, pan, (i, t) => 0.35 * Math.min(1, t / 0.003) * Math.exp(-t * 5)
          * (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 2.41 * t) + 0.35 * Math.sin(TAU * f * 5.13 * t) * Math.exp(-t * 6) + (rnd() - 0.5) * Math.exp(-t * 40)));
      }
      return c.buffer;
    }
  };
})();
