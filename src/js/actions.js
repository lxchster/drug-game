// Physical actions: taking things, sitting on the couch, chores, and the people
// and objects that delirium invents.
(() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // Hand poses in camera space.
  const POSE = {
    down: [0.3, -0.52, -0.5], rest: [0.13, -0.15, -0.38], mouth: [0.015, -0.105, -0.235],
    nose: [0.012, -0.07, -0.23], work: [0.07, -0.17, -0.42], carry: [0.2, -0.19, -0.46], pour: [0.14, -0.1, -0.42]
  };
  const HELD = { glass: 1, pill: 2, smoke: 4, pipe: 5, vape: 6, tab: 7, powder: 8, balloon: 9, food: 10, mug: 11, can: 13, cloth: 14, tin: 15, paper: 16, wood: 17 };

  // Each step: hold (keep E down), tap (press E n times) or auto (plays itself).
  const step = (type, text, pose, extra = {}) => ({ type, text, pose, dur: 1.2, ...extra });
  const raise = (text, pose = 'mouth', extra = {}) => step('hold', text, pose, { dur: 0.8, ...extra });
  const inhaleOut = [step('auto', 'Breathe out', 'rest', { dur: 2, sound: 'exhale', smoke: true })];
  // cigarettes and vapes: here you choose how to let it out (js/tricks.js)
  const letOut = step('exhale', '', 'down');
  // what you can go on puffing after the first, and how many times
  const LASTS = { nicotine: { smoke: 6, vape: 14 }, cannabis: { smoke: 6, vape: 10 } };

  // onset / dur / power describe how the route changes timing and force.
  const METHODS = {
    drink: { name: 'Drink', onset: 1, dur: 1, power: 1, item: 'glass', steps: [
      raise('Hold E to lift it to your lips'),
      step('hold', 'Hold E to drink', 'mouth', { dur: 2.4, sound: 'gulp', every: 1.1, tilt: 1.15, look: 0.38, drain: true }),
      step('auto', 'Lower it', 'down', { dur: 0.8 })] },
    tea: { name: 'Drink as tea', onset: 1.1, dur: 1.1, power: 1, item: 'mug', steps: [
      raise('Hold E to lift the mug'),
      step('hold', 'Hold E to blow on it', 'mouth', { dur: 1.2, sound: 'exhale', steam: true }),
      step('hold', 'Hold E to sip', 'mouth', { dur: 2.6, sound: 'gulp', every: 1.2, tilt: 0.95, look: 0.3, drain: true }),
      step('auto', 'Set it down', 'down', { dur: 0.8 })] },
    pill: { name: 'Swallow', onset: 1.2, dur: 1.15, power: 1, item: 'pill', steps: [
      raise('Hold E to bring it to your mouth'),
      step('tap', 'Tap E to place it on your tongue', 'mouth', { n: 1, sound: 'pick', hide: true }),
      step('tap', 'Tap E to swallow', 'down', { n: 1, sound: 'swallow', look: 0.5, hide: true }),
      step('auto', '', 'down', { dur: 0.6, hide: true })] },
    eat: { name: 'Eat', onset: 1.7, dur: 1.3, power: 1.05, item: 'food', steps: [
      raise('Hold E to bring it to your mouth'),
      step('tap', 'Tap E to bite and chew', 'mouth', { n: 5, sound: 'crunch', drain: true }),
      step('tap', 'Tap E to swallow', 'down', { n: 1, sound: 'swallow', look: 0.35, hide: true })] },
    smoke: { name: 'Smoke', onset: 0.35, dur: 0.65, power: 1.05, item: 'smoke', steps: [
      raise('Hold E to put it between your lips'),
      step('hold', 'Hold E to spark the lighter', 'mouth', { dur: 1.1, sound: 'lighter', flame: true }),
      step('hold', 'Hold E to inhale', 'mouth', { dur: 2.2, sound: 'inhale', ember: true }),
      letOut] },
    pipe: { name: 'Smoke a pipe', onset: 0.3, dur: 0.65, power: 1.1, item: 'pipe', steps: [
      raise('Hold E to lift the pipe'),
      step('hold', 'Hold E to light it', 'mouth', { dur: 1, sound: 'lighter', flame: true, ember: true }),
      step('hold', 'Hold E to draw in', 'mouth', { dur: 2.4, sound: 'inhale', ember: true }),
      step('hold', 'Hold E to hold your breath', 'rest', { dur: 1.6, look: 0.2 }),
      ...inhaleOut] },
    vape: { name: 'Vape', onset: 0.4, dur: 0.65, power: 1, item: 'vape', steps: [
      raise('Hold E to raise it'),
      step('hold', 'Hold E to draw in', 'mouth', { dur: 2.2, sound: 'inhale', ember: true }),
      letOut] },
    snort: { name: 'Snort', onset: 0.5, dur: 0.75, power: 1.08, item: 'powder', steps: [
      raise('Hold E to bring it up', 'nose'),
      step('hold', 'Hold E to sniff', 'nose', { dur: 1, sound: 'sniff', look: -0.35, drain: true }),
      step('auto', 'Your eyes water', 'down', { dur: 1.2, look: 0.35, hide: true })] },
    tab: { name: 'Under the tongue', onset: 1, dur: 1, power: 1, item: 'tab', steps: [
      raise('Hold E to raise the tab'),
      step('tap', 'Tap E to place it under your tongue', 'mouth', { n: 1, sound: 'paper', hide: true }),
      step('hold', 'Hold E to keep it there', 'down', { dur: 2.2, hide: true })] },
    tongue: { name: 'Dissolve under tongue', onset: 0.75, dur: 1, power: 1, item: 'pill', steps: [
      raise('Hold E to raise it'),
      step('tap', 'Tap E to place it under your tongue', 'mouth', { n: 1, sound: 'pick', hide: true }),
      step('hold', 'Hold E while it dissolves', 'down', { dur: 2.2, hide: true })] },
    pouch: { name: 'Tuck under lip', onset: 0.9, dur: 1.1, power: 0.9, item: 'food', steps: [
      raise('Hold E to raise it'),
      step('tap', 'Tap E to tuck it under your lip', 'mouth', { n: 1, sound: 'paper', hide: true }),
      step('auto', 'It stings a little', 'down', { dur: 1.2, hide: true })] },
    balloon: { name: 'Inhale from balloon', onset: 1, dur: 1, power: 1, item: 'balloon', steps: [
      raise('Hold E to lift the balloon'),
      step('hold', 'Hold E to breathe from it', 'mouth', { dur: 2.2, sound: 'balloon', drain: true }),
      step('auto', '', 'rest', { dur: 0.9, sound: 'exhale' })] }
  };

  window.METHODS = METHODS;
  window.methodsFor = id => (INTAKE[id] || []).map(([key, label, color]) => ({ key, label, color, method: METHODS[key] }));

  /* ---------- chores ---------- */

  window.createActions = game => {
    const { S, audio, think, notice, smoke: puffs, tricks } = game;
    let lit = null;                        // the cigarette or vape still going
    let intake = null, carry = null, chores, phantom = null, visitor = null, nextPhantom = 6, nextVisitor = 8;
    const kept = {};                       // chores are remembered per place
    const place = () => S.loc;
    const at = name => S.loc.chores[name];
    const hand = { pos: POSE.down.slice(), id: 0, fill: 1, ember: 0, flame: 0, tilt: 0, pour: 0, color: [1, 1, 1] };
    let smoke = 0, smokeColor = [0.75, 0.75, 0.78], holding = null, tapped = 0, mirrorHand = 0, mirrorAt = 0;

    function fresh(loc) {
      const spots = loc.litter.slice().sort(() => Math.random() - 0.5).slice(0, 4);
      return {
        plant: { health: 0.12, water: 0, done: false },
        litter: spots.map((p, i) => ({ p: p.slice(), kind: i % 2 ? 2 : 1, state: 'floor' })),
        table: 1, floor: 1, spill: loc.chores.spill.slice(), mug: { state: 'table', wash: 0 },
        logs: 0
      };
    }
    function settle() {
      intake = null; carry = null; phantom = null; visitor = null; smoke = 0; holding = null;
      tricks.cancel(); puffs.clear();
      S.seated = false;
    }
    // a new night
    function reset() {
      for (const key in kept) delete kept[key];
      chores = kept[S.loc.id] = fresh(S.loc);
      S.fire = 0.45;
      lit = null; S.puffSick = 0;
      settle();
    }
    function arrive() {
      if (carry) drop(true);
      chores = kept[S.loc.id] || (kept[S.loc.id] = fresh(S.loc));
      settle();
    }

    const list = () => [
      { name: at('names').plant, done: chores.plant.done },
      { name: `Pick up litter (${chores.litter.filter(l => l.state === 'binned').length}/4)`, done: chores.litter.every(l => l.state === 'binned') },
      { name: 'Wipe up the spills', done: chores.table <= 0 && chores.floor <= 0 },
      { name: 'Wash the dirty mug', done: chores.mug.state === 'clean' },
      ...(at('wood') ? [{ name: `Feed the fire (${Math.min(3, chores.logs)}/3)`, done: chores.logs >= 3 }] : []),
      // delirium adds errands that do not exist
      ...(S.fx.delirium > 0.4 ? [{ name: 'Let the dog back in', done: false }] : [])
    ];

    function finished(text) {
      audio.chime(true);
      S.moodAnx -= 0.15;
      think(text, '#c4ffb8');
      if (S.session) S.session.chores++;
      game.renderTasks();
    }

    /* ----- intake ----- */

    function beginIntake(subId, strength, methodKey, tripId) {
      const entry = methodsFor(subId).find(m => m.key === methodKey) || methodsFor(subId)[0];
      if (carry) drop(true);
      phantom = null;
      intake = { subId, strength, tripId, entry, i: 0, progress: 0, taps: 0, sounded: -1, sub: SUBSTANCES.find(s => s.id === subId) };
      hand.pos = POSE.down.slice();
      hand.fill = 1; hand.tilt = 0;
      notice(`${intake.sub.name}: ${entry.label.toLowerCase()}. Follow the prompts, or press Q to put it back.`, 5);
    }

    function updateIntake(dt) {
      const m = intake.entry.method, st = m.steps[intake.i];
      const down = !!S.keys.KeyE;
      let advance = false;
      if (st.type === 'exhale') {
        if (!intake.show) intake.show = tricks.begin(intake.entry.key, intake.subId in LASTS);
        if (tapped) intake.show.press();
        advance = intake.show.update(dt);
      } else if (st.type === 'hold') {
        if (down) intake.progress += dt / st.dur; else intake.progress = Math.max(0, intake.progress - dt / st.dur * 0.6);
        if (down && st.sound) {
          const tick = st.every ? Math.floor(intake.progress * st.dur / st.every) : 0;
          if (intake.sounded !== tick) { intake.sounded = tick; audio.sfx(st.sound); }
        }
        if (!down) intake.sounded = -1;
        advance = intake.progress >= 1;
      } else if (st.type === 'tap') {
        if (tapped) { intake.taps++; if (st.sound) audio.sfx(st.sound); intake.bite = 1; }
        intake.progress = intake.taps / st.n;
        advance = intake.taps >= st.n;
      } else {
        if (intake.sounded < 0 && st.sound) { intake.sounded = 0; audio.sfx(st.sound); }
        if (st.smoke && intake.progress === 0) { smoke = 0.35; smokeColor = [0.68, 0.67, 0.68]; puffs.colour(false); puffs.exhale(); }
        intake.progress += dt / st.dur;
        advance = intake.progress >= 1;
      }
      // how the hand looks in this step
      const active = st.type !== 'hold' || down;
      const poseName = st.type === 'hold' && !down && intake.i === 0 ? 'rest' : st.pose;
      moveHand(POSE[poseName], dt, 5);
      hand.id = st.hide ? 0 : HELD[m.item];
      if (intake.entry.key === 'pouch') hand.color = [0.88, 0.86, 0.8]; else hand.color = intake.entry.color;
      hand.tilt += ((active && st.tilt ? st.tilt : 0) - hand.tilt) * Math.min(1, dt * 4);
      if (st.drain) {
        const from = st.type === 'tap' ? 1 - intake.progress * 0.85 : 1 - intake.progress * 0.8;
        hand.fill = intake.entry.key === 'balloon' ? Math.max(0.1, 1 - intake.progress) : from;
      }
      hand.ember = st.ember && down ? 1 : hand.ember * Math.pow(0.4, dt);
      hand.flame = st.flame && down ? 1 : 0;
      intake.look = active ? (st.look || 0) : 0;
      if (st.steam && down && Math.random() < dt * 4) { smoke = Math.max(smoke, 0.35); smokeColor = [0.85, 0.86, 0.88]; }
      if (intake.bite) intake.bite = Math.max(0, intake.bite - dt * 5);
      if (advance) {
        intake.i++; intake.progress = 0; intake.taps = 0; intake.sounded = -1;
        if (intake.i >= m.steps.length) {
          const done = intake;
          intake = null;
          if (done.extra) return puffed(done);
          game.takeSubstance(done.subId, done.strength, done.entry.key, done.tripId);
          const lasts = LASTS[done.subId] && LASTS[done.subId][done.entry.key];
          if (lasts) {
            lit = { subId: done.subId, entry: done.entry, left: lasts - 1, until: S.t + 420 };
            setTimeout(() => { if (lit) notice(`Press T for another puff and another trick (${lit.left} left).`, 6); }, 4500);
          }
        }
      }
    }

    // another puff on what is already going: for the tricks, though your body counts them
    function puff() {
      if (!lit || intake || carry || S.loc.realm) return;
      phantom = null;
      const steps = [
        raise(lit.entry.key === 'vape' ? 'Hold E to raise it' : 'Hold E to put it to your lips', 'mouth', { dur: 0.4 }),
        step('hold', 'Hold E to draw in', 'mouth', { dur: 1.5, sound: 'inhale', ember: true }),
        letOut];
      intake = { subId: lit.subId, entry: { ...lit.entry, method: { ...lit.entry.method, steps } }, i: 0, progress: 0, taps: 0, sounded: -1, extra: true };
      hand.pos = POSE.down.slice(); hand.fill = 1; hand.tilt = 0;
    }
    function puffed(done) {
      if (!lit) return;
      lit.left--;
      const before = S.puffSick || 0;
      S.puffSick = Math.min(1.4, before + (done.subId === 'nicotine' ? 0.2 : 0.09));
      if (before < 0.55 && S.puffSick >= 0.55) think('Too many, too fast. Head spinning, stomach turning.', '#c9ff9a');
      if (lit.left <= 0) { notice(lit.entry.key === 'vape' ? 'You have had enough of that for now.' : 'That is the end of it. You stub it out.', 5); lit = null; }
    }

    /* ----- carrying and chores ----- */

    function drop(quiet) {
      if (!carry) return;
      if (carry.type === 'litter') {
        const l = carry.item;
        const x = S.pos[0] - Math.sin(S.yaw) * 0.55, z = S.pos[2] - Math.cos(S.yaw) * 0.55;
        l.state = 'floor';
        l.p = game.blocked(x, z) ? [S.pos[0], 0.07, S.pos[2]] : [x, 0.07, z];
      }
      if (carry.type === 'mug') chores.mug.state = 'table';
      carry = null;
      if (!quiet) { audio.sfx('pick'); think('Put it down.'); }
    }

    // Interaction points that depend on what is in your hands.
    function spots() {
      const out = [];
      if (S.loc.realm) return out;
      const add = (id, p, r, label, extra = {}) => out.push({ id, p, r, label, ...extra });
      if (!S.seated) place().seats.forEach((seat, i) => add('couch', seat.p, seat.r, seat.label, { i, weight: 0.7 }));
      if (!carry) {
        add('can', at('can'), 0.28, 'Pick up the watering can');
        add('cloth', at('cloth'), 0.2, 'Pick up the cloth');
        chores.litter.forEach((l, i) => { if (l.state === 'floor') add('litter', l.p, 0.2, 'Pick up litter', { i }); });
        if (chores.mug.state === 'table') add('mug', at('mug'), 0.13, 'Take the dirty mug');
        if (at('wood')) add('wood', at('wood'), 0.35, 'Pick up a log');
        if (phantom && phantom.type === 'litter') add('ghost', phantom.p, 0.22, 'Pick up litter');
      } else if (carry.type === 'can') {
        if (carry.water < 0.98) add('fill', at('sink'), 0.45, `Hold E to fill the can at the ${at('names').sink}`, { hold: true });
        add('pour', at('plant'), 0.5, carry.water > 0.02 ? 'Hold E to water' : `The can is empty. Fill it at the ${at('names').sink}`, { hold: carry.water > 0.02 });
      } else if (carry.type === 'cloth') {
        const sp = chores.spill;
        if (chores.table > 0) add('wipeT', at('table'), 0.5, 'Hold E to wipe the table', { hold: true });
        if (chores.floor > 0) add('wipeF', [sp[0], 0.05, sp[1]], 0.6, 'Hold E to mop the floor', { hold: true });
      } else if (carry.type === 'litter') add('bin', at('bin'), 0.4, 'Throw it away');
      else if (carry.type === 'mug') add('wash', at('sink'), 0.45, 'Hold E to wash the mug', { hold: true });
      else if (carry.type === 'wood') add('feed', at('hearth'), 0.6, 'Put the log on the fire');
      return out;
    }

    function interact(sp) {
      switch (sp.id) {
        case 'couch': {
          const seat = place().seats[sp.i];
          S.seated = true; S.seat = seat; S.standPos = [S.pos[0], S.pos[2]];
          S.yaw = seat.yaw; S.pitch = seat.pitch; S.vel = [0, 0];
          audio.sfx('creak');
          think(S.fx.hole + S.fx.fold > 0.35 ? 'The seat takes me in.' : S.fx.nod > 0.3 ? 'I may never get up.' : at('hearth') ? 'Warm. The fire pops.' : 'Better. Sitting.');
          return true;
        }
        case 'wood': carry = { type: 'wood' }; audio.sfx('pick'); return true;
        case 'feed':
          carry = null; chores.logs++; S.fire = clamp(S.fire + 0.3, 0, 1);
          audio.sfx('bin'); audio.sfx('crunch');
          if (chores.logs === 3) finished(S.fx.fractal > 0.3 ? 'The fire is saying thank you.' : 'That will last the night.');
          else { think(S.fx.fractal > 0.3 ? 'Sparks like tiny birds.' : 'It catches.'); game.renderTasks(); }
          return true;
        case 'can': carry = { type: 'can', water: 0 }; audio.sfx('pick'); return true;
        case 'cloth': carry = { type: 'cloth' }; audio.sfx('pick'); return true;
        case 'litter': carry = { type: 'litter', item: chores.litter[sp.i] }; carry.item.state = 'held'; audio.sfx('paper'); return true;
        case 'mug': carry = { type: 'mug' }; chores.mug.state = 'held'; audio.sfx('pick'); return true;
        case 'ghost': phantom = null; think('There is nothing there. There was something there.', '#ffb0b0'); S.moodAnx += 0.1; return true;
        case 'bin': {
          const clumsy = clamp(S.fx.sway * 0.4 + S.fx.double * 0.4 + S.fx.jitter * 0.25, 0, 0.7);
          if (Math.random() < clumsy) {
            const bin = at('bin');
            carry.item.state = 'floor'; carry.item.p = [bin[0] + (bin[0] < 0 ? 0.45 : -0.45), 0.07, bin[2] + (Math.random() - 0.5) * 0.7];
            carry = null; audio.sfx('paper'); think('Missed.');
          } else {
            carry.item.state = 'binned'; carry = null; audio.sfx('bin');
            if (chores.litter.every(l => l.state === 'binned')) finished('All the rubbish is gone.');
            else game.renderTasks();
          }
          return true;
        }
        default: return !!sp.hold;
      }
    }

    // Held-E work, advanced every frame.
    function work(sp, dt) {
      if (!sp || !sp.hold || !S.keys.KeyE || !carry) { holding = null; return; }
      const shaky = 1 / (1 + S.fx.jitter + S.fx.sway + S.fx.confuse * 0.7);
      const rate = dt * (0.5 + 0.5 * shaky);
      holding = { id: sp.id, progress: 0 };
      const tick = every => { holding.t = (S.workSound || 0) + dt; if (holding.t > every) { audio.sfx(sp.id.startsWith('wipe') ? 'wipe' : 'water'); holding.t = 0; } S.workSound = holding.t; };
      if (sp.id === 'fill') {
        carry.water = clamp(carry.water + rate * 0.45, 0, 1); holding.progress = carry.water; tick(0.3);
        if (carry.water >= 0.98) think('Full.');
      } else if (sp.id === 'pour') {
        const pour = Math.min(carry.water, dt * 0.3);
        carry.water -= pour;
        chores.plant.water = clamp(chores.plant.water + pour * shaky ** 0.4, 0, 1);
        chores.plant.health = Math.max(chores.plant.health, 0.12 + chores.plant.water * 0.88);
        holding.progress = chores.plant.water; tick(0.35);
        if (shaky < 0.5 && Math.random() < dt * 0.5) { chores.floor = Math.max(chores.floor, 0.6); think('Spilling it everywhere.'); }
        if (!chores.plant.done && chores.plant.water >= 0.85) {
          chores.plant.done = true;
          finished(S.fx.fractal > 0.3 ? 'I can hear it drinking.' : 'There you go. It looks happier.');
        }
      } else if (sp.id === 'wipeT' || sp.id === 'wipeF') {
        const key = sp.id === 'wipeT' ? 'table' : 'floor';
        chores[key] = Math.max(0, chores[key] - rate * 0.38); holding.progress = 1 - chores[key]; tick(0.32);
        if (chores[key] === 0) {
          if (chores.table <= 0 && chores.floor <= 0) finished(S.fx.time > 0.4 ? 'I have been wiping for a year. It is clean.' : 'Spotless.');
          else { audio.chime(true); think('That one is done.'); game.renderTasks(); }
        }
      } else if (sp.id === 'wash') {
        chores.mug.wash = clamp(chores.mug.wash + rate * 0.35, 0, 1); holding.progress = chores.mug.wash; tick(0.3);
        if (chores.mug.wash >= 1) { chores.mug.state = 'clean'; carry = null; finished('Clean mug. A small victory.'); }
      }
    }

    /* ----- delirium ----- */

    // a scripted voice with a body, and a cigarette that is not there
    function summon(seconds) {
      if (!seconds) { if (visitor && visitor.scripted) visitor = null; return; }
      const far = place().visitors.filter(p => Math.hypot(p[0] - S.pos[0], p[2] - S.pos[2]) > 1.6);
      if (far.length) visitor = { p: pick(far), a: 0, t: Math.max(8, seconds), say: Infinity, scripted: true };
    }
    function phantomSmoke() { if (!carry && !intake) phantom = { type: 'cigarette', t: 12 }; }

    function updateDelirium(dt) {
      const d = Math.max(S.fx.delirium, visitor && visitor.scripted ? 0.4 : 0, phantom ? 0.4 : 0);
      if (d < 0.3) { phantom = null; visitor = null; return; }
      nextPhantom -= dt; nextVisitor -= dt;
      // (a trip being followed brings its own visitors)
      if (!phantom && nextPhantom <= 0 && !intake && !S.scripted) {
        if (!carry && Math.random() < 0.55) {
          phantom = { type: 'cigarette', t: 9 + Math.random() * 6 };
          think('I lit one. When did I light one?', '#e9e3c2');
        } else {
          const p = pick(place().litter);
          phantom = { type: 'litter', p, t: 14 };
        }
        nextPhantom = 12 + Math.random() * 14;
      }
      if (phantom) {
        phantom.t -= dt;
        const reached = phantom.type === 'cigarette' && tapped;
        if (phantom.t <= 0 || reached || (phantom.type === 'cigarette' && carry)) {
          if (phantom.type === 'cigarette' && !S.scripted) think('My hand is empty. It was always empty.', '#ffb0b0');
          phantom = null;
        }
      }
      if (!visitor && nextVisitor <= 0 && !S.scripted) {
        const far = place().visitors.filter(p => Math.hypot(p[0] - S.pos[0], p[2] - S.pos[2]) > 1.6);
        if (far.length) visitor = { p: pick(far), a: 0, t: 18 + Math.random() * 12, say: 2 };
        nextVisitor = 10 + Math.random() * 14;
      }
      if (visitor) {
        visitor.t -= dt; visitor.say -= dt;
        visitor.a = Math.min(1, visitor.a + dt * 0.8);
        if (visitor.say <= 0) {
          think(pick(['"You left the door open."', '"Are you even listening?"', '"Pass me that, would you?"', '"I have been here the whole time."', '"We are late. Get your shoes."', '"Why are you talking to the wall?"']), '#e7b8ff');
          visitor.say = 4.5 + Math.random() * 3;
        }
        const dist = Math.hypot(visitor.p[0] - S.pos[0], visitor.p[2] - S.pos[2]);
        if (visitor.t <= 0 || (dist < 1.25 && !S.seated)) {
          if (!S.scripted) think('Where did they go? Who was that?', '#ffb0b0');
          visitor = null; S.moodAnx += 0.12;
        }
      }
    }

    /* ----- frame update ----- */

    function moveHand(target, dt, speed) {
      const k = Math.min(1, dt * speed / (1 + S.fx.lag * 2));
      hand.pos = hand.pos.map((v, i) => v + (target[i] - v) * k);
    }

    function update(dt, target) {
      smoke = Math.max(0, smoke - dt * 0.38);
      puffs.update(dt);
      S.puffSick = Math.max(0, (S.puffSick || 0) - dt * 0.011);
      if (lit && S.t > lit.until) lit = null;
      if (S.loc.realm) puffs.clear();
      if (S.loc.realm && !intake) { hand.id = 0; holding = null; phantom = null; visitor = null; tapped = 0; return; }
      if (intake) { updateIntake(dt); holding = null; }
      else {
        work(target, dt);
        hand.flame = 0; hand.ember = 0;
        let pose = 'down', tilt = 0;
        hand.pour = 0;
        if (carry) {
          pose = 'carry';
          if (carry.type === 'can') {
            hand.id = HELD.can; hand.color = [0.04, 0.32, 0.36];
            if (holding && holding.id === 'pour') { pose = 'pour'; tilt = -0.2; hand.pour = 1; }
          } else if (carry.type === 'cloth') { hand.id = HELD.cloth; hand.color = [0.75, 0.6, 0.08]; }
          else if (carry.type === 'litter') {
            hand.id = carry.item.kind === 1 ? HELD.tin : HELD.paper; hand.color = [0.65, 0.05, 0.05];
          } else if (carry.type === 'wood') { hand.id = HELD.wood; hand.color = [0.2, 0.1, 0.045]; }
          else { hand.id = HELD.mug; hand.color = [0.2, 0.1, 0.05]; hand.fill = 0.08; }
          if (holding && holding.id !== 'pour') pose = 'work';
        } else if (phantom && phantom.type === 'cigarette') {
          pose = 'rest'; hand.id = HELD.smoke; hand.color = [0.9, 0.88, 0.82]; hand.ember = 0.9;
        }
        const goal = POSE[pose].slice();
        if (holding && holding.id.startsWith('wipe')) { goal[0] += Math.sin(S.t * 9) * 0.1; goal[1] += Math.cos(S.t * 9) * 0.035; }
        if (holding && holding.id === 'wash') { goal[0] += Math.sin(S.t * 11) * 0.025; }
        moveHand(goal, dt, 7);
        hand.tilt += (tilt - hand.tilt) * Math.min(1, dt * 4);
        if (pose === 'down' && hand.pos[1] < -0.45) hand.id = 0;
      }
      updateDelirium(dt);
      // the fire burns down unless it is fed
      S.fire = Math.max(0.12, S.fire - dt * 0.0016);
      tapped = 0;
    }

    // Uniforms for the room and the hand.
    function uniforms(v) {
      const trash = new Float32Array(32);
      chores.litter.forEach((l, i) => { if (l.state === 'floor') trash.set([...l.p, l.kind], i * 4); });
      if (phantom && phantom.type === 'litter') trash.set([...phantom.p, 2], 16);
      v['uTrash[0]'] = trash;
      v.uProps = [carry && carry.type === 'can' ? 0 : 1, carry && carry.type === 'cloth' ? 0 : 1,
        chores.mug.state === 'table' ? 1 : chores.mug.state === 'clean' ? 2 : 0,
        holding && (holding.id === 'fill' || holding.id === 'wash') ? 1 : 0];
      v.uStain = [chores.table, chores.floor];
      v.uSpill = chores.spill;
      v.uPlant = chores.plant.health;
      v.uVisitor = visitor ? [...visitor.p, visitor.a] : [0, 0, 0, 0];
      const tremor = (S.fx.jitter * 0.005 + 0.0007) * (S.comfort ? 0.4 : 1);
      v.uHeld = hand.id;
      v.uHand = [
        hand.pos[0] + Math.sin(S.t * 1.7) * 0.004 + Math.sin(S.t * 0.9) * S.fx.sway * 0.025 + S.shake[2] * tremor,
        hand.pos[1] + Math.sin(S.t * 2.3) * 0.003 + S.shake[3] * tremor + (intake && intake.bite ? intake.bite * 0.012 : 0),
        hand.pos[2]];
      v.uItemColor = hand.color; v.uFill = hand.fill; v.uEmber = hand.ember; v.uFlame = hand.flame;
      v.uTilt = hand.tilt; v.uPour = hand.pour;
      v.uSmoke = smoke; v.uSmokeColor = smokeColor;
      // what the mirror shows of you doing it
      let seen = [0.2, -0.45, 0.22, 0], mouth = 0;
      const key = intake && intake.entry.key;
      if (key === 'smoke' || key === 'vape') {
        const st = intake.entry.method.steps[intake.i], up = st.pose === 'mouth' && (st.type !== 'hold' || !!S.keys.KeyE || intake.i > 0);
        const since = clamp((S.t - mirrorAt) * 60, 0, 6);
        mirrorHand += ((up ? 1 : 0) - mirrorHand) * (1 - Math.pow(0.88, since));
        const k = mirrorHand, low = [0.2, -0.43, 0.2], high = [0.215, -0.1, 0.035];
        seen = [...low.map((n, i) => n + (high[i] - n) * k), key === 'vape' ? 2 : 1];
        if (intake.show) mouth = intake.show.mode === 'show' || intake.show.mode === 'rest' || intake.show.mode === 'result' ? 0.7 : 0.15;
      } else mirrorHand = 0;
      mirrorAt = S.t;
      v.uHandM = seen; v.uMouth = mouth;
      puffs.uniforms(v, 0.14 + 0.48 * Math.min(1.3, S.lamp ? S.lampBright : 0.12));
    }

    function prompt() {
      if (intake) {
        const st = intake.entry.method.steps[intake.i];
        if (st.type === 'exhale') return { text: '', progress: null };
        return { text: st.text + (st.type === 'tap' && st.n > 1 ? ` (${intake.taps}/${st.n})` : ''), progress: st.type === 'auto' ? null : intake.progress };
      }
      if (holding) return { progress: holding.progress };
      return null;
    }

    // being sick: into the bin or basin if you are near one, otherwise the floor
    function sick() {
      const near = [at('sink'), at('bin')].some(p => Math.hypot(p[0] - S.pos[0], p[2] - S.pos[2]) < 1.7);
      const aloud = text => { if (!S.scripted) think(text, '#ffd9a8'); };
      if (near) { aloud('Made it, just.'); return; }
      const x = S.pos[0] - Math.sin(S.yaw) * 0.7, z = S.pos[2] - Math.cos(S.yaw) * 0.7;
      if (!game.blocked(x, z)) chores.spill = [x, z];
      chores.floor = 1;
      aloud('Did not make it. That will need mopping.');
      game.renderTasks();
    }

    // somewhere to put a figure that may not exist
    function haunt(hat) {
      const facing = p => {
        const dx = p[0] - S.pos[0], dz = p[1] - S.pos[2], d = Math.hypot(dx, dz) || 1;
        return { d, f: (-Math.sin(S.yaw) * dx - Math.cos(S.yaw) * dz) / d };
      };
      // the hat man stands where you can see him; a presence waits behind you
      const options = place().figures.filter(p => { const k = facing(p); return k.d > 1.8 && (hat ? k.f > 0.6 : k.f < 0.1); });
      const spot = options.length ? pick(options) : pick(place().figures);
      S.figure = [spot[0], 0, spot[1], 0.05];
      S.hat = hat ? 1 : 0;
      S.figureHold = hat ? 10 : 0;
    }

    reset();
    return {
      reset, arrive, sick, haunt, summon, phantomSmoke, list, spots, interact, update, uniforms, prompt, beginIntake, drop,
      tap() { tapped = 1; },
      puff,
      // keys that matter only while a trick is on
      trickKey(code) { if (intake && intake.show) intake.show.key(code); },
      get tricking() { return !!(intake && intake.show); },
      // you can walk about while holding a lungful, to get to the mirror
      get rooted() { return !!intake && !(intake.show && intake.show.walking); },
      get lit() { return lit; },
      sober() { lit = null; S.puffSick = 0; puffs.clear(); },
      cancel() {
        if (intake) { tricks.cancel(); intake = null; notice('You put it back.', 3); }
        else drop(false);
      },
      stand() {
        if (!S.seated) return;
        S.seated = false;
        // get up on whichever side you came from, clear of the furniture
        const [x, z] = S.standPos || [S.loc.spawn[0], S.loc.spawn[2]];
        S.pos[0] = x; S.pos[2] = z;
        audio.sfx('creak');
        if (S.fx.sway > 0.35) think('Stood up too fast.');
      },
      get intake() { return intake; },
      get carrying() { return carry ? carry.type : null; },
      get doneCount() { return list().filter(c => c.done).length; }
    };
  };
})();
