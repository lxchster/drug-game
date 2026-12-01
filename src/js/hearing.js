// What you can actually hear. Each substance bends sound in its own way, and some can
// cut you off from the outside world altogether, after which it comes back from far away.
// The profiles are interpretations of the auditory effects people describe.
(() => {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  // Everything is scaled by how strongly the substance is acting (about 0 to 1.35).
  //   muffle   dulled, as if through a wall          verb    space opening round the sound
  //   level    quieter or louder                     low/high  tone in dB
  //   inside   music moves from the speaker into your head and surrounds you
  //   swirl    phasing, jet-like folding             echo    repeats trailing off
  //   flutter  pitch bending                         wah     the throbbing "wah wah wah"
  //   skip     fragments repeating                   drift   the source wandering
  //   rate     slower playback                       drops   moments of nothing
  //   phantom  hearing things that are not playing   gone    [from, to] strength where it cuts out
  const PROFILE = {
    alcohol: { muffle: .45, low: 2, level: -.12, drift: .35, drops: .12, gone: [1.2, 1.6] },
    cannabis: { inside: .35, low: 5, high: 2, verb: .16, echo: .14, rate: -.012 },
    psilocybin: { inside: .45, low: 3, high: 2, verb: .42, swirl: .35, flutter: .35, echo: .18, drift: .4 },
    lsd: { inside: .55, low: 3, high: 4, verb: .3, swirl: .6, flutter: .22, echo: .38, drift: .3 },
    mescaline: { inside: .35, low: 4, high: 2, verb: .25, swirl: .15 },
    twocb: { inside: .4, low: 3, high: 3, verb: .2, swirl: .38, echo: .16 },
    mdma: { inside: .6, low: 7, high: 3, level: .14, verb: .14 },
    cocaine: { high: 5, low: 1, level: .08 },
    amphetamine: { high: 4, level: .05, phantom: .15 },
    caffeine: { high: 1.5 },
    nicotine: { muffle: .2, verb: .08 },
    nitrous: { wah: 1, wahRate: 7.5, swirl: .8, echo: .75, muffle: .35, verb: .6, gone: [.85, 1.3] },
    ketamine: { muffle: .55, verb: .85, swirl: .45, echo: .3, drift: .35, level: -.1, gone: [.74, 1.05], drone: 55 },
    dxm: { skip: .55, swirl: .5, muffle: .3, rate: -.06, verb: .45, echo: .2, gone: [.9, 1.25], drone: 48 },
    salvia: { skip: .85, swirl: .55, flutter: .75, verb: .4, drift: .5, gone: [.42, .8], drone: 90 },
    dmt: { swirl: .45, verb: .55, inside: .4, high: 5, gone: [.45, .78], drone: 140, carrier: 1 },
    datura: { muffle: .4, verb: .4, level: -.18, phantom: 1, drops: .35, drift: .5, gone: [1.15, 1.5] },
    dph: { muffle: .35, verb: .3, level: -.15, phantom: .85, drops: .3, drift: .25 },
    ghb: { muffle: .35, flutter: .25, inside: .2, drops: .45, gone: [1.05, 1.4] },
    opioid: { muffle: .38, low: 4, level: -.1, verb: .16, drops: .15, gone: [1.1, 1.5] },
    benzo: { muffle: .42, level: -.18, drops: .22, gone: [1.15, 1.5] },
    kratom: { muffle: .14, low: 3 }
  };

  // when a trip has taken you somewhere, how much of the room still reaches you
  const ELSEWHERE = { lsd: .3, psilocybin: .26, mescaline: .3, twocb: .28, mdma: .45 };

  const KEYS = ['muffle', 'verb', 'level', 'low', 'high', 'inside', 'swirl', 'echo', 'flutter', 'wah', 'skip', 'drift', 'rate', 'drops', 'phantom'];

  window.createHearing = () => {
    const state = Object.fromEntries(KEYS.map(k => [k, 0]));
    Object.assign(state, { gone: 0, returning: 0, wahRate: 7, drone: 0, droneFreq: 60, carrier: 0, dropped: 0 });
    let dropUntil = 0, nextDrop = 12, clock = 0;

    // doses: [{ id, m }]; place: name of the place you are in, or null
    // away: how far into another place you are, 0..1. near: how close one is.
    function update(dt, { doses = [], fx = {}, away = 0, near = 0, beat = null, blackout = false, intensity = 1, comfort = false }) {
      clock += dt;
      const want = Object.fromEntries(KEYS.map(k => [k, 0]));
      let gone = 0, drone = 0, droneFreq = 60, carrier = 0, wahRate = 7, lead = null, strongest = 0;
      for (const { id, m } of doses) {
        const p = PROFILE[id];
        if (!p || m <= 0.01) continue;
        if (m > strongest) { strongest = m; lead = id; }
        for (const k of KEYS) if (p[k]) want[k] += p[k] * Math.min(1.2, m);
        if (p.wahRate && m > 0.2) wahRate = p.wahRate;
        if (p.gone) {
          const g = smooth(p.gone[0], p.gone[1], m);
          gone = Math.max(gone, g);
          if (p.drone && m * 1.2 > drone) { drone = Math.min(1, m); droneFreq = p.drone; }
          if (p.carrier) carrier = Math.max(carrier, smooth(.12, p.gone[0] + .1, m) * (1 - 0.7 * smooth(p.gone[1], p.gone[1] + .2, m)));
        }
      }
      // the effect channels matter too: moments and story beats can dissociate you on their own
      gone = Math.max(gone, smooth(0.62, 1.0, fx.hole || 0));
      want.muffle += (fx.muffle || 0) * 0.4;
      want.phantom += Math.max(0, (fx.delirium || 0) - 0.3) * 0.5;
      const through = beat && beat.hear !== undefined ? beat.hear : (ELSEWHERE[lead] || 0);
      if (away > 0) {
        gone = Math.max(gone, away * (1 - through));
        if (through > 0) { want.verb += 0.8 * away; want.muffle += 0.5 * away; }
      } else if (beat && beat.hear !== undefined) gone = Math.max(gone, 1 - beat.hear);
      // already slipping as it draws near
      want.verb += near * 0.5;
      want.muffle += near * 0.35;
      gone = Math.max(gone, near * 0.35);
      if (blackout) gone = 1;

      // short gaps: nodding off, micro-sleeps, attention sliding away
      const drops = clamp(want.drops + (fx.nod || 0) * 0.4);
      nextDrop -= dt * drops;
      if (drops > 0.05 && nextDrop <= 0) { dropUntil = clock + 0.7 + Math.random() * 2.8 * drops; nextDrop = 3 + Math.random() * 7; }
      const dropped = clock < dropUntil ? 1 : 0;

      // leaving is quicker than finding the way back
      const target = Math.max(gone, dropped * 0.85);
      const speed = target > state.gone ? (blackout ? 3 : 0.75) : (dropped ? 1.5 : 0.22);
      const before = state.gone;
      state.gone += clamp(target - state.gone, -speed * dt, speed * dt);
      const coming = before > state.gone + 1e-5 && before > 0.15 ? 1 : 0;
      state.returning += (coming * state.gone - state.returning) * Math.min(1, dt * 0.8);

      const calm = comfort ? 0.55 : 1;
      const ease = Math.min(1, dt * 1.4);
      for (const k of KEYS) {
        let v = want[k] * intensity;
        if (k === 'swirl' || k === 'wah' || k === 'skip' || k === 'flutter') v *= calm;
        if (k === 'low' || k === 'high') v = clamp(v, -9, 9);
        else if (k === 'level' || k === 'rate') v = clamp(v, -0.35, 0.25);
        else v = clamp(v);
        state[k] += (v - state[k]) * ease;
      }
      state.wahRate = wahRate;
      state.droneFreq = droneFreq;
      state.drone += (clamp(drone * smooth(0.35, 1, state.gone)) - state.drone) * ease;
      state.carrier += (carrier * intensity - state.carrier) * Math.min(1, dt * 0.9);
      state.dropped = dropped;
      return state;
    }

    function reset() {
      for (const k of KEYS) state[k] = 0;
      state.gone = state.returning = state.drone = state.carrier = state.dropped = 0;
      dropUntil = 0;
    }

    return { update, reset, state };
  };
})();
