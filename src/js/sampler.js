// Real recordings: loaded from the game's own sounds folder when first wanted, then
// trimmed, levelled and (for ambience) made into seamless loops. Credits: SOURCES.md.
// Layers with no recording come from js/synthbeds.js.
(() => {
  const RATE = 32000;          // plenty for ambience, and half the memory
  const LOOP_SECONDS = 48;
  const KEEP_BYTES = 220e6;

  window.createSampler = audio => {
    const cache = new Map();   // key -> { promise, data, bytes, used }
    const list = () => window.SOUND_FILES || {};

    const decoder = () => new OfflineAudioContext(2, 1, RATE);
    const make = (channels, length) => decoder().createBuffer(channels, Math.max(1, length), RATE);

    function level(buffer, rms, peakMax) {
      let sum = 0, peak = 0, n = 0;
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const d = buffer.getChannelData(ch);
        for (let i = 0; i < d.length; i += 3) { sum += d[i] * d[i]; n++; }
        for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
      }
      const now = Math.sqrt(sum / Math.max(1, n));
      if (peak < 1e-5) return buffer;
      const g = Math.min(rms ? rms / Math.max(now, 1e-5) : 1e9, peakMax / peak, 40);
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const d = buffer.getChannelData(ch);
        for (let i = 0; i < d.length; i++) d[i] *= g;
      }
      return buffer;
    }

    function cut(source, from, length, fade = 0.004) {
      const out = make(source.numberOfChannels, length);
      const f = Math.min(Math.round(fade * RATE), length >> 1);
      for (let ch = 0; ch < source.numberOfChannels; ch++) {
        const d = out.getChannelData(ch);
        d.set(source.getChannelData(ch).subarray(from, from + length));
        for (let i = 0; i < f; i++) { d[i] *= i / f; d[length - 1 - i] *= i / f; }
      }
      return out;
    }

    // the end is folded into the beginning, so the seam cannot be heard
    function seamless(source) {
      const lead = source.duration > 12 ? Math.round(0.8 * RATE) : 0;
      const total = Math.min(source.length - lead, LOOP_SECONDS * RATE);
      const x = Math.min(Math.round(2.2 * RATE), Math.floor(total * 0.2));
      const length = total - x;
      const out = make(source.numberOfChannels, length);
      for (let ch = 0; ch < source.numberOfChannels; ch++) {
        const s = source.getChannelData(ch), d = out.getChannelData(ch);
        for (let i = 0; i < length; i++) d[i] = s[lead + i];
        for (let i = 0; i < x; i++) {
          const k = i / x;
          d[i] = s[lead + i] * Math.sin(k * Math.PI / 2) + s[lead + length + i] * Math.cos(k * Math.PI / 2);
        }
      }
      return level(out, 0.09, 0.92);
    }

    // separate events in a recording: footfalls, barks, hoots
    function slices(source, { gap = 0.09, longest = 1.6, floor = 0.12, most = 24 } = {}) {
      const d = source.getChannelData(0), step = Math.round(RATE * 0.01);
      const env = [];
      for (let i = 0; i + step <= d.length; i += step) {
        let p = 0;
        for (let j = i; j < i + step; j++) p = Math.max(p, Math.abs(d[j]));
        env.push(p);
      }
      const top = env.reduce((a, b) => Math.max(a, b), 0);
      const sorted = env.slice().sort((a, b) => a - b), noise = sorted[Math.floor(sorted.length * 0.2)] || 0;
      const on = Math.max(top * floor, noise * 2.5), quiet = Math.round(gap / 0.01);
      const out = [];
      let start = -1, still = 0;
      for (let i = 0; i <= env.length && out.length < most; i++) {
        const loud = i < env.length && env[i] > on;
        if (loud) { if (start < 0) start = i; still = 0; }
        else if (start >= 0) still++;
        const long = start >= 0 && (i - start) * 0.01 >= longest;
        if (start >= 0 && (still >= quiet || long || i === env.length)) {
          const from = Math.max(0, (start - 1) * step), to = Math.min(source.length, (i - (long ? 0 : still) + 5) * step);
          if (to - from > RATE * 0.04) out.push(level(cut(source, from, to - from, 0.006), 0, 0.8));
          start = -1; still = 0;
        }
      }
      return out.length ? out : [level(cut(source, 0, Math.min(source.length, longest * RATE)), 0, 0.8)];
    }

    const size = data => [].concat(data).reduce((n, b) => n + b.length * b.numberOfChannels * 4, 0);

    function trim() {
      let total = 0;
      for (const e of cache.values()) total += e.bytes || 0;
      if (total <= KEEP_BYTES) return;
      const old = [...cache.entries()].filter(([, e]) => e.data && performance.now() - e.used > 60000).sort((a, b) => a[1].used - b[1].used);
      for (const [k, e] of old) { cache.delete(k); total -= e.bytes; if (total <= KEEP_BYTES) break; }
    }

    // kind: 'loop' | 'shot' | 'slices'
    function load(key, kind = 'loop', options) {
      const id = key + ':' + kind;
      let e = cache.get(id);
      if (e) { e.used = performance.now(); return e.promise; }
      const file = list()[key];
      // no recording of this one: it may be a layer made in code
      const made = !file && kind === 'loop' && window.MADE_SOUNDS && window.MADE_SOUNDS[key];
      if (made) {
        e = { used: performance.now(), bytes: 0, data: null };
        cache.set(id, e);
        e.promise = new Promise(done => setTimeout(() => {
          e.data = level(made(make, RATE), 0.09, 0.92);
          e.bytes = size(e.data);
          trim();
          done(e.data);
        }, 0));
        return e.promise;
      }
      if (!file || !window.desktop || !window.desktop.sound) return Promise.resolve(null);
      e = { used: performance.now(), bytes: 0, data: null };
      cache.set(id, e);
      e.promise = window.desktop.sound(file)
        .then(bytes => bytes ? decoder().decodeAudioData(bytes.slice().buffer) : null)
        .then(buffer => {
          if (!buffer) return null;
          if (kind === 'loop') e.data = seamless(buffer);
          else if (kind === 'slices') e.data = slices(buffer, options);
          else {
            // one sound: drop the silence either side of it
            const d = buffer.getChannelData(0);
            let a = 0, b = d.length - 1;
            while (a < b && Math.abs(d[a]) < 0.01) a++;
            while (b > a && Math.abs(d[b]) < 0.006) b--;
            e.data = level(cut(buffer, a, Math.min(b - a + 1, 30 * RATE)), 0, 0.85);
          }
          e.bytes = size(e.data);
          trim();
          return e.data;
        })
        .catch(err => { console.warn('sound ' + key + ': ' + err.message); return null; });
      return e.promise;
    }

    const ready = (key, kind = 'loop') => { const e = cache.get(key + ':' + kind); if (e) e.used = performance.now(); return e ? e.data : null; };

    // a looping layer that fades itself in as soon as its recording is ready
    function loop(key, dest, { gain = 1, rate = 1, fade = 1.5, offset } = {}) {
      const c = audio.ctx;
      const out = c.createGain();
      out.gain.value = 0;
      out.connect(dest);
      let source = null, done = false;
      const handle = {
        key, out, wanted: gain,
        set(v, tc = 0.5) { handle.wanted = v; if (source) out.gain.setTargetAtTime(v, c.currentTime, tc); },
        rate(r) { if (source) source.playbackRate.setTargetAtTime(r, c.currentTime, 0.5); },
        stop(secs = 1) {
          done = true;
          out.gain.setTargetAtTime(0, c.currentTime, secs / 3);
          setTimeout(() => { if (source) try { source.stop(); } catch (e) { /* ended */ } out.disconnect(); }, secs * 1000 + 300);
        }
      };
      load(key, 'loop').then(buffer => {
        if (!buffer || done) return;
        source = c.createBufferSource();
        source.buffer = buffer; source.loop = true; source.playbackRate.value = rate;
        source.connect(out);
        source.start(0, offset !== undefined ? offset : Math.random() * buffer.duration);
        out.gain.setTargetAtTime(handle.wanted, c.currentTime, fade / 3);
      });
      return handle;
    }

    function fire(buffer, dest, { gain = 1, rate = 1, when = 0, pan, offset = 0, dur, attack = 0.003, release = 0.03 }) {
      const c = audio.ctx, t = Math.max(c.currentTime, when);
      const source = c.createBufferSource(), g = c.createGain();
      source.buffer = buffer; source.playbackRate.value = rate;
      const length = Math.min(dur || 1e9, (buffer.duration - offset) / rate);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + attack);
      g.gain.setValueAtTime(gain, t + Math.max(attack, length - release));
      g.gain.linearRampToValueAtTime(0.0001, t + Math.max(attack + 0.01, length));
      source.connect(g);
      let end = g, panner = null;
      if (pan !== undefined) { panner = c.createStereoPanner(); panner.pan.value = pan; g.connect(panner); end = panner; }
      end.connect(dest);
      source.start(t, offset);
      source.stop(t + length + 0.02);
      source.onended = () => { g.disconnect(); if (panner) panner.disconnect(); };
    }

    // play a whole recording once. Returns false if it is not loaded yet.
    function shot(key, dest, options = {}) {
      const buffer = ready(key, 'shot');
      if (!buffer) { load(key, 'shot'); return false; }
      fire(buffer, dest, options);
      return true;
    }

    // play one of the separate events found in a recording
    let last = {};
    function slice(key, dest, options = {}) {
      const all = ready(key, 'slices');
      if (!all) { load(key, 'slices', options.cut); return false; }
      let i = Math.floor(Math.random() * all.length);
      if (all.length > 1 && i === last[key]) i = (i + 1) % all.length;
      last[key] = i;
      fire(all[i], dest, options);
      return true;
    }

    return { load, ready, loop, shot, slice, get bytes() { return [...cache.values()].reduce((n, e) => n + (e.bytes || 0), 0); } };
  };
})();
