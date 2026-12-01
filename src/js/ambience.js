// Soundscapes: a city beyond the window, a forest at night, and the places trips go.
// Built from layered recordings (see SOURCES.md) and synthesised layers. The room's
// sounds go through the "world" bus, so trips bend them; other places have their own.
(() => {
  const rand = (a, b) => a + Math.random() * (b - a);
  const choose = a => a[Math.floor(Math.random() * a.length)];

  /* ---- the places trips go ---- */

  // space: the shape of the echo. beds: [recording, level, speed, lowpass]
  // tones: [frequency, level, wave]   noise: [filter, frequency, q, level, swell rate, swell depth]
  // calls: [kind, shortest gap, longest gap]
  const SOUNDS = {
    wind: { space: 'vast', beds: [['gale', .34, .82, 5000], ['armonica', .1, .5, 2500]], calls: [['crow', 14, 34], ['gong', 40, 80]] },
    hush: { space: 'hall', beds: [['lift', .13, .62, 700], ['poolhall', .07, .6, 900]], tones: [[58, .008, 'sine'], [120, .002, 'sine']], calls: [['knock', 24, 60]] },
    void: { space: 'vast', beds: [['armonica', .2, .52, 4000], ['gale', .05, .5, 500]], tones: [[55, .022, 'sine'], [82.6, .012, 'sine']], calls: [['whale', 16, 38], ['gong', 22, 50]] },
    machine: { space: 'hall', beds: [['machine', .34, .55, 3000], ['machine', .14, .3, 600]], tones: [[38, .025, 'sawtooth']], calls: [['clank', 1.8, 3.6]] },
    cartoon: { space: 'open', beds: [['playground', .12, 1.18, 6000]], calls: [['boing', .8, 2.6]] },
    stomp: { space: 'hall', beds: [['crowd', .16, .86, 3000]], calls: [['boom', .62, .64]] },
    static: { space: 'tight', beds: [['crowd', .07, .62, 900]], noise: [['highpass', 2400, .5, .05, 7, .032], ['lowpass', 300, 1, .035, .4, .02]], calls: [['voices', 2.5, 6]] },
    choir: { space: 'vast', beds: [['chant', .26, .72, 4200], ['armonica', .12, .75, 5000]], tones: [[110, .008, 'sine']], calls: [['gong', 14, 30]] },
    digital: { space: 'hall', beds: [['lift', .08, 1.3, 2500], ['armonica', .06, 1.5, 6000]], tones: [[98, .007, 'square']], calls: [['blip', .25, .9]] },
    storm: { space: 'open', beds: [['gale', .55, 1.12, 9000], ['waves', .16, .6, 700]], calls: [['woosh', 3, 7], ['heart', 1.05, 1.1]] },
    underwater: { space: 'water', beds: [['underwater', .5, .8, 1100], ['bubbles', .1, .75, 1400]], tones: [[70, .014, 'sine']], calls: [['whale', 9, 22], ['bubble', .5, 2.5]] },
    crowd: { space: 'hall', beds: [['crowd', .2, .82, 2200], ['mall', .1, .8, 1800], ['church', .16, .8, 5000]], calls: [['gong', 30, 60]] },
    night: { space: 'open', beds: [['night_pond', .1, .92, 6000], ['city_road', .1, .85, 520]], calls: [['dog', 16, 40], ['gong', 40, 90]] },
    drums: { space: 'hall', beds: [['drums', .42, .94, 8000], ['chant', .08, .7, 2500]], calls: [['gong', 25, 55]] },
    beach: { space: 'open', beds: [['waves', .5, 1, 12000], ['gale', .05, .7, 1800]], calls: [['gull', 5, 15]] },
    cabin: { space: 'tight', beds: [['waves', .3, .8, 560], ['gale', .08, .7, 700]], calls: [['creak', 3, 8]] },
    fire: { space: 'open', beds: [['fire', .3, 1, 8000], ['gale', .08, .7, 900]], calls: [['crow', 20, 50]] },
    market: { space: 'hall', beds: [['supermarket', .22, .95, 4200], ['lift', .06, 1.1, 1500]], tones: [[100, .004, 'square'], [200, .0015, 'sine']], calls: [['blip', 5, 14]] },
    street: { space: 'open', beds: [['city_road', .08, .8, 800], ['night_pond', .07, .86, 3500], ['gale', .04, .8, 600]], calls: [['popping', 5, 12], ['clank', 9, 22], ['dog', 10, 26]] },
    woods: { space: 'open', beds: [['woods_birds', .34, 1, 11000], ['woods_wind', .18, .9, 5000]], calls: [['crow', 18, 40]] },
    garden: { space: 'open', beds: [['woods_birds', .22, 1, 11000], ['chimes', .12, .85, 8000], ['playground', .06, .92, 2200]], calls: [['dog', 30, 70]] },
    classroom: { space: 'hall', beds: [['playground', .08, .85, 1100], ['clock', .16, .9, 5000]], tones: [[120, .003, 'square']], calls: [['creak', 6, 15], ['knock', 25, 60]] },
    station: { space: 'hall', beds: [['subway', .22, .85, 3200], ['tunnel', .16, .8, 2400]], calls: [['gong', 35, 70]] }
  };

  window.createAmbience = audio => {
    let built = false, c, beds = {};
    const timers = {};

    const gain = v => { const g = c.createGain(); g.gain.value = v; return g; };
    const filter = (type, f, q = 0.7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };

    // brown noise: the low rush underneath synthetic layers
    function brownBuffer() {
      const b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
      for (let i = 0; i < 2000; i++) { const k = i / 2000; d[d.length - 2000 + i] = d[d.length - 2000 + i] * (1 - k) + d[i] * k; }
      return b;
    }
    function place(pos, dest, ref = 1.5, roll = 1, model = 'equalpower') {
      const p = c.createPanner();
      Object.assign(p, { panningModel: model, distanceModel: 'inverse', refDistance: ref, rolloffFactor: roll });
      p.positionX.value = pos[0]; p.positionY.value = pos[1]; p.positionZ.value = pos[2];
      p.connect(dest);
      return p;
    }

    // one note with a gain envelope and optional pitch glide
    function note(dest, t, dur, vol, f0, f1 = f0, type = 'sine', attack = 0.05) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.linearRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(dest);
      o.start(t); o.stop(t + dur + 0.1);
      o.onended = () => g.disconnect();
    }
    function puff(dest, t, dur, vol, f0, f1, q = 1, attack = 0.02) {
      const s = c.createBufferSource(), f = filter('bandpass', f0, q), g = c.createGain();
      s.buffer = audio.noiseBuf; s.loop = true;
      f.frequency.setValueAtTime(f0, t);
      f.frequency.linearRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(dest);
      s.start(t, Math.random()); s.stop(t + dur + 0.1);
      s.onended = () => g.disconnect();
    }
    // a sound that travels from one side to the other
    function passing(dest, dur, make) {
      const pan = c.createStereoPanner(), dir = Math.random() < 0.5 ? 1 : -1, t = c.currentTime;
      pan.pan.setValueAtTime(-dir, t);
      pan.pan.linearRampToValueAtTime(dir, t + dur);
      pan.connect(dest);
      make(pan, t);
      setTimeout(() => pan.disconnect(), (dur + 1) * 1000);
    }

    // a temporary source at a point, with the sound coming from further off darker
    function distant(dest, pos, secs, tone = 20000) {
      const p = place(pos, dest, 4, 0.8, 'HRTF'), f = filter('lowpass', tone);
      f.connect(p);
      setTimeout(() => { f.disconnect(); p.disconnect(); }, secs * 1000);
      return f;
    }
    const anyOf = set => { const names = audio.variants(set); return names.length ? choose(names) : set; };

    function build() {
      c = audio.ctx;
      brownSaved = brownBuffer();
      const s = audio.sampler;

      /* city: the street outside the window, and a flat that hums and ticks */
      const city = beds.city = { out: gain(0), muffle: filter('lowpass', 5000), level: gain(1) };
      city.window = place([0, 1.7, -5.8], city.muffle, 3.5, 0.55, 'HRTF');
      city.muffle.connect(city.out).connect(audio.world);
      city.loops = [s.loop('city_street', city.window, { gain: .55 }), s.loop('city_road', city.window, { gain: .28 })];
      city.indoor = gain(0);
      city.indoor.connect(audio.world);
      city.openOut = audio.valve(city.out, audio.world);
      city.openIndoor = audio.valve(city.indoor, audio.world);
      const hum = c.createOscillator(), hg = gain(0.004); hum.frequency.value = 100; hum.connect(hg).connect(city.indoor); hum.start();
      s.loop('clock', place([-2.9, 2.1, -4.6], city.indoor, 1.2, 1.4, 'HRTF'), { gain: .09 });

      /* forest */
      const forest = beds.forest = { out: gain(0), muffle: filter('lowpass', 15000) };
      forest.muffle.connect(forest.out).connect(audio.world);
      s.loop('woods_wind', forest.muffle, { gain: .3, rate: .9 });
      s.loop('night_pond', forest.muffle, { gain: .26 });
      s.loop('brook', place([7.4, 0.2, 2.0], forest.muffle, 2.2, 1.2, 'HRTF'), { gain: .6 });
      [[-6, .2, 7], [5.5, .2, -4], [-4.5, .2, -5]].forEach((p, i) => s.loop('cricket', place(p, forest.muffle, 2.2, 1.1), { gain: .16, rate: .93 + i * .07 }));
      // fires are heard indoors and out, so they have their own outputs
      forest.fires = [{ p: [-2.5, 0.4, -0.5], indoor: true }, { p: [-2.8, 0.4, 6.3], indoor: false }].map((f, i) => {
        const level = gain(0), node = place(f.p, level, 1.3, 1.3, 'HRTF');
        level.connect(audio.world);
        s.loop('fire', node, { gain: .75, rate: i ? .96 : 1.04 });
        return { ...f, level, open: audio.valve(level, audio.world), next: 0 };
      });
      forest.openOut = audio.valve(forest.out, audio.world);
      for (const key of ['owl_a', 'owl_b', 'wolf', 'dog_a', 'dog_b']) s.load(key, 'shot');
      s.load('frog', 'slices');
      built = true;
    }

    const due = (key, lo, hi, now) => {
      if (timers[key] === undefined) timers[key] = now + rand(1, hi);
      if (now < timers[key]) return false;
      timers[key] = now + rand(lo, hi);
      return true;
    };

    function cityEvents(now) {
      const out = beds.city.window, s = audio.sampler;
      if (due('car', 6, 18, now)) passing(out, 5, (d, t) => { puff(d, t, 4.6, rand(.05, .14), 240, rand(420, 760), 0.7, 2.2); puff(d, t + 1, 3.4, .018, 1800, 600, 0.8, 1.4); });
      if (due('siren', 50, 140, now)) passing(out, 11, (d, t) => { for (let i = 0; i < 9; i++) { const up = i % 2 === 0; note(d, t + i * 1.1, 1.2, .006 + .016 * Math.sin((i + 1) / 10 * 3.14), up ? 650 : 960, up ? 960 : 650, 'triangle', .15); } });
      if (due('dog', 30, 90, now)) s.shot(choose(['dog_a', 'dog_b']), distant(out, [rand(-14, 14), 1, -14], 9, 2400), { gain: .35, dur: 5, release: 1 });
      // someone else lives upstairs
      if (due('upstairs', 25, 75, now)) s.shot('knock', distant(audio.world, [rand(-2, 2), 4.5, rand(-3, 2)], 6, 420), { gain: .5, rate: rand(.6, .85), dur: 3 });
    }

    function forestEvents(now) {
      const forest = beds.forest, s = audio.sampler;
      const far = (secs, tone) => distant(forest.muffle, [rand(-14, 14), rand(1.5, 6), rand(-12, 14)], secs, tone);
      if (due('owl', 14, 40, now)) { const key = choose(['owl_a', 'owl_b']); s.shot(key, far(12, 6000), { gain: .5, dur: key === 'owl_b' ? 7 : 8, offset: 0, release: 1.2 }); }
      if (due('frog', 6, 18, now)) s.slice('frog', distant(forest.muffle, [rand(6.5, 8.5), .1, rand(-3, 7)], 4, 8000), { gain: .3 });
      if (due('wolf', 80, 200, now)) s.shot('wolf', distant(forest.muffle, [rand(-25, 25), 3, -28], 30, 3200), { gain: .42, release: 3 });
      if (due('twig', 22, 60, now)) { const n = far(3); puff(n, now, .05, .3, 1500, 600, 2, .002); puff(n, now + .22, .04, .16, 2200, 900, 3, .002); }
    }

    /* ---- building and playing the other places ---- */

    let brownSaved = null;
    const realms = new Map();   // name -> bed, so that one can fade out as the next fades in

    function buildRealm(name) {
      const def = SOUNDS[name] || SOUNDS.hush;
      const out = gain(0), nodes = [], loops = [];
      out.connect(audio.dream);
      const hold = n => { nodes.push(n); return n; };
      (def.beds || []).forEach(([key, level, rate, tone]) => {
        const f = filter('lowpass', tone);
        f.connect(out);
        loops.push(audio.sampler.loop(key, f, { gain: level, rate, fade: 3 }));
      });
      for (const [type, f, q, level, rate, depth] of def.noise || []) {
        const g = gain(level), src = c.createBufferSource(), flt = filter(type, f, q);
        src.buffer = type === 'highpass' ? audio.noiseBuf : brownSaved; src.loop = true; src.start(0, Math.random());
        src.connect(flt).connect(g).connect(out); hold(src);
        const o = c.createOscillator(), og = gain(depth); o.frequency.value = rate; o.connect(og).connect(g.gain); o.start(); hold(o);
      }
      for (const [f, level, wave] of def.tones || []) {
        const o = c.createOscillator(); o.type = wave; o.frequency.value = f; const g = gain(level); o.connect(g).connect(out); o.start(); hold(o);
        const l = c.createOscillator(), lg = gain(f * 0.006); l.frequency.value = 0.07 + Math.random() * 0.1; l.connect(lg).connect(o.frequency); l.start(); hold(l);
      }
      // have the one-off sounds ready
      for (const [kind] of def.calls || []) {
        if (kind === 'gull') ['gull_a', 'gull_b'].forEach(k => audio.sampler.load(k, 'shot'));
        if (kind === 'dog') ['dog_a', 'dog_b'].forEach(k => audio.sampler.load(k, 'shot'));
        if (['knock', 'crow'].includes(kind)) audio.sampler.load(kind, 'shot');
        if (kind === 'gong') audio.variants('sfx_gong').forEach(k => audio.sampler.load(k, 'shot'));
        if (kind === 'clank') audio.variants('sfx_metal').forEach(k => audio.sampler.load(k, 'shot'));
        if (kind === 'whale' || kind === 'bubble') audio.sampler.load(kind === 'whale' ? 'whale' : 'bubbles', 'slices', { gap: .35, longest: kind === 'whale' ? 6 : 1 });
        if (kind === 'creak') audio.sampler.load('creak_door', 'slices', { gap: .25, longest: 2 });
      }
      return { out, nodes, loops, def, due: {}, level: 0 };
    }

    function dropRealm(name) {
      const bed = realms.get(name);
      if (!bed) return;
      realms.delete(name);
      bed.loops.forEach(l => l.stop(1));
      bed.nodes.forEach(n => { try { n.stop(c.currentTime + 1.2); } catch (e) { /* done */ } });
      setTimeout(() => bed.out.disconnect(), 1800);
    }

    function call(kind, out, t) {
      const pan = c.createStereoPanner(); pan.pan.value = rand(-0.9, 0.9); pan.connect(out);
      setTimeout(() => pan.disconnect(), 14000);
      const s = audio.sampler;
      switch (kind) {
        case 'woosh': puff(pan, t, 2.2, rand(.05, .12), 250, rand(700, 1500), 1.2, 1.1); break;
        case 'clank': if (!s.shot(anyOf('sfx_metal'), pan, { gain: rand(.1, .3), rate: rand(.35, .65) })) puff(pan, t, .25, .16, rand(150, 400), 90, 6, .004); break;
        case 'boing': { const f = rand(180, 520); note(pan, t, .3, .035, f, f * choose([2.2, .45]), 'triangle', .02); break; }
        case 'boom': note(pan, t, .4, .17, 85, 38, 'sine', .01); puff(pan, t, .12, .09, 200, 90, 1, .004); break;
        case 'voices': for (let i = 0; i < 7; i++) puff(pan, t + i * rand(.13, .2), .15, rand(.025, .06), rand(350, 1000), rand(300, 900), 7, .04); break;
        case 'blade': puff(pan, t, .6, .05, 3500, 6500, 4, .25); break;
        case 'blip': { const f = choose([440, 660, 880, 1320, 1480]); note(pan, t, .12, .012, f, f, 'sine', .004); break; }
        case 'heart': audio.heart.thump(pan, t, .3); break;
        case 'popping': for (let i = 0; i < 3; i++) puff(pan, t + i * rand(.1, .35), .09, .18, rand(800, 1800), 300, 2, .002); break;
        case 'bubble': if (!s.slice('bubbles', pan, { gain: rand(.1, .28), rate: rand(.7, 1.4), cut: { gap: .35, longest: 1 } })) { const f = rand(250, 900); note(pan, t, .09, .03, f, f * 2.2, 'sine', .01); } break;
        case 'whale': s.slice('whale', pan, { gain: rand(.12, .3), rate: rand(.55, .9), attack: .4, release: 1.2, cut: { gap: .35, longest: 6 } }); break;
        case 'gong': s.shot(anyOf('sfx_gong'), pan, { gain: rand(.07, .18), rate: rand(.35, .6), attack: .5, release: 3 }); break;
        case 'gull': s.shot(choose(['gull_a', 'gull_b']), pan, { gain: rand(.08, .22), dur: 4, release: .8 }); break;
        case 'dog': s.shot(choose(['dog_a', 'dog_b']), pan, { gain: rand(.06, .16), rate: rand(.85, 1), dur: 3.5, release: .8 }); break;
        case 'crow': s.shot('crow', pan, { gain: rand(.1, .22), rate: rand(.8, 1) }); break;
        case 'knock': s.shot('knock', pan, { gain: rand(.08, .2), rate: rand(.55, .8), dur: 3 }); break;
        case 'creak': if (!s.slice('creak_door', pan, { gain: rand(.12, .3), rate: rand(.4, .75), cut: { gap: .25, longest: 2 } })) note(pan, t, .8, .014, rand(120, 200), rand(90, 160), 'sawtooth', .2); break;
      }
    }

    // wanted: { name: level } for every place that should be audible just now
    function realmUpdate(wanted, playing, now) {
      for (const name of [...realms.keys()]) {
        const bed = realms.get(name);
        if (wanted[name]) { bed.silent = 0; continue; }
        audio.steer(bed.out.gain, 0, 1.4);
        if (!bed.silent) bed.silent = now;
        else if (now - bed.silent > 7) dropRealm(name);
      }
      for (const [name, level] of Object.entries(wanted)) {
        if (!realms.has(name)) realms.set(name, buildRealm(name));
        const bed = realms.get(name);
        audio.steer(bed.out.gain, playing ? level : 0, 1.3);
        for (const [kind, lo, hi] of bed.def.calls || []) {
          if (bed.due[kind] === undefined) bed.due[kind] = now + rand(1.5, hi);
          if (bed.due[kind] < now + 0.1 && playing && level > 0.3) {
            const at = Math.max(now, bed.due[kind]);
            call(kind, bed.out, at);
            bed.due[kind] = at + rand(lo, hi);
          }
        }
      }
    }

    // here: 'city', 'forest' or 'realm:<sound>'. room is the one you are in, or left behind,
    // and echoes are other places drawing near or fading: [{ sound, amount }]
    function update(here, { indoors, blinds, fire, fx, playing, room = here, roomLevel = 1, echoes = [] }) {
      if (!audio.ctx || !audio.noiseBuf) return;
      if (!built) build();
      const now = audio.ctx.currentTime, k = 0.6;
      const elsewhere = here.startsWith('realm:') ? here.slice(6) : null;
      audio.elsewhere = !!elsewhere;
      const wanted = {};
      if (elsewhere) wanted[elsewhere] = 1;
      for (const e of echoes) if (e.amount > 0.02 && e.sound !== elsewhere) wanted[e.sound] = Math.max(wanted[e.sound] || 0, e.amount * 0.7);
      const space = elsewhere || (echoes.find(e => e.amount > 0.4) || {}).sound;
      if (space) audio.setSpace((SOUNDS[space] || SOUNDS.hush).space);
      realmUpdate(wanted, playing, now);
      audio.dreaming = realms.size > 0;

      const heightened = 1 + Math.min(.8, (fx.sharp || 0) + (fx.figure || 0) * 0.7);
      const city = beds.city, forest = beds.forest;
      const inCity = playing && room === 'city', inForest = playing && room === 'forest';
      // the place you are not in is unplugged altogether
      const outside = (bed, open, v) => { audio.steer(bed.gain, v, k); open(v); };
      outside(city.out, city.openOut, inCity ? 0.55 * roomLevel * heightened * (1 - blinds * 0.35) : 0);
      audio.steer(city.muffle.frequency, 5600 - blinds * 4200, 0.3);
      outside(city.indoor, city.openIndoor, inCity ? roomLevel * heightened : 0);
      outside(forest.out, forest.openOut, inForest ? roomLevel * (indoors ? 0.85 * (1 - blinds * 0.45) : 1.6) * heightened : 0);
      audio.steer(forest.muffle.frequency, indoors ? 2600 - blinds * 1500 : 15000, 0.25);
      for (const f of forest.fires) {
        const strength = f.indoor ? fire * (indoors ? 1 : 0.2) : (indoors ? 0.12 : 1);
        outside(f.level, f.open, inForest ? strength * roomLevel : 0);
      }
      if (inCity && roomLevel > 0.5) cityEvents(now);
      if (inForest && roomLevel > 0.5) forestEvents(now);
    }

    return { update, spaces: Object.fromEntries(Object.entries(SOUNDS).map(([k, v]) => [k, v.space])) };
  };
})();
