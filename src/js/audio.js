// Audio: a radio placed in the room (built-in music, your files or Spotify), the world
// around you, the places a trip takes you, and your own body. What reaches you is
// shaped by js/hearing.js: bent, brought inside your head, or cut off altogether.

// Runs on the audio thread. 'tap-player' smooths the incoming chunks from the Spotify
// tap into a steady stream; 'skip' catches fragments and repeats them.
const WORKLETS = `
registerProcessor('tap-player', class extends AudioWorkletProcessor {
  constructor() {
    super();
    this.size = sampleRate * 4;                 // two seconds of stereo
    this.ring = new Float32Array(this.size);
    this.read = 0; this.count = 0; this.primed = false;
    this.port.onmessage = e => {
      const d = e.data;
      for (let i = 0; i < d.length; i++) {
        this.ring[(this.read + this.count) % this.size] = d[i];
        if (this.count < this.size) this.count++; else this.read = (this.read + 1) % this.size;
      }
      // never let the delay creep upward
      const most = Math.round(sampleRate * 0.35) * 2, keep = Math.round(sampleRate * 0.12) * 2;
      if (this.count > most) { this.read = (this.read + this.count - keep) % this.size; this.count = keep; }
    };
  }
  process(inputs, outputs) {
    const left = outputs[0][0], right = outputs[0][1] || left;
    if (!this.primed && this.count >= Math.round(sampleRate * 0.08) * 2) this.primed = true;
    if (!this.primed) return true;
    for (let i = 0; i < left.length; i++) {
      if (this.count < 2) { this.primed = false; break; }
      left[i] = this.ring[this.read]; right[i] = this.ring[(this.read + 1) % this.size];
      this.read = (this.read + 2) % this.size; this.count -= 2;
    }
    return true;
  }
});
registerProcessor('skip', class extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'amount', defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' }]; }
  constructor() {
    super();
    this.len = sampleRate * 4;
    this.ring = [new Float32Array(this.len), new Float32Array(this.len)];
    this.w = 0; this.from = 0; this.pos = 0; this.size = 1; this.left = 0; this.wait = sampleRate;
  }
  process(inputs, outputs, params) {
    const input = inputs[0], out = outputs[0], amount = params.amount[0], n = out[0].length;
    for (let i = 0; i < n; i++) {
      for (let ch = 0; ch < 2; ch++) this.ring[ch][this.w] = input.length ? (input[ch] || input[0])[i] : 0;
      if (this.left <= 0 && amount > 0.04 && --this.wait <= 0) {
        this.size = Math.round(sampleRate * (0.07 + Math.random() * 0.22));
        this.from = (this.w - this.size + this.len) % this.len;
        this.left = this.size * (2 + Math.floor(Math.random() * (1 + amount * 5)));
        this.pos = 0;
        this.wait = Math.round(sampleRate * (0.4 + Math.random() * 3.4 * (1.1 - amount)));
      }
      if (this.left > 0) {
        const r = (this.from + this.pos) % this.len;
        const edge = Math.min(1, this.pos / 220, (this.size - this.pos) / 220);
        for (let ch = 0; ch < out.length; ch++) out[ch][i] = this.ring[ch][r] * edge;
        this.pos = (this.pos + 1) % this.size; this.left--;
      } else for (let ch = 0; ch < out.length; ch++) out[ch][i] = this.ring[ch][this.w];
      this.w = (this.w + 1) % this.len;
    }
    return true;
  }
});`;

// room shapes for the echo: [seconds, decay, brightness 0..1, gap before the first echo]
const SPACES = {
  room: [0.55, 3.5, 0.7, 0.004], tight: [0.35, 4, 0.5, 0.003], hall: [4.8, 2.6, 0.3, 0.03],
  vast: [7.5, 2.2, 0.18, 0.09], open: [1.7, 3.6, 0.35, 0.13], water: [3.2, 2.4, 0.05, 0.02], dead: [0.25, 5, 0.25, 0.002]
};

// effects that have a real recording: name -> [[recordings], level, speed, longest, spread]
const RECORDED = {
  gulp: [['drink'], 0.6, 1, 1.5], swallow: [['gulp'], 0.55, 0.9, 1.2], water: [['pour'], 0.28, 1, 1.6],
  knock: [['knock'], 0.7, 1, 4], creak: [['creak_door'], 0.3, 0.85, 2.2], pick: [['sfx_wood'], 0.35, 1.1, 0.8],
  bin: [['sfx_metal'], 0.35, 0.8, 1], door: [['sfx_door'], 0.4, 1, 2.5], switch: [['sfx_switch'], 0.4, 1, 0.5],   paper: [['sfx_paper'], 0.35, 1, 0.8]
};

// footfalls by surface: [recordings, level, speed, lowpass]
const STEPS = {
  wood: ['step_wood', 0.32, 1, 7000], stone: ['step_stone', 0.3, 1, 8000], grass: ['step_leaves', 0.22, 1, 9000],
  sand: ['step_gravel', 0.16, 0.75, 2600], snow: ['snowsteps', 0.32, 1, 9000], metal: ['step_stone', 0.28, 0.82, 5200, 'metal'],
  rubber: ['step_mud', 0.22, 1.5, 3200], ice: ['step_stone', 0.2, 1.35, 9000, 'metal'], water: ['step_mud', 0.35, 0.9, 5000]
};

