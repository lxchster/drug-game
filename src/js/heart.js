// Your own heart, as you hear it from inside: the two valve sounds ("lub", "dub"),
// a small hollow ring from your chest, blood rushing in your ears when it pounds, and
// the outside world pushed back a little by each beat. It also keeps the beat times,
// so the picture can move at the moment each beat is heard.
window.createHeart = function (audio, out, outside) {
  const c = audio.ctx, rate = c.sampleRate;
  const clamp = v => Math.max(0, Math.min(1, v || 0));
  const rand = (a, b) => a + Math.random() * (b - a);
  const gain = v => { const g = c.createGain(); g.gain.value = v; return g; };

  function finish(buffer) {
    let peak = 0;
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) for (const x of buffer.getChannelData(ch)) peak = Math.max(peak, Math.abs(x));
    const tail = Math.floor(rate * 0.03);
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const d = buffer.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] *= Math.min(1, (d.length - 1 - i) / tail) / (peak || 1);
    }
    return buffer;
  }

  // one valve sound: two flaps closing a moment apart, each ringing the walls of the
  // heart (modes: [Hz, strength, seconds to die away]), with a soft knock of noise
  function valve({ length, modes, split, second, knock, knockHz, knockFade, drive }) {
    const buffer = c.createBuffer(1, Math.floor(rate * length), rate), d = buffer.getChannelData(0);
    for (const [at, weight] of [[0, 1], [split * rand(0.8, 1.2), second]]) {
      const start = Math.floor(at * rate);
      for (const [hz, amp, fade] of modes) {
        const f = hz * rand(0.93, 1.07), a = amp * weight * rand(0.85, 1.15);
        let phase = rand(-0.3, 0.3);
        for (let i = start; i < d.length; i++) {
          const t = (i - start) / rate;
          phase += 2 * Math.PI * f * (1 + 0.45 * Math.exp(-t / 0.018)) / rate;   // tightens, then settles
          d[i] += a * Math.sin(phase) * (1 - Math.exp(-t / 0.0045)) * Math.exp(-t / fade);
        }
      }
    }
    const k = 1 - Math.exp(-2 * Math.PI * knockHz / rate);
    let low = 0, lower = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / rate;
      low += ((Math.random() * 2 - 1) - low) * k;
      lower += (low - lower) * k;
      d[i] += lower * knock * (1 - Math.exp(-t / 0.003)) * Math.exp(-t / knockFade);
    }
    // a little saturation adds overtones, so small speakers can carry the beat too
    let most = 0;
    for (const x of d) most = Math.max(most, Math.abs(x));
    for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] / (most || 1) * drive);
    return finish(buffer);
  }

  // blood going past your eardrums: low noise that swells and drains away
  function surge() {
    const buffer = c.createBuffer(2, Math.floor(rate * 0.42), rate);
    const lowK = 1 - Math.exp(-2 * Math.PI * 330 / rate), highK = 1 - Math.exp(-2 * Math.PI * 110 / rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buffer.getChannelData(ch);
      let a = 0, b = 0, floor = 0;
      for (let i = 0; i < d.length; i++) {
        const x = i / rate / 0.1;
        a += ((Math.random() * 2 - 1) - a) * lowK;
        b += (a - b) * lowK;
        floor += (b - floor) * highK;
        d[i] = (b - floor) * x * x * Math.exp(2 * (1 - x));
      }
    }
    return finish(buffer);
  }

  const first = [0, 1, 2, 3].map(() => valve({
    length: 0.3, split: 0.026, second: 0.6, knock: 2.2, knockHz: 170, knockFade: 0.03, drive: 1.7,
    modes: [[36, 0.55, 0.05], [51, 0.7, 0.046], [72, 0.9, 0.04], [104, 0.72, 0.03], [152, 0.42, 0.02], [225, 0.2, 0.013]]
  }));
  const last = [0, 1, 2, 3].map(() => valve({
    length: 0.2, split: 0.02, second: 0.55, knock: 1.4, knockHz: 330, knockFade: 0.013, drive: 1.4,
    modes: [[61, 0.75, 0.027], [93, 1, 0.022], [134, 0.66, 0.016], [195, 0.34, 0.011], [285, 0.13, 0.007]]
  }));
  const rush = [0, 1, 2].map(surge);
  const any = list => list[Math.floor(Math.random() * list.length)];

  // chest: the beats pass a lowpass that opens as they get harder, plus a short hollow ring
  const level = gain(0);
  level.connect(out);
  const tone = c.createBiquadFilter();
  tone.type = 'lowpass'; tone.frequency.value = 260; tone.Q.value = 0.6;
  tone.connect(level);
  const hollow = c.createConvolver();
  hollow.buffer = audio.impulse(0.24, 4, 0.1);
  tone.connect(gain(0.22)).connect(hollow).connect(level);

  function play(buffer, t, volume, dest, speed = 1) {
    const s = c.createBufferSource(), g = gain(volume);
    s.buffer = buffer;
    s.playbackRate.value = speed;
    s.connect(g).connect(dest);
    s.start(t);
    s.onended = () => g.disconnect();
  }

  // the time from "lub" to "dub" shortens as the heart speeds up
  const systole = bpm => Math.max(0.17, Math.min(0.39, 0.5 - 0.0021 * bpm));

  let next = c.currentTime + 0.1, seen = c.currentTime, loud = 0, beats = [];

  return {
    output: level,

    // one beat that belongs to somewhere else, not to you
    thump(dest, t, volume) {
      play(any(first), t, volume, dest, 0.92);
      play(any(last), t + 0.31, volume * 0.6, dest, 0.92);
    },

    // called every frame. wanted: 0..1 how much it forces itself on you
    update({ bpm, resp, wanted, volume, present }) {
      const now = c.currentTime;
      loud += (clamp(wanted) - loud) * (1 - Math.exp(-Math.max(0, now - seen) * 2.2));
      seen = now;
      audio.steer(level.gain, volume * present * 0.65, 0.4);
      audio.steer(tone.frequency, 320 + 780 * loud * loud, 0.3);
      beats = beats.filter(b => b.t > now - 1.2);
      if (bpm < 12) { next = now + 0.2; return; }               // it has stopped
      if (next < now - 0.5) next = now;
      while (next < now + 0.15) {
        const t = Math.max(next, now), second = systole(bpm), force = rand(0.92, 1.08);
        beats.push({ t, second });
        if (loud > 0.03) {
          const volume1 = 0.85 * loud * force;
          play(any(first), t, volume1, tone, 0.94 + 0.12 * loud);
          play(any(last), t + second, volume1 * 0.55, tone, 0.97 + 0.08 * loud);
          const flood = clamp((loud - 0.35) / 0.65);
          if (flood > 0) play(any(rush), t + 0.055, 0.24 * flood * force, level);
          // each beat presses on your ears and the room dips behind it
          const dip = 0.3 * flood * present;
          if (dip > 0.01) {
            outside.gain.setTargetAtTime(1 - dip, t + 0.01, 0.018);
            outside.gain.setTargetAtTime(1, t + 0.11, 0.07);
          }
        }
        // never quite regular: a little quicker breathing in, slower breathing out
        const breath = Math.sin(t * 6.2832 * Math.max(4, resp) / 60) * 0.045 * (1 - loud);
        next = t + 60 / bpm * (1 + breath + rand(-0.012, 0.012));
      }
    },

    // 0..1 at this instant, timed to what is coming out of the speakers
    throb() {
      const now = c.currentTime - (c.outputLatency || c.baseLatency || 0);
      let most = 0;
      for (const b of beats) {
        for (const [at, size] of [[b.t, 1], [b.t + b.second, 0.32]]) {
          const x = now - at;
          if (x >= 0 && x < 0.6) most = Math.max(most, size * Math.min(1, x / 0.035) * Math.exp(-Math.max(0, x - 0.035) / 0.11));
        }
      }
      return most;
    }
  };
};