window.GameAudio = class {
  constructor() {
    this.ctx = null;
    this.musicOn = true;
    this.volume = 0.6;
    this.radioVolume = 0.8;
    this.source = 'synth';          // synth | file | spotify
    this.tracks = [];
    this.index = 0;
    this.step = 0;
    this.nextNote = 0;
    this.nextBreath = 0;
    this.nextWhisper = 0;
    this.nextPhantom = 0;
    this.nextCrackle = 0;
    this.fx = {};
    this.ear = { gone: 0 };
    this.beat = 0;
    this.beats = [];
    this.energy = 0;
    this.onTrack = () => {};
    this.steered = new WeakMap();   // the value each setting was last sent towards
    this.valves = {};
    this.dreaming = false;          // whether anywhere else can be heard
    this.tapState = 'off';
    this.heardAt = 0;

    this.el = new Audio();
    this.el.addEventListener('ended', () => this.skip(1));
    this.el.addEventListener('error', () => { if (this.source === 'file' && this.el.src) this.onTrack('That file could not be played.'); });
  }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    const gain = v => { const g = c.createGain(); g.gain.value = v; return g; };
    const filter = (type, f, q = 0.7, db = 0) => {
      const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.gain.value = db; return n;
    };
    const osc = (f, type = 'sine') => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; };
    const chain = (...nodes) => { nodes.reduce((a, b) => a.connect(b)); return nodes[0]; };
    // a swept comb filter: the jet-like "folding"
    const flanger = (input, output, rate) => {
      const d = c.createDelay(0.05), back = gain(0.6), depth = gain(0.0042);
      d.delayTime.value = 0.006;
      osc(rate).connect(depth).connect(d.delayTime);
      input.connect(d); d.connect(back).connect(d); d.connect(output);
    };

    this.master = gain(this.volume);
    const comp = this.comp = c.createDynamicsCompressor();
    Object.assign(comp.threshold, { value: -16 }); comp.ratio.value = 6;
    // each heartbeat pushes everything but itself back for a moment
    this.pressed = gain(1);
    this.master.connect(this.pressed).connect(comp).connect(c.destination);

    // ---- the room you are in: muffled and echoed by intoxication, and it can fade away ----
    this.world = gain(1);
    this.outside = gain(1);
    this.lowpass = filter('lowpass', 16000);
    this.stutterGain = gain(1);
    this.dry = gain(1);
    this.wet = gain(0.08);
    const verb = c.createConvolver();
    verb.buffer = this.impulse(3.2, 2.6, 0.35);
    this.delay = c.createDelay(1.5);
    this.delay.delayTime.value = 0.33;
    this.feedback = gain(0);
    chain(this.world, this.outside, this.lowpass, this.stutterGain);
    chain(this.stutterGain, this.dry, this.master);
    chain(this.stutterGain, verb, this.wet, this.master);
    this.stutterGain.connect(this.delay);
    this.delay.connect(this.feedback).connect(this.delay);
    this.feedback.connect(this.master);
    this.flange = gain(0);
    flanger(this.stutterGain, this.flange, 0.23);
    this.flange.connect(this.master);
    // choppy gating
    this.chop = osc(9, 'square');
    this.chopDepth = gain(0);
    this.chop.connect(this.chopDepth).connect(this.stutterGain.gain);

    // ---- somewhere else: its own air and echo, untouched by the room's muffling ----
    this.dream = gain(1);
    this.dreamTone = filter('lowpass', 16000);
    this.dream.connect(this.dreamTone);
    this.dreamOut = gain(1.5);
    this.dreamTone.connect(this.dreamOut).connect(this.master);
    this.spaces = {};
    this.space = null;
    this.setSpace('hall');

    // pitch wobble shared by all synth oscillators
    this.lfo = osc(0.6);
    this.wob = gain(0);
    this.lfo.connect(this.wob);

    // ---- the radio: source -> small speaker -> your ears -> the room, and your head ----
    this.radioIn = gain(1);
    this.analyser = c.createAnalyser();
    this.analyser.fftSize = 512;
    this.analyser.smoothingTimeConstant = 0.5;
    this.bins = new Uint8Array(this.analyser.frequencyBinCount);
    const vib = c.createDelay(0.1);
    vib.delayTime.value = 0.02;
    this.vibDepth = gain(0);
    this.vibLfo = osc(0.5);
    this.vibLfo.connect(this.vibDepth).connect(vib.delayTime);
    this.radioGain = gain(this.radioVolume * 2.5);
    this.speakerOut = filter('lowpass', 9500);
    this.speakerIn = filter('highpass', 85);
    this.boxBody = filter('peaking', 240, 1, 3);
    this.boxPresence = filter('peaking', 2200, 0.8, 3.5);
    this.radioIn.connect(this.analyser);
    chain(this.radioIn, vib, this.radioGain, this.speakerIn, this.boxBody, this.boxPresence, this.speakerOut);

    this.skipIn = gain(1);
    this.skipOut = gain(1);
    this.speakerOut.connect(this.skipIn);
    this.skipIn.connect(this.skipOut);          // replaced by the repeater once it has loaded
    this.earTone = filter('lowpass', 18000);
    this.earLow = filter('lowshelf', 180);
    this.earHigh = filter('highshelf', 4200);
    this.earGain = gain(1);
    const ear = this.earGain;
    chain(this.skipOut, this.earTone, this.earLow, this.earHigh, ear);
    this.wahLfo = osc(7);
    this.wahDepth = gain(0);
    this.wahLfo.connect(this.wahDepth).connect(ear.gain);

    this.panner = c.createPanner();
    Object.assign(this.panner, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 2.2, rolloffFactor: 0.8 });
    this.panner.positionX.value = 2.35;
    this.panner.positionY.value = 0.85;
    this.panner.positionZ.value = -4.68;
    this.radioPlace = gain(1);                   // how much still comes from the speaker
    this.radioDrift = c.createStereoPanner();
    chain(ear, this.panner, this.radioPlace, this.radioDrift, this.master);
    // early reflections off the walls, not positional
    const room = c.createConvolver();
    room.buffer = this.impulse(0.55, 3.5, 0.7);
    this.radioRoom = gain(0.28);
    chain(ear, this.radioRoom, room, this.master);
    // inside your head: wide and close
    this.inside = gain(0);
    const merge = c.createChannelMerger(2), late = c.createDelay(0.05);
    late.delayTime.value = 0.017;
    ear.connect(this.inside);
    this.inside.connect(merge, 0, 0);
    this.inside.connect(late).connect(merge, 0, 1);
    merge.connect(this.master);
    // the space opening up round the music
    const bigVerb = c.createConvolver();
    bigVerb.buffer = this.impulse(5.5, 2.4, 0.22);
    this.radioVerb = gain(0);
    chain(ear, this.radioVerb, bigVerb, this.master);
    this.radioSwirl = gain(0);
    flanger(ear, this.radioSwirl, 0.14);
    this.radioSwirl.connect(this.master);
    this.radioEcho = gain(0);
    const echo = c.createDelay(1.5), again = gain(0.45), darker = filter('lowpass', 3200);
    echo.delayTime.value = 0.41;
    ear.connect(this.radioEcho).connect(echo);
    echo.connect(darker).connect(again).connect(echo);
    darker.connect(this.master);
    this.echoTime = echo.delayTime;
    this.echoBack = again.gain;

    this.music = gain(0.9);
    this.music.connect(this.radioIn);
    this.fileGain = gain(0.75);
    c.createMediaElementSource(this.el).connect(this.fileGain).connect(this.radioIn);

    this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // room tone
    const tone = this.noiseSource();
    this.roomTone = gain(0.03);
    tone.connect(filter('lowpass', 260)).connect(this.roomTone).connect(this.world);

    // live sound handed over from the Spotify app
    this.tapGain = gain(0.75);
    this.tapGain.connect(this.radioIn);

    // music that is not there: far away and indistinct
    this.phantomIn = gain(0);
    const distant = filter('highpass', 220), faintly = gain(0.2);
    chain(this.phantomIn, filter('lowpass', 900), distant, bigVerb);
    chain(distant, faintly, this.master);

    // ---- your own body ----
    this.body = gain(1);
    this.body.connect(this.master);
    // tinnitus bypasses the muffling: it is inside your head
    const ring = osc(6100);
    this.ring = gain(0);
    ring.connect(this.ring).connect(this.master);
    // the rising whine of a breakthrough
    this.whine = osc(900);
    this.whine2 = osc(1352);
    this.whineGain = gain(0);
    this.whine.connect(this.whineGain);
    this.whine2.connect(this.whineGain);
    this.whineGain.connect(this.master);
    // what is left when the outside has gone: a low turning hum
    this.droneGain = gain(0);
    const droneTone = filter('lowpass', 520);
    droneTone.connect(this.droneGain).connect(this.master);
    this.droneOscs = [1, 1.498, 2.012, 3.03].map((m, i) => {
      const o = osc(55 * m, i < 2 ? 'sine' : 'triangle'), g = gain([0.6, 0.35, 0.18, 0.07][i]);
      o.connect(g).connect(droneTone);
      const slow = osc(0.05 + i * 0.037), depth = gain(g.gain.value * 0.6);
      slow.connect(depth).connect(g.gain);
      return { o, m };
    });

    // (past the compressor, so that a hard beat does not drag the whole mix down with it)
    this.heart = createHeart(this, c.destination, this.pressed);

    this.sampler = createSampler(this);
    // recorded breathing, paced to your own
    this.breathLoop = this.sampler.loop('breath', this.body, { gain: 0 });
    for (const [names] of Object.values(RECORDED)) names.forEach(n => this.variants(n).forEach(v => this.sampler.load(v, 'shot')));
    for (const [set] of Object.values(STEPS)) this.variants(set).forEach(v => this.sampler.load(v, 'slices', { gap: 0.1, longest: 0.7 }));

    // the branches that are silent most of the time
    const valve = (name, from, to, tail) => { this.valves[name] = this.valve(from, to, tail); };
    valve('delay', this.feedback, this.master);
    valve('flange', this.flange, this.master);
    valve('chop', this.chopDepth, this.stutterGain.gain, 3);
    valve('radio', this.radioDrift, this.master);
    valve('radioRoom', room, this.master);
    valve('inside', merge, this.master);
    valve('bigVerb', bigVerb, this.master, 9);
    valve('phantom', faintly, this.master, 9);
    valve('swirl', this.radioSwirl, this.master);
    valve('echo', darker, this.master, 12);
    valve('wah', this.wahDepth, ear.gain, 3);
    valve('vib', this.vibDepth, vib.delayTime, 5);
    valve('ring', this.ring, this.master);
    valve('whine', this.whineGain, this.master);
    valve('drone', this.droneGain, this.master, 8);
    valve('breath', this.breathLoop.out, this.body);
    valve('dream', this.dreamOut, this.master, 12);

    this.worklets = this.loadWorklets();
    if (this.speaker) this.setSpeaker(this.speaker);
    this.nextNote = this.nextBreath = this.nextWhisper = this.nextPhantom = c.currentTime + 0.1;
    this.sync();
  }

  async loadWorklets() {
    const c = this.ctx;
    try {
      const url = URL.createObjectURL(new Blob([WORKLETS], { type: 'text/javascript' }));
      await c.audioWorklet.addModule(url);
      this.repeater = new AudioWorkletNode(c, 'skip', { numberOfInputs: 1, outputChannelCount: [2] });
      this.skipping = false;
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  }

  // the names a recording set goes by: 'step_wood' may be step_wood_1, step_wood_2...
  variants(name) {
    const files = window.SOUND_FILES || {};
    if (files[name]) return [name];
    return Object.keys(files).filter(k => k.startsWith(name + '_') && /_\d+$/.test(k));
  }

  /* ---- radio controls ---- */

  addFiles(files) {
    const added = [...files].filter(f => f.type.startsWith('audio') || /\.(mp3|wav|ogg|m4a|aac|flac|opus|webm)$/i.test(f.name))
      .map(f => ({ name: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f) }));
    if (!added.length) return 0;
    const first = this.tracks.length;
    this.tracks.push(...added);
    this.musicOn = true;
    this.play(first);
    return added.length;
  }

  play(i) {
    if (!this.tracks.length) return;
    this.index = (i + this.tracks.length) % this.tracks.length;
    this.source = 'file';
    this.el.src = this.tracks[this.index].url;
    this.sync();
    this.onTrack();
  }

  skip(n) { if (this.source === 'file') this.play(this.index + n); }

  setSource(source) {
    const was = this.source;
    this.source = source;
    if (source === 'file' && !this.el.src && this.tracks.length) this.el.src = this.tracks[this.index].url;
    if (source === 'spotify' && was !== 'spotify') this.startTap();
    if (source !== 'spotify' && was === 'spotify') this.stopTap();
    this.sync();
    this.onTrack();
  }

  /* ---- Spotify: play the app's live sound from the radio ---- */

  async startTap() {
    const c = this.ctx;
    if (!c || !window.desktop) { this.tapState = 'unavailable'; this.onTrack(); return; }
    this.tapState = 'starting';
    if (!await this.worklets) { this.tapState = 'unavailable'; this.onTrack(); return; }
    if (this.source !== 'spotify') return;
    this.dropTapNode();
    const node = this.tapNode = new AudioWorkletNode(c, 'tap-player', { numberOfInputs: 0, outputChannelCount: [2] });
    node.connect(this.tapGain);
    window.desktop.tapStart(c.sampleRate, bytes => this.feed(bytes), line => this.status(line));
  }

  feed(bytes) {
    if (!this.tapNode) return;
    const samples = new Float32Array(bytes.slice().buffer);
    for (let i = 0; i < samples.length; i += 97) {
      if (Math.abs(samples[i]) > 0.002) { this.heardAt = performance.now(); break; }
    }
    this.tapNode.port.postMessage(samples, [samples.buffer]);
  }

  status(line) {
    const word = line.split(' ')[0];
    const next = { WAITING: 'waiting', READY: 'ready', ERROR: 'error', MISSING: 'unavailable', STOPPED: 'error' }[word];
    if (next) { this.tapState = next; this.tapError = line; this.onTrack(); }
  }

  dropTapNode() {
    if (this.tapNode) { this.tapNode.disconnect(); this.tapNode = null; }
  }

  stopTap() {
    if (window.desktop) window.desktop.tapStop();
    this.dropTapNode();
    this.tapState = 'off';
    this.heardAt = 0;
  }

  get hearing() { return performance.now() - this.heardAt < 1500 && this.heardAt > 0; }

  setPower(on) { this.musicOn = on; this.sync(); this.onTrack(); }

  sync() {
    if (this.source === 'file' && this.musicOn && this.el.src) this.el.play().catch(() => {});
    else this.el.pause();
  }

  // is the radio producing sound the game can hear and bend?
  get playing() {
    if (!this.musicOn) return false;
    if (this.source === 'spotify') return this.hearing;
    return !(this.source === 'file' && !this.tracks.length);
  }

  // how much of the music actually reaches you
  get audible() { return 1 - (this.ear.gone || 0); }

  // the radio moves with you to wherever you are
  setSpeaker(pos) {
    this.speaker = pos;
    if (!this.panner) return;
    [this.panner.positionX, this.panner.positionY, this.panner.positionZ].forEach((p, i) => { p.value = pos[i]; });
  }

  listener(pos, fwd) {
    if (!this.ctx) return;
    const l = this.ctx.listener, t = this.ctx.currentTime;
    if (!l.positionX) return;
    const now = [...pos, ...fwd];
    if (this.stood && now.every((v, i) => Math.abs(v - this.stood[i]) < 0.015)) return;
    this.stood = now;
    [l.positionX, l.positionY, l.positionZ].forEach((p, i) => p.setTargetAtTime(pos[i], t, 0.06));
    [l.forwardX, l.forwardY, l.forwardZ].forEach((p, i) => p.setTargetAtTime(fwd[i], t, 0.06));
  }

  // the echo of the place you are standing in; changes cross over gently
  setSpace(name) {
    if (!this.ctx || this.space === name) return;
    const c = this.ctx, now = c.currentTime;
    if (!this.spaces[name]) {
      const [sec, decay, bright, gap] = SPACES[name] || SPACES.hall;
      const conv = c.createConvolver(), send = c.createGain(), out = c.createGain();
      conv.buffer = this.impulse(sec, decay, bright, gap);
      send.gain.value = 0;
      out.gain.value = name === 'dead' ? 0.2 : name === 'open' ? 0.4 : 0.55;
      this.dreamTone.connect(send).connect(conv).connect(out).connect(this.master);
      this.spaces[name] = send;
      this.valves['space:' + name] = this.valve(out, this.master, 12);
    }
    for (const [key, send] of Object.entries(this.spaces)) send.gain.setTargetAtTime(key === name ? 1 : 0, now, 0.9);
    this.space = name;
  }

  /* ---- keeping the audio thread light ---- */

  // glide a setting towards a value, but only say so when the value has moved
  steer(param, v, tc) {
    const last = this.steered.get(param);
    if (last !== undefined && Math.abs(v - last) <= 1e-4 + Math.abs(v) * 5e-4) return;
    this.steered.set(param, v);
    param.setTargetAtTime(v, this.ctx.currentTime, tc);
  }

  // a connection that is pulled out once nothing has come through for a while (long
  // enough for any echo to die away). Call it each frame with how loud it should be.
  valve(from, to, tail = 6) {
    let on = true, used = this.ctx.currentTime;
    return level => {
      const now = this.ctx.currentTime;
      if (level > 0.001) { used = now; if (!on) { from.connect(to); on = true; } }
      else if (on && now - used > tail) { from.disconnect(to); on = false; }
    };
  }

  repeat(amount) {
    if (!this.repeater || !this.repeater.parameters) return;
    const now = this.ctx.currentTime;
    if (amount > 0.02) this.repeated = now;
    const wanted = now - (this.repeated || -100) < 5;
    if (wanted !== this.skipping) {
      this.skipping = wanted;
      this.skipIn.disconnect();
      if (wanted) { this.skipIn.connect(this.repeater); this.repeater.connect(this.skipOut); }
      else { this.repeater.disconnect(); this.skipIn.connect(this.skipOut); }
    }
    this.steer(this.repeater.parameters.get('amount'), amount, 0.2);
  }

  /* ---- synthesis helpers ---- */

  noiseSource() {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    s.start(0, Math.random());
    return s;
  }

  // an echo: noise dying away, darker as it goes, with a few distinct early bounces
  impulse(sec, decay, bright = 1, gap = 0) {
    const c = this.ctx, len = Math.floor(c.sampleRate * (sec + gap)), start = Math.floor(c.sampleRate * gap);
    const b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let held = 0;
      for (let i = start; i < len; i++) {
        const k = (i - start) / (len - start);
        const open = Math.min(1, bright + (1 - bright) * Math.pow(1 - k, 6));
        held += ((Math.random() * 2 - 1) - held) * open;
        d[i] = held * Math.pow(1 - k, decay) * (0.6 + 0.4 / Math.sqrt(open));
      }
      for (let n = 0; n < 6; n++) {
        const at = start + Math.floor(Math.random() * c.sampleRate * Math.min(0.09, sec / 3));
        if (at < len) d[at] += (Math.random() < 0.5 ? -1 : 1) * 0.5 * (1 - n / 7);
      }
    }
    return b;
  }

  tone(freq, t, dur, gain, type, dest, attack = 0.01) {
    const c = this.ctx;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    this.wob.connect(o.detune);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + dur + 0.05);
    o.onended = () => { try { this.wob.disconnect(o.detune); } catch (e) { /* already gone */ } g.disconnect(); };
  }

  kick(t, gain, dest, f0 = 120) {
    const c = this.ctx;
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + 0.3);
    o.onended = () => g.disconnect();
  }

  hiss(t, dur, gain, freq, q, dest, attack = 0.005) {
    const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(dest);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
    s.onended = () => g.disconnect();
  }

  // a footfall on the given surface, from a recording
  footstep(surface) {
    const c = this.ctx;
    if (!c) return;
    const [set, level, speed, tone, ring] = STEPS[surface] || STEPS.stone;
    const out = c.createBiquadFilter();
    out.type = 'lowpass'; out.frequency.value = tone;
    out.connect(this.elsewhere ? this.dream : this.world);
    setTimeout(() => out.disconnect(), 2500);
    const options = { gain: level * (0.8 + Math.random() * 0.35), rate: speed * (0.93 + Math.random() * 0.14), dur: 0.7, release: 0.15 };
    const names = this.variants(set);
    const played = names.length && this.sampler.slice(names[Math.floor(Math.random() * names.length)], out, { ...options, cut: { gap: 0.1, longest: 0.7 } });
    if (ring === 'metal') this.tone(310 + Math.random() * 90, c.currentTime, 0.45, 0.012, 'sine', out, 0.004);
    if (!played) { this.kick(c.currentTime, 0.1, out, 150); this.hiss(c.currentTime, 0.06, 0.03, 1100, 1, out); }
  }

  // short sound effects for things your hands do, and things you hear
  sfx(name) {
    const c = this.ctx;
    if (!c) return;
    if (name.startsWith('step-')) return this.footstep(name.slice(5));
    const t = c.currentTime, out = this.elsewhere ? this.dream : this.world, me = this.master;
    const real = RECORDED[name];
    if (real) {
      const [sets, level, rate, dur] = real;
      const names = sets.flatMap(n => this.variants(n));
      const inHead = name === 'gulp' || name === 'swallow' || name === 'crunch' || name === 'bubbles';
      if (names.length && this.sampler.shot(names[Math.floor(Math.random() * names.length)], inHead ? me : out, { gain: level, rate: rate * (0.95 + Math.random() * 0.1), dur, release: 0.2 })) return;
    }
    switch (name) {
      case 'gulp': for (let i = 0; i < 3; i++) this.kick(t + i * 0.36, 0.22, me, 190); break;
      case 'swallow': this.kick(t, 0.25, me, 170); break;
      case 'crunch': for (let i = 0; i < 5; i++) this.hiss(t + i * 0.05 * Math.random(), 0.05, 0.2, 1400 + Math.random() * 2000, 2, me); break;
      case 'lighter': this.hiss(t, 0.05, 0.25, 4800, 5, out); this.hiss(t + 0.09, 0.9, 0.04, 1800, 0.6, out, 0.1); break;
      case 'inhale': this.hiss(t, 1.1, 0.12, 1500, 0.9, me, 0.5); break;
      case 'exhale': this.hiss(t, 1.7, 0.13, 650, 0.6, me, 0.25); break;
      case 'sniff': this.hiss(t, 0.45, 0.28, 2300, 1.4, me, 0.2); break;
      case 'sniffsoft': this.hiss(t, 1.5, 0.09, 1900, 1.1, me, 0.5); break;
      case 'puff': this.hiss(t, 0.3, 0.13, 800, 1.2, me, 0.04); break;
      case 'snap': this.hiss(t, 0.28, 0.2, 1400, 1.5, me, 0.07); break;
      case 'cough': [0, 0.28, 0.62].forEach((o, i) => { this.hiss(t + o, 0.2, 0.34 - i * 0.07, 650, 1.1, me, 0.008); this.hiss(t + o, 0.12, 0.2 - i * 0.04, 1700, 1.5, me, 0.006); this.kick(t + o, 0.18, me, 170); }); break;
      case 'balloon': this.hiss(t, 1.3, 0.16, 800, 3, me, 0.3); break;
      case 'paper': this.hiss(t, 0.14, 0.1, 3600, 1, me, 0.02); break;
      case 'pick': this.kick(t, 0.12, out, 260); this.hiss(t, 0.07, 0.07, 2500, 1, out); break;
      case 'water': for (let i = 0; i < 5; i++) this.hiss(t + i * 0.07, 0.16, 0.05, 900 + Math.random() * 1500, 2.5, out, 0.04); break;
      case 'wipe': this.hiss(t, 0.28, 0.09, 1900, 3.5, out, 0.12); break;
      case 'bin': this.kick(t, 0.3, out, 140); this.hiss(t, 0.2, 0.08, 900, 1, out); break;
      case 'blinds': for (let i = 0; i < 14; i++) this.hiss(t + i * 0.05, 0.04, 0.09, 2200 + Math.random() * 900, 3, out); break;
      case 'switch': this.hiss(t, 0.025, 0.18, 3200, 4, out); break;
      case 'creak': this.tone(95, t, 0.5, 0.05, 'sawtooth', out, 0.1); this.hiss(t, 0.5, 0.07, 400, 1, out, 0.1); break;
      case 'swell': [220, 330, 441].forEach((f, i) => this.tone(f, t + i * 0.08, 3.4, 0.022, 'sine', me, 1.8)); break;
      case 'crackle': for (let i = 0; i < 40; i++) this.hiss(t + Math.random() * 2.2, 0.02, 0.1, 1800 + Math.random() * 6000, 6, me, 0.002); this.tone(400, t, 3, 0.03, 'sawtooth', me, 2.4); break;
      case 'giggle': for (let i = 0; i < 7; i++) this.tone(340 + Math.sin(i * 2.4) * 70 - i * 9, t + i * 0.15, 0.12, 0.05, 'triangle', out, 0.02); break;
      case 'thud': this.kick(t + 0.6, 0.6, me, 90); this.hiss(t + 0.6, 0.18, 0.12, 300, 1, me); break;
      case 'zap': for (let i = 0; i < 3; i++) { this.tone(1400 - i * 300, t + i * 0.4, 0.06, 0.05, 'sawtooth', me, 0.004); this.hiss(t + i * 0.4, 0.05, 0.1, 3000, 2, me); } break;
      case 'grind': for (let i = 0; i < 12; i++) this.hiss(t + i * 0.11, 0.07, 0.07, 700 + Math.random() * 500, 7, me, 0.02); break;
      case 'breath': for (let i = 0; i < 6; i++) this.hiss(t + i * 0.55, 0.4, 0.12, i % 2 ? 600 : 1000, 0.8, me, 0.18); break;
      case 'scratch': for (let i = 0; i < 9; i++) this.hiss(t + i * 0.13, 0.08, 0.06, 3200 + Math.random() * 1500, 2, me, 0.02); break;
      case 'yawn': this.tone(210, t, 1.6, 0.04, 'triangle', me, 0.7); this.hiss(t, 1.6, 0.07, 700, 1.2, me, 0.8); break;
      case 'retch': for (let i = 0; i < 3; i++) { this.hiss(t + i * 1.2, 0.5, 0.3, 480, 2.5, me, 0.08); this.tone(120, t + i * 1.2, 0.5, 0.08, 'sawtooth', me, 0.06); } this.sfx('water'); break;
      case 'rewind': for (let i = 0; i < 8; i++) this.tone(900 - i * 80, t + i * 0.035, 0.07, 0.04, 'sine', me, 0.005); break;
      case 'knock': for (let i = 0; i < 3; i++) { this.kick(t + i * 0.34, 0.4, out, 210); this.hiss(t + i * 0.34, 0.05, 0.12, 700, 2, out); } break;
      case 'buzz': for (let i = 0; i < 2; i++) this.tone(155, t + i * 0.75, 0.45, 0.09, 'square', out, 0.02); break;
      case 'siren': for (let i = 0; i < 8; i++) this.tone(i % 2 ? 610 : 810, t + i * 0.55, 0.6, 0.012 + 0.012 * Math.sin(i / 7 * 3.14), 'sine', out, 0.1); break;
      case 'whisper': { const pan = c.createStereoPanner(); pan.pan.value = Math.random() < 0.5 ? -1 : 1; pan.connect(out);
        [0, 0.16, 0.45, 0.62].forEach((o, i) => this.hiss(t + o, 0.18, 0.14, [900, 1700, 700, 1300][i], 8, pan, 0.04));
        setTimeout(() => pan.disconnect(), 1800); break; }
      case 'scribble': for (let i = 0; i < 14; i++) this.hiss(t + i * 0.09 + Math.random() * 0.03, 0.06, 0.05, 4200, 3, me, 0.015); break;
    }
  }

  scheduleMusic(t, step, dest = this.music) {
    const chords = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 64]];
    const ch = chords[Math.floor(step / 16) % 4];
    const hz = m => 440 * Math.pow(2, (m - 69) / 12);
    const lush = Math.min(1, (this.fx.reverb || 0) + (this.fx.glow || 0));
    if (step % 16 === 0) {
      ch.forEach(n => {
        this.tone(hz(n), t, 3.4, 0.035 + 0.02 * lush, 'triangle', dest, 0.5);
        if (lush > 0.35) this.tone(hz(n + 12) * 1.004, t, 3.8, 0.012 * lush, 'sine', dest, 1.2);
      });
    }
    if (step % 8 === 0 || step % 16 === 10) this.tone(hz(ch[0] - 24), t, 0.5, 0.13, 'sine', dest);
    if (step % 4 === 0) { this.kick(t, 0.22, dest); if (dest === this.music) this.beats.push(t); }
    if (step % 4 === 2) this.hiss(t, 0.06, 0.05, 8000, 1, dest);
    const pat = [0, 2, 1, 3, 2, 1, 3, 2];
    if (step % 2 === 1 || lush > 0.5) {
      this.tone(hz(ch[pat[step % 8]] + 12), t, 0.28, 0.022, 'sine', dest);
    }
  }

  // Called every frame with the current effect state, vitals and what you can hear.
  update(fx, vitals, calm, ear) {
    const c = this.ctx;
    if (!c) return;
    this.fx = fx;
    this.ear = ear;
    const now = c.currentTime, k = 0.15;
    const frames = Math.max(0, Math.min(6, (now - (this.updated ?? now)) * 60));   // sixtieths since last time
    this.updated = now;
    const clamp = v => Math.max(0, Math.min(1, v || 0));
    const set = (param, v, tc = k) => this.steer(param, v, tc);
    const open = (name, level) => this.valves[name](level);
    set(this.master.gain, this.volume, 0.05);

    // the room
    const away = clamp(ear.gone);
    set(this.outside.gain, Math.pow(1 - away, 1.6), 0.35);
    set(this.lowpass.frequency, 16000 * Math.pow(0.035, clamp(Math.max(fx.muffle, away * 0.95))) + 120);
    set(this.wet.gain, 0.08 + clamp(Math.max(fx.reverb, away * 1.4 * (1 - away))) * 0.8);
    set(this.feedback.gain, clamp((fx.reverb || 0) - 0.3) * 0.5 + clamp(fx.wobble) * 0.15);
    set(this.delay.delayTime, 0.33 - clamp(fx.wobble - 0.6) * 0.5, 0.4);
    set(this.flange.gain, clamp((fx.fold || 0) * 0.8 + (fx.hole || 0) * 0.7 + (fx.hyper || 0) * 0.3 + (fx.flange || 0) * 0.6));
    const st = clamp(fx.stutter);
    set(this.stutterGain.gain, 1 - st * 0.35);
    set(this.chopDepth.gain, st * 0.35);

    // the radio, as your ears have it
    const faint = clamp(away * 1.15);                          // slipping away, before it is gone
    const reach = Math.pow(1 - away, 1.8) * (1 + (ear.level || 0));
    const muffle = clamp(Math.max(ear.muffle || 0, faint * 0.92, (ear.returning || 0) * 0.8));
    set(this.earGain.gain, Math.max(0, reach * (1 - (ear.wah || 0) * 0.35)), 0.3);
    set(this.wahDepth.gain, (ear.wah || 0) * 0.33 * reach, 0.3);
    set(this.wahLfo.frequency, ear.wahRate || 7, 0.5);
    set(this.earTone.frequency, 18000 * Math.pow(0.03, muffle) + 160, 0.25);
    set(this.earLow.gain, (ear.low || 0), 0.5);
    set(this.earHigh.gain, (ear.high || 0), 0.5);
    const inside = clamp(ear.inside);
    set(this.radioPlace.gain, 1 - inside * 0.55, 0.6);
    set(this.inside.gain, inside * 0.5, 0.6);
    set(this.radioRoom.gain, 0.28 * (1 - inside * 0.5), 0.5);
    // the further it goes, the more of it is echo
    set(this.radioVerb.gain, clamp((ear.verb || 0) * 0.75 + faint * (1 - faint) * 2.2 + (ear.returning || 0)), 0.4);
    set(this.radioSwirl.gain, clamp((ear.swirl || 0) * 0.75), 0.5);
    set(this.radioEcho.gain, clamp((ear.echo || 0) * 0.65), 0.5);
    set(this.echoBack, 0.35 + clamp(ear.echo) * 0.35, 0.5);
    set(this.echoTime, (ear.wah || 0) > 0.3 ? 0.14 : 0.41, 0.8);
    set(this.radioDrift.pan, Math.sin(now * 0.21) * Math.sin(now * 0.083 + 1) * (ear.drift || 0) * 0.85, 0.2);
    this.repeat(clamp(ear.skip));
    const heard = this.musicOn ? reach : 0;
    open('radio', heard);
    open('radioRoom', heard);
    open('inside', heard * inside);
    open('swirl', heard * clamp(ear.swirl));
    open('echo', heard * clamp(ear.echo));
    open('wah', ear.wah || 0);
    set(this.radioGain.gain, this.radioVolume * 2.5, 0.2);

    // nitrous-style "wah wah" speeds the wobble right up
    const fast = (fx.wobble || 0) > 0.8;
    set(this.lfo.frequency, fast ? 6.5 : 0.35 + clamp(fx.wobble));
    set(this.wob.gain, clamp(fx.wobble) * 70);
    const bend = Math.max(clamp(fx.wobble) * (fast ? 0.18 : 1), ear.flutter || 0);
    set(this.vibLfo.frequency, fast ? 6.5 : 0.28 + (ear.flutter || 0) * 0.5, 0.6);
    set(this.vibDepth.gain, bend * 0.0075, 0.6);
    set(this.ring.gain, clamp(fx.ring) * 0.018);
    open('ring', clamp(fx.ring));
    open('vib', bend);
    open('flange', clamp((fx.fold || 0) * 0.8 + (fx.hole || 0) * 0.7 + (fx.hyper || 0) * 0.3 + (fx.flange || 0) * 0.6));
    open('delay', clamp((fx.reverb || 0) - 0.3) + clamp(fx.wobble));
    open('chop', st);
    open('drone', ear.drone || 0);
    open('dream', this.dreaming ? 1 : 0);
    for (const name in this.spaces) this.valves['space:' + name](this.dreaming && name === this.space ? 1 : 0);
    const hyper = Math.max(clamp(fx.hyper), (ear.carrier || 0) * 0.8);
    set(this.whineGain.gain, hyper * 0.015, 0.6);
    open('whine', hyper);
    set(this.whine.frequency, 700 + hyper * 1500, 1.5);
    set(this.whine2.frequency, 1050 + hyper * 2300, 1.5);
    set(this.droneGain.gain, (ear.drone || 0) * 0.036, 0.8);
    for (const { o, m } of this.droneOscs) set(o.frequency, (ear.droneFreq || 55) * m, 2);
    // crinkling cellophane, on the way up
    if ((ear.carrier || 0) > 0.08 && now > this.nextCrackle) {
      for (let i = 0; i < 5; i++) this.hiss(now + Math.random() * 0.3, 0.012, 0.05 * ear.carrier, 3500 + Math.random() * 6000, 9, this.master, 0.001);
      this.nextCrackle = now + 0.12 + Math.random() * 0.4 * (1.2 - ear.carrier);
    }
    set(this.tapGain.gain, this.musicOn && this.source === 'spotify' ? 0.75 : 0);
    set(this.fileGain.gain, this.musicOn ? 0.75 : 0);
    set(this.music.gain, this.musicOn && this.source === 'synth' ? 0.9 : 0);

    // tempo as perceived: slower when time drags, quicker when it flies
    const warpTime = Math.max(-0.6, Math.min(1, fx.time || 0));
    if (this.source === 'file') {
      const rate = Math.round((1 - warpTime * 0.06 - clamp(fx.nod) * 0.04 + (ear.rate || 0)) * 100) / 100;
      if (Math.abs(this.el.playbackRate - rate) > 0.005) {
        this.el.preservesPitch = Math.abs(rate - 1) < 0.015;
        this.el.playbackRate = rate;
      }
    }
    const tempo = 96 * (1 - 0.22 * warpTime) * (1 + (ear.rate || 0));
    const stepLen = 60 / tempo / 4;
    if (this.nextNote < now - 0.5) this.nextNote = now;
    while (this.nextNote < now + 0.15) {
      if (this.musicOn && this.source === 'synth') this.scheduleMusic(this.nextNote, this.step);
      this.nextNote += stepLen;
      this.step++;
    }
    // with the radio off, a delirious mind plays it anyway
    const imagined = !this.musicOn ? clamp(ear.phantom) : 0;
    set(this.phantomIn.gain, imagined * (1 - away), 1.2);
    open('phantom', imagined * (1 - away));
    open('bigVerb', Math.max(imagined * (1 - away), heard * clamp((ear.verb || 0) + (ear.returning || 0) + (away > 0.01 ? 1 : 0))));
    if (imagined > 0.2 && now > this.nextPhantom) {
      const from = Math.floor(Math.random() * 4) * 16;
      for (let i = 0; i < 32; i++) this.scheduleMusic(now + 0.1 + i * stepLen * 1.15, from + i, this.phantomIn);
      this.nextPhantom = now + 32 * stepLen + 6 + Math.random() * 20;
    }
    // beat detection drives the visuals, whatever is playing
    while (this.beats.length && this.beats[0] <= now) { this.beats.shift(); this.beat = 1; }
    if (this.source !== 'synth' && this.musicOn) {
      this.analyser.getByteFrequencyData(this.bins);
      let low = 0;
      for (let i = 0; i < 7; i++) low += this.bins[i];
      low /= 7 * 255;
      if (low > this.energy * 1.12 + 0.025 && low > 0.25) this.beat = 1;
      this.energy += (low - this.energy) * (1 - Math.pow(0.88, frames));
    }
    this.beat *= Math.pow(0.9, frames);

    // your body, which also drops away when you do
    set(this.body.gain, 1 - away * away * 0.9, 0.5);
    // heartbeat grows audible when it races, with anxiety, or when it slows dangerously
    const racing = clamp((vitals.bpm - 88) / 58);
    this.heart.update({
      bpm: vitals.bpm, resp: vitals.resp, volume: this.volume, present: 1 - away * away * 0.9,
      wanted: racing * racing * (3 - 2 * racing) + clamp((fx.anx || 0) - 0.2) * 0.6 + clamp((fx.depress || 0) - 0.8)
        + away * (1 - away) * 0.8
    });
    // breathing: recorded when it forces itself on you, a steady guide when you slow it
    const bl = clamp((fx.anx || 0) - 0.25) + clamp((fx.depress || 0) - 0.6) + clamp(fx.hole) * (1 - away);
    const breathing = calm ? 0 : Math.min(1, bl) * 0.55, pace = Math.round(Math.max(0.65, Math.min(1.35, vitals.resp / 15)) * 50) / 50;
    if (Math.abs(breathing - this.breathLoop.wanted) > 0.005) this.breathLoop.set(breathing, 0.8);
    if (pace !== this.pace) { this.pace = pace; this.breathLoop.rate(pace); }
    open('breath', breathing);
    if (this.nextBreath < now - 0.5) this.nextBreath = now;
    if (this.nextBreath < now + 0.15) {
      const per = calm ? 8 : 60 / Math.max(4, vitals.resp);
      if (calm) {
        this.hiss(this.nextBreath, per * 0.4, 0.075, 900, 0.8, this.body, per * 0.2);
        this.hiss(this.nextBreath + per * 0.48, per * 0.45, 0.06, 520, 0.8, this.body, per * 0.15);
      }
      this.nextBreath += per;
    }
    // half-heard voices: paranoia and delirium
    if (now > this.nextWhisper) {
      if ((fx.figure || 0) > 0.2 || (fx.delirium || 0) > 0.25) {
        const pan = c.createStereoPanner();
        pan.pan.value = Math.random() < 0.5 ? -0.9 : 0.9;
        pan.connect(this.elsewhere ? this.dream : this.world);
        for (let i = 0; i < 7; i++) this.hiss(now + i * 0.14, 0.13, 0.09 * Math.random() + 0.02, 500 + Math.random() * 1900, 7, pan, 0.03);
        setTimeout(() => pan.disconnect(), 2200);
      }
      this.nextWhisper = now + 3 + Math.random() * 6;
    }
  }

  chime(good = true) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    (good ? [660, 880] : [330, 247]).forEach((f, i) => this.tone(f, t + i * 0.1, 0.35, 0.08, 'sine', this.world));
  }
};
